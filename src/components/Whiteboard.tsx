import React, { useRef, useEffect, useCallback, useState } from 'react';
import { CanvasElement, Point, Tool, DrawPath, StickyNote, RectangleElement, ImageElement, TextElement, AnimationEffect, getElementBounds, UserPresence } from '../types';

interface WhiteboardProps {
  elements: CanvasElement[];
  setElements: React.Dispatch<React.SetStateAction<CanvasElement[]>>;
   broadcast: {
    add: (element: CanvasElement) => void;
    update: (element: CanvasElement) => void;
  };
  tool: Tool;
  color: string;
  strokeWidth: number;
  setTool: (tool: Tool) => void;
  isSnapToGridEnabled: boolean;
  viewTransform: { x: number, y: number, scale: number };
  setViewTransform: React.Dispatch<React.SetStateAction<{ x: number, y: number, scale: number }>>;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  animationEffects: AnimationEffect[];
  onAnimationComplete: (id: string) => void;
  saveHistory: () => void;
  userPresences: UserPresence[];
  trackCursor: (position: Point) => void;
  currentUserCanEdit: boolean;
}

const GRID_SIZE = 24;
const HANDLE_SIZE = 8; // Screen pixels
const CANVAS_BACKGROUND = '#433E85';

type ResizeHandle = 'top-left' | 'top-middle' | 'top-right' | 'middle-left' | 'middle-right' | 'bottom-left' | 'bottom-middle' | 'bottom-right';

type Particle = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    size: number;
    color: string;
};

type CelestialObject = {
    x: number;
    y: number;
    radius: number;
    type: 'planet' | 'nebula';
    color1: string;
    color2: string;
    rings?: boolean;
    angle?: number;
};

const getResizeHandles = (element: CanvasElement, scale: number) => {
    const bounds = getElementBounds(element);
    const handleScreenSize = HANDLE_SIZE / scale;
    const halfHandle = handleScreenSize / 2;
    
    const x = bounds.x;
    const y = bounds.y;
    const width = bounds.width;
    const height = bounds.height;
    
    return {
        'top-left': { x: x - halfHandle, y: y - halfHandle, width: handleScreenSize, height: handleScreenSize },
        'top-middle': { x: x + width/2 - halfHandle, y: y - halfHandle, width: handleScreenSize, height: handleScreenSize },
        'top-right': { x: x + width - halfHandle, y: y - halfHandle, width: handleScreenSize, height: handleScreenSize },
        'middle-left': { x: x - halfHandle, y: y + height/2 - halfHandle, width: handleScreenSize, height: handleScreenSize },
        'middle-right': { x: x + width - halfHandle, y: y + height/2 - halfHandle, width: handleScreenSize, height: handleScreenSize },
        'bottom-left': { x: x - halfHandle, y: y + height - halfHandle, width: handleScreenSize, height: handleScreenSize },
        'bottom-middle': { x: x + width/2 - halfHandle, y: y + height - halfHandle, width: handleScreenSize, height: handleScreenSize },
        'bottom-right': { x: x + width - halfHandle, y: y + height - halfHandle, width: handleScreenSize, height: handleScreenSize },
    };
};

const getCursorForHandle = (handle: ResizeHandle): string => {
    switch (handle) {
        case 'top-left': case 'bottom-right': return 'nwse-resize';
        case 'top-right': case 'bottom-left': return 'nesw-resize';
        case 'top-middle': case 'bottom-middle': return 'ns-resize';
        case 'middle-left': case 'middle-right': return 'ew-resize';
        default: return 'default';
    }
};

