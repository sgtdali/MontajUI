// src/components/NodeEditor.tsx
import React, { useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom'; // URL'den ID'yi almak için
import { ReactFlow, Background, Controls, MiniMap } from '@xyflow/react';

import '@xyflow/react/dist/style.css';
import './NodeEditor.css';

import { useFlowState } from '../hooks/useFlowState';
import { useFlowInteractions } from '../hooks/useFlowInteractions';
import { useEditorActions } from '../hooks/useEditorActions';
import useNodeInspector from '../hooks/useNodeInspector';

import Sidebar from './Sidebar';
import InspectorPanel from './InspectorPanel';
import NodeEditorHeader from './NodeEditorHeader';
import CustomNode from './CustomNode';
import GrupNode from './GrupNode';

const NodeEditor = () => {
  // 1. URL'den proje ID'sini al (örn: /editor/5)
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  // 2. Hook'a projectId'yi geçir (Veritabanından yükleme)
  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    loading: isLoadingFlow, // Yükleme state'i
    error: flowError,         // Hata state'i
  } = useFlowState(projectId);

  // 3. Diğer hook'ları çağır
  const {
    reactFlowWrapper,
    reactFlowInstance,
    setReactFlowInstance,
    onDragOver,
    onDrop,
    onNodeDragStop,
    onConnectEnd,
    overlappingNodeRef,
    // saveFlowToLocalStorage'ı saveFlowToDatabase ile değiştir
    saveFlowToDatabase, 
  } = useFlowInteractions(nodes as any, setNodes as any, setEdges as any);

  const { handleImportFromMSProject, handleUploadEBOM, handleUpload3DModel } = useEditorActions({
    reactFlowInstance: reactFlowInstance as any,
    projectId: projectId || '',
  });

  const {
    selectedNode,
    setSelectedNode,
    predecessors,
    successors,
    updateNodeLabel,
    updateNodeDepartment,
    updateNodeCompletion,
    updateNodeDuration,
  } = useNodeInspector({ nodes: nodes as any, edges: edges as any, setNodes: setNodes as any });

  // Özel node tiplerini tanımla
  const nodeTypes = useMemo(
    () => ({ custom: CustomNode, grup: GrupNode }),
    []
  );

  // 4. Kaydetme fonksiyonunu tanımla
  const handleSave = () => {
    if (projectId) {
      // saveFlowToDatabase'i çağır
      saveFlowToDatabase(projectId, nodes as any, edges as any);
    } else {
      console.error("Kaydetme hatası: Proje ID bulunamadı.");
    }
  };

  const onNodeClick = (_: any, node: any) => setSelectedNode(node as any);
  const onPaneClick = () => setSelectedNode(null);

  // NodeEditorHeader mevcut prop'larına uyum sağla
  const projectName = 'Proje';
  const onBackClick = () => navigate('/');

  // Sidebar için gereken referanslar ve yardımcılar
  const csvLinkRef = useRef<any>(null);
  const ebomInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);

  const onDragStart = (event: React.DragEvent, nodeType: string, nodeLabel: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('application/label', nodeLabel);
    event.dataTransfer.effectAllowed = 'move';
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
        <Sidebar
          projectId={projectId || ''}
          onDragStart={onDragStart}
          handleExportToMSProject={() => {}}
          handleImportFromMSProject={handleImportFromMSProject}
          handleUploadEBOM={handleUploadEBOM}
          handleUpload3DModel={handleUpload3DModel}
          csvData={[]}
          csvHeaders={[]}
          csvLinkRef={csvLinkRef}
          ebomInputRef={ebomInputRef}
          projectInputRef={projectInputRef}
        />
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
            // Aşağıdaki event'ler mevcut hook'larla eşleştirilmiştir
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

export default NodeEditor;
