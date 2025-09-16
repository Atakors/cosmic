export enum Tool {
  SELECTION = 'SELECTION',
  PENCIL = 'PENCIL',
  TEXT = 'TEXT',
  ERASER = 'ERASER',
  RECTANGLE = 'RECTANGLE',
  STICKY_NOTE = 'STICKY_NOTE',
}

export interface Point {
  x: number;
  y: number;
}

export interface UserProfile {
  id: string;
  name: string;
  color: string;
}

export interface DrawPath {
  type: 'DRAW';
  id: string;
  points: Point[];
  color: string;
  strokeWidth: number;
}

export interface StickyNote {
    type: 'NOTE';
    id: string;
    text: string;
    position: Point;
    color: string;
    width: number;
    height: number;
}

export interface RectangleElement {
    type: 'RECTANGLE';
    id:string;
    position: Point;
    width: number;
    height: number;
    color: string;
    strokeWidth: number;
}

export interface ImageElement {
    type: 'IMAGE';
    id: string;
    position: Point;
    width: number;
    height: number;
    dataUrl: string;
}

export interface TextElement {
    type: 'TEXT';
    id: string;
    position: Point;
    width: number;
    height: number;
    text: string;
    fontSize: number;
    color: string;
}

export type CanvasElement = DrawPath | StickyNote | RectangleElement | ImageElement | TextElement;

export type AnimationEffect = { 
    type: 'starPuff'; 
    id: string; 
    bounds: { x: number; y: number; width: number; height: number; } 
};

export interface UserPresence {
  id: string;
  cursor: Point | null;
  color: string;
  name: string;
  canEdit: boolean;
}

export type Permissions = Record<string, { canEdit: boolean }>;

// Function to calculate bounding box for a path
export const getPathBounds = (points: Point[]) => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  if (points.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0};
  points.forEach(p => {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
  });
  return { minX, minY, maxX, maxY };
};

export const getElementBounds = (element: CanvasElement) => {
    if (element.type === 'DRAW') {
        const { minX, minY, maxX, maxY } = getPathBounds(element.points);
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    }
    return { x: element.position.x, y: element.position.y, width: element.width, height: element.height };
};