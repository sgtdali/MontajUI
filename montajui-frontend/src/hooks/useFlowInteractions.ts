import { useState, useCallback, useRef } from 'react';
import { useReactFlow } from '@xyflow/react';
import type { Edge, ReactFlowInstance, Node as RFNode } from '@xyflow/react';
import type { AppNode, AppNodeData } from '../types/flow';
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig';
import { v4 as uuidv4 } from 'uuid';

// Basitleştirilmiş etkileşim hook'u: NodeEditor'ın ihtiyaçlarını döner
export function useFlowInteractions(
  nodes: AppNode[],
  setNodes: React.Dispatch<React.SetStateAction<AppNode[]>>,
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>,
) {
  const { getIntersectingNodes, screenToFlowPosition } = useReactFlow<AppNode, Edge>();
  const overlappingNodeRef = useRef<AppNode | null>(null);

  const reactFlowWrapper = useRef<HTMLDivElement | null>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance<AppNode, Edge> | null>(null);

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

      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });

      const groupNodes = nodes.filter((n: any) => n.type === 'grup');
      const targetGroup = groupNodes.find((groupNode: any) => {
        const w = (groupNode as any).measured?.width || 0;
        const h = (groupNode as any).measured?.height || 0;
        const x = groupNode.position.x;
        const y = groupNode.position.y;
        return position.x >= x && position.x <= x + w && position.y >= y && position.y <= y + h;
      });

      let parentId: string | undefined = targetGroup?.id;
      const relativePosition = parentId
        ? { x: position.x - (targetGroup as any).position.x, y: position.y - (targetGroup as any).position.y }
        : position;

      const newNodeId = uuidv4();
      const newNodeData: AppNodeData = { label: label || 'Yeni İşlem' } as any;

      const newNode: AppNode = {
        id: newNodeId,
        type,
        position: relativePosition as any,
        data: newNodeData,
        parentId,
        zIndex: parentId ? 1 : 0,
        className: '',
      } as AppNode;

      setNodes((nds) => nds.concat(newNode));
    },
    [nodes, screenToFlowPosition, setNodes]
  );

  const onNodeDragStop = useCallback((_: React.MouseEvent, dragNode: AppNode) => {
    if (dragNode.type === 'grup' || !reactFlowInstance) return;

    const intersectingNodes = getIntersectingNodes(dragNode, true, nodes);
    const nextParentNode = intersectingNodes.find((n) => n.type === 'grup' && n.id !== dragNode.id);
    const nextParentId = nextParentNode?.id;
    const previousParentId = (dragNode as any).parentId as string | undefined;

    if (previousParentId === nextParentId) {
      overlappingNodeRef.current = null;
      return;
    }

    const internalDragNode = reactFlowInstance.getInternalNode(dragNode.id as any);
    const dragAbs = (internalDragNode as any)?.internals?.positionAbsolute;
    if (!internalDragNode || !dragAbs) return;

    const dragNodeAbsPos = { ...dragAbs };
    setNodes((nds) =>
      (nds as any).map((n: any) => {
        if (n.id !== dragNode.id) return n;
        if (nextParentNode) {
          const internalNextParent = reactFlowInstance.getInternalNode(nextParentNode.id as any);
          const nextAbs = (internalNextParent as any)?.internals?.positionAbsolute;
          if (!internalNextParent || !nextAbs) return n;
          return {
            ...n,
            parentId: nextParentId,
            position: { x: dragNodeAbsPos.x - nextAbs.x, y: dragNodeAbsPos.y - nextAbs.y },
          };
        }
        return { ...n, parentId: undefined, position: dragNodeAbsPos };
      }) as any
    );

    overlappingNodeRef.current = null;
  }, [reactFlowInstance, getIntersectingNodes, nodes, setNodes]);

  const onConnectEnd = useCallback(() => {
    // İsteğe bağlı: bağlama bittiğinde yapılacak işler
  }, []);

  // --- Veritabanına kaydetme ---
  const saveFlowToDatabase = useCallback(async (projectId: string, flowNodes: RFNode[], flowEdges: Edge[]) => {
    if (!projectId) {
      console.error("Kaydetme hatası: Proje ID bulunamadı.");
      return;
    }

    const apiNodes = flowNodes.map(n => ({
      nodeID: n.id,
      projeID: parseInt(projectId),
      nodeAdi: (n as any).data?.label || '',
      tip: n.type || 'custom',
      x_Pozisyonu: n.position.x,
      y_Pozisyonu: n.position.y,
    }));

    const apiEdges = (flowEdges || []).map(e => ({
      edgeID: e.id,
      projeID: parseInt(projectId),
      kaynakNodeID: (e as any).source,
      hedefNodeID: (e as any).target,
    }));

    try {
      await axios.post(`${API_BASE_URL}/api/flow/${projectId}`, { nodes: apiNodes, edges: apiEdges });
      console.log('Akış başarıyla kaydedildi.');
    } catch (err) {
      console.error('Akış kaydedilirken hata:', err);
    }
  }, []);

  return {
    reactFlowWrapper,
    reactFlowInstance,
    setReactFlowInstance,
    onDragOver,
    onDrop,
    onNodeDragStop,
    onConnectEnd,
    overlappingNodeRef,
    saveFlowToDatabase,
  } as const;
}

