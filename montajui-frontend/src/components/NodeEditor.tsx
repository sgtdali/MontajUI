﻿// src/components/NodeEditor.tsx
import React, { useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ReactFlow, Background, Controls, MiniMap, ReactFlowProvider } from "@xyflow/react";

import "@xyflow/react/dist/style.css";
import "./NodeEditor.css";

import { useFlowState } from "../hooks/useFlowState";
import { useFlowInteractions } from "../hooks/useFlowInteractions";
import { useEditorActions } from "../hooks/useEditorActions";
import useNodeInspector from "../hooks/useNodeInspector";

import Sidebar from "./Sidebar";
import InspectorPanel from "./InspectorPanel";
import NodeEditorHeader from "./NodeEditorHeader";
import CustomNode from "./CustomNode";
import GrupNode from "./GrupNode";

const NodeEditorInner: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    loading: isLoadingFlow,
    error: flowError
  } = useFlowState(projectId);

  const {
    reactFlowWrapper,
    reactFlowInstance,
    setReactFlowInstance,
    onDragOver,
    onDrop,
    onNodeDragStop,
    onConnectEnd,
    overlappingNodeRef,
    saveFlowToDatabase
  } = useFlowInteractions(nodes as any, setNodes as any, setEdges as any);

  const { onAddNode, onAddGroupNode, onExportXML } = useEditorActions(
    reactFlowInstance as any,
    setNodes as any
  );

  const {
    selectedNode,
    setSelectedNode,
    predecessors,
    successors,
    updateNodeLabel,
    updateNodeDepartment,
    updateNodeCompletion,
    updateNodeDuration
  } = useNodeInspector({ nodes: nodes as any, edges: edges as any, setNodes: setNodes as any });

  const nodeTypes = useMemo(() => ({ custom: CustomNode, grup: GrupNode }), []);

  const handleSave = () => {
    if (!projectId) {
      console.error("Save error: project id missing.");
      return;
    }

    saveFlowToDatabase(projectId, nodes as any, edges as any);
  };

  const onNodeClick = (_: any, node: any) => setSelectedNode(node as any);
  const onPaneClick = () => setSelectedNode(null);

  const projectName = "Proje";
  const onBackClick = () => navigate("/");

  const csvLinkRef = useRef<any>(null);
  const ebomInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);

  const onDragStart = (event: React.DragEvent, nodeType: string, nodeLabel: string) => {
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.setData("application/label", nodeLabel);
    event.dataTransfer.effectAllowed = "move";
  };

  if (isLoadingFlow) {
    return <div className="node-editor-container">Proje yükleniyor...</div>;
  }

  if (flowError) {
    return <div className="node-editor-container error">{flowError}</div>;
  }

  return (
    <div className="node-editor-container">
      <NodeEditorHeader projectName={projectName} onBackClick={onBackClick} />
      <div className="editor-main-content">
        <Sidebar onAddNode={onAddNode} onAddGroupNode={onAddGroupNode} onExportXML={onExportXML} />
        <div className="react-flow-wrapper" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes as any}
            edges={edges as any}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance as any}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={onNodeClick as any}
            onPaneClick={onPaneClick as any}
            onNodeDragStop={onNodeDragStop as any}
            onConnectEnd={onConnectEnd as any}
            nodeTypes={nodeTypes}
            fitView
          >
            <Controls />
            <MiniMap />
            <Background gap={12} size={1} />
          </ReactFlow>
        </div>
        <InspectorPanel
          selectedNode={selectedNode as any}
          predecessors={predecessors as any}
          successors={successors as any}
          updateNodeLabel={updateNodeLabel as any}
          updateNodeDepartment={updateNodeDepartment as any}
          updateNodeCompletion={updateNodeCompletion as any}
          updateNodeDuration={updateNodeDuration as any}
        />
      </div>
    </div>
  );
};

const NodeEditor: React.FC = () => (
  <ReactFlowProvider>
    <NodeEditorInner />
  </ReactFlowProvider>
);

export default NodeEditor;