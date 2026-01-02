/**
 * Toolbar Component
 * 
 * Top navigation bar with workflow controls:
 * - Undo/Redo buttons
 * - Save button (logs JSON to console)
 * - Reset button
 */

import React from 'react';
import { Undo2, Redo2, Save, RotateCcw, Workflow } from 'lucide-react';

interface ToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onReset: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onReset,
}) => {
  return (
    <header className="flex items-center justify-between px-4 py-3 bg-card border-b border-border">
      {/* Logo / Title */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10">
          <Workflow className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground tracking-tight">
            Workflow Builder
          </h1>
          <p className="text-xs text-muted-foreground">
            Visual workflow editor
          </p>
        </div>
      </div>
      
      {/* Controls */}
      <div className="flex items-center gap-2">
        {/* Undo/Redo */}
        <div className="flex items-center gap-1 mr-2">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="flex items-center justify-center w-9 h-9 rounded-lg
                     text-muted-foreground hover:text-foreground hover:bg-muted
                     disabled:opacity-40 disabled:cursor-not-allowed
                     transition-colors duration-150"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="flex items-center justify-center w-9 h-9 rounded-lg
                     text-muted-foreground hover:text-foreground hover:bg-muted
                     disabled:opacity-40 disabled:cursor-not-allowed
                     transition-colors duration-150"
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
        
        <div className="w-px h-6 bg-border" />
        
        {/* Save */}
        <button
          onClick={onSave}
          className="flex items-center gap-2 px-3 py-2 rounded-lg
                   text-sm font-medium text-foreground
                   bg-primary/10 hover:bg-primary/20
                   transition-colors duration-150"
          aria-label="Save workflow"
          title="Save to console"
        >
          <Save className="w-4 h-4" />
          <span className="hidden sm:inline">Save</span>
        </button>
        
        {/* Reset */}
        <button
          onClick={onReset}
          className="flex items-center gap-2 px-3 py-2 rounded-lg
                   text-sm font-medium text-muted-foreground
                   hover:text-foreground hover:bg-muted
                   transition-colors duration-150"
          aria-label="Reset workflow"
          title="Reset to initial state"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>
    </header>
  );
};
