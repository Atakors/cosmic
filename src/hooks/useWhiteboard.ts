import { useState, useCallback, useEffect, useRef } from 'react';
import { RealtimeChannel, RealtimePresenceState } from '@supabase/supabase-js';
import { Tool, CanvasElement, ImageElement, AnimationEffect, getElementBounds, Point, UserPresence, UserProfile, Permissions } from '../types';
import { supabase } from '../supabase';

type BroadcastEvent = 
    | { type: 'element-add', payload: { element: CanvasElement } }
    | { type: 'element-update', payload: { element: CanvasElement } }
    | { type: 'element-remove', payload: { elementId: string } }
    | { type: 'elements-clear' }
    | { type: 'state-request', payload: { fromId: string } }
    | { type: 'state-response', payload: { elements: CanvasElement[], permissions: Permissions, toId: string } }
    | { type: 'permissions-update', payload: { permissions: Permissions } };

export const useWhiteboard = (roomId: string | null, userProfile: UserProfile | null) => {
    const [elements, setElements] = useState<CanvasElement[]>([]);
    const [tool, setTool] = useState<Tool>(Tool.SELECTION);
    const [color, setColor] = useState<string>('#FFFFFF');
    const [strokeWidth, setStrokeWidth] = useState<number>(16);
    const [isSnapToGridEnabled, setIsSnapToGridEnabled] = useState<boolean>(true);
    const [viewTransform, setViewTransform] = useState({ x: 0, y: 0, scale: 1 });
    const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
    const [animationEffects, setAnimationEffects] = useState<AnimationEffect[]>([]);
    
    const [undoStack, setUndoStack] = useState<CanvasElement[][]>([]);
    const [redoStack, setRedoStack] = useState<CanvasElement[][]>([]);

    const [userPresences, setUserPresences] = useState<UserPresence[]>([]);
    const [isHost, setIsHost] = useState(false);
    const [permissions, setPermissions] = useState<Permissions>({});
    const channelRef = useRef<RealtimeChannel | null>(null);
    
    const elementsRef = useRef(elements);
    useEffect(() => {
        elementsRef.current = elements;
    }, [elements]);

    const broadcast = useCallback((event: BroadcastEvent) => {
        if (channelRef.current && userProfile) {
            channelRef.current.send({
                type: 'broadcast',
                event: 'whiteboard-update',
                payload: { ...event, senderId: userProfile.id },
            });
        }
    }, [userProfile]);
    
    useEffect(() => {
        if (!roomId || !userProfile) return;
    
        const channel = supabase.channel(roomId, {
            config: {
                presence: {
                    key: userProfile.id,
                },
            },
        });
        channelRef.current = channel;
        
        // Fix: Changed presenceState type to RealtimePresenceState<any> to correctly access tracked properties like `online_at`.
        const amIHost = (presenceState: RealtimePresenceState<any>) => {
            const users = Object.keys(presenceState).map(key => ({
                id: key,
                joinTime: presenceState[key][0].online_at
            })).sort((a, b) => new Date(a.joinTime).getTime() - new Date(b.joinTime).getTime());
            return users.length > 0 && users[0].id === userProfile.id;
        };

        channel.on('presence', { event: 'sync' }, () => {
            const presenceState = channel.presenceState<any>();
            setIsHost(amIHost(presenceState));

            const presences = Object.keys(presenceState).map(key => {
                const state = presenceState[key][0];
                return {
                    id: key,
                    cursor: state?.cursor,
                    name: state?.name || 'Astronaut...',
                    color: state?.color || '#FFFFFF',
                    canEdit: permissions[key]?.canEdit ?? (key === userProfile.id),
                };
            });
            setUserPresences(presences);
        });
    
        channel.on('broadcast', { event: 'whiteboard-update' }, ({ payload }) => {
            if (payload.senderId === userProfile.id) return;

            switch (payload.type) {
                case 'element-add':
                    setElements(prev => [...prev, payload.payload.element]);
                    break;
                case 'element-update':
                    setElements(prev => prev.map(el => el.id === payload.payload.element.id ? payload.payload.element : el));
                    break;
                case 'element-remove':
                    setElements(prev => prev.filter(el => el.id !== payload.payload.elementId));
                    break;
                case 'elements-clear':
                    setElements([]);
                    break;
                case 'state-request':
                    if (isHost) {
                         broadcast({ 
                           type: 'state-response', 
                           payload: { elements: elementsRef.current, permissions, toId: payload.payload.fromId } 
                         });
                    }
                    break;
                case 'state-response':
                     if (payload.payload.toId === userProfile.id) {
                        setElements(payload.payload.elements);
                        setPermissions(payload.payload.permissions);
                    }
                    break;
                case 'permissions-update':
                    setPermissions(payload.payload.permissions);
                    break;
            }
        });

        channel.subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                await channel.track({ 
                    name: userProfile.name,
                    color: userProfile.color,
                    online_at: new Date().toISOString() 
                });
                broadcast({ type: 'state-request', payload: { fromId: userProfile.id } });
            }
        });
    
        return () => {
            if (channel) {
                supabase.removeChannel(channel);
                channelRef.current = null;
            }
        };
    }, [roomId, userProfile, broadcast, isHost, permissions]);

    const saveHistory = useCallback(() => {
        setUndoStack(prev => [...prev.slice(-99), elementsRef.current]); 
        setRedoStack([]);
    }, []);

    const handleUndo = useCallback(() => {
        if (undoStack.length === 0) return;
        const lastState = undoStack[undoStack.length - 1];
        setRedoStack(prev => [elementsRef.current, ...prev]);
        setUndoStack(prev => prev.slice(0, -1));
        setElements(lastState);
        // Do not broadcast local undo
        setSelectedElementId(null);
    }, [undoStack]);

    const handleRedo = useCallback(() => {
        if (redoStack.length === 0) return;
        const nextState = redoStack[0];
        setUndoStack(prev => [...prev, elementsRef.current]);
        setRedoStack(prev => prev.slice(1));
        setElements(nextState);
        // Do not broadcast local redo
        setSelectedElementId(null);
    }, [redoStack]);
    
    const handleSelectAndBringToFront = useCallback((id: string | null) => {
        setSelectedElementId(id);
        const currentUserCanEdit = permissions[userProfile!.id]?.canEdit ?? isHost;
        if (id && currentUserCanEdit) {
            saveHistory();
            const element = elementsRef.current.find(el => el.id === id);
            if (!element) return;
            const updatedElements = [...elementsRef.current.filter(el => el.id !== id), element];
            setElements(updatedElements);
            broadcast({ type: 'element-update', payload: { element } });
        }
    }, [saveHistory, broadcast, permissions, userProfile, isHost]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
            
            const currentUserCanEdit = permissions[userProfile!.id]?.canEdit ?? isHost;
            if (!currentUserCanEdit) return;

            if (e.metaKey || e.ctrlKey) {
                if (e.key === 'z') { e.preventDefault(); e.shiftKey ? handleRedo() : handleUndo(); return; }
                if (e.key === 'y') { e.preventDefault(); handleRedo(); return; }
            }

            if ((e.key === 'Backspace' || e.key === 'Delete') && selectedElementId) {
                saveHistory();
                const deletedElement = elementsRef.current.find(el => el.id === selectedElementId);
                if (deletedElement) {
                    setAnimationEffects(prev => [...prev, { type: 'starPuff', id: `anim-${Date.now()}`, bounds: getElementBounds(deletedElement) }]);
                }
                setElements(prev => prev.filter(el => el.id !== selectedElementId));
                broadcast({ type: 'element-remove', payload: { elementId: selectedElementId } });
                setSelectedElementId(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedElementId, saveHistory, handleUndo, handleRedo, broadcast, permissions, userProfile, isHost]);

    const clearCanvas = useCallback(() => {
        if (elementsRef.current.length > 0) saveHistory();
        setElements([]);
        broadcast({ type: 'elements-clear' });
        setSelectedElementId(null);
    }, [saveHistory, broadcast]);

    const handleImportMedia = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = () => {
            const dataUrl = reader.result as string;
            const img = new Image();
            img.src = dataUrl;
            img.onload = () => {
                const MAX_DIMENSION = 400;
                let { width, height } = img;
                if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
                    if (width > height) { height = (MAX_DIMENSION / width) * height; width = MAX_DIMENSION; } 
                    else { width = (MAX_DIMENSION / height) * width; height = MAX_DIMENSION; }
                }
                const newImage: ImageElement = { id: `image-${Date.now()}`, type: 'IMAGE', position: { x: 100, y: 100 }, width, height, dataUrl };
                saveHistory();
                setElements(prev => [...prev, newImage]);
                broadcast({ type: 'element-add', payload: { element: newImage } });
            };
        };
    }, [saveHistory, broadcast]);

    const handleZoom = useCallback((direction: 'in' | 'out' | 'reset') => {
        const canvas = document.querySelector('canvas');
        if (!canvas) return;
        const { width, height } = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const centerX = width / 2 * dpr;
        const centerY = height / 2 * dpr;
        setViewTransform(prevTransform => {
            if (direction === 'reset') return { x: 0, y: 0, scale: 1 };
            const zoomFactor = 1.2;
            const newScale = direction === 'in' ? Math.min(5, prevTransform.scale * zoomFactor) : Math.max(0.1, prevTransform.scale / zoomFactor);
            if (newScale === prevTransform.scale) return prevTransform;
            const worldX = (centerX - prevTransform.x) / prevTransform.scale;
            const worldY = (centerY - prevTransform.y) / prevTransform.scale;
            const newX = centerX - worldX * newScale;
            const newY = centerY - worldY * newScale;
            return { x: newX, y: newY, scale: newScale };
        });
    }, []);

    const onAnimationComplete = useCallback((id: string) => {
        setAnimationEffects(prev => prev.filter(eff => eff.id !== id));
    }, []);
    
    const onShare = useCallback(() => {
        navigator.clipboard.writeText(window.location.href);
        alert("Mission link copied to clipboard!");
    }, []);

    const lastTrackTime = useRef(0);
    const trackCursor = useCallback((position: Point) => {
        const now = Date.now();
        if (now - lastTrackTime.current > 50) { // Throttle to 20fps
            if (channelRef.current && userProfile) {
                channelRef.current.track({
                    cursor: position,
                    name: userProfile.name,
                    color: userProfile.color,
                });
            }
            lastTrackTime.current = now;
        }
    }, [userProfile]);
    
    const broadcastFns = {
        add: (element: CanvasElement) => broadcast({ type: 'element-add', payload: { element } }),
        update: (element: CanvasElement) => broadcast({ type: 'element-update', payload: { element } }),
        remove: (elementId: string) => broadcast({ type: 'element-remove', payload: { elementId } }),
        clear: clearCanvas
    };
    
    const updatePermissions = useCallback((userId: string, canEdit: boolean) => {
        if (!isHost) return;
        const newPermissions = { ...permissions, [userId]: { canEdit } };
        setPermissions(newPermissions);
        broadcast({ type: 'permissions-update', payload: { permissions: newPermissions } });
    }, [isHost, permissions, broadcast]);

    const currentUserCanEdit = permissions[userProfile!.id]?.canEdit ?? isHost;

    return {
        elements,
        setElements,
        broadcast: broadcastFns,
        tool,
        setTool,
        color,
        setColor,
        strokeWidth,
        setStrokeWidth,
        isSnapToGridEnabled,
        setIsSnapToGridEnabled,
        viewTransform,
        setViewTransform,
        selectedElementId,
        setSelectedElementId: handleSelectAndBringToFront,
        animationEffects,
        onAnimationComplete,
        undoStack,
        redoStack,
        handleUndo,
        handleRedo,
        handleImportMedia,
        handleZoom,
        saveHistory,
        userPresences,
        onShare,
        trackCursor,
        isHost,
        currentUserCanEdit,
        permissions,
        updatePermissions,
    };
};