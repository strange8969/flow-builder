/**
 * Workflow State Management Hook
 * 
 * Uses useReducer for deterministic state updates.
 * Implements undo/redo using a history stack (past/present/future pattern).
 * 
 * DELETE SPLICE BEHAVIOR:
 * When a node is deleted, its parent automatically connects to the deleted node's child(ren):
 * 
 * 1. Deleted node has ONE child (Action/Start deleted):
 *    - Parent's connection port now points to the deleted node's child
 *    - Child's parentId/parentPort updated to point to grandparent
 * 
 * 2. Deleted node has MULTIPLE children (Branch deleted):
 *    - If parent supports multiple connections (parent is a Branch):
 *      We keep only the first non-null branch child connected
 *    - If parent only supports single connection (parent is Action/Start):
 *      We connect to the 'true' branch child, 'false' branch is orphaned/removed
 *      (Alternative: could auto-insert a new Branch, but this keeps things simple)
 * 
 * 3. Deleted node has NO children (End deleted):
 *    - Parent's connection port becomes null
 */

import { useReducer, useCallback } from 'react';
import {
  WorkflowState,
  HistoryState,
  WorkflowAction,
  WorkflowNode,
  NodeType,
  BranchKey,
  StartNode,
  ActionNode,
  BranchNode,
} from '../types/workflow';

// Generate unique IDs
let idCounter = 0;
const generateId = (): string => {
  idCounter += 1;
  return `node_${Date.now()}_${idCounter}`;
};

// Initial workflow state with just the Start node
const createInitialState = (): WorkflowState => {
  const startId = 'start_node';
  return {
    nodes: {
      [startId]: {
        id: startId,
        type: 'start',
        label: 'Start',
        parentId: null,
        parentPort: null,
        next: null,
      } as StartNode,
    },
    rootId: startId,
  };
};

const initialHistoryState: HistoryState = {
  past: [],
  present: createInitialState(),
  future: [],
};

// Deep clone state for history
const cloneState = (state: WorkflowState): WorkflowState => {
  return JSON.parse(JSON.stringify(state));
};

// Get the child IDs of a node
const getChildIds = (node: WorkflowNode): string[] => {
  if (node.type === 'end') return [];
  if (node.type === 'action' || node.type === 'start') {
    return node.next ? [node.next] : [];
  }
  if (node.type === 'branch') {
    const children: string[] = [];
    if (node.branches.true) children.push(node.branches.true);
    if (node.branches.false) children.push(node.branches.false);
    return children;
  }
  return [];
};

// Remove all descendants of a node recursively
const removeDescendants = (nodes: Record<string, WorkflowNode>, nodeId: string): void => {
  const node = nodes[nodeId];
  if (!node) return;
  
  const childIds = getChildIds(node);
  for (const childId of childIds) {
    removeDescendants(nodes, childId);
    delete nodes[childId];
  }
};

