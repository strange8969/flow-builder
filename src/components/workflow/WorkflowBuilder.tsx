/**
 * WorkflowBuilder Component
 * 
 * Main container component that composes the workflow builder UI.
 * Connects the state management hook to the UI components.
 */

import React, { useEffect } from 'react';
import { useWorkflowState } from '../../hooks/useWorkflowState';
import { Toolbar } from './Toolbar';
import { WorkflowCanvas } from './WorkflowCanvas';
import { toast } from 'sonner';

export const WorkflowBuilder: React.FC = () => {
  const {
    workflow,
    canUndo,
    canRedo,
    addNode,
    deleteNode,
    updateLabel,
    undo,
    redo,
    reset,
    saveToConsole,
  } = useWorkflowState();
  
  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (canRedo) redo();
        } else {
          if (canUndo) undo();
        }
      }
      
      // Ctrl+S to save
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, undo, redo]);
  
  const handleSave = () => {
    saveToConsole();
    toast.success('Workflow saved to console', {
      description: 'Open browser DevTools to view the JSON structure.',
    });
  };
  
  const handleReset = () => {
    if (Object.keys(workflow.nodes).length > 1) {
      if (confirm('Are you sure you want to reset the workflow? This action cannot be undone.')) {
        reset();
        toast.info('Workflow reset to initial state');
      }
    } else {
      toast.info('Workflow is already at initial state');
    }
  };
  
  return (
    <div className="flex flex-col h-screen bg-background">
      <Toolbar
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onSave={handleSave}
        onReset={handleReset}
      />
      <WorkflowCanvas
        workflow={workflow}
        onAddNode={addNode}
        onDeleteNode={deleteNode}
        onUpdateLabel={updateLabel}
      />
    </div>
  );
};
