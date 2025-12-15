import React, { useMemo, useRef, useState, useCallback } from "react";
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
    if (!isCriticalPathEnabled || criticalNodeIds.size === 0) {
      return nodes;
    }
    return nodes.map((node) => {
      if (!criticalNodeIds.has(node.id)) {
        return node;
      }
      return {
        ...node,
        data: {
          ...node.data,
          __isCritical: true,
        },
      };
    });
  }, [nodes, isCriticalPathEnabled, criticalNodeIds]);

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
        className: `${edge.className ?? ''} ${
          isCritical ? 'critical-edge' : 'edge-dim'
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
            <Background />
          </ReactFlow>

          <div className="node-floating-bar">
            <Card className="node-floating-card">
              <div className="floating-title">Dugum ekle</div>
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
              updateNodeDepartment={updateNodeDepartment}
              updateNodeCompletion={updateNodeCompletion}
              updateNodeDuration={updateNodeDuration}
              updateNodeImage={updateNodeImage}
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
