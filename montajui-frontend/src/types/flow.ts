import type { Node, Edge } from '@xyflow/react';

// === FRONTEND TYPES (React Flow) ===

export type AppNodeData = {
  label: string;
  completion?: number;
  department?: string;
  duration?: number | string;
  parentNodeId?: string | null;
  imagePath?: string | null;
  __isCritical?: boolean;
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
  dataJson?: string | null;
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
  let parsed: any = {};

  if (beNode.dataJson) {
    try {
      parsed = JSON.parse(beNode.dataJson);
    } catch (error) {
      console.warn(
        `Node ${beNode.nodeID} için DataJson parse edilemedi:`,
        beNode.dataJson,
        error
      );
      parsed = {};
    }
  }

  const parsedData =
    parsed && typeof parsed === 'object' && 'data' in parsed
      ? parsed.data ?? {}
      : parsed ?? {};

  const nodeData: AppNodeData = {
    ...(parsedData as AppNodeData),
    label: beNode.nodeAdi,
    parentNodeId: beNode.parentNodeId ?? null,
  };

  const mappedNode: AppNode = {
    id: beNode.nodeID,
    type: beNode.tip || 'custom',
    position: {
      x: Number(beNode.x_Pozisyonu),
      y: Number(beNode.y_Pozisyonu),
    },
    data: nodeData,
  };

  (mappedNode as any).parentId = beNode.parentNodeId ?? undefined;
  (mappedNode as any).parentNode = beNode.parentNodeId ?? undefined;

  if (parsed && typeof parsed === 'object') {
    if (parsed.style) {
      const styleObject = parsed.style as Record<string, unknown>;
      mappedNode.style = { ...styleObject };
      const { width, height } = styleObject as { width?: number; height?: number };
      if (typeof width === 'number') {
        (mappedNode as any).width = width;
      }
      if (typeof height === 'number') {
        (mappedNode as any).height = height;
      }
    }
    if (parsed.className) {
      mappedNode.className = parsed.className;
    }
    if (parsed.draggable !== undefined) {
      mappedNode.draggable = parsed.draggable;
    }
    if (parsed.selectable !== undefined) {
      mappedNode.selectable = parsed.selectable;
    }
    if (parsed.extent) {
      (mappedNode as any).extent = parsed.extent;
    }
    if (parsed.hidden !== undefined) {
      (mappedNode as any).hidden = parsed.hidden;
    }
  }

  return mappedNode;
};

export const mapFrontendNodeToBackend = (feNode: AppNode, projeID: number): BackendNode => {
  const {
    label,
    parentNodeId: dataParentNodeId,
    imagePath,
    __isCritical: _isCriticalIgnored,
    ...restData
  } = feNode.data ?? {};
  const parentNodeId =
    (feNode as any).parentId !== undefined
      ? (feNode as any).parentId
      : dataParentNodeId ?? null;

  const extras: Record<string, unknown> = {};
  const dataExtras: Record<string, unknown> = { ...restData };

  if (imagePath !== undefined) {
    dataExtras.imagePath = imagePath;
  }

  if (Object.keys(dataExtras).length > 0) {
    extras.data = dataExtras;
  }
  const styleExtras: Record<string, unknown> = feNode.style
    ? { ...feNode.style }
    : {};
  if (feNode.width !== undefined) {
    styleExtras.width = feNode.width;
  }
  if (feNode.height !== undefined) {
    styleExtras.height = feNode.height;
  }
  if (Object.keys(styleExtras).length > 0) {
    extras.style = styleExtras;
  }
  if (feNode.className) {
    extras.className = feNode.className;
  }
  if (feNode.draggable !== undefined) {
    extras.draggable = feNode.draggable;
  }
  if (feNode.selectable !== undefined) {
    extras.selectable = feNode.selectable;
  }
  if ((feNode as any).extent !== undefined) {
    extras.extent = (feNode as any).extent;
  }
  if ((feNode as any).hidden !== undefined) {
    extras.hidden = (feNode as any).hidden;
  }

  const dataJson =
    Object.keys(extras).length > 0 ? JSON.stringify(extras) : null;

  return {
    nodeID: feNode.id,
    projeID,
    tip: feNode.type || 'custom',
    nodeAdi: label,
    x_Pozisyonu: feNode.position.x,
    y_Pozisyonu: feNode.position.y,
    parentNodeId,
    dataJson,
  };
};

export const mapBackendEdgeToFrontend = (beEdge: BackendEdge): AppEdge => {
  let extra: Partial<AppEdge> = {};
  if (beEdge.dataJson) {
    try {
      extra = JSON.parse(beEdge.dataJson);
    } catch (error) {
      console.warn(`Edge ${beEdge.edgeID} için DataJson parse edilemedi:`, beEdge.dataJson, error);
    }
  }

  return {
    id: beEdge.edgeID,
    source: beEdge.kaynakNodeID,
    target: beEdge.hedefNodeID,
    ...extra,
  } as AppEdge;
};

export const mapFrontendEdgeToBackend = (feEdge: AppEdge, projeID: number): BackendEdge => {
  const extra: Record<string, unknown> = {};

  if (feEdge.type) extra.type = feEdge.type;
  if (feEdge.markerEnd) extra.markerEnd = feEdge.markerEnd;
  if (feEdge.markerStart) extra.markerStart = feEdge.markerStart;
  if (feEdge.style) extra.style = feEdge.style;
  if (feEdge.animated !== undefined) extra.animated = feEdge.animated;
  if (feEdge.label !== undefined) extra.label = feEdge.label;
  if (feEdge.data !== undefined) extra.data = feEdge.data;
  if (feEdge.sourceHandle !== undefined)
    extra.sourceHandle = feEdge.sourceHandle;
  if (feEdge.targetHandle !== undefined)
    extra.targetHandle = feEdge.targetHandle;
  if (feEdge.className) extra.className = feEdge.className;

  const serializedExtras = JSON.stringify(extra);

  return {
    edgeID: feEdge.id,
    projeID,
    kaynakNodeID: feEdge.source,
    hedefNodeID: feEdge.target,
    dataJson: serializedExtras,
  };
};
