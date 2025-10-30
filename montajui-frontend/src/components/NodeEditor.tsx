import React, { useMemo, useRef, useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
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
import Modal from "./Modal";
import ModelViewer from "./ModelViewer";
import type { AppNode } from "../types/flow";

function NodeEditorContent() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const [rfInstance, setRfInstance] = useState<ReactFlowInstance<AppNode, Edge> | null>(null);

  const nodeTypes: NodeTypes = useMemo(
    () => ({ custom: CustomNode, input: CustomNode, output: CustomNode, default: CustomNode, grup: GrupNode }),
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
    isViewerOpen,
    setIsViewerOpen,
    viewerNode,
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
    saveFlowToBackend,
    nodeTypes,
  });

  const {
    onAddNode,
    onAddGroupNode,
    onExportXML,
    handleImportFromMSProject,
    handleUploadEBOM,
    handleUpload3DModel,
  } = useEditorActions({
    reactFlowInstance: rfInstance,
    projectId: projectId!,
    setNodes,
  });

  const [csvData, setCsvData] = useState<any[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<any[]>([]);
  const csvLinkRef = useRef<any>(null);
  const ebomInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);

  const [projectName, setProjectName] = useState('Yükleniyor...');
  useEffect(() => {
    const projectListKey = 'montajui-projects';
    const savedProjects = localStorage.getItem(projectListKey);
    if (savedProjects) {
      const projects = JSON.parse(savedProjects);
      const currentProject = projects.find((p: any) => p.ProjeID == projectId);
      if (currentProject) {
        setProjectName(currentProject.ProjeAdi);
      } else {
        setProjectName(`Proje ${projectId}`);
      }
    } else {
      setProjectName(`Proje ${projectId}`);
    }
  }, [projectId]);

  const onBackClick = () => navigate("/");

  const onInit = (instance: ReactFlowInstance<AppNode, Edge>) => {
    setRfInstance(instance);
  };

  if (isLoading) {
    return <div className="node-editor-layout node-editor-container">Proje yükleniyor...</div>;
  }
  if (error) {
    return <div className="node-editor-layout node-editor-container error">{error}</div>;
  }

  return (
    <div className="node-editor-layout node-editor-container">
      <NodeEditorHeader
        projectName={projectName}
        onBackClick={onBackClick}
        onSaveClick={saveFlowToBackend}
      />

      <div className="editor-container">
        <Sidebar
          projectId={projectId!}
          onDragStart={onDragStart}
          onAddNode={onAddNode}
          onAddGroupNode={onAddGroupNode}
          onExportXML={onExportXML}
          handleExportToMSProject={onExportXML}
          handleImportFromMSProject={handleImportFromMSProject}
          handleUploadEBOM={handleUploadEBOM}
          handleUpload3DModel={handleUpload3DModel}
          csvData={csvData}
          csvHeaders={csvHeaders}
          csvLinkRef={csvLinkRef}
          ebomInputRef={ebomInputRef}
          projectInputRef={projectInputRef}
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

      <Modal
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        title={`3D Görüntüleyici - ${viewerNode?.data?.label || ''}`}
      >
        <ModelViewer />
      </Modal>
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
