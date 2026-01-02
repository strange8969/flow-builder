/**
 * NodeCard Component
 * 
 * Renders a single workflow node as a styled card.
 * Features:
 * - Type-specific styling (Start, Action, Branch, End)
 * - Inline label editing
 * - Delete button (except Start)
 * - Connection point indicators
 */

import React, { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { WorkflowNode, NodeType, BranchKey } from '../../types/workflow';
import { Play, Zap, GitBranch, Flag, Trash2, Check, X } from 'lucide-react';

interface NodeCardProps {
  node: WorkflowNode;
  onUpdateLabel: (nodeId: string, label: string) => void;
  onDelete: (nodeId: string) => void;
  onAddNode: (parentId: string, port: BranchKey | 'next') => void;
}

const nodeStyles: Record<NodeType, { 
  icon: React.ReactNode; 
  borderColor: string;
  glowColor: string;
  badgeColor: string;
  badgeText: string;
}> = {
  start: {
    icon: <Play className="w-4 h-4" />,
    borderColor: 'border-node-start',
    glowColor: 'shadow-[0_0_20px_hsl(var(--node-start-glow)/0.3)]',
    badgeColor: 'bg-node-start',
    badgeText: 'START',
  },
  action: {
    icon: <Zap className="w-4 h-4" />,
    borderColor: 'border-node-action',
    glowColor: 'hover:shadow-[0_0_20px_hsl(var(--node-action-glow)/0.3)]',
    badgeColor: 'bg-node-action',
    badgeText: 'ACTION',
  },
  branch: {
    icon: <GitBranch className="w-4 h-4" />,
    borderColor: 'border-node-branch',
    glowColor: 'hover:shadow-[0_0_20px_hsl(var(--node-branch-glow)/0.3)]',
    badgeColor: 'bg-node-branch',
    badgeText: 'BRANCH',
  },
  end: {
    icon: <Flag className="w-4 h-4" />,
    borderColor: 'border-node-end',
    glowColor: 'hover:shadow-[0_0_20px_hsl(var(--node-end-glow)/0.3)]',
    badgeColor: 'bg-node-end',
    badgeText: 'END',
  },
};

export const NodeCard: React.FC<NodeCardProps> = ({
  node,
  onUpdateLabel,
  onDelete,
  onAddNode,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(node.label);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const style = nodeStyles[node.type];
  const canDelete = node.type !== 'start';
  const canAddChild = node.type !== 'end';
  
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);
  
  const handleSaveLabel = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== node.label) {
      onUpdateLabel(node.id, trimmed);
    } else {
      setEditValue(node.label);
    }
    setIsEditing(false);
  };
  
  const handleCancelEdit = () => {
    setEditValue(node.label);
    setIsEditing(false);
  };
  
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveLabel();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };
  
  return (
    <div
      className={`
        relative bg-card rounded-lg border-2 ${style.borderColor}
        transition-all duration-200 ease-out
        ${style.glowColor} hover:bg-card-hover
        min-w-[200px] max-w-[280px] animate-scale-in
      `}
      data-node-id={node.id}
    >
      {/* Header with badge and delete button */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/50">
        <div className={`
          flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold
          ${style.badgeColor} text-primary-foreground tracking-wider
        `}>
          {style.icon}
          <span>{style.badgeText}</span>
        </div>
        
        {canDelete && (
          <button
            onClick={() => onDelete(node.id)}
            className="p-1 rounded hover:bg-destructive/20 text-muted-foreground 
                     hover:text-destructive transition-colors duration-150"
            aria-label={`Delete ${node.label}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      
      {/* Label / Edit area */}
      <div className="px-3 py-3">
        {isEditing ? (
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSaveLabel}
              className="flex-1 bg-input border border-border rounded px-2 py-1 text-sm
                       text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="Edit node label"
            />
            <button
              onClick={handleSaveLabel}
              className="p-1 rounded hover:bg-connector-true/20 text-connector-true"
              aria-label="Save"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={handleCancelEdit}
              className="p-1 rounded hover:bg-destructive/20 text-muted-foreground"
              aria-label="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setIsEditing(true)}
            className="w-full text-left text-sm font-medium text-foreground 
                     hover:text-primary transition-colors cursor-text"
            aria-label={`Edit label: ${node.label}`}
          >
            {node.label}
          </button>
        )}
      </div>
      
      {/* Connection points */}
      {canAddChild && (
        <div className="px-3 pb-3">
          {node.type === 'branch' ? (
            <div className="flex justify-between gap-2">
              <button
                onClick={() => onAddNode(node.id, 'true')}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2
                         text-xs font-medium rounded border border-connector-true/30
                         text-connector-true hover:bg-connector-true/10
                         transition-colors duration-150"
                aria-label="Add node to True branch"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-connector-true" />
                True
              </button>
              <button
                onClick={() => onAddNode(node.id, 'false')}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2
                         text-xs font-medium rounded border border-connector-false/30
                         text-connector-false hover:bg-connector-false/10
                         transition-colors duration-150"
                aria-label="Add node to False branch"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-connector-false" />
                False
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAddNode(node.id, 'next')}
              className="w-full flex items-center justify-center gap-1.5 py-1.5
                       text-xs font-medium rounded border border-border
                       text-muted-foreground hover:border-primary hover:text-primary
                       transition-colors duration-150"
              aria-label="Add next node"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              Add Step
            </button>
          )}
        </div>
      )}
    </div>
  );
};
