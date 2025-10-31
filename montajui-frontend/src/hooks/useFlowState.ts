import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  useNodesState,
  useEdgesState,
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

const ROOT_PARENT_ID: string | null = null;
const ROOT_CACHE_KEY = 'root';

export interface BreadcrumbItem {
  id: string | null;
  label: string;
}

const useFlowState = (projectId: string | undefined) => {
  const [nodes, setNodes, internalOnNodesChange] = useNodesState<AppNode>([]);
  const [edges, setEdges, internalOnEdgesChange] = useEdgesState<AppEdge>([]);
  const [reactFlowInstance, setReactFlowInstance] =
    useState<ReactFlowInstance | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentParentId, setCurrentParentId] =
    useState<string | null>(ROOT_PARENT_ID);

  const [projectName] = useState('Project Root');
  const [breadcrumbStack, setBreadcrumbStack] = useState<BreadcrumbItem[]>([
    { id: ROOT_PARENT_ID, label: 'Project Root' },
  ]);

  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [flowCache, setFlowCache] = useState<
    Record<string, { nodes: AppNode[]; edges: AppEdge[] }>
  >({});

  const projectIdNum = useMemo(() => {
    if (!projectId) return undefined;
    const parsed = Number.parseInt(projectId, 10);
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [projectId]);

  useEffect(() => {
    setBreadcrumbStack([{ id: ROOT_PARENT_ID, label: projectName }]);
    setCurrentParentId(ROOT_PARENT_ID);
    setFlowCache({});
  }, [projectIdNum, projectName]);

  const loadFlowFromBackend = useCallback(
    async (parentId: string | null) => {
      const cacheKey = parentId ?? ROOT_CACHE_KEY;

      if (flowCache[cacheKey]) {
        const { nodes: cachedNodes, edges: cachedEdges } = flowCache[cacheKey];
        setNodes(cachedNodes);
        setEdges(cachedEdges);
        setIsInitialLoad(true);
        return;
      }

      if (!projectIdNum) {
        setIsLoading(false);
        setError("Geçersiz Proje ID'si.");
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await apiClient.get<FlowDataResponse>(
          `/api/flow/${projectIdNum}?parentNodeId=${parentId || ''}`
        );
        const data = response.data;
        const flowNodes = data.nodes.map(mapBackendNodeToFrontend);
        const flowEdges = data.edges.map(mapBackendEdgeToFrontend);

        setNodes(flowNodes);
        setEdges(flowEdges);
        setFlowCache((prev) => ({
          ...prev,
          [cacheKey]: { nodes: flowNodes, edges: flowEdges },
        }));
        setIsInitialLoad(true);
      } catch (err) {
        console.error('Akış verisi yüklenirken hata oluştu:', err);
        setError("Proje verisi yüklenemedi. Lütfen API'nin çalıştığından emin olun.");
      } finally {
        setIsLoading(false);
      }
    },
    [projectIdNum, setNodes, setEdges, flowCache]
  );

  useEffect(() => {
    loadFlowFromBackend(currentParentId);
  }, [currentParentId, loadFlowFromBackend]);

  useEffect(() => {
    if (reactFlowInstance && nodes.length > 0 && isInitialLoad) {
      setTimeout(() => {
        reactFlowInstance.fitView();
      }, 100);
      setIsInitialLoad(false);
    }
  }, [reactFlowInstance, nodes, isInitialLoad]);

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
      nodes: currentNodes.map((node) =>
        mapFrontendNodeToBackend(node as AppNode, projectIdNum)
      ),
      edges: currentEdges.map((edge) =>
        mapFrontendEdgeToBackend(edge, projectIdNum)
      ),
    };

    try {
      setError(null);
      await apiClient.post(`/api/flow/${projectIdNum}`, payload);
      alert('Proje başarıyla kaydedildi!');

      const cacheKey = currentParentId ?? ROOT_CACHE_KEY;
      setFlowCache((prev) => {
        const newCache = { ...prev };
        delete newCache[cacheKey];
        return newCache;
      });
    } catch (err) {
      console.error('Akış verisi kaydedilirken hata oluştu:', err);
      setError('Proje kaydedilemedi. Lütfen API bağlantınızı kontrol edin.');
    }
  }, [projectIdNum, reactFlowInstance, currentParentId]);

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => {
      internalOnNodesChange(changes as NodeChange<AppNode>[]);
    },
    [internalOnNodesChange]
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      internalOnEdgesChange(changes as EdgeChange<AppEdge>[]);
    },
    [internalOnEdgesChange]
  );

  const drillDown = useCallback(
    (nodeId: string, nodeLabel: string) => {
      const cacheKey = currentParentId ?? ROOT_CACHE_KEY;
      setFlowCache((prev) => ({
        ...prev,
        [cacheKey]: { nodes, edges },
      }));

      setBreadcrumbStack((prev) => {
        const last = prev[prev.length - 1];
        if (last?.id === nodeId) {
          return prev;
        }
        return [...prev, { id: nodeId, label: nodeLabel }];
      });
      setCurrentParentId(nodeId);
    },
    [nodes, edges, currentParentId]
  );

  const navigateToParent = useCallback(
    (targetId: string | null) => {
      if (targetId === currentParentId) {
        return;
      }

      const cacheKey = currentParentId ?? ROOT_CACHE_KEY;
      setFlowCache((prev) => ({
        ...prev,
        [cacheKey]: { nodes, edges },
      }));

      const targetIndex = breadcrumbStack.findIndex(
        (item) => item.id === targetId
      );
      if (targetIndex === -1) {
        return;
      }

      const nextStack = breadcrumbStack.slice(0, targetIndex + 1);
      setBreadcrumbStack(nextStack);
      setCurrentParentId(targetId);
    },
    [nodes, edges, currentParentId, breadcrumbStack]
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
    drillDown,
    navigateToParent,
    breadcrumbStack,
    projectName,
    currentParentId,
  };
};

export default useFlowState;
