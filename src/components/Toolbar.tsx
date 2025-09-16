import React, { useRef } from 'react';
import { Tool } from '../types';

interface ToolbarProps {
  tool: Tool;
  setTool: (tool: Tool) => void;
  color: string;
  setColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  clearCanvas: () => void;
  onImportMedia: (file: File) => void;
  isSnapToGridEnabled: boolean;
  setIsSnapToGridEnabled: (enabled: boolean) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  zoomScale: number;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onShare: () => void;
  currentUserCanEdit: boolean;
  isHost: boolean;
  onOpenPermissions: () => void;
}

const colors = ['#FFFFFF', '#F87171', '#60A5FA', '#4ADE80', '#FB923C', '#C4B5FD'];

const Toolbar: React.FC<ToolbarProps> = ({
  tool,
  setTool,
  color,
  setColor,
  strokeWidth,
  setStrokeWidth,
  clearCanvas,
  onImportMedia,
  isSnapToGridEnabled,
  setIsSnapToGridEnabled,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  zoomScale,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onShare,
  currentUserCanEdit,
  isHost,
  onOpenPermissions,
}) => {
  const showStyleControls = tool === Tool.PENCIL || tool === Tool.RECTANGLE || tool === Tool.TEXT;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportMedia(file);
    }
    if (e.target) {
        e.target.value = '';
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex items-center gap-4 p-2 bg-blue-300/95 backdrop-blur-sm rounded-xl shadow-lg border-4 border-blue-400">
      <div className="flex items-center gap-2">
        <ToolButton
          icon={SelectionIcon}
          isActive={tool === Tool.SELECTION}
          onClick={() => setTool(Tool.SELECTION)}
          tooltip="Select"
        />
        <ToolButton
          icon={PencilIcon}
          isActive={tool === Tool.PENCIL}
          onClick={() => setTool(Tool.PENCIL)}
          tooltip="Pencil Rocket"
          disabled={!currentUserCanEdit}
        />
        <ToolButton
          icon={TextIcon}
          isActive={tool === Tool.TEXT}
          onClick={() => setTool(Tool.TEXT)}
          tooltip="Text Planet"
          disabled={!currentUserCanEdit}
        />
         <ToolButton
          icon={RectangleIcon}
          isActive={tool === Tool.RECTANGLE}
          onClick={() => setTool(Tool.RECTANGLE)}
          tooltip="Space Window"
          disabled={!currentUserCanEdit}
        />
        <ToolButton
          icon={StickyNoteIcon}
          isActive={tool === Tool.STICKY_NOTE}
          onClick={() => setTool(Tool.STICKY_NOTE)}
          tooltip="Data Pad"
          disabled={!currentUserCanEdit}
        />
        <ToolButton
          icon={EraserIcon}
          isActive={tool === Tool.ERASER}
          onClick={() => setTool(Tool.ERASER)}
          tooltip="Galaxy Eraser"
          disabled={!currentUserCanEdit}
        />
      </div>

      <div className="w-px h-8 bg-blue-500" />

      {showStyleControls && currentUserCanEdit && (
        <div className="flex items-center gap-2">
          {colors.map((c) => (
            <ColorButton key={c} color={c} activeColor={color} onClick={() => setColor(c)} />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-8 h-8 p-0 border-none rounded-full cursor-pointer"
            style={{backgroundColor: 'transparent'}}
          />
        </div>
      )}
      
      {(showStyleControls || tool === Tool.ERASER) && currentUserCanEdit && <div className="w-px h-8 bg-blue-500" />}

      {(showStyleControls || tool === Tool.ERASER) && currentUserCanEdit && (
        <div className="flex items-center gap-2 w-32">
          <label htmlFor="stroke-width" className="text-xs text-gray-800 font-semibold">Size</label>
          <input
            id="stroke-width"
            type="range"
            min="1"
            max="100"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(parseInt(e.target.value, 10))}
            className="w-full h-2 bg-blue-400 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      )}

       <div className="w-px h-8 bg-blue-500" />

      <div className="flex items-center gap-2">
         <ToolButton
          icon={UndoIcon}
          onClick={onUndo}
          tooltip="Undo (Ctrl+Z)"
          disabled={!canUndo || !currentUserCanEdit}
        />
        <ToolButton
          icon={RedoIcon}
          onClick={onRedo}
          tooltip="Redo (Ctrl+Y)"
          disabled={!canRedo || !currentUserCanEdit}
        />
      </div>

      <div className="w-px h-8 bg-blue-500" />

      <div className="flex items-center gap-2">
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange}
          className="hidden"
          accept="image/*"
        />
        <ToolButton
          icon={PhotoIcon}
          onClick={handleImportClick}
          tooltip="Import Planet Pic"
          disabled={!currentUserCanEdit}
        />
        <ToolButton
            icon={GridIcon}
            onClick={() => setIsSnapToGridEnabled(!isSnapToGridEnabled)}
            isActive={isSnapToGridEnabled}
            tooltip="Snap to Constellation"
        />
        {isHost && (
          <ToolButton
            icon={CrewIcon}
            onClick={onOpenPermissions}
            tooltip="Mission Crew"
          />
        )}
        <ToolButton
          icon={ShareIcon}
          onClick={onShare}
          tooltip="Share Mission"
        />
        <ToolButton
          icon={TrashIcon}
          onClick={clearCanvas}
          tooltip="Send to Black Hole"
          disabled={!currentUserCanEdit}
        />
      </div>
      
      <div className="w-px h-8 bg-blue-500" />
      
      <div className="flex items-center gap-2 text-gray-700">
        <ToolButton
            icon={ZoomOutIcon}
            onClick={onZoomOut}
            tooltip="Zoom Out"
            disabled={zoomScale <= 0.1}
        />
        <button 
            onClick={onResetZoom} 
            className="text-sm font-bold px-2 py-2 rounded-full hover:bg-blue-400 transition-colors w-[60px] text-center bg-gray-700 text-yellow-300 border-2 border-gray-500 shadow-inner"
            title="Reset Zoom"
        >
            {Math.round(zoomScale * 100)}%
        </button>
        <ToolButton
            icon={ZoomInIcon}
            onClick={onZoomIn}
            tooltip="Zoom In"
            disabled={zoomScale >= 5}
        />
      </div>
    </div>
  );
};

interface ToolButtonProps {
    icon: React.ElementType;
    isActive?: boolean;
    onClick: () => void;
    tooltip: string;
    disabled?: boolean;
}

const ToolButton: React.FC<ToolButtonProps> = ({ icon: Icon, isActive, onClick, tooltip, disabled = false }) => (
    <div className="relative group">
        <button
            onClick={onClick}
            disabled={disabled}
            className={`p-2 rounded-lg transition-all transform hover:scale-110 active:scale-95 drop-shadow-sm ${
            isActive ? 'bg-yellow-400 text-gray-900 animate-pulse-glow' : 'hover:bg-blue-400 text-gray-800'
            } disabled:text-gray-500 disabled:bg-transparent disabled:cursor-not-allowed disabled:hover:scale-100`}
        >
            <Icon className="w-6 h-6" />
        </button>
        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-800 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            {tooltip}
        </div>
    </div>
);


const ColorButton: React.FC<{ color: string, activeColor: string, onClick: () => void }> = ({ color, activeColor, onClick }) => (
  <button
    onClick={onClick}
    className={`w-7 h-7 rounded-full transition-transform transform border-2 border-white shadow-md hover:scale-110 active:scale-95 ${activeColor === color ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-blue-300 scale-110' : ''}`}
    style={{ backgroundColor: color }}
  />
);

const SelectionIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10.2,20.4 C9.4,20.4 8.6,20.1 8,19.5 L2.5,14 C1.3,12.8 1.3,10.8 2.5,9.6 C3.7,8.4 5.7,8.4 6.9,9.6 L10.2,12.9 L16.5,3.9 C17.4,2.6 19.2,2.3 20.5,3.2 C21.8,4.1 22.1,5.9 21.2,7.2 L12.4,19.5 C11.8,20.1 11,20.4 10.2,20.4 Z" fill="#F0F0F0" stroke="#333" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" transform="translate(0, -1) rotate(20, 12, 12)" />
    </svg>
);
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 4 L14 6 L18 10 L20 8 L16 4 Z" fill="#D6EFFF"/>
        <path d="M14 6 L4 16 L3 21 L8 20 L18 10 L14 6 Z" fill="#FBBF24"/>
        <path d="M14 6 L18 10 M4 16 L8 20" stroke="#333" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 21 L8 20 L4 16 L3 21 Z" fill="#F87171"/>
        <path d="M6 18 L10 14" stroke="#fff" strokeWidth="1" strokeLinecap="round"/>
    </svg>
);
const TextIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" fill="#60A5FA" stroke="#333" strokeWidth="1.5"/>
        <path d="M9 16 H15" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M12 8 V16" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M9 8 H15" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
);
const RectangleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="5" width="18" height="14" rx="3" fill="#D6EFFF" stroke="#333" strokeWidth="1.5"/>
    </svg>
);
const StickyNoteIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 4H15L20 9V20H4V4Z" fill="#FDE047" stroke="#333" strokeWidth="1.5" strokeLinejoin="round"/>
        <path d="M14 4V10H20" stroke="#333" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);
const EraserIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2 C17.5 2 22 6.5 22 12 C22 17.5 17.5 22 12 22 C6.5 22 2 17.5 2 12 C2 6.5 6.5 2 12 2 Z" fill="#333"/>
        <path d="M12 4 A 8 8 0 1 0 12 20 A 8 8 0 0 0 12 4 Z M12 6 A 6 6 0 1 0 12 18 A 6 6 0 0 0 12 6 Z" fill="#4F46E5"/>
        <circle cx="12" cy="12" r="2" fill="white"/>
    </svg>
);
const PhotoIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" fill="#4ADE80" stroke="#333" strokeWidth="1.5"/>
        <circle cx="12" cy="12" r="5" fill="white" stroke="#333" strokeWidth="1.5"/>
        <circle cx="12" cy="12" r="2" fill="#333"/>
        <path d="M18 7 L19 6" stroke="#333" strokeWidth="2" strokeLinecap="round"/>
    </svg>
);
const GridIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="6" cy="6" r="2" fill="#333"/>
        <circle cx="18" cy="6" r="1.5" fill="#333" opacity="0.6"/>
        <circle cx="12" cy="12" r="2.5" fill="#333"/>
        <circle cx="6" cy="18" r="1.5" fill="#333" opacity="0.6"/>
        <circle cx="18" cy="18" r="2" fill="#333"/>
    </svg>
);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2 C17.5 2 22 6.5 22 12 C22 17.5 17.5 22 12 22 C6.5 22 2 17.5 2 12 C2 6.5 6.5 2 12 2 Z" fill="#333"/>
        <circle cx="12" cy="12" r="5" fill="#F87171" stroke="#FCA5A5" strokeWidth="2"/>
        <circle cx="10.5" cy="10.5" r="1.5" fill="white"/>
        <circle cx="13.5" cy="10.5" r="1" fill="white" opacity="0.7"/>
    </svg>
);
const ZoomOutIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="11" cy="11" r="8" fill="#F0F0F0" stroke="#333" strokeWidth="1.5"/>
        <path d="M8 11 H14" stroke="#333" strokeWidth="2" strokeLinecap="round"/>
        <path d="M16 16 L20 20" stroke="#333" strokeWidth="2" strokeLinecap="round"/>
    </svg>
);
const ZoomInIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="11" cy="11" r="8" fill="#F0F0F0" stroke="#333" strokeWidth="1.5"/>
        <path d="M11 8 V14 M8 11 H14" stroke="#333" strokeWidth="2" strokeLinecap="round"/>
        <path d="M16 16 L20 20" stroke="#333" strokeWidth="2" strokeLinecap="round"/>
    </svg>
);
const UndoIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 18H5V13" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5 13 C5 8 9 4 14 4 C19 4 23 8 23 13 C23 18 19 22 14 22" fill="#FBBF24" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);
const RedoIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 18H19V13" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M19 13 C19 8 15 4 10 4 C5 4 1 8 1 13 C1 18 5 22 10 22" fill="#FBBF24" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

const ShareIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" fill="#C4B5FD" stroke="#333" strokeWidth="1.5"/>
        <circle cx="12" cy="12" r="3" fill="white" stroke="#333" strokeWidth="1.5"/>
        <circle cx="18" cy="6" r="2.5" fill="white" stroke="#333" strokeWidth="1.5"/>
        <circle cx="6" cy="18" r="2.5" fill="white" stroke="#333" strokeWidth="1.5"/>
        <path d="M13.5 10.5 L16.5 7.5" stroke="#333" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M7.5 16.5 L10.5 13.5" stroke="#333" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
);

const CrewIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" fill="#FB923C" stroke="#333" strokeWidth="1.5"/>
        <circle cx="12" cy="10" r="3" fill="white" stroke="#333" strokeWidth="1.5"/>
        <path d="M17 18 C 17 15, 7 15, 7 18" fill="white" stroke="#333" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
);

export default Toolbar;