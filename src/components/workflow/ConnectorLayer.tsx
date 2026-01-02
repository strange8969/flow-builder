/**
 * ConnectorLayer Component
 * 
 * Renders SVG connection lines between parent and child nodes.
 * Uses bezier curves for smooth, professional-looking connectors.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { WorkflowNode, BranchNode } from '../../types/workflow';

interface ConnectorLayerProps {
  nodes: Record<string, WorkflowNode>;
  containerRef: React.RefObject<HTMLDivElement>;
}

interface Connection {
  id: string;
  fromId: string;
  toId: string;
  type: 'next' | 'true' | 'false';
}

interface Point {
  x: number;
  y: number;
}

export const ConnectorLayer: React.FC<ConnectorLayerProps> = ({ nodes, containerRef }) => {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [nodePositions, setNodePositions] = useState<Record<string, DOMRect>>({});
  
  // Calculate all connections from the node structure
  const calculateConnections = useCallback(() => {
    const conns: Connection[] = [];
    
    Object.values(nodes).forEach((node) => {
      if (node.type === 'start' || node.type === 'action') {
        if (node.next) {
          conns.push({
            id: `${node.id}-${node.next}`,
            fromId: node.id,
            toId: node.next,
            type: 'next',
          });
        }
      } else if (node.type === 'branch') {
        const branchNode = node as BranchNode;
        if (branchNode.branches.true) {
          conns.push({
            id: `${node.id}-true-${branchNode.branches.true}`,
            fromId: node.id,
            toId: branchNode.branches.true,
            type: 'true',
          });
        }
        if (branchNode.branches.false) {
          conns.push({
            id: `${node.id}-false-${branchNode.branches.false}`,
            fromId: node.id,
            toId: branchNode.branches.false,
            type: 'false',
          });
        }
      }
    });
    
    setConnections(conns);
  }, [nodes]);
  
  // Update node positions from DOM
  const updatePositions = useCallback(() => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();
    const positions: Record<string, DOMRect> = {};
    
    Object.keys(nodes).forEach((nodeId) => {
      const element = container.querySelector(`[data-node-id="${nodeId}"]`);
      if (element) {
        const rect = element.getBoundingClientRect();
        // Convert to container-relative coordinates
        positions[nodeId] = new DOMRect(
          rect.left - containerRect.left + container.scrollLeft,
          rect.top - containerRect.top + container.scrollTop,
          rect.width,
          rect.height
        );
      }
    });
    
    setNodePositions(positions);
    setDimensions({
      width: container.scrollWidth,
      height: container.scrollHeight,
    });
  }, [nodes, containerRef]);
  
  // Update on node changes
  useEffect(() => {
    calculateConnections();
  }, [calculateConnections]);
  
  // Update positions with ResizeObserver and MutationObserver
  useEffect(() => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    
    // Initial update with delay to ensure DOM is ready
    const timer = setTimeout(updatePositions, 50);
    
    // Observe size changes
    const resizeObserver = new ResizeObserver(() => {
      updatePositions();
    });
    resizeObserver.observe(container);
    
    // Observe DOM changes (new nodes added)
    const mutationObserver = new MutationObserver(() => {
      setTimeout(updatePositions, 50);
    });
    mutationObserver.observe(container, { childList: true, subtree: true });
    
    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [updatePositions, containerRef]);
  
  // Generate bezier curve path
  const generatePath = (from: Point, to: Point, type: Connection['type']): string => {
    // Calculate control points for smooth curve
    const deltaY = to.y - from.y;
    const controlOffset = Math.min(Math.abs(deltaY) * 0.5, 60);
    
    const cp1 = { x: from.x, y: from.y + controlOffset };
    const cp2 = { x: to.x, y: to.y - controlOffset };
    
    return `M ${from.x} ${from.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${to.x} ${to.y}`;
  };
  
  // Get connector color based on type
  const getStrokeColor = (type: Connection['type']): string => {
    switch (type) {
      case 'true':
        return 'hsl(var(--connector-true))';
      case 'false':
        return 'hsl(var(--connector-false))';
      default:
        return 'hsl(var(--connector))';
    }
  };
  
  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={dimensions.width || '100%'}
      height={dimensions.height || '100%'}
      style={{ overflow: 'visible' }}
    >
      <defs>
        {/* Arrow marker */}
        <marker
          id="arrowhead"
          markerWidth="8"
          markerHeight="6"
          refX="7"
          refY="3"
          orient="auto"
        >
          <polygon
            points="0 0, 8 3, 0 6"
            fill="hsl(var(--connector))"
          />
        </marker>
        <marker
          id="arrowhead-true"
          markerWidth="8"
          markerHeight="6"
          refX="7"
          refY="3"
          orient="auto"
        >
          <polygon
            points="0 0, 8 3, 0 6"
            fill="hsl(var(--connector-true))"
          />
        </marker>
        <marker
          id="arrowhead-false"
          markerWidth="8"
          markerHeight="6"
          refX="7"
          refY="3"
          orient="auto"
        >
          <polygon
            points="0 0, 8 3, 0 6"
            fill="hsl(var(--connector-false))"
          />
        </marker>
      </defs>
      
      {connections.map((conn) => {
        const fromRect = nodePositions[conn.fromId];
        const toRect = nodePositions[conn.toId];
        
        if (!fromRect || !toRect) return null;
        
        // Calculate connection points
        // From: bottom center of parent node
        // To: top center of child node
        const from: Point = {
          x: fromRect.left + fromRect.width / 2,
          y: fromRect.top + fromRect.height,
        };
        
        const to: Point = {
          x: toRect.left + toRect.width / 2,
          y: toRect.top,
        };
        
        // For branch nodes, offset the start point based on branch type
        if (conn.type === 'true') {
          from.x = fromRect.left + fromRect.width * 0.25;
        } else if (conn.type === 'false') {
          from.x = fromRect.left + fromRect.width * 0.75;
        }
        
        const path = generatePath(from, to, conn.type);
        const strokeColor = getStrokeColor(conn.type);
        const markerId = conn.type === 'true' ? 'arrowhead-true' : 
                        conn.type === 'false' ? 'arrowhead-false' : 'arrowhead';
        
        return (
          <g key={conn.id}>
            {/* Shadow/glow effect */}
            <path
              d={path}
              fill="none"
              stroke={strokeColor}
              strokeWidth="4"
              strokeOpacity="0.15"
              strokeLinecap="round"
            />
            {/* Main line */}
            <path
              d={path}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              markerEnd={`url(#${markerId})`}
              className="transition-all duration-200"
            />
          </g>
        );
      })}
    </svg>
  );
};
