// src/hooks/useEditorActions.ts
import { useCallback } from 'react';
import { ReactFlowInstance, Node } from '@xyflow/react';
import { useParams } from 'react-router-dom'; // projectId'yi almak için
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig';

export const useEditorActions = (
  reactFlowInstance: ReactFlowInstance | null,
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>
) => {
  // Proje ID'sini URL'den al
  const { projectId } = useParams<{ projectId: string }>();

  const onAddNode = useCallback(() => {
    if (!reactFlowInstance) return;

    const position = reactFlowInstance.screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });

    const newNode: Node = {
      id: `node_${Date.now()}`,
      type: 'custom', // CustomNode'u kullan
      position,
      data: { label: 'Yeni Görev', status: 'pending', duration: '1 gün' },
    };
    setNodes((nds) => nds.concat(newNode));
  }, [reactFlowInstance, setNodes]);

  const onAddGroupNode = useCallback(() => {
    if (!reactFlowInstance) return;

    const position = reactFlowInstance.screenToFlowPosition({
      x: window.innerWidth / 2 + 100,
      y: window.innerHeight / 2,
    });

    const newNode: Node = {
      id: `grup_${Date.now()}`,
      type: 'grup', // GrupNode'u kullan
      position,
      data: { label: 'Yeni Grup' },
      style: { width: 300, height: 200 },
    } as any;
    setNodes((nds) => nds.concat(newNode));
  }, [reactFlowInstance, setNodes]);

  // MS PROJECT EXPORT FONKSİYONU
  const onExportXML = useCallback(async () => {
    if (!projectId) {
      alert("Proje ID'si bulunamadı. Lütfen sayfayı yenileyin.");
      return;
    }

    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/export/msproject/${projectId}`,
        { responseType: 'blob' }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `proje_${projectId}.xml`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('MS Project XML export hatası:', err);
      alert('Dosya oluşturulurken bir hata oluştu.');
    }
  }, [projectId]);

  return { onAddNode, onAddGroupNode, onExportXML };
};
