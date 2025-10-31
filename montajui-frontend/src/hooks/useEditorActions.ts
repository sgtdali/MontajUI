import { useCallback } from "react";
import type { ReactFlowInstance, Node } from "@xyflow/react";
import type { AppNode, AppNodeData } from "../types/flow";
import { v4 as uuidv4 } from "uuid";
import apiClient from "../apiConfig";

type Params = {
  reactFlowInstance: ReactFlowInstance<AppNode, any> | null;
  projectId: string;
  setNodes: React.Dispatch<React.SetStateAction<AppNode[]>>;
};

export const useEditorActions = ({
  reactFlowInstance,
  projectId,
  setNodes,
}: Params) => {
  const onExportXML = useCallback(() => {
    if (!reactFlowInstance) {
      console.error("React Flow instance not ready.");
      return;
    }

    const nodes = reactFlowInstance.getNodes();
    const edges = reactFlowInstance.getEdges();

    let xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n<Project xmlns="http://schemas.microsoft.com/project">\n';
    xml += "  <Tasks>\n";

    nodes.forEach((node: Node<AppNodeData>) => {
      const id = node.id;
      const name = node.data?.label || "Untitled Task";
      const duration = node.data?.duration || 0;

      xml += "    <Task>\n";
      xml += `      <UID>${id}</UID>\n`;
      xml += `      <ID>${id}</ID>\n`;
      xml += `      <Name>${name}</Name>\n`;
      xml += `      <Duration>P${duration}D</Duration>\n`;
      xml += "    </Task>\n";
    });

    xml += "  </Tasks>\n";
    xml += "  <PredecessorLink>\n";

    edges.forEach((edge, index) => {
      xml += "    <Link>\n";
      xml += `      <LinkID>${index + 1}</LinkID>\n`;
      xml += `      <PredecessorTaskUID>${edge.source}</PredecessorTaskUID>\n`;
      xml += `      <SuccessorTaskUID>${edge.target}</SuccessorTaskUID>\n`;
      xml += "    </Link>\n";
    });

    xml += "  </PredecessorLink>\n";
    xml += "</Project>";

    const blob = new Blob([xml], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `montajui_project_${projectId}.xml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [reactFlowInstance, projectId]);

  const onAddNode = useCallback(() => {
    if (!reactFlowInstance) return;

    const position = reactFlowInstance.screenToFlowPosition({
      x: reactFlowInstance.getViewport().x + 250,
      y: reactFlowInstance.getViewport().y + 100,
    });

    const newNode: AppNode = {
      id: uuidv4(),
      type: "custom",
      position,
      data: {
        label: "Yeni Görev",
        duration: 1,
        completion: 0,
        department: "Atanmadi",
      },
    };

    setNodes((nds) => nds.concat(newNode));
  }, [reactFlowInstance, setNodes]);

  const onAddGroupNode = useCallback(() => {
    if (!reactFlowInstance) return;

    const position = reactFlowInstance.screenToFlowPosition({
      x: reactFlowInstance.getViewport().x + 250,
      y: reactFlowInstance.getViewport().y + 100,
    });

    const newNode: AppNode = {
      id: uuidv4(),
      type: "grup",
      position,
      data: { label: "Yeni Grup" },
      style: { width: 400, height: 200 },
    };

    setNodes((nds) => nds.concat(newNode));
  }, [reactFlowInstance, setNodes]);

  const handleExportToMSProject = useCallback(async () => {
    try {
      const response = await apiClient.get(`/api/export/msproject/${projectId}`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], {
        type: "application/vnd.ms-project",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Project-${projectId}.mpp`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export MS Project file:", error);
    }
  }, [projectId]);

  const handleImportFromMSProject = useCallback(
    async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const response = await apiClient.post(
          `/api/import/msproject/${projectId}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
        console.log("MS Project import successful:", response.data);
        alert(
          "Proje verisi başarıyla içe aktarıldı. Akışı güncellemek için sayfayı yenileyin."
        );
      } catch (error) {
        console.error("Failed to import MS Project file:", error);
      }
    },
    [projectId]
  );

  return {
    onAddNode,
    onAddGroupNode,
    onExportXML,
    handleExportToMSProject,
    handleImportFromMSProject,
  } as const;
};

