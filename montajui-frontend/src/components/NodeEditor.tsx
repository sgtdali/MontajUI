import React, { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
  ReactFlowInstance,
  NodeTypes,
  Edge,
  ConnectionMode,
  BackgroundVariant,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";
import "./NodeEditor.css";

import useFlowState from "../hooks/useFlowState";
import { useFlowInteractions } from "../hooks/useFlowInteractions";
import { useEditorActions } from "../hooks/useEditorActions";
import useNodeInspector from "../hooks/useNodeInspector";

import InspectorPanel from "./InspectorPanel";
import NodeEditorHeader from "./NodeEditorHeader";
import CustomNode from "./CustomNode";
import GrupNode from "./GrupNode";
import type { AppNode } from "../types/flow";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

function NodeEditorContent() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const [rfInstance, setRfInstance] =
    useState<ReactFlowInstance<AppNode, Edge> | null>(null);
  const [inspectorWidth, setInspectorWidth] = useState<number | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isSnapPressed, setIsSnapPressed] = useState(false);
  const isResizingInspector = useRef(false);

  const nodeTypes: NodeTypes = useMemo(
    () => ({
      custom: CustomNode,
      input: CustomNode,
      output: CustomNode,
      default: CustomNode,
      grup: GrupNode,
    }),
    []
  );

  const {
    nodes,
    setNodes,
    onNodesChange,
    edges,
    setEdges,
    onEdgesChange,
    isLoading,
    error,
    saveFlowToBackend,
    setReactFlowInstance,
    currentParentId,
    drillDown,
    navigateToParent,
    breadcrumbStack,
    projectName,
    isCriticalPathEnabled,
    setIsCriticalPathEnabled,
    criticalNodeIds,
    criticalEdgeIds,
    criticalPathError,
  } = useFlowState(projectId);

  const {
    selectedNode,
    setSelectedNode,
    predecessors,
    successors,
    updateNodeLabel,
    updateNodeDepartment,
    updateNodeCompletion,
    updateNodeDuration,
    updateNodeImage,
    updateNodeMachineType,
    updateNodeUtilities,
    updateNodeSpecification,
    updateNodeQuality,
  } = useNodeInspector({ nodes, edges, setNodes });

  const {
    onDragStart,
    onDragOver,
    onDrop,
    onConnect,
    onNodeClick,
    onPaneClick,
    onNodeDoubleClick,
    onNodeDrag,
    onNodeDragStop,
    onNodesDelete,
    onEdgesDelete,
  } = useFlowInteractions({
    nodes,
    setNodes,
    edges,
    setEdges,
    reactFlowInstance: rfInstance,
    setSelectedNode,
    nodeTypes,
    currentParentId,
    drillDown,
  });

  const { handleExportToMSProject, handleImportFromMSProject } = useEditorActions({
    reactFlowInstance: rfInstance,
    projectId: projectId!,
    setNodes,
    setEdges,
    projectName,
  });

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const displayNodes = useMemo(() => {
    const getParentId = (node: AppNode) =>
      (node as any).parentId ?? node.data?.parentNodeId ?? null;

    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const childrenByParent = new Map<string, string[]>();

    nodes.forEach((node) => {
      const parentId = getParentId(node);
      if (!parentId) return;
      const bucket = childrenByParent.get(parentId);
      if (bucket) {
        bucket.push(node.id);
      } else {
        childrenByParent.set(parentId, [node.id]);
      }
    });

    const collectDescendants = (groupId: string) => {
      const result = new Set<string>();
      const stack = [...(childrenByParent.get(groupId) ?? [])];
      while (stack.length) {
        const current = stack.pop()!;
        if (result.has(current)) continue;
        result.add(current);
        const next = childrenByParent.get(current);
        if (next) {
          next.forEach((child) => stack.push(child));
        }
      }
      return result;
    };

    const durationById = new Map<string, number>();
    nodes.forEach((node) => {
      const value = Number(node.data?.duration);
      durationById.set(node.id, Number.isFinite(value) ? value : 0);
    });

    const computeCriticalPathDays = (taskIds: Set<string>) => {
      if (taskIds.size === 0) {
        return 0;
      }
      const adj = new Map<string, string[]>();
      const indegree = new Map<string, number>();
      taskIds.forEach((id) => {
        adj.set(id, []);
        indegree.set(id, 0);
      });
      edges.forEach((edge) => {
        if (!taskIds.has(edge.source) || !taskIds.has(edge.target)) return;
        adj.get(edge.source)!.push(edge.target);
        indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);
      });
      const queue: string[] = [];
      indegree.forEach((deg, id) => {
        if (deg === 0) queue.push(id);
      });
      const order: string[] = [];
      while (queue.length) {
        const current = queue.shift()!;
        order.push(current);
        (adj.get(current) ?? []).forEach((next) => {
          indegree.set(next, (indegree.get(next) ?? 0) - 1);
          if ((indegree.get(next) ?? 0) === 0) {
            queue.push(next);
          }
        });
      }
      if (order.length !== taskIds.size) {
        order.splice(0, order.length, ...Array.from(taskIds));
      }
      const dist = new Map<string, number>();
      taskIds.forEach((id) => {
        dist.set(id, Math.max(0, durationById.get(id) ?? 0));
      });
      order.forEach((id) => {
        const base = dist.get(id) ?? 0;
        (adj.get(id) ?? []).forEach((next) => {
          const nextDur = Math.max(0, durationById.get(next) ?? 0);
          const cand = base + nextDur;
          if (cand > (dist.get(next) ?? 0)) {
            dist.set(next, cand);
          }
        });
      });
      let max = 0;
      dist.forEach((value) => {
        if (value > max) max = value;
      });
      return max;
    };

    const groupDurationById = new Map<string, number>();
    nodes.forEach((node) => {
      if (node.type !== "grup") return;
      const descendants = collectDescendants(node.id);
      const taskIds = new Set(
        Array.from(descendants).filter(
          (id) => nodeById.get(id)?.type !== "grup"
        )
      );
      groupDurationById.set(node.id, computeCriticalPathDays(taskIds));
    });

    if (!isCriticalPathEnabled || criticalNodeIds.size === 0) {
      return nodes.map((node) => ({
        ...node,
        data:
          node.type === "grup"
            ? { ...node.data, groupDurationDays: groupDurationById.get(node.id) ?? 0 }
            : node.data,
      }));
    }
    return nodes.map((node) => {
      if (!criticalNodeIds.has(node.id)) {
        return {
          ...node,
          data:
            node.type === "grup"
              ? { ...node.data, groupDurationDays: groupDurationById.get(node.id) ?? 0 }
              : node.data,
        };
      }
      return {
        ...node,
        data: {
          ...node.data,
          __isCritical: true,
          ...(node.type === "grup"
            ? { groupDurationDays: groupDurationById.get(node.id) ?? 0 }
            : {}),
        },
      };
    });
  }, [nodes, edges, isCriticalPathEnabled, criticalNodeIds]);

  const displayEdges = useMemo(() => {
    if (
      !isCriticalPathEnabled ||
      (criticalNodeIds.size === 0 && criticalEdgeIds.size === 0)
    ) {
      return edges;
    }
    return edges.map((edge) => {
      const isCritical = criticalEdgeIds.has(edge.id);
      return {
        ...edge,
        className: `${edge.className ?? ''} ${isCritical ? 'critical-edge' : 'edge-dim'
          }`.trim(),
        style: {
          ...(edge.style ?? {}),
          stroke: isCritical
            ? '#d9534f'
            : edge.style?.stroke ?? '#c3c8cf',
          strokeWidth: isCritical ? 3 : edge.style?.strokeWidth ?? 1.5,
        },
        animated: isCritical ? true : edge.animated,
      };
    });
  }, [edges, isCriticalPathEnabled, criticalEdgeIds, criticalNodeIds]);

  const onBackClick = () => navigate("/projects");

  const onInit = (instance: ReactFlowInstance<AppNode, Edge>) => {
    setRfInstance(instance);
    setReactFlowInstance(instance);
  };

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) {
        return false;
      }
      const tag = target.tagName.toLowerCase();
      return (
        tag === "input" ||
        tag === "textarea" ||
        target.isContentEditable
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }
      if (event.code === "Space") {
        if (!isSpacePressed) {
          event.preventDefault();
          setIsSpacePressed(true);
        }
      } else if (event.key === "Shift") {
        setIsSnapPressed(true);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        setIsSpacePressed(false);
        return;
      }
      if (event.key === "Shift") {
        setIsSnapPressed(false);
      }
    };

    const handleBlur = () => {
      setIsSpacePressed(false);
      setIsSnapPressed(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [isSpacePressed]);

  const startResizeInspector = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    isResizingInspector.current = true;
    const onMouseMove = (moveEvent: MouseEvent) => {
      const container = reactFlowWrapper.current?.parentElement;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const relativeX = moveEvent.clientX - rect.left;
      const maxWidth = rect.width * 0.6;
      const minWidth = 280;
      const nextWidth = Math.min(Math.max(rect.width - relativeX, minWidth), maxWidth);
      setInspectorWidth(nextWidth);
    };
    const onMouseUp = () => {
      isResizingInspector.current = false;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }, []);

  if (isLoading) {
    return (
      <div className="node-editor-layout node-editor-container">
        Proje yükleniyor...
      </div>
    );
  }

  if (error) {
    return (
      <div className="node-editor-layout node-editor-container error">
        {error}
      </div>
    );
  }

  return (
    <div className="node-editor-layout node-editor-container">
      <NodeEditorHeader
        onBackClick={onBackClick}
        onSaveClick={saveFlowToBackend}
        breadcrumbItems={breadcrumbStack}
        projectName={projectName}
        onBreadcrumbClick={navigateToParent}
        isCriticalPathEnabled={isCriticalPathEnabled}
        onToggleCriticalPath={(value) => setIsCriticalPathEnabled(value)}
        onExportMSProject={handleExportToMSProject}
        onImportMSProject={(file) => handleImportFromMSProject(file)}
        onTriggerImport={() => importInputRef.current?.click()}
        importInputRef={importInputRef}
      />

      {isCriticalPathEnabled && criticalPathError && (
        <div className="critical-path-error" role="alert">
          {criticalPathError}
        </div>
      )}

      <div className="editor-container">
        <div
          className="react-flow-wrapper"
          ref={reactFlowWrapper}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          <ReactFlow
            nodes={displayNodes}
            edges={displayEdges}
            nodeTypes={nodeTypes}
            connectionMode={ConnectionMode.Loose}
            minZoom={0.1}
            panOnDrag={isSpacePressed ? [0, 1] : [1]}
            selectionOnDrag
            snapToGrid={isSnapPressed}
            snapGrid={[10, 10]}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={onInit}
            fitView
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onNodeDoubleClick={onNodeDoubleClick}
            onNodeDrag={onNodeDrag as any}
            onNodeDragStop={onNodeDragStop as any}
            onNodesDelete={onNodesDelete as any}
            onEdgesDelete={onEdgesDelete as any}
          >
            <Controls />
            <Background gap={10} size={1} variant={BackgroundVariant.Lines} />
          </ReactFlow>

          <div className="node-floating-bar">
            <Card className="node-floating-card">

              <div className="floating-actions">
                <Button
                  variant="outline"
                  size="sm"
                  draggable
                  onDragStart={(event) =>
                    onDragStart(event as any, "default", "Montaj Adimi")
                  }
                >
                  Montaj Adimi
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  draggable
                  onDragStart={(event) => onDragStart(event as any, "grup", "Grup")}
                >
                  Grup (Alt Akis)
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {selectedNode && (
          <>
            <div
              className="inspector-resize-handle"
              role="presentation"
              onMouseDown={startResizeInspector}
            />
            <InspectorPanel
              selectedNode={selectedNode}
              predecessors={predecessors}
              successors={successors}
              updateNodeLabel={updateNodeLabel}
              updateNodeMachineType={updateNodeMachineType}
              updateNodeDepartment={updateNodeDepartment}
              updateNodeCompletion={updateNodeCompletion}
              updateNodeDuration={updateNodeDuration}
              updateNodeImage={updateNodeImage}
              updateNodeUtilities={updateNodeUtilities}
              updateNodeSpecification={updateNodeSpecification}
              updateNodeQuality={updateNodeQuality}
              isSimpleMode={false}
              style={inspectorWidth ? { width: inspectorWidth } : undefined}
            />
          </>
        )}
      </div>
    </div>
  );
}

function NodeEditor() {
  return (
    <ReactFlowProvider>
      <NodeEditorContent />
    </ReactFlowProvider>
  );
}

export default NodeEditor;
