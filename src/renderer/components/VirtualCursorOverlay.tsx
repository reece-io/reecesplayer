import React from 'react';
import { MousePointer2 } from 'lucide-react';

interface VirtualCursorOverlayProps {
  visible: boolean;
  x: number;
  y: number;
}

export const VirtualCursorOverlay: React.FC<VirtualCursorOverlayProps> = ({
  visible,
  x,
  y,
}) => {
  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed z-[9999] -translate-x-1 -translate-y-1 transition-transform duration-75"
      style={{ left: x, top: y }}
    >
      <div className="relative flex items-center justify-center">
        <span className="absolute h-7 w-7 rounded-full bg-cyan-400/25 blur-sm animate-pulse" />
        <MousePointer2 className="h-6 w-6 text-cyan-300 drop-shadow-[0_2px_8px_rgba(34,211,238,0.85)] fill-slate-950/90" />
      </div>
    </div>
  );
};
