import { useState, useEffect, useCallback } from 'react';
import {
    useNodesState,
    useEdgesState,
    Edge,
} from '@xyflow/react';
import type { AppNode } from '../types/flow';

const useFlowState = (projectId: string) => {
    const flowKey = `montajui-flow-${projectId}`;

    const getInitialState = (): { nodes: AppNode[], edges: Edge[] } => {
        const flowState = localStorage.getItem(flowKey);
        if (flowState) {
            try {
                const parsedState = JSON.parse(flowState);
                return {
                    nodes: parsedState.nodes || [],
                    edges: parsedState.edges || [],
                };
            } catch (error) {
                console.error("Error parsing flow state from localStorage:", error);
                return { nodes: [], edges: [] };
            }
        }
        return { nodes: [], edges: [] };
    };

    const initialState = getInitialState();

    const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>(initialState.nodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialState.edges);
    const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

    const saveFlowToLocalStorage = useCallback(() => {
        if (reactFlowInstance) {
            const flow = reactFlowInstance.toObject();
            localStorage.setItem(flowKey, JSON.stringify(flow));
        }
    }, [reactFlowInstance, flowKey]);

    useEffect(() => {
        saveFlowToLocalStorage();
    }, [nodes, edges, saveFlowToLocalStorage]);

    return {
        nodes,
        setNodes,
        onNodesChange,
        edges,
        setEdges,
        onEdgesChange,
        reactFlowInstance,
        setReactFlowInstance,
        saveFlowToLocalStorage,
    };
};

export default useFlowState;
