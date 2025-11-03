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
import type { AxiosError } from 'axios';

const sortNodesByHierarchy = (nodes: AppNode[]): AppNode[] => {
  const indexMap = new Map(nodes.map((node, index) => [node.id, index]));
  const depthCache = new Map<string, number>();

  const getParentId = (node: AppNode) =>
    (node as unknown as { parentId?: string | null }).parentId ?? null;

  const computeDepth = (node: AppNode | undefined, visited = new Set<string>()): number => {
    if (!node) {
      return 0;
    }

    if (depthCache.has(node.id)) {
      return depthCache.get(node.id)!;
    }

    if (visited.has(node.id)) {
      depthCache.set(node.id, 0);
      return 0;
    }

    visited.add(node.id);
    const parentId = getParentId(node);
    const parentNode = parentId ? nodes.find((n) => n.id === parentId) : undefined;
    const depth = parentNode ? computeDepth(parentNode, visited) + 1 : 0;
    visited.delete(node.id);
    depthCache.set(node.id, depth);
    return depth;
  };

  return [...nodes].sort((a, b) => {
    const depthA = computeDepth(a);
    const depthB = computeDepth(b);
    if (depthA !== depthB) {
      return depthA - depthB;
    }
    const indexA = indexMap.get(a.id) ?? 0;
    const indexB = indexMap.get(b.id) ?? 0;
    return indexA - indexB;
  });
};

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
        setNodes(sortNodesByHierarchy(cachedNodes));
        setEdges(cachedEdges);
        setIsInitialLoad(true);
        return;
      }

      if (!projectIdNum) {
        setIsLoading(false);
        setError("GeÃ§ersiz Proje ID'si.");
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const query = parentId ? `?parentNodeId=${encodeURIComponent(parentId)}` : '';
        const response = await apiClient.get<FlowDataResponse>(
          `/api/flow/${projectIdNum}${query}`
        );
        const data = response.data;
        const flowNodes = sortNodesByHierarchy(data.nodes.map(mapBackendNodeToFrontend));
        const flowEdges = data.edges.map(mapBackendEdgeToFrontend);

        setNodes(flowNodes);
        setEdges(flowEdges);
        setFlowCache((prev) => ({
          ...prev,
          [cacheKey]: { nodes: flowNodes, edges: flowEdges },
        }));
        setIsInitialLoad(true);
      } catch (err) {
        console.error('AkÄ±ÅŸ verisi yÃ¼klenirken hata oluÅŸtu:', err);
        setError("Proje verisi yÃ¼klenemedi. LÃ¼tfen API'nin Ã§alÄ±ÅŸtÄ±ÄŸÄ±ndan emin olun.");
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
      console.error("Gecersiz proje ID'si");
      setError('Gecersiz Proje ID\'si. Kayit yapilamadi.');
      return;
    }

    if (!reactFlowInstance) {
      console.warn('React Flow instance henuz hazir degil. Kayit yapilamadi.');
      return;
    }

    const cloneNode = (node: AppNode): AppNode => ({
      ...node,
      data: node.data ? { ...node.data } : node.data,
    });

    const cloneEdge = (edge: AppEdge): AppEdge => ({
      ...edge,
    });

    const makeCacheKey = (parentId: string | null) =>
      parentId ?? ROOT_CACHE_KEY;

    const aggregatedNodes = new Map<string, AppNode>();
    const aggregatedEdges = new Map<string, AppEdge>();
    const parentDataMap = new Map<
      string,
      { nodes: AppNode[]; edges: AppEdge[] }
    >();

    const includeData = (nodesList: AppNode[], edgesList: AppEdge[]) => {
      nodesList.forEach((node) => aggregatedNodes.set(node.id, node));
      edgesList.forEach((edge) => aggregatedEdges.set(edge.id, edge));
    };

    const queue: Array<string | null> = [ROOT_PARENT_ID];
    const processedKeys = new Set<string>();

    try {
      while (queue.length > 0) {
        const parentId = queue.shift() ?? ROOT_PARENT_ID;
        const cacheKey = makeCacheKey(parentId);
        if (processedKeys.has(cacheKey)) {
          continue;
        }
        processedKeys.add(cacheKey);

        let dataForParent: { nodes: AppNode[]; edges: AppEdge[] };

        if (parentId === currentParentId) {
          const currentNodes = (reactFlowInstance.getNodes() ?? []) as AppNode[];
          const currentEdges = (reactFlowInstance.getEdges() ?? []) as AppEdge[];
          dataForParent = {
            nodes: currentNodes.map(cloneNode),
            edges: currentEdges.map(cloneEdge),
          };
        } else if (flowCache[cacheKey]) {
          dataForParent = {
            nodes: flowCache[cacheKey].nodes.map(cloneNode),
            edges: flowCache[cacheKey].edges.map(cloneEdge),
          };
        } else {
          const childQuery = parentId
            ? `?parentNodeId=${encodeURIComponent(parentId)}`
            : '';
          const response = await apiClient.get<FlowDataResponse>(
            `/api/flow/${projectIdNum}${childQuery}`
          );
          const fetchedNodes = response.data.nodes.map(mapBackendNodeToFrontend);
          const fetchedEdges = response.data.edges.map(mapBackendEdgeToFrontend);
          dataForParent = {
            nodes: fetchedNodes.map(cloneNode),
            edges: fetchedEdges.map(cloneEdge),
          };
        }

        parentDataMap.set(cacheKey, dataForParent);
        includeData(dataForParent.nodes, dataForParent.edges);

        dataForParent.nodes
          .filter((node) => node.type === 'grup')
          .forEach((groupNode) => {
            const childKey = makeCacheKey(groupNode.id);
            if (!processedKeys.has(childKey)) {
              queue.push(groupNode.id);
            }
          });
      }

      Object.entries(flowCache).forEach(([cacheKey, data]) => {
        if (!parentDataMap.has(cacheKey)) {
          const clonedNodes = data.nodes.map(cloneNode);
          const clonedEdges = data.edges.map(cloneEdge);
          parentDataMap.set(cacheKey, {
            nodes: clonedNodes,
            edges: clonedEdges,
          });
          includeData(clonedNodes, clonedEdges);
        }
      });

      const payload: FlowDataPayload = {
        nodes: Array.from(aggregatedNodes.values()).map((node) =>
          mapFrontendNodeToBackend(node, projectIdNum)
        ),
        edges: Array.from(aggregatedEdges.values()).map((edge) =>
          mapFrontendEdgeToBackend(edge, projectIdNum)
        ),
      };

      setError(null);
      await apiClient.post(`/api/flow/${projectIdNum}`, payload);
      alert('Proje basariyla kaydedildi!');

      setFlowCache(Object.fromEntries(parentDataMap));
    } catch (err) {
      const axiosErr = err as AxiosError<any>;
      const status = axiosErr.response?.status;
      const responseMessage =
        axiosErr.response?.data?.message ||
        axiosErr.response?.data?.Message ||
        axiosErr.response?.data?.error;
      console.error(
        'Akis verisi kaydedilirken hata olustu:',
        status,
        responseMessage,
        err
      );
      setError(
        responseMessage ||
          (axiosErr.message
            ? `Kayit sirasinda hata: ${axiosErr.message}`
            : 'Proje kaydedilemedi. Lutfen API baglantinizi kontrol edin.')
      );
    }
  }, [projectIdNum, reactFlowInstance, currentParentId, flowCache, setFlowCache]);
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
