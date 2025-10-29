// src/hooks/useFlowState.ts
import { useState, useEffect, useCallback } from 'react';
import {
  Node,
  Edge,
  applyNodeChanges,
  applyEdgeChanges,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  addEdge,
} from '@xyflow/react';
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig'; // API config'i import et

// C# Backend'den gelen Node modelimizle eşleşen tip
interface ApiNode {
  nodeID: string;
  projeID: number;
  nodeAdi: string;
  tip: string;
  x_Pozisyonu: number;
  y_Pozisyonu: number;
}

// C# Backend'den gelen Edge modelimizle eşleşen tip
interface ApiEdge {
  edgeID: string;
  projeID: number;
  kaynakNodeID: string;
  hedefNodeID: string;
}

// C# API verisini React Flow'un anlayacağı formata dönüştür
const mapApiToFlow = (nodes: ApiNode[], edges: ApiEdge[]) => {
  const flowNodes: Node[] = nodes.map(n => ({
    id: n.nodeID,
    type: n.tip,
    position: { x: n.x_Pozisyonu, y: n.y_Pozisyonu },
    data: { label: n.nodeAdi },
  }));
  
  const flowEdges: Edge[] = edges.map(e => ({
    id: e.edgeID,
    source: e.kaynakNodeID,
    target: e.hedefNodeID,
  }));
  
  return { flowNodes, flowEdges };
};

// Hook artık projectId alacak
export const useFlowState = (projectId: string | undefined) => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Veritabanından Yükleme
  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      setError("Proje ID'si bulunamadı.");
      return;
    }

    const fetchFlow = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE_URL}/api/flow/${projectId}`);
        const { nodes: apiNodes, edges: apiEdges } = response.data;
        
        // API verisini React Flow formatına çevir
        const { flowNodes, flowEdges } = mapApiToFlow(apiNodes, apiEdges);
        
        setNodes(flowNodes);
        setEdges(flowEdges);
        setError(null);
      } catch (err) {
        console.error("Akış verisi çekilirken hata:", err);
        setError("Proje akışı yüklenemedi.");
      } finally {
        setLoading(false);
      }
    };

    fetchFlow();
  }, [projectId]); // Sadece projectId değiştiğinde çalış

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [setNodes]
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [setEdges]
  );

  const onConnect: OnConnect = useCallback(
    (connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  );

  return {
    nodes,
    edges,
    setNodes,
    setEdges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    loading,
    error,
  };
};
