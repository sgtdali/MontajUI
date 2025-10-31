import type { Node, Edge } from '@xyflow/react';

// === FRONTEND TYPES (React Flow) ===

export type AppNodeData = {
  label: string;
  completion?: number;
  department?: string;
  duration?: number | string;
  parentNodeId?: string | null;
};

export type AppNode = Node<AppNodeData, 'custom' | 'grup' | 'input' | 'output' | 'default'>;

export type AppEdge = Edge;

// === BACKEND TYPES (Veritabanı Modelleri) ===

export interface BackendNode {
  nodeID: string;
  projeID: number;
  tip: string;
  nodeAdi: string;
  x_Pozisyonu: number;
  y_Pozisyonu: number;
  parentNodeId: string | null;
  dataJson: string;
}

export interface BackendEdge {
  edgeID: string;
  projeID: number;
  kaynakNodeID: string;
  hedefNodeID: string;
}

export interface FlowDataResponse {
  nodes: BackendNode[];
  edges: BackendEdge[];
}

export interface FlowDataPayload {
  nodes: BackendNode[];
  edges: BackendEdge[];
}

// === TÜR DÖNÜŞÜM FONKSİYONLARI ===

export const mapBackendNodeToFrontend = (beNode: BackendNode): AppNode => {
  let nodeData: AppNodeData;

  try {
    nodeData = beNode.dataJson ? JSON.parse(beNode.dataJson) : { label: beNode.nodeAdi };
  } catch (error) {
    console.warn(`Node ${beNode.nodeID} için DataJson parse edilemedi:`, beNode.dataJson, error);
    nodeData = { label: beNode.nodeAdi };
  }

  nodeData.label = beNode.nodeAdi;
  nodeData.parentNodeId = beNode.parentNodeId ?? null;

  const mappedNode = {
    id: beNode.nodeID,
    type: beNode.tip || 'custom',
    position: { x: beNode.x_Pozisyonu, y: beNode.y_Pozisyonu },
    parentNode: beNode.parentNodeId ?? undefined,
    data: nodeData,
  } as AppNode;

  (mappedNode as any).parentId = beNode.parentNodeId ?? undefined;

  return mappedNode;
};

export const mapFrontendNodeToBackend = (feNode: AppNode, projeID: number): BackendNode => {
  const { label, parentNodeId: dataParentNodeId, ...restData } = feNode.data;
  const parentNodeId =
    (feNode as any).parentId !== undefined
      ? (feNode as any).parentId
      : dataParentNodeId ?? null;

  return {
    nodeID: feNode.id,
    projeID,
    tip: feNode.type || 'custom',
    nodeAdi: label,
    x_Pozisyonu: feNode.position.x,
    y_Pozisyonu: feNode.position.y,
    parentNodeId,
    dataJson: JSON.stringify(restData),
  };
};

export const mapBackendEdgeToFrontend = (beEdge: BackendEdge): AppEdge => {
  return {
    id: beEdge.edgeID,
    source: beEdge.kaynakNodeID,
    target: beEdge.hedefNodeID,
  };
};

export const mapFrontendEdgeToBackend = (feEdge: AppEdge, projeID: number): BackendEdge => {
  return {
    edgeID: feEdge.id,
    projeID,
    kaynakNodeID: feEdge.source,
    hedefNodeID: feEdge.target,
  };
};
