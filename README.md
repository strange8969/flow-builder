# Workflow Builder UI

A visual workflow builder React application that allows users to create, edit, and manage workflow diagrams with nodes and connections.

## Features

- **Visual Node-Based Editor** - Create workflows using a clean, intuitive interface
- **Multiple Node Types** - Start, Action, Branch (conditional), and End nodes
- **Inline Editing** - Click any node label to edit it in place
- **Smart Deletion** - Delete nodes with automatic flow reconnection
- **Undo/Redo** - Full history support with keyboard shortcuts (Ctrl+Z / Ctrl+Shift+Z)
- **Save to Console** - Export workflow as JSON (Ctrl+S)
- **Modern Dark Theme** - Beautiful, accessible design

## Technology Stack

- **React 18** with functional components and hooks
- **TypeScript** for type safety
- **Custom CSS** with Tailwind CSS utilities
- **Custom SVG** connectors (no diagram libraries)

## Data Model

The workflow uses a normalized data structure for efficient operations:

```typescript
interface WorkflowState {
  nodes: Record<NodeId, WorkflowNode>;  // Normalized node storage
  rootId: string;                        // ID of the Start node
}

interface WorkflowNode {
  id: string;
  type: 'start' | 'action' | 'branch' | 'end';
  label: string;
  parentId: string | null;               // For splice operations
  parentPort: 'next' | 'true' | 'false' | null;
  // Type-specific connections:
  next?: string | null;                  // For start/action nodes
  branches?: { true: string | null; false: string | null }; // For branch nodes
}
```

## Node Types

| Type | Description | Outgoing Connections |
|------|-------------|---------------------|
| **Start** | Root node, cannot be deleted | One (next) |
| **Action** | A single step/task | One (next) |
| **Branch** | Conditional decision | Two (true/false) |
| **End** | Final step | None |

## Delete Splice Behavior

When a node is deleted, the workflow maintains continuity:

1. **Node has ONE child** (Action/Start deleted):
   - Parent's connection port connects to the deleted node's child
   - Child's parent reference updated to grandparent

2. **Node has MULTIPLE children** (Branch deleted):
   - If parent supports single connection: connects to 'true' branch
   - Orphaned branches are removed recursively

3. **Node has NO children** (End deleted):
   - Parent's connection port becomes null

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + Z` | Undo |
| `Ctrl + Shift + Z` | Redo |
| `Ctrl + S` | Save to console |
| `Escape` | Cancel editing / close popover |
| `Enter` | Save label edit |

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Project Structure

```
src/
├── components/
│   └── workflow/
│       ├── WorkflowBuilder.tsx  # Main container
│       ├── WorkflowCanvas.tsx   # Canvas with tree rendering
│       ├── NodeCard.tsx         # Individual node component
│       ├── AddNodePopover.tsx   # Node type selection menu
│       ├── ConnectorLayer.tsx   # SVG connection lines
│       └── Toolbar.tsx          # Top navigation bar
├── hooks/
│   └── useWorkflowState.ts      # State management (useReducer)
├── types/
│   └── workflow.ts              # TypeScript definitions
└── pages/
    └── Index.tsx                # Entry point
```

## Accessibility

- Focusable buttons with visible focus rings
- ARIA labels on interactive elements
- Keyboard navigation support
- Semantic HTML structure
