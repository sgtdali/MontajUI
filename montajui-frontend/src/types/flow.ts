import type { Node, Edge } from '@xyflow/react';

// === FRONTEND TYPES (React Flow) ===

// App-wide node data shape used in React Flow
// Bu, sizin 'stabil' versiyondaki orijinal tanımınızdı.
export type AppNodeData = {
  label: string;
  completion?: number;
  department?: string;
  duration?: number | string;
};

// React Flow için Node tipi (Frontend)
export type AppNode = Node<AppNodeData, 'custom' | 'grup' | 'input' | 'output' | 'default'>;

// React Flow için Edge tipi (Frontend)
export type AppEdge = Edge;

// === BACKEND TYPES (Veritabanı Modelleri) ===
// Bunlar FlowController.cs'deki Node.cs ve Edge.cs ile eşleşir

// Backend'den gelen Node modeline karşılık gelen tip
export interface BackendNode {
  nodeID: string;
  projeID: number;
  tip: string; // 'custom', 'grup', 'input', 'output', 'default'
  nodeAdi: string; // React Flow 'label' ile eşleşecek
  x_Pozisyonu: number;
  y_Pozisyonu: number;
  dataJson: string; // AppNodeData'nın (duration, completion vb.) JSON string hali
}

// Backend'den gelen Edge modeline karşılık gelen tip
export interface BackendEdge {
  edgeID: string;
  projeID: number;
  kaynakNodeID: string;
  hedefNodeID: string;
}

// Backend API'sinden (GetFlow) dönen tüm verinin şekli
export interface FlowDataResponse {
  nodes: BackendNode[];
  edges: BackendEdge[];
}

// Backend API'sine (SaveFlow) gönderilecek verinin şekli
export interface FlowDataPayload {
  nodes: BackendNode[];
  edges: BackendEdge[];
}


// === TİP DÖNÜŞÜM FONKSİYONLARI ===

/**
 * Backend'den gelen Node modelini React Flow'un anlayacağı AppNode modeline çevirir.
 */
export const mapBackendNodeToFrontend = (beNode: BackendNode): AppNode => {
  let nodeData: AppNodeData;
  try {
    // DataJson'ı parse et, eğer boşsa veya hatalıysa varsayılan bir obje kullan
    nodeData = beNode.dataJson ? JSON.parse(beNode.dataJson) : { label: beNode.nodeAdi };
  } catch (error) {
    console.warn(`Node ${beNode.nodeID} için DataJson parse edilemedi:`, beNode.dataJson, error);
    nodeData = { label: beNode.nodeAdi };
  }

  // Backend'in nodeAdi'sini her zaman data.label'a eşitle
  nodeData.label = beNode.nodeAdi;

  return {
    id: beNode.nodeID,
    type: beNode.tip || 'custom', // Tip boşsa varsayılan 'custom'
    position: { x: beNode.x_Pozisyonu, y: beNode.y_Pozisyonu },
    data: nodeData,
  };
};

/**
 * React Flow'daki AppNode modelini Backend'e gönderilecek BackendNode modeline çevirir.
 */
export const mapFrontendNodeToBackend = (feNode: AppNode, projeID: number): BackendNode => {
  // data içindeki 'label'ı ayır, geri kalanını JSON'a çevir
  const { label, ...restData } = feNode.data;
  
  return {
    nodeID: feNode.id,
    projeID: projeID,
    tip: feNode.type || 'custom',
    nodeAdi: label, // Ana node adı olarak data.label'ı kullan
    x_Pozisyonu: feNode.position.x,
    y_Pozisyonu: feNode.position.y,
    dataJson: JSON.stringify(restData), // Kalan datayı (duration, completion vb.) JSON string olarak kaydet
  };
};

/**
 * Backend'den gelen Edge modelini React Flow'un anlayacağı AppEdge modeline çevirir.
 */
export const mapBackendEdgeToFrontend = (beEdge: BackendEdge): AppEdge => {
  return {
    id: beEdge.edgeID,
    source: beEdge.kaynakNodeID,
    target: beEdge.hedefNodeID,
  };
};

/**
 * React Flow'daki AppEdge modelini Backend'e gönderilecek BackendEdge modeline çevirir.
 */
export const mapFrontendEdgeToBackend = (feEdge: AppEdge, projeID: number): BackendEdge => {
  return {
    edgeID: feEdge.id,
    projeID: projeID,
    kaynakNodeID: feEdge.source,
    hedefNodeID: feEdge.target,
  };
};