// Main reducer function
const workflowReducer = (state: HistoryState, action: WorkflowAction): HistoryState => {
  switch (action.type) {
    case 'ADD_NODE': {
      const { parentId, port, nodeType } = action.payload;
      const present = state.present;
      const parent = present.nodes[parentId];
      
      if (!parent) return state;
      
      // Cannot add after End node
      if (parent.type === 'end') return state;
      
      const newNodeId = generateId();
      const newNode: WorkflowNode = createNode(newNodeId, nodeType, parentId, port);
      
      // Clone current state for modification
      const newPresent = cloneState(present);
      const parentNode = newPresent.nodes[parentId];
      
      // Get current child at this port (if any) to re-attach
      let existingChildId: string | null = null;
      
      if (parentNode.type === 'start' || parentNode.type === 'action') {
        existingChildId = parentNode.next;
        (parentNode as StartNode | ActionNode).next = newNodeId;
      } else if (parentNode.type === 'branch') {
        existingChildId = (parentNode as BranchNode).branches[port as BranchKey];
        (parentNode as BranchNode).branches[port as BranchKey] = newNodeId;
      }
      
      // Add new node
      newPresent.nodes[newNodeId] = newNode;
      
      // If new node can have children and there was an existing child, connect it
      if (existingChildId && newNode.type !== 'end') {
        const existingChild = newPresent.nodes[existingChildId];
        if (existingChild) {
          // Update existing child's parent reference
          existingChild.parentId = newNodeId;
          existingChild.parentPort = newNode.type === 'branch' ? 'true' : 'next';
          
          // Connect new node to existing child
          if (newNode.type === 'action') {
            (newPresent.nodes[newNodeId] as ActionNode).next = existingChildId;
          } else if (newNode.type === 'branch') {
            (newPresent.nodes[newNodeId] as BranchNode).branches.true = existingChildId;
          }
        }
      }
      
      return {
        past: [...state.past, cloneState(present)],
        present: newPresent,
        future: [],
      };
    }
    
    case 'DELETE_NODE': {
      const { nodeId } = action.payload;
      const present = state.present;
      const node = present.nodes[nodeId];
      
      if (!node) return state;
      
      // Cannot delete Start node
      if (node.type === 'start') return state;
      
      const newPresent = cloneState(present);
      const nodeToDelete = newPresent.nodes[nodeId];
      const parentId = nodeToDelete.parentId;
      const parentPort = nodeToDelete.parentPort;
      
      if (!parentId || !parentPort) return state;
      
      const parent = newPresent.nodes[parentId];
      if (!parent) return state;
      
      // Get the child(ren) of the node being deleted
      const childIds = getChildIds(nodeToDelete);
      
      // Determine which child to connect to parent
      let childToConnect: string | null = null;
      
      if (childIds.length === 1) {
        // Simple case: one child
        childToConnect = childIds[0];
      } else if (childIds.length > 1) {
        // Branch node being deleted: prefer 'true' branch
        if (nodeToDelete.type === 'branch') {
          childToConnect = (nodeToDelete as BranchNode).branches.true || 
                          (nodeToDelete as BranchNode).branches.false;
          
          // Remove the orphaned branch's descendants
          const orphanedChild = childToConnect === (nodeToDelete as BranchNode).branches.true
            ? (nodeToDelete as BranchNode).branches.false
            : (nodeToDelete as BranchNode).branches.true;
          
          if (orphanedChild) {
            removeDescendants(newPresent.nodes, orphanedChild);
            delete newPresent.nodes[orphanedChild];
          }
        }
      }
      
      // Update parent's connection
      if (parent.type === 'start' || parent.type === 'action') {
        (parent as StartNode | ActionNode).next = childToConnect;
      } else if (parent.type === 'branch') {
        (parent as BranchNode).branches[parentPort as BranchKey] = childToConnect;
      }
      
      // Update child's parent reference
      if (childToConnect) {
        const child = newPresent.nodes[childToConnect];
        if (child) {
          child.parentId = parentId;
          child.parentPort = parentPort;
        }
      }
      
      // Delete the node
      delete newPresent.nodes[nodeId];
      
      return {
        past: [...state.past, cloneState(present)],
        present: newPresent,
        future: [],
      };
    }
    
    case 'UPDATE_LABEL': {
      const { nodeId, label } = action.payload;
      const present = state.present;
      
      if (!present.nodes[nodeId]) return state;
      
      const newPresent = cloneState(present);
      newPresent.nodes[nodeId].label = label;
      
      return {
        past: [...state.past, cloneState(present)],
        present: newPresent,
        future: [],
      };
    }
    
    case 'UNDO': {
      if (state.past.length === 0) return state;
      
      const previous = state.past[state.past.length - 1];
      const newPast = state.past.slice(0, -1);
      
      return {
        past: newPast,
        present: previous,
        future: [cloneState(state.present), ...state.future],
      };
    }
    
    case 'REDO': {
      if (state.future.length === 0) return state;
      
      const next = state.future[0];
      const newFuture = state.future.slice(1);
      
      return {
        past: [...state.past, cloneState(state.present)],
        present: next,
        future: newFuture,
      };
    }
    
    case 'RESET': {
      return initialHistoryState;
    }
    
    default:
      return state;
  }
};

// Helper to create a new node
const createNode = (
  id: string,
  type: Exclude<NodeType, 'start'>,
  parentId: string,
  parentPort: BranchKey | 'next'
): WorkflowNode => {
  const baseNode = {
    id,
    parentId,
    parentPort,
  };
  
  switch (type) {
    case 'action':
      return {
        ...baseNode,
        type: 'action',
        label: 'New Action',
        next: null,
      } as ActionNode;
    case 'branch':
      return {
        ...baseNode,
        type: 'branch',
        label: 'Condition',
        branches: { true: null, false: null },
      } as BranchNode;
    case 'end':
      return {
        ...baseNode,
        type: 'end',
        label: 'End',
      } as WorkflowNode;
    default:
      throw new Error(`Unknown node type: ${type}`);
  }
};

// Custom hook
export const useWorkflowState = () => {
  const [state, dispatch] = useReducer(workflowReducer, initialHistoryState);
  
  const addNode = useCallback((
    parentId: string,
    port: BranchKey | 'next',
    nodeType: Exclude<NodeType, 'start'>
  ) => {
    dispatch({ type: 'ADD_NODE', payload: { parentId, port, nodeType } });
  }, []);
  
  const deleteNode = useCallback((nodeId: string) => {
    dispatch({ type: 'DELETE_NODE', payload: { nodeId } });
  }, []);
  
  const updateLabel = useCallback((nodeId: string, label: string) => {
    dispatch({ type: 'UPDATE_LABEL', payload: { nodeId, label } });
  }, []);
  
  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, []);
  
  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
  }, []);
  
  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);
  
  const saveToConsole = useCallback(() => {
    console.log('=== WORKFLOW STATE ===');
    console.log(JSON.stringify(state.present, null, 2));
    console.log('======================');
  }, [state.present]);
  
  return {
    workflow: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    addNode,
    deleteNode,
    updateLabel,
    undo,
    redo,
    reset,
    saveToConsole,
  };
};
