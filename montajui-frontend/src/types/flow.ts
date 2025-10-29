import type { Node } from '@xyflow/react';

// App-wide node data shape used in React Flow
export type AppNodeData = {
  label: string;
  completion?: number;
  department?: string;
  duration?: number | string;
};

// Convenience type for nodes with our data
export type AppNode = Node<AppNodeData>;

