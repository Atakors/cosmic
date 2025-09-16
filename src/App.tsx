import React from 'react';
import { Tool, CanvasElement, AnimationEffect, UserPresence, Point, Permissions } from './types';
import Toolbar from './components/Toolbar';
import Whiteboard from './components/Whiteboard';
import PermissionsModal from './components/PermissionsModal';

const AstronautLogo = () => (
    <svg width="60" height="60" viewBox="0 0 100 100" className="z-10 absolute bottom-4 left-4 drop-shadow-lg">
        <g transform="rotate(-10 50 50) translate(0, 2)">
            {/* Body */}
            <path d="M 38 50 C 30 65, 70 65, 62 50 L 68 85 C 68 95, 32 95, 32 85 Z" fill="#F0F0F0" stroke="#333" strokeWidth="3"/>
            <path d="M 42 58 C 38 68, 62 68, 58 58" fill="#A0A0A0" stroke="#333" strokeWidth="2"/>
            {/* Helmet */}
            <circle cx="50" cy="38" r="22" fill="#D6EFFF" stroke="#333" strokeWidth="3" />
            <path d="M 45 32 C 55 25, 70 30, 72 38 C 70 50, 45 50, 42 40" fill="#3B82F6" opacity="0.8" />
             {/* Stars on helmet */}
            <path d="M 65 30 L 66 32 L 68 33 L 66 34 L 65 36 L 64 34 L 62 33 L 64 32 Z" fill="white" />
            <circle cx="48" cy="45" r="1.5" fill="white" />
            {/* Arms & Hand */}
            <path d="M 32 55 C 22 50, 18 65, 26 70" fill="#F0F0F0" stroke="#333" strokeWidth="3"/>
            <path d="M 68 55 C 78 50, 82 65, 74 70" fill="#F0F0F0" stroke="#333" strokeWidth="3"/>
             {/* Waving Hand */}
            <g transform="translate(14, 65) rotate(-30)">
                 <path d="M0,0 C-5,-15 5,-15 0,0 M-4,-3 C-12,-20 0,-20 -4,-3 M0,-5 C-5,-22 8,-22 0,-5 M4,-4 C2,-24 15,-23 4,-4 M8,-2 C8,-22 20,-20 8,-2" fill="#F0F0F0" stroke="#333" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            </g>
        </g>
    </svg>
);


interface AppProps {
  elements: CanvasElement[];
  setElements: (elements: CanvasElement[] | ((prev: CanvasElement[]) => CanvasElement[])) => void;
  broadcast: {
    add: (element: CanvasElement) => void;
    update: (element: CanvasElement) => void;
    remove: (elementId: string) => void;
    clear: () => void;
  };
  tool: Tool;
  setTool: (tool: Tool) => void;
  color: string;
  setColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  isSnapToGridEnabled: boolean;
  setIsSnapToGridEnabled: (enabled: boolean) => void;
  viewTransform: { x: number; y: number; scale: number; };
  setViewTransform: React.Dispatch<React.SetStateAction<{ x: number; y: number; scale: number; }>>;
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  animationEffects: AnimationEffect[];
  onAnimationComplete: (id: string) => void;
  undoStack: CanvasElement[][];
  redoStack: CanvasElement[][];
  handleUndo: () => void;
  handleRedo: () => void;
  handleImportMedia: (file: File) => void;
  handleZoom: (direction: 'in' | 'out' | 'reset') => void;
  saveHistory: () => void;
  userPresences: UserPresence[];
  onShare: () => void;
  trackCursor: (position: Point) => void;
  isHost: boolean;
  currentUserCanEdit: boolean;
  permissions: Permissions;
  updatePermissions: (userId: string, canEdit: boolean) => void;
}

const App: React.FC<AppProps> = (props) => {
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = React.useState(false);
  return (
    <div className="relative w-screen h-screen font-sans">
       <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
            <Toolbar
                tool={props.tool}
                setTool={props.setTool}
                color={props.color}
                setColor={props.setColor}
                strokeWidth={props.strokeWidth}
                setStrokeWidth={props.setStrokeWidth}
                clearCanvas={props.broadcast.clear}
                onImportMedia={props.handleImportMedia}
                isSnapToGridEnabled={props.isSnapToGridEnabled}
                setIsSnapToGridEnabled={props.setIsSnapToGridEnabled}
                onZoomIn={() => props.handleZoom('in')}
                onZoomOut={() => props.handleZoom('out')}
                onResetZoom={() => props.handleZoom('reset')}
                zoomScale={props.viewTransform.scale}
                onUndo={props.handleUndo}
                onRedo={props.handleRedo}
                canUndo={props.undoStack.length > 0}
                canRedo={props.redoStack.length > 0}
                onShare={props.onShare}
                currentUserCanEdit={props.currentUserCanEdit}
                isHost={props.isHost}
                onOpenPermissions={() => setIsPermissionsModalOpen(true)}
            />
        </div>
      <Whiteboard
        elements={props.elements}
        setElements={props.setElements}
        broadcast={props.broadcast}
        tool={props.tool}
        color={props.color}
        strokeWidth={props.strokeWidth}
        setTool={props.setTool}
        isSnapToGridEnabled={props.isSnapToGridEnabled}
        viewTransform={props.viewTransform}
        setViewTransform={props.setViewTransform}
        selectedElementId={props.selectedElementId}
        onSelectElement={props.setSelectedElementId}
        animationEffects={props.animationEffects}
        onAnimationComplete={props.onAnimationComplete}
        saveHistory={props.saveHistory}
        userPresences={props.userPresences}
        trackCursor={props.trackCursor}
        currentUserCanEdit={props.currentUserCanEdit}
      />
       <AstronautLogo />
       <div className="absolute bottom-4 right-4 text-xs text-purple-200 opacity-90 font-bold drop-shadow-lg">
         Cosmic Canvas
       </div>
       {isPermissionsModalOpen && props.isHost && (
          <PermissionsModal
            crew={props.userPresences}
            permissions={props.permissions}
            onUpdatePermission={props.updatePermissions}
            onClose={() => setIsPermissionsModalOpen(false)}
          />
        )}
    </div>
  );
};

export default App;