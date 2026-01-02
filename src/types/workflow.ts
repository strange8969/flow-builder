/**
 * Workflow Builder Type Definitions
 * 
 * Data Model:
 * - Normalized node storage using Record<NodeId, Node>
 * - Parent references stored for efficient splice operations
 * - Each node type has specific connection rules
 */

export type NodeType = 'start' | 'action' | 'branch' | 'end';

export type BranchKey = 'true' | 'false';

export interface BaseNode {
  id: string;
  type: NodeType;
  label: string;
  parentId: string | null;
  parentPort: BranchKey | 'next' | null; // Which port on parent connects to this node
}

export interface StartNode extends BaseNode {
  type: 'start';
  next: string | null; // Single outgoing connection
}

export interface ActionNode extends BaseNode {
  type: 'action';
  next: string | null; // Single outgoing connection
}

export interface BranchNode extends BaseNode {
  type: 'branch';
  branches: {
    true: string | null;
    false: string | null;
  };
}

export interface EndNode extends BaseNode {
  type: 'end';
  // No outgoing connections
}

export type WorkflowNode = StartNode | ActionNode | BranchNode | EndNode;

export interface WorkflowState {
  nodes: Record<string, WorkflowNode>;
  rootId: string;
}

// History for undo/redo
export interface HistoryState {
  past: WorkflowState[];
  present: WorkflowState;
  future: WorkflowState[];
}

// Action types for reducer
export type WorkflowAction =
  | { type: 'ADD_NODE'; payload: { parentId: string; port: BranchKey | 'next'; nodeType: Exclude<NodeType, 'start'> } }
  | { type: 'DELETE_NODE'; payload: { nodeId: string } }
  | { type: 'UPDATE_LABEL'; payload: { nodeId: string; label: string } }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'RESET' };

// Position for rendering
export interface NodePosition {
  x: number;
  y: number;
  width: number;
  height: number;
}
