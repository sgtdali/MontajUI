import { useState, useEffect, useCallback } from 'react';
import {
  useNodesState,
  useEdgesState,
  useReactFlow,
  type ReactFlowInstance,
  type OnNodesChange,
  type OnEdgesChange,
  type NodeChange,
  type EdgeChange,
} from '@xyflow/react';
import type { AppNode, AppEdge } from '../types/flow';
import {
  mapBackendNodeToFrontend,
  mapBackendEdgeToFrontend,
  mapFrontendNodeToBackend,
  mapFrontendEdgeToBackend,
  type FlowDataResponse,
  type FlowDataPayload,
} from '../types/flow';
import apiClient from '../apiConfig';

const useFlowState = (projectId: string | undefined) => {
  const [nodes, setNodes, _onNodesChange] = useNodesState<AppNode>([]);
  const [edges, setEdges, _onEdgesChange] = useEdgesState<AppEdge>([]);
  const [reactFlowInstance, setReactFlowInstance] =
    useState<ReactFlowInstance | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { setViewport } = useReactFlow();

  const projectIdNum = projectId ? parseInt(projectId, 10) : undefined;

  useEffect(() => {
    if (!projectIdNum) {
      setIsLoading(false);
      setError('Geçersiz Proje ID\'si.');
      return;
    }

    const fetchFlow = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiClient.get<FlowDataResponse>(`/api/flow/${projectIdNum}`);
        const data = response.data;
        const flowNodes = data.nodes.map(mapBackendNodeToFrontend);
        const flowEdges = data.edges.map(mapBackendEdgeToFrontend);

        setNodes(flowNodes);
        setEdges(flowEdges);

        setTimeout(() => {
          reactFlowInstance?.fitView();
        }, 100);
      } catch (err) {
        console.error('Akış verisi yüklenirken hata oluştu:', err);
        setError("Proje verisi yüklenemedi. Lütfen API'nin çalıştığından emin olun.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchFlow();
  }, [projectIdNum, setNodes, setEdges, reactFlowInstance, setViewport]);

  const saveFlowToBackend = useCallback(async () => {
    if (!projectIdNum) {
      console.error('Geçersiz proje ID\'si');
      setError('Geçersiz Proje ID\'si. Kayıt yapılamadı.');
      return;
    }

    if (!reactFlowInstance) {
      console.warn('React Flow instance henüz hazır değil. Kayıt yapılamadı.');
      return;
    }

    const currentNodes = reactFlowInstance.getNodes();
    const currentEdges = reactFlowInstance.getEdges();

    const payload: FlowDataPayload = {
      nodes: currentNodes.map((node) => mapFrontendNodeToBackend(node as AppNode, projectIdNum)),
      edges: currentEdges.map((edge) => mapFrontendEdgeToBackend(edge, projectIdNum)),
    };

    try {
      setError(null);
      await apiClient.post(`/api/flow/${projectIdNum}`, payload);
      alert('Proje başarıyla kaydedildi!');
    } catch (err) {
      console.error('Akış verisi kaydedilirken hata oluştu:', err);
      setError('Proje kaydedilemedi. Lütfen API bağlantınızı kontrol edin.');
    }
  }, [projectIdNum, reactFlowInstance]);

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => {
      _onNodesChange(changes as NodeChange<AppNode>[]);
    },
    [_onNodesChange]
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      _onEdgesChange(changes as EdgeChange<AppEdge>[]);
    },
    [_onEdgesChange]
  );

  return {
    nodes,
    setNodes,
    onNodesChange,
    edges,
    setEdges,
    onEdgesChange,
    setReactFlowInstance,
    isLoading,
    error,
    saveFlowToBackend,
  };
};

export default useFlowState;