const Whiteboard: React.FC<WhiteboardProps> = ({ 
    elements, 
    setElements,
    broadcast,
    tool, 
    color, 
    strokeWidth, 
    setTool, 
    isSnapToGridEnabled, 
    viewTransform, 
    setViewTransform,
    selectedElementId,
    onSelectElement,
    animationEffects,
    onAnimationComplete,
    saveHistory,
    userPresences,
    trackCursor,
    currentUserCanEdit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const animationFrameId = useRef<number | null>(null);
  
  const [action, setAction] = useState<'none' | 'drawing' | 'moving' | 'panning' | 'resizing'>('none');
  const [editingElement, setEditingElement] = useState<TextElement | null>(null);
  const [backgroundObjects, setBackgroundObjects] = useState<{stars: {x:number, y:number, r:number}[], celestials: CelestialObject[]}>({stars: [], celestials: []});
  const [particles, setParticles] = useState<Particle[]>([]);

  const actionStartRef = useRef<{ 
      screenPoint: Point; 
      worldPoint: Point; 
      elementInitialState?: CanvasElement;
      resizeHandle?: ResizeHandle;
    } | null>(null);

  const [imageCache, setImageCache] = useState<Record<string, HTMLImageElement>>({});

  const snapToGrid = (value: number) => Math.round(value / GRID_SIZE) * GRID_SIZE;

  useEffect(() => {
    const newStars = [];
    for (let i = 0; i < 400; i++) {
        newStars.push({
            x: Math.random() * 10000 - 5000,
            y: Math.random() * 10000 - 5000,
            r: Math.random() * 1.5 + 0.5,
        });
    }

    const newCelestials: CelestialObject[] = [];
    const nebulaColors = [['#9333ea', '#fde047'], ['#db2777', '#60a5fa'], ['#16a34a', '#a3e635']];
    for (let i = 0; i < 20; i++) {
        const type = Math.random() > 0.4 ? 'planet' : 'nebula';
        if (type === 'planet') {
            newCelestials.push({
                x: Math.random() * 10000 - 5000,
                y: Math.random() * 10000 - 5000,
                radius: Math.random() * 80 + 40,
                type: 'planet',
                color1: `hsl(${Math.random() * 360}, 70%, 70%)`,
                color2: `hsl(${Math.random() * 360}, 70%, 50%)`,
                rings: Math.random() > 0.6,
                angle: Math.random() * Math.PI,
            });
        } else {
             const colors = nebulaColors[i % nebulaColors.length];
             newCelestials.push({
                x: Math.random() * 10000 - 5000,
                y: Math.random() * 10000 - 5000,
                radius: Math.random() * 200 + 100,
                type: 'nebula',
                color1: colors[0],
                color2: colors[1],
            });
        }
    }

    setBackgroundObjects({ stars: newStars, celestials: newCelestials });
  }, []);

    useEffect(() => {
        animationEffects.forEach(effect => {
            if (effect.type === 'starPuff') {
                const newParticles: Particle[] = [];
                for (let i = 0; i < 40; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = Math.random() * 4 + 1;
                    newParticles.push({
                        x: effect.bounds.x + Math.random() * effect.bounds.width,
                        y: effect.bounds.y + Math.random() * effect.bounds.height,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        life: Math.random() * 50 + 20,
                        size: Math.random() * 2.5 + 1,
                        color: `hsl(${Math.random() * 60 + 200}, 100%, 75%)`,
                    });
                }
                setParticles(prev => [...prev, ...newParticles]);
            }
            onAnimationComplete(effect.id);
        });
    }, [animationEffects, onAnimationComplete]);

  useEffect(() => {
    elements.forEach(element => {
        if (element.type === 'IMAGE' && !imageCache[element.dataUrl]) {
            const img = new Image();
            img.src = element.dataUrl;
            img.onload = () => {
                setImageCache(prevCache => ({
                    ...prevCache,
                    [element.dataUrl]: img,
                }));
            };
        }
    });
  }, [elements, imageCache]);

  useEffect(() => {
    if (editingElement && textAreaRef.current) {
        textAreaRef.current.focus();
        textAreaRef.current.value = editingElement.text;
    }
  }, [editingElement]);

  const getCanvasPoint = useCallback((clientX: number, clientY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    return {
      x: (clientX * dpr - rect.left * dpr - viewTransform.x) / viewTransform.scale,
      y: (clientY * dpr - rect.top * dpr - viewTransform.y) / viewTransform.scale,
    };
  }, [viewTransform]);
  
  const getHandleAtPoint = useCallback((point: Point, element: CanvasElement): ResizeHandle | null => {
      const handles = getResizeHandles(element, viewTransform.scale);
      for (const [handle, rect] of Object.entries(handles)) {
          if (point.x >= rect.x && point.x <= rect.x + rect.width &&
              point.y >= rect.y && point.y <= rect.y + rect.height) {
              return handle as ResizeHandle;
          }
      }
      return null;
  }, [viewTransform.scale]);

  const getElementAtPoint = useCallback((point: Point): CanvasElement | null => {
    for (let i = elements.length - 1; i >= 0; i--) {
        const element = elements[i];
        if (selectedElementId === element.id && currentUserCanEdit) {
            const handle = getHandleAtPoint(point, element);
            if (handle) return element;
        }

        switch (element.type) {
            case 'NOTE': case 'RECTANGLE': case 'IMAGE': case 'TEXT':
                if (point.x >= element.position.x && point.x <= element.position.x + element.width &&
                    point.y >= element.position.y && point.y <= element.position.y + element.height) {
                    return element;
                }
                break;
            case 'DRAW':
                const bounds = getElementBounds(element);
                if (point.x >= bounds.x && point.x <= bounds.x + bounds.width &&
                    point.y >= bounds.y && point.y <= bounds.y + bounds.height) {
                    // More precise check needed for complex shapes, but this is fine for now
                    return element;
                }
                break;
        }
    }
    return null;
  }, [elements, selectedElementId, getHandleAtPoint, currentUserCanEdit]);

  const drawElements = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    context.save();
    context.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background and stars first
    context.fillStyle = CANVAS_BACKGROUND;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.translate(viewTransform.x, viewTransform.y);
    context.scale(viewTransform.scale, viewTransform.scale);

    drawCartoonBackground(context, backgroundObjects);

    elements.forEach(element => {
        if (element.id === editingElement?.id) return;
        switch (element.type) {
            case 'DRAW': drawPath(context, element); break;
            case 'NOTE': drawStickyNote(context, element); break;
            case 'RECTANGLE': drawRectangle(context, element); break;
            case 'IMAGE': drawImageElement(context, element); break;
            case 'TEXT': drawTextElement(context, element); break;
        }
    });
    
    if (selectedElementId) {
        const selectedElement = elements.find(el => el.id === selectedElementId);
        if (selectedElement && selectedElement.id !== editingElement?.id) {
            drawSelectionBox(context, selectedElement, time);
        }
    }

    userPresences.forEach(p => {
        if (p.cursor) {
            drawUserCursor(context, p);
        }
    });

    particles.forEach(p => {
        context.save();
        context.globalAlpha = p.life / 50;
        context.fillStyle = p.color;
        context.beginPath();
        context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        context.fill();
        context.restore();
    });

    context.restore();
  }, [elements, viewTransform, selectedElementId, imageCache, editingElement, backgroundObjects, particles, userPresences]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const animate = (time: number) => {
        if (particles.length > 0) {
            setParticles(prevParticles => {
                const updated = prevParticles.map(p => ({
                    ...p,
                    x: p.x + p.vx,
                    y: p.y + p.vy,
                    life: p.life - 1,
                }));
                return updated.filter(p => p.life > 0);
            });
        }
        drawElements(time);
        animationFrameId.current = requestAnimationFrame(animate);
    };

    animationFrameId.current = requestAnimationFrame(animate);

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      drawElements(performance.now());
    };
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    return () => {
        window.removeEventListener('resize', resizeCanvas);
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
    };
  }, [drawElements, particles.length]);

  const wrapText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
    const words = text.split(' ');
    let line = '';
    for(let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        ctx.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else { line = testLine; }
    }
    ctx.fillText(line, x, y);
  };

  const drawPath = (ctx: CanvasRenderingContext2D, path: DrawPath) => {
    ctx.beginPath();
    ctx.strokeStyle = path.color;
    ctx.lineWidth = path.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (path.points.length > 0) {
        ctx.moveTo(path.points[0].x, path.points[0].y);
        path.points.forEach(p => ctx.lineTo(p.x, p.y));
    }
    ctx.stroke();
  };

  const drawStickyNote = (ctx: CanvasRenderingContext2D, note: StickyNote) => {
    ctx.fillStyle = note.color;
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillRect(note.position.x, note.position.y, note.width, note.height);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#1f2937';
    ctx.font = '14px Nunito, sans-serif';
    wrapText(ctx, note.text, note.position.x + 10, note.position.y + 20, note.width - 20, 18);
  };

  const drawRectangle = (ctx: CanvasRenderingContext2D, rect: RectangleElement) => {
    ctx.strokeStyle = rect.color;
    ctx.lineWidth = rect.strokeWidth;
    ctx.strokeRect(rect.position.x, rect.position.y, rect.width, rect.height);
  };

  const drawImageElement = (ctx: CanvasRenderingContext2D, element: ImageElement) => {
    const img = imageCache[element.dataUrl];
    if (img) {
        ctx.drawImage(img, element.position.x, element.position.y, element.width, element.height);
    } else {
        ctx.save();
        ctx.strokeStyle = '#a1a1aa';
        ctx.lineWidth = 2;
        ctx.strokeRect(element.position.x, element.position.y, element.width, element.height);
        ctx.fillStyle = '#71717a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '14px Nunito, sans-serif';
        ctx.fillText('Loading image...', element.position.x + element.width / 2, element.position.y + element.height / 2);
        ctx.restore();
    }
  };

  const drawTextElement = (ctx: CanvasRenderingContext2D, textEl: TextElement) => {
    ctx.fillStyle = textEl.color;
    ctx.font = `${textEl.fontSize}px Nunito, sans-serif`;
    ctx.textBaseline = 'top';
    wrapText(ctx, textEl.text, textEl.position.x + 2, textEl.position.y + 2, textEl.width - 4, textEl.fontSize * 1.2);
  };
  
  const drawSelectionBox = (ctx: CanvasRenderingContext2D, element: CanvasElement, time: number) => {
    ctx.save();
    
    const glow = (Math.sin(time / 250) + 1) / 2; // 0 to 1 oscillation
    ctx.shadowColor = '#FBBF24';
    ctx.shadowBlur = 10 + glow * 15;
    
    ctx.strokeStyle = '#FBBF24'; // Yellow, to match glow
    ctx.lineWidth = 2 / viewTransform.scale;
    ctx.setLineDash([6 / viewTransform.scale, 3 / viewTransform.scale]);
    const padding = 5 / viewTransform.scale;

    const bounds = getElementBounds(element);
    ctx.strokeRect(bounds.x - padding, bounds.y - padding, bounds.width + padding*2, bounds.height + padding*2);

    ctx.restore(); // Restore to remove shadow for handles
    
    if (currentUserCanEdit) {
      ctx.setLineDash([]);
      ctx.fillStyle = '#FBBF24';
      const handles = getResizeHandles(element, viewTransform.scale);
      Object.values(handles).forEach(handle => {
          ctx.fillRect(handle.x, handle.y, handle.width, handle.height);
      });
    }
  };

  const drawCartoonBackground = (ctx: CanvasRenderingContext2D, bg: {stars: {x:number, y:number, r:number}[], celestials: CelestialObject[]}) => {
    ctx.save();
    
    // Draw distant celestial objects (planets, nebulas)
    bg.celestials.forEach(obj => {
        const gradient = ctx.createRadialGradient(obj.x, obj.y, obj.radius * 0.1, obj.x, obj.y, obj.radius);
        gradient.addColorStop(0, obj.color1);
        gradient.addColorStop(1, obj.color2);
        
        ctx.beginPath();
        if (obj.type === 'nebula') {
            ctx.globalAlpha = 0.4;
            ctx.fillStyle = gradient;
            ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
            ctx.fill();
        } else { // planet
            ctx.globalAlpha = 0.8;
            ctx.fillStyle = gradient;
            ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
            ctx.fill();
            if (obj.rings) {
                ctx.strokeStyle = obj.color1;
                ctx.lineWidth = obj.radius * 0.1;
                ctx.beginPath();
                ctx.save();
                ctx.translate(obj.x, obj.y);
                ctx.rotate(obj.angle || 0);
                ctx.scale(1, 0.4);
                ctx.arc(0, 0, obj.radius * 1.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        }
    });

    // Draw stars
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    bg.stars.forEach(star => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
};


  const drawUserCursor = (ctx: CanvasRenderingContext2D, presence: UserPresence) => {
    if (!presence.cursor) return;
    ctx.save();
    ctx.translate(presence.cursor.x, presence.cursor.y);
    
    ctx.scale(1.5, 1.5);
    ctx.rotate(20 * Math.PI / 180);
    ctx.translate(0, -1);
    
    // Cartoon glove icon
    ctx.beginPath();
    ctx.moveTo(10.2, 20.4);
    ctx.lineTo(10.2, 20.4);
    ctx.bezierCurveTo(9.4, 20.4, 8.6, 20.1, 8, 19.5);
    ctx.lineTo(2.5, 14);
    ctx.bezierCurveTo(1.3, 12.8, 1.3, 10.8, 2.5, 9.6);
    ctx.bezierCurveTo(3.7, 8.4, 5.7, 8.4, 6.9, 9.6);
    ctx.lineTo(10.2, 12.9);
    ctx.lineTo(16.5, 3.9);
    ctx.bezierCurveTo(17.4, 2.6, 19.2, 2.3, 20.5, 3.2);
    ctx.bezierCurveTo(21.8, 4.1, 22.1, 5.9, 21.2, 7.2);
    ctx.lineTo(12.4, 19.5);
    ctx.bezierCurveTo(11.8, 20.1, 11, 20.4, 10.2, 20.4);
    ctx.closePath();

    ctx.fillStyle = presence.color;
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.5 / viewTransform.scale;
    ctx.stroke();

    // Reset transform before drawing text
    ctx.restore();
    ctx.save();
    ctx.translate(presence.cursor.x, presence.cursor.y);

    // Draw user name
    ctx.fillStyle = presence.color;
    ctx.font = `bold ${14 / viewTransform.scale}px Nunito, sans-serif`;
    ctx.shadowColor = "black";
    ctx.shadowBlur = 4 / viewTransform.scale;
    ctx.fillText(presence.name, 25, 25);

    ctx.restore();
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (editingElement) return;
    const screenPoint = { x: e.clientX, y: e.clientY };
    let worldPoint = getCanvasPoint(e.clientX, e.clientY);

    if (e.buttons === 4 || e.metaKey || e.ctrlKey) {
        setAction('panning');
        actionStartRef.current = { screenPoint, worldPoint };
        return;
    }
    
    if (!currentUserCanEdit) {
      const element = getElementAtPoint(worldPoint);
      onSelectElement(element?.id || null);
      return;
    }

    if (isSnapToGridEnabled && (tool === Tool.RECTANGLE || tool === Tool.STICKY_NOTE)) {
        worldPoint = { x: snapToGrid(worldPoint.x), y: snapToGrid(worldPoint.y) };
    }

    if (tool === Tool.SELECTION) {
        const selectedElement = elements.find(el => el.id === selectedElementId);
        if (selectedElement) {
            const handle = getHandleAtPoint(worldPoint, selectedElement);
            if (handle) {
                saveHistory();
                setAction('resizing');
                actionStartRef.current = { 
                    screenPoint, 
                    worldPoint, 
                    elementInitialState: JSON.parse(JSON.stringify(selectedElement)),
                    resizeHandle: handle 
                };
                return;
            }
        }
    }

    switch (tool) {
        case Tool.SELECTION:
            const element = getElementAtPoint(worldPoint);
            onSelectElement(element?.id || null);
            if (element) {
                saveHistory();
                setAction('moving');
                actionStartRef.current = { screenPoint, worldPoint, elementInitialState: JSON.parse(JSON.stringify(element)) };
            }
            break;
        case Tool.PENCIL: case Tool.ERASER:
            saveHistory();
            setAction('drawing');
            const newPath: DrawPath = { id: `path-${Date.now()}`, type: 'DRAW', points: [worldPoint], color: tool === Tool.ERASER ? CANVAS_BACKGROUND : color, strokeWidth: tool === Tool.ERASER ? strokeWidth * 2 : strokeWidth };
            setElements(prev => [...prev, newPath]);
            break;
        case Tool.RECTANGLE:
            saveHistory();
            setAction('drawing');
            const newRect: RectangleElement = { id: `rect-${Date.now()}`, type: 'RECTANGLE', position: worldPoint, width: 0, height: 0, color, strokeWidth };
            setElements(prev => [...prev, newRect]);
            break;
        case Tool.TEXT: {
            saveHistory();
            const newText: TextElement = {
                id: `text-${Date.now()}`,
                type: 'TEXT',
                position: worldPoint,
                width: 200,
                height: 40,
                text: 'Type here...',
                fontSize: strokeWidth,
                color: color,
            };
            setElements(prev => [...prev, newText]);
            broadcast.add(newText);
            setTool(Tool.SELECTION);
            onSelectElement(newText.id);
            break;
        }
        case Tool.STICKY_NOTE: {
            saveHistory();
            const newNote: StickyNote = { id: `note-${Date.now()}`, type: 'NOTE', position: {x: worldPoint.x - 100, y: worldPoint.y - 50}, width: 200, height: 100, color: '#FDE047', text: 'New Note' };
            setElements(prev => [...prev, newNote]);
            broadcast.add(newNote);
            setTool(Tool.SELECTION);
            break;
        }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let worldPoint = getCanvasPoint(e.clientX, e.clientY);
    trackCursor(worldPoint);
    
    if (action === 'none') {
        let newCursor = '';
        if (currentUserCanEdit) {
            switch (tool) {
                case Tool.SELECTION:
                    const selectedElement = elements.find(el => el.id === selectedElementId);
                    if (selectedElement) {
                        const handle = getHandleAtPoint(worldPoint, selectedElement);
                        newCursor = handle ? getCursorForHandle(handle) : (getElementAtPoint(worldPoint)?.id === selectedElementId ? 'move' : 'default');
                    } else {
                        newCursor = getElementAtPoint(worldPoint) ? 'pointer' : 'default';
                    }
                    break;
                case Tool.PENCIL: case Tool.ERASER: case Tool.RECTANGLE: case Tool.TEXT: newCursor = 'crosshair'; break;
                case Tool.STICKY_NOTE: newCursor = 'pointer'; break;
                default: newCursor = 'default';
            }
        } else {
             newCursor = getElementAtPoint(worldPoint) ? 'pointer' : 'default';
        }
        canvas.style.cursor = newCursor;
    }
    
    switch (action) {
        case 'panning':
            setViewTransform(prev => ({ ...prev, x: prev.x + e.movementX * (window.devicePixelRatio || 1), y: prev.y + e.movementY * (window.devicePixelRatio || 1) }));
            break;
        case 'moving':
            if (!actionStartRef.current?.elementInitialState || !currentUserCanEdit) return;
            const { worldPoint: startPoint, elementInitialState: initialEl } = actionStartRef.current;
            const dx = worldPoint.x - startPoint.x;
            const dy = worldPoint.y - startPoint.y;
            setElements(prev => prev.map(el => {
                if (el.id !== initialEl.id) return el;
                if (isSnapToGridEnabled) {
                    if (el.type === 'NOTE' || el.type === 'RECTANGLE' || el.type === 'IMAGE' || el.type === 'TEXT') {
                         const initialPos = (initialEl as typeof el).position;
                        return { ...el, position: { x: snapToGrid(initialPos.x + dx), y: snapToGrid(initialPos.y + dy) } };
                    }
                    if (el.type === 'DRAW' && initialEl.type === 'DRAW') {
                        const initialBounds = getElementBounds(initialEl);
                        const newTopLeft = { x: snapToGrid(initialBounds.x + dx), y: snapToGrid(initialBounds.y + dy) };
                        const snappedDx = newTopLeft.x - initialBounds.x;
                        const snappedDy = newTopLeft.y - initialBounds.y;
                        return { ...el, points: initialEl.points.map(p => ({ x: p.x + snappedDx, y: p.y + snappedDy })) };
                    }
                } else {
                    if (el.type === 'DRAW') {
                        return { ...el, points: (initialEl as DrawPath).points.map(p => ({ x: p.x + dx, y: p.y + dy })) };
                    }
                    if (el.type === 'NOTE' || el.type === 'RECTANGLE' || el.type === 'IMAGE' || el.type === 'TEXT') {
                        return { ...el, position: { x: (initialEl as typeof el).position.x + dx, y: (initialEl as typeof el).position.y + dy } };
                    }
                }
                return el;
            }));
            break;
        case 'drawing':
             if (!currentUserCanEdit) return;
            if (isSnapToGridEnabled && elements[elements.length - 1]?.type === 'RECTANGLE') {
                worldPoint = { x: snapToGrid(worldPoint.x), y: snapToGrid(worldPoint.y) };
            }
            setElements(prev => {
                const elementsCopy = [...prev];
                const lastElement = elementsCopy[elementsCopy.length - 1];
                if (!lastElement) return prev;
                if (lastElement.type === 'DRAW') {
                    lastElement.points.push(worldPoint);
                } else if (lastElement.type === 'RECTANGLE') {
                    lastElement.width = worldPoint.x - lastElement.position.x;
                    lastElement.height = worldPoint.y - lastElement.position.y;
                }
                return elementsCopy;
            });
            break;
        case 'resizing':
            if (!actionStartRef.current?.elementInitialState || !actionStartRef.current.resizeHandle || !currentUserCanEdit) return;
            const { worldPoint: resizeStartPoint, elementInitialState: initialResizeEl, resizeHandle } = actionStartRef.current;
            
            let resizeDx = worldPoint.x - resizeStartPoint.x;
            let resizeDy = worldPoint.y - resizeStartPoint.y;

            setElements(prev => prev.map(el => {
                if (el.id !== initialResizeEl.id) return el;
                
                const newEl = JSON.parse(JSON.stringify(el));
                const initialBounds = getElementBounds(initialResizeEl);
                
                if (newEl.type === 'DRAW') {
                    const newWidth = initialBounds.width + (resizeHandle.includes('right') ? resizeDx : -resizeDx);
                    const newHeight = initialBounds.height + (resizeHandle.includes('bottom') ? resizeDy : -resizeDy);
                    const scaleX = initialBounds.width === 0 ? 1 : newWidth / initialBounds.width;
                    const scaleY = initialBounds.height === 0 ? 1 : newHeight / initialBounds.height;
                    const scale = Math.max(scaleX, scaleY);
                    
                    const centerX = initialBounds.x + initialBounds.width / 2;
                    const centerY = initialBounds.y + initialBounds.height / 2;

                    newEl.points = (initialResizeEl as DrawPath).points.map(p => ({
                        x: centerX + (p.x - centerX) * scale,
                        y: centerY + (p.y - centerY) * scale,
                    }));
                    return newEl;
                }
                
                let { x, y, width, height } = initialBounds;

                if (isSnapToGridEnabled) {
                    const snappedWorldPoint = { x: snapToGrid(worldPoint.x), y: snapToGrid(worldPoint.y) };
                    resizeDx = snappedWorldPoint.x - snapToGrid(resizeStartPoint.x);
                    resizeDy = snappedWorldPoint.y - snapToGrid(resizeStartPoint.y);
                }
                
                if (resizeHandle.includes('right')) width += resizeDx;
                if (resizeHandle.includes('left')) { x += resizeDx; width -= resizeDx; }
                if (resizeHandle.includes('bottom')) height += resizeDy;
                if (resizeHandle.includes('top')) { y += resizeDy; height -= resizeDy; }
                
                newEl.position = { x, y };
                newEl.width = width;
                newEl.height = height;

                if (isSnapToGridEnabled) {
                    newEl.position.x = snapToGrid(newEl.position.x);
                    newEl.position.y = snapToGrid(newEl.position.y);
                    newEl.width = snapToGrid(newEl.width);
                    newEl.height = snapToGrid(newEl.height);
                }
                
                return newEl;
            }));
            break;
    }
  };

  const handleMouseUp = () => {
    if (action === 'drawing' || action === 'moving' || action === 'resizing') {
         if (!currentUserCanEdit) {
            setAction('none');
            actionStartRef.current = null;
            return;
        }
        const lastElement = elements[elements.length - 1];
        let finalElement: CanvasElement | undefined = elements.find(el => el.id === selectedElementId);
        
        if (action === 'drawing') {
            finalElement = lastElement;
        }

        if (finalElement) {
             if (finalElement.type === 'RECTANGLE' || finalElement.type === 'TEXT' || finalElement.type === 'IMAGE' || finalElement.type === 'NOTE') {
                const elementCopy = { ...finalElement };
                if (elementCopy.width < 0) {
                    elementCopy.position.x += elementCopy.width;
                    elementCopy.width *= -1;
                }
                if (elementCopy.height < 0) {
                    elementCopy.position.y += elementCopy.height;
                    elementCopy.height *= -1;
                }
                 // Check if it's the same before updating
                if (JSON.stringify(elementCopy) !== JSON.stringify(finalElement)) {
                    setElements(prev => prev.map(el => el.id === elementCopy.id ? elementCopy : el));
                    finalElement = elementCopy;
                }
            }

            if(action === 'drawing') {
                broadcast.add(finalElement);
            } else {
                broadcast.update(finalElement);
            }
        }
    }
    setAction('none');
    actionStartRef.current = null;
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!currentUserCanEdit || tool !== Tool.SELECTION) return;
    const worldPoint = getCanvasPoint(e.clientX, e.clientY);
    const element = getElementAtPoint(worldPoint);
    if (element && element.type === 'TEXT') {
        onSelectElement(element.id);
        setEditingElement(element);
    }
  };

  const handleTextareaBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    if (!editingElement) return;
    const newText = e.target.value;
    saveHistory();
    const updatedElement = { ...editingElement, text: newText };
    setElements(prev => prev.map(el => 
        el.id === editingElement.id ? updatedElement : el
    ));
    broadcast.update(updatedElement);
    setEditingElement(null);
  };
  
  const handleWheel = (e: React.WheelEvent) => {
    if (editingElement) return;
    e.preventDefault();
    const dpr = window.devicePixelRatio || 1;
    const scaleAmount = -e.deltaY * 0.001;
    
    setViewTransform(prevTransform => {
        const newScale = Math.min(Math.max(0.1, prevTransform.scale * (1 + scaleAmount)), 5);
        const mouseX = e.clientX * dpr;
        const mouseY = e.clientY * dpr;
        
        const worldX = (mouseX - prevTransform.x) / prevTransform.scale;
        const worldY = (mouseY - prevTransform.y) / prevTransform.scale;

        const newX = mouseX - worldX * newScale;
        const newY = mouseY - worldY * newScale;

        return { x: newX, y: newY, scale: newScale };
    });
  };

  const calculateTextareaStyle = (element: TextElement): React.CSSProperties => {
    const canvas = canvasRef.current;
    if (!canvas) return {};
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    const screenX = (element.position.x * viewTransform.scale + viewTransform.x) / dpr;
    const screenY = (element.position.y * viewTransform.scale + viewTransform.y) / dpr;

    return {
        position: 'fixed',
        left: `${rect.left + screenX}px`,
        top: `${rect.top + screenY}px`,
        width: `${element.width * viewTransform.scale / dpr}px`,
        height: `${element.height * viewTransform.scale / dpr}px`,
        fontSize: `${element.fontSize * viewTransform.scale / dpr}px`,
        lineHeight: 1.2,
        fontFamily: 'Nunito, sans-serif',
        color: '#0D1B2A',
        backgroundColor: 'white',
        border: `1px solid #38bdf8`,
        outline: 'none',
        padding: '2px',
        resize: 'none',
        overflow: 'hidden',
        whiteSpace: 'pre-wrap',
        zIndex: 100,
    };
  };
  
  return (
    <>
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        className="absolute top-0 left-0 w-full h-full"
      />
      {editingElement && (
        <textarea
            ref={textAreaRef}
            onBlur={handleTextareaBlur}
            style={calculateTextareaStyle(editingElement)}
        />
      )}
    </>
  );
};

export default Whiteboard;