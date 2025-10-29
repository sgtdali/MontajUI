import { useState, useCallback, useRef } from 'react';
import {
  addEdge,
  getConnectedEdges,
  useReactFlow,
  MarkerType,
} from '@xyflow/react';
import type { Edge, Connection, ReactFlowInstance, NodeTypes } from '@xyflow/react';
import type { AppNode, AppNodeData } from '../types/flow';
import { v4 as uuidv4 } from 'uuid';

type Params = {
  nodes: AppNode[];
  setNodes: React.Dispatch<React.SetStateAction<AppNode[]>>;
  edges: Edge[];
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  reactFlowInstance: ReactFlowInstance<AppNode, Edge> | null;
  setSelectedNode: (node: AppNode | null) => void;
  saveFlowToLocalStorage: () => void;
  nodeTypes: NodeTypes | undefined;
};

const isPointInBox = (
  point: { x: number; y: number },
  box: { x: number; y: number; width: number; height: number }
) => {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  );
};

export function useFlowInteractions({
  nodes,
  setNodes,
  edges,
  setEdges,
  reactFlowInstance,
  setSelectedNode,
  saveFlowToLocalStorage,
  nodeTypes,
}: Params) {
  const { getIntersectingNodes, screenToFlowPosition } = useReactFlow<AppNode, Edge>();
  const overlappingNodeRef = useRef<AppNode | null>(null);

  const [draggedNodeType, setDraggedNodeType] = useState<string | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [viewerNode, setViewerNode] = useState<AppNode | null>(null);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: 'smoothstep',
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color:'#0078d4',
              width: 20,
              height: 20,
            },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  const onDragStart = (event: React.DragEvent, nodeType: string, nodeLabel: string) => {
    setDraggedNodeType(nodeType);
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('application/label', nodeLabel);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');
      const label = event.dataTransfer.getData('application/label');
      if (!type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      let parentId: string | undefined = undefined;
      let relativePosition = { ...position } as { x: number; y: number };

      const groupNodes = nodes.filter((n: any) => n.type === 'grup');
      const targetGroup = groupNodes.find((groupNode: any) =>
        isPointInBox(position, {
          x: groupNode.position.x,
          y: groupNode.position.y,
          width: (groupNode as any).measured?.width || 0,
          height: (groupNode as any).measured?.height || 0,
        })
      );
      if (targetGroup) {
        parentId = targetGroup.id;
        relativePosition = {
          x: position.x - targetGroup.position.x,
          y: position.y - targetGroup.position.y,
        };
      }

      let newNodeData: AppNodeData;
      let newNodeId: string;

      if (type === 'grup') {
        newNodeId = uuidv4();
        newNodeData = {
          label: label,
        };
        parentId = undefined;
        relativePosition = position as any;
      } else {
        newNodeId = uuidv4();
        newNodeData = {
          label: label,
          completion: 0,
          department: 'Genel',
          duration: 0,
        };
      }

      const newNode: AppNode = {
        id: newNodeId as any,
        type: type as any,
        position: relativePosition as any,
        data: newNodeData as any,
        parentId: parentId as any,
        style: (type === 'grup') ? { width: 200, height: 150 } : undefined,
      };
      setNodes((nds) => nds.concat(newNode as any));
    },
    [screenToFlowPosition, setNodes, nodes]
  );

  const onNodeClick = useCallback((event: any, node: AppNode) => {
    setSelectedNode(node);
  }, [setSelectedNode]);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  const onNodeDoubleClick = useCallback((event: any, node: AppNode) => {
    if (node?.type === 'grup') {
      return;
    }
    setViewerNode(node);
    setIsViewerOpen(true);
  }, []);

  const onNodeDrag: (event: React.MouseEvent, node: AppNode) => void = useCallback(
    (event, dragNode) => {
      const overlappingNode = getIntersectingNodes(dragNode)?.find((n) => n.id !== dragNode.id);
      overlappingNodeRef.current = overlappingNode || null;
    },
    [getIntersectingNodes]
  );

  const onNodeDragStop: (event: React.MouseEvent, node: AppNode) => void = useCallback(
    (event, dragNode) => {
      if (dragNode.type === 'grup') {
        return; // Groups cannot be parented
      }

      if (!reactFlowInstance) {
        return;
      }

      // 1. Find intersection using the correct v12 hook signature
      //    Pass the current nodes array to avoid stale closure issues
      const intersectingNodes = getIntersectingNodes(dragNode, true, nodes);
      
      // Find the *first* valid group we are intersecting with
      const nextParentNode = intersectingNodes.find(
        (n) => n.type === 'grup' && n.id !== dragNode.id
      );

      const nextParentId = nextParentNode?.id;
      const previousParentId = dragNode.parentId;

      // 2. Do nothing if the parent hasn't changed
      if (previousParentId === nextParentId) {
        overlappingNodeRef.current = null;
        return;
      }

      // 3. Get absolute positions from the INTERNAL nodes
      const internalDragNode = reactFlowInstance.getInternalNode(dragNode.id);

      const dragAbs = (internalDragNode as any)?.internals?.positionAbsolute;
      if (!internalDragNode || !dragAbs) {
        console.error("Could not find internal node or its absolute position.");
        return; // Safety check
      }

      const dragNodeAbsPos = { ...dragAbs };

      setNodes((nds) => {
        return nds.map((n) => {
          if (n.id !== dragNode.id) return n;

          let newPosition: { x: number; y: number };

          if (nextParentNode) {
            // MOVING INTO A GROUP
            const internalNextParent = reactFlowInstance.getInternalNode(nextParentNode.id);
            const nextAbs = (internalNextParent as any)?.internals?.positionAbsolute;
            
            if (!internalNextParent || !nextAbs) {
                 console.error("Could not find internal parent node.");
                 return n; // Don't change anything if parent is invalid
            }
            
            // New position is the node's absolute pos MINUS the parent's absolute pos
            newPosition = {
              x: dragNodeAbsPos.x - nextAbs.x,
              y: dragNodeAbsPos.y - nextAbs.y,
            };
            
          } else {
            // MOVING OUT OF A GROUP
            newPosition = dragNodeAbsPos;
          }

          return {
            ...n,
            parentId: nextParentId, 
            position: newPosition,
          };
        });
      });

      overlappingNodeRef.current = null;
      saveFlowToLocalStorage();
    },
    // Add 'nodes' to the dependencies to ensure fresh references
    [reactFlowInstance, setNodes, getIntersectingNodes, saveFlowToLocalStorage, nodes]
  );

  const onNodesDelete = useCallback((nodesToDelete: AppNode[]) => {
    const toDeleteIds = new Set<string>(nodesToDelete.map((n) => n.id));

    // Cascade delete: include children of group nodes (and nested)
    let added = true;
    while (added) {
      added = false;
      for (const n of nodes) {
        if (n.parentId && toDeleteIds.has(n.parentId)) {
          if (!toDeleteIds.has(n.id)) {
            toDeleteIds.add(n.id);
            added = true;
          }
        }
      }
    }

    setNodes((nds) => nds.filter((n) => !toDeleteIds.has(n.id)) as AppNode[]);
    setEdges((eds) => eds.filter((e) => !toDeleteIds.has((e as any).source) && !toDeleteIds.has((e as any).target)));
  }, [nodes, setNodes, setEdges]);

  const onEdgesDelete = useCallback((edgesToDelete: Edge[]) => {
    // Ensure edges are removed from state (React Flow usually does this)
    const ids = new Set(edgesToDelete.map((e) => e.id));
    setEdges((eds) => eds.filter((e) => !ids.has(e.id)));
  }, [setEdges]);

  return {
    draggedNodeType,
    setDraggedNodeType,
    isViewerOpen,
    setIsViewerOpen,
    viewerNode,
    setViewerNode,
    onDragStart,
    onDragOver,
    onDrop,
    onConnect,
    onNodeClick,
    onPaneClick,
    onNodeDoubleClick,
    onNodeDrag,
    onNodeDragStop,
    onNodesDelete,
    onEdgesDelete,
  } as const;
}
