import React, { useMemo, useRef, useState } from "react";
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

import Sidebar from "./Sidebar";
import InspectorPanel from "./InspectorPanel";
import NodeEditorHeader from "./NodeEditorHeader";
import CustomNode from "./CustomNode";
import GrupNode from "./GrupNode";
import type { AppNode } from "../types/flow";

function NodeEditorContent() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const [rfInstance, setRfInstance] =
    useState<ReactFlowInstance<AppNode, Edge> | null>(null);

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

  const {
    onAddNode,
    onAddGroupNode,
    onExportXML,
    handleExportToMSProject,
    handleImportFromMSProject,
  } = useEditorActions({
    reactFlowInstance: rfInstance,
    projectId: projectId!,
    setNodes,
  });

  const [csvData, setCsvData] = useState<any[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<any[]>([]);
  const csvLinkRef = useRef<any>(null);

  const onBackClick = () => navigate("/");

  const onInit = (instance: ReactFlowInstance<AppNode, Edge>) => {
    setRfInstance(instance);
    setReactFlowInstance(instance);
  };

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
      />

      <div className="editor-container">
        <Sidebar
          projectId={projectId!}
          onDragStart={onDragStart}
          onAddNode={onAddNode}
          onAddGroupNode={onAddGroupNode}
          onExportXML={onExportXML}
          handleExportToMSProject={handleExportToMSProject}
          handleImportFromMSProject={handleImportFromMSProject}
          csvData={csvData}
          csvHeaders={csvHeaders}
          csvLinkRef={csvLinkRef}
        />

        <div
          className="react-flow-wrapper"
          ref={reactFlowWrapper}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            connectionMode={ConnectionMode.Loose}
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
        </div>

        <InspectorPanel
          selectedNode={selectedNode}
          predecessors={predecessors}
          successors={successors}
          updateNodeLabel={updateNodeLabel}
          updateNodeDepartment={updateNodeDepartment}
          updateNodeCompletion={updateNodeCompletion}
          updateNodeDuration={updateNodeDuration}
        />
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
