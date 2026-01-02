/**
 * WorkflowCanvas Component
 * 
 * Main canvas that renders the entire workflow tree.
 * Uses recursive rendering for the tree structure.
 * Manages the popover state for adding nodes.
 */

import React, { useRef, useState, useCallback } from 'react';
import { WorkflowState, NodeType, BranchKey, BranchNode } from '../../types/workflow';
import { NodeCard } from './NodeCard';
import { AddNodePopover } from './AddNodePopover';
import { ConnectorLayer } from './ConnectorLayer';

interface WorkflowCanvasProps {
  workflow: WorkflowState;
  onAddNode: (parentId: string, port: BranchKey | 'next', nodeType: Exclude<NodeType, 'start'>) => void;
  onDeleteNode: (nodeId: string) => void;
  onUpdateLabel: (nodeId: string, label: string) => void;
}

interface PopoverState {
  isOpen: boolean;
  parentId: string;
  port: BranchKey | 'next';
  position: { x: number; y: number };
}

export const WorkflowCanvas: React.FC<WorkflowCanvasProps> = ({
  workflow,
  onAddNode,
  onDeleteNode,
  onUpdateLabel,
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [popover, setPopover] = useState<PopoverState>({
    isOpen: false,
    parentId: '',
    port: 'next',
    position: { x: 0, y: 0 },
  });
  
  const handleOpenPopover = useCallback((parentId: string, port: BranchKey | 'next') => {
    // Find the button that was clicked to position popover
    const parentElement = canvasRef.current?.querySelector(`[data-node-id="${parentId}"]`);
    if (!parentElement || !canvasRef.current) return;
    
    const parentRect = parentElement.getBoundingClientRect();
    const canvasRect = canvasRef.current.getBoundingClientRect();
    
    setPopover({
      isOpen: true,
      parentId,
      port,
      position: {
        x: parentRect.left + parentRect.width / 2 - canvasRect.left + canvasRef.current.scrollLeft,
        y: parentRect.bottom - canvasRect.top + canvasRef.current.scrollTop,
      },
    });
  }, []);
  
  const handleClosePopover = useCallback(() => {
    setPopover((prev) => ({ ...prev, isOpen: false }));
  }, []);
  
  const handleSelectNodeType = useCallback((nodeType: Exclude<NodeType, 'start'>) => {
    onAddNode(popover.parentId, popover.port, nodeType);
    handleClosePopover();
  }, [popover.parentId, popover.port, onAddNode, handleClosePopover]);
  
  // Recursive render function for the tree
  const renderNode = (nodeId: string, depth: number = 0): React.ReactNode => {
    const node = workflow.nodes[nodeId];
    if (!node) return null;
    
    const children: React.ReactNode[] = [];
    
    if (node.type === 'start' || node.type === 'action') {
      if (node.next) {
        children.push(
          <div key={node.next} className="flex flex-col items-center">
            {renderNode(node.next, depth + 1)}
          </div>
        );
      }
    } else if (node.type === 'branch') {
      const branchNode = node as BranchNode;
      children.push(
        <div key="branches" className="flex gap-8 mt-12">
          {/* True branch */}
          <div className="flex flex-col items-center min-w-[200px]">
            <div className="text-xs font-semibold text-connector-true mb-4 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-connector-true" />
              TRUE
            </div>
            {branchNode.branches.true ? (
              renderNode(branchNode.branches.true, depth + 1)
            ) : (
              <div className="text-muted-foreground text-sm italic">No step</div>
            )}
          </div>
          
          {/* False branch */}
          <div className="flex flex-col items-center min-w-[200px]">
            <div className="text-xs font-semibold text-connector-false mb-4 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-connector-false" />
              FALSE
            </div>
            {branchNode.branches.false ? (
              renderNode(branchNode.branches.false, depth + 1)
            ) : (
              <div className="text-muted-foreground text-sm italic">No step</div>
            )}
          </div>
        </div>
      );
    }
    
    return (
      <div className="flex flex-col items-center">
        <NodeCard
          node={node}
          onUpdateLabel={onUpdateLabel}
          onDelete={onDeleteNode}
          onAddNode={handleOpenPopover}
        />
        {children.length > 0 && (
          <div className="mt-12">
            {children}
          </div>
        )}
      </div>
    );
  };
  
  return (
    <div
      ref={canvasRef}
      className="relative flex-1 overflow-auto bg-canvas canvas-grid p-8"
      style={{ minHeight: 'calc(100vh - 64px)' }}
    >
      {/* Connector SVG Layer */}
      <ConnectorLayer nodes={workflow.nodes} containerRef={canvasRef} />
      
      {/* Node Tree */}
      <div className="relative z-10 flex justify-center pt-8">
        {renderNode(workflow.rootId)}
      </div>
      
      {/* Add Node Popover */}
      {popover.isOpen && (
        <AddNodePopover
          parentId={popover.parentId}
          port={popover.port}
          position={popover.position}
          onSelect={handleSelectNodeType}
          onClose={handleClosePopover}
        />
      )}
    </div>
  );
};
