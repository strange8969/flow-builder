/**
 * AddNodePopover Component
 * 
 * A popover menu that appears when user wants to add a new node.
 * Shows options for Action, Branch, and End node types.
 */

import React, { useEffect, useRef } from 'react';
import { NodeType, BranchKey } from '../../types/workflow';
import { Zap, GitBranch, Flag, X } from 'lucide-react';

interface AddNodePopoverProps {
  parentId: string;
  port: BranchKey | 'next';
  position: { x: number; y: number };
  onSelect: (nodeType: Exclude<NodeType, 'start'>) => void;
  onClose: () => void;
}

const nodeOptions: Array<{
  type: Exclude<NodeType, 'start'>;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}> = [
  {
    type: 'action',
    label: 'Action',
    description: 'A single step or task',
    icon: <Zap className="w-5 h-5" />,
    color: 'text-node-action hover:bg-node-action/10 border-node-action/30',
  },
  {
    type: 'branch',
    label: 'Branch',
    description: 'A conditional decision point',
    icon: <GitBranch className="w-5 h-5" />,
    color: 'text-node-branch hover:bg-node-branch/10 border-node-branch/30',
  },
  {
    type: 'end',
    label: 'End',
    description: 'Terminate this flow',
    icon: <Flag className="w-5 h-5" />,
    color: 'text-node-end hover:bg-node-end/10 border-node-end/30',
  },
];

export const AddNodePopover: React.FC<AddNodePopoverProps> = ({
  port,
  position,
  onSelect,
  onClose,
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  
  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);
  
  // Focus first button on mount
  useEffect(() => {
    const firstButton = popoverRef.current?.querySelector('button:not([aria-label="Close"])');
    if (firstButton) {
      (firstButton as HTMLButtonElement).focus();
    }
  }, []);
  
  // Determine branch indicator text
  const branchIndicator = port === 'true' ? 'True' : port === 'false' ? 'False' : null;
  
  return (
    <div
      ref={popoverRef}
      className="absolute z-50 animate-scale-in"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, 8px)',
      }}
      role="dialog"
      aria-label="Add new node"
    >
      <div className="bg-popover border border-border rounded-lg shadow-lg overflow-hidden min-w-[220px]">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-card/50">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">Add Node</span>
            {branchIndicator && (
              <span className={`
                text-[10px] font-semibold px-1.5 py-0.5 rounded
                ${port === 'true' ? 'bg-connector-true/20 text-connector-true' : 'bg-connector-false/20 text-connector-false'}
              `}>
                {branchIndicator}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground
                     transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        
        {/* Options */}
        <div className="p-2 space-y-1">
          {nodeOptions.map((option) => (
            <button
              key={option.type}
              onClick={() => onSelect(option.type)}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-md
                border border-transparent transition-all duration-150
                ${option.color} hover:border-current
              `}
              aria-label={`Add ${option.label} node`}
            >
              <div className="flex-shrink-0">{option.icon}</div>
              <div className="text-left">
                <div className="text-sm font-medium">{option.label}</div>
                <div className="text-xs text-muted-foreground">{option.description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
