
import { useState, useMemo, useCallback } from 'react';
import { Edge } from '@xyflow/react';
import type { AppNode } from '../types/flow';

const useNodeInspector = ({ nodes, edges, setNodes }: { nodes: AppNode[], edges: Edge[], setNodes: (nodes: AppNode[] | ((nodes: AppNode[]) => AppNode[])) => void }) => {
    const [selectedNode, setSelectedNode] = useState<AppNode | null>(null);

    const predecessors = useMemo(() => {
        if (!selectedNode) return [];
        return edges
            .filter((edge) => edge.target === selectedNode.id)
            .map((edge) => nodes.find((node) => node.id === edge.source))
            .filter((node): node is AppNode => node !== undefined);
    }, [selectedNode, nodes, edges]);

    const successors = useMemo(() => {
        if (!selectedNode) return [];
        return edges
            .filter((edge) => edge.source === selectedNode.id)
            .map((edge) => nodes.find((node) => node.id === edge.target))
            .filter((node): node is AppNode => node !== undefined);
    }, [selectedNode, nodes, edges]);

    const updateNodeLabel = useCallback((nodeId: string, label: string) => {
        setNodes((nds) =>
            nds.map((node) =>
                node.id === nodeId ? { ...node, data: { ...node.data, label } } : node
            )
        );
    }, [setNodes]);

    const updateNodeDepartment = useCallback((nodeId: string, department: string) => {
        setNodes((nds) =>
            nds.map((node) =>
                node.id === nodeId ? { ...node, data: { ...node.data, department } } : node
            )
        );
    }, [setNodes]);

    const updateNodeCompletion = useCallback((nodeId: string, completion: number) => {
        setNodes((nds) =>
            nds.map((node) =>
                node.id === nodeId ? { ...node, data: { ...node.data, completion } } : node
            )
        );
    }, [setNodes]);

    const updateNodeDuration = useCallback((nodeId: string, duration: number) => {
        setNodes((nds) =>
            nds.map((node) =>
                node.id === nodeId ? { ...node, data: { ...node.data, duration } } : node
            )
        );
    }, [setNodes]);

    return {
        selectedNode,
        setSelectedNode,
        predecessors,
        successors,
        updateNodeLabel,
        updateNodeDepartment,
        updateNodeCompletion,
        updateNodeDuration,
    };
};

export default useNodeInspector;
