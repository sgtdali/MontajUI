import React, { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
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
import * as XLSX from "xlsx";

import "@xyflow/react/dist/style.css";
import "../NodeEditor.css"; // Reuse existing styles

import useGoldenLineState from "./hooks/useGoldenLineState";
import { useFlowInteractions } from "../../hooks/useFlowInteractions";
import { useEditorActions } from "../../hooks/useEditorActions";
import useNodeInspector from "../../hooks/useNodeInspector";

import InspectorPanel from "../InspectorPanel";
import NodeEditorHeader from "../NodeEditorHeader";
import CustomNode from "../CustomNode";
import GrupNode from "../GrupNode";
import type { AppNode } from "../../types/flow";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

function GoldenLineContent() {
    const navigate = useNavigate();
    const { projectId } = useParams<{ projectId: string }>();
    const [searchParams] = useSearchParams();
    const initialProjectName = searchParams.get("name") || "Golden Line";

    const reactFlowWrapper = useRef<HTMLDivElement>(null);

    const [rfInstance, setRfInstance] =
        useState<ReactFlowInstance<AppNode, Edge> | null>(null);
    const [inspectorWidth, setInspectorWidth] = useState<number | null>(null);
    const [isSpacePressed, setIsSpacePressed] = useState(false);
    const [isSnapPressed, setIsSnapPressed] = useState(false);
    const isResizingInspector = useRef(false);

    const nodeTypes: NodeTypes = useMemo(
        () => ({
            custom: (props: any) => <CustomNode {...props} isSimpleMode={true} />,
            input: (props: any) => <CustomNode {...props} isSimpleMode={true} />,
            output: (props: any) => <CustomNode {...props} isSimpleMode={true} />,
            default: (props: any) => <CustomNode {...props} isSimpleMode={true} />,
            grup: (props: any) => <GrupNode {...props} hideDuration={true} />,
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
    } = useGoldenLineState(projectId || "default", initialProjectName);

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
        updateNodeUtilities,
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
        projectId: projectId,
        setNodes,
        setEdges,
        projectName,
    });

    const handleExportExcel = useCallback(() => {
        if (nodes.length === 0) {
            alert("Dışa aktarılacak veri bulunamadı.");
            return;
        }

        const nodeById = new Map(nodes.map(n => [n.id, n]));
        const machineNodes = nodes.filter(node => node.type !== "grup");

        // --- Sheet 1: Golden Line (Akış) ---
        const flowData = machineNodes.map((node) => {
            const parentId = (node as any).parentId || node.data?.parentNodeId;
            const parentNode = parentId ? nodeById.get(parentId) : null;
            const parentName = parentNode?.data?.label || "-";
            return {
                "Hücre": parentName,
                "Makine": node.data?.label || ""
            };
        });

        // --- Sheet 2: Utilities (Teknik Veriler) ---
        // Header structure based on user request (Elektrik, Hava, Doğalgaz, Soğutma Suyu, Şebeke Suyu)
        const utilsHeader = [
            ["", "", "Elektrik Bilgileri", "", "", "Hava Bilgileri", "", "", "Doğalgaz Bilgileri", "", "", "", "Soğutma Suyu Bilgileri", "", "", "", "", "", "", "Şebeke Suyu Bilgileri", "", ""], // Row 1
            ["Hücre No", "Makine Ad", "UPS", "Nominal Güç", "Voltaj&Hz&Faz", "Tüketim", "Bağlantı Tipi", "Ölçüler", "Tüketim", "Basınç", "Bağlantı Tipi", "Ölçüler", "Debi", "Basınç", "Devre Tipi", "Giriş Sıcaklık", "Çıkış Sıcaklık", "Bağlantı Tipi", "Ölçüler", "Debi", "Bağlantı Tipi", "Ölçüler"] // Row 2
        ];

        const utilsData = machineNodes.map((node) => {
            const parentId = (node as any).parentId || node.data?.parentNodeId;
            const parentNode = parentId ? nodeById.get(parentId) : null;
            const parentName = parentNode?.data?.label || "-";

            const utils = (node.data as any)?.utilities || {};
            const electrical = utils.electrical;
            const air = utils.air;
            const gas = utils.naturalGas;
            const water = utils.coolingWater;
            const mainWater = utils.mainWater;

            return [
                parentName,
                node.data?.label || "",
                electrical?.ups || "-",
                electrical?.nominalPower || "-",
                electrical?.voltageHzPhase || "-",
                air?.consumption || "-",
                air?.connectionType || "-",
                air?.connectionSize || "-",
                gas?.consumption || "-",
                gas?.pressure || "-",
                gas?.connectionType || "-",
                gas?.connectionSize || "-",
                water?.flow || "-",
                water?.pressure || "-",
                water?.circuitType || "-",
                water?.inletTemp || "-",
                water?.outletTemp || "-",
                water?.connectionType || "-",
                water?.connectionSize || "-",
                mainWater?.flow || "-",
                mainWater?.connectionType || "-",
                mainWater?.connectionSize || "-"
            ];
        });

        const workbook = XLSX.utils.book_new();

        // Add Flow Sheet
        const flowWorksheet = XLSX.utils.json_to_sheet(flowData);
        XLSX.utils.book_append_sheet(workbook, flowWorksheet, "Golden Line");

        // Add Utilities Sheet
        const utilsWorksheet = XLSX.utils.aoa_to_sheet([...utilsHeader, ...utilsData]);

        if (!utilsWorksheet['!merges']) utilsWorksheet['!merges'] = [];
        // Merge "Elektrik Bilgileri" (Index 2 to 4)
        utilsWorksheet['!merges'].push({ s: { r: 0, c: 2 }, e: { r: 0, c: 4 } });
        // Merge "Hava Bilgileri" (Index 5 to 7)
        utilsWorksheet['!merges'].push({ s: { r: 0, c: 5 }, e: { r: 0, c: 7 } });
        // Merge "Doğalgaz Bilgileri" (Index 8 to 11)
        utilsWorksheet['!merges'].push({ s: { r: 0, c: 8 }, e: { r: 0, c: 11 } });
        // Merge "Soğutma Suyu Bilgileri" (Index 12 to 18)
        utilsWorksheet['!merges'].push({ s: { r: 0, c: 12 }, e: { r: 0, c: 18 } });
        // Merge "Şebeke Suyu Bilgileri" (Index 19 to 21)
        utilsWorksheet['!merges'].push({ s: { r: 0, c: 19 }, e: { r: 0, c: 21 } });

        XLSX.utils.book_append_sheet(workbook, utilsWorksheet, "Teknik Veriler");

        XLSX.writeFile(workbook, `${projectName || "Golden_Line"}_Detayli_Akis.xlsx`);
    }, [nodes, projectName]);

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

        const groupDurationById = new Map<string, number>();
        nodes.forEach((node) => {
            if (node.type !== "grup") return;
            const descendants = collectDescendants(node.id);
            let sum = 0;
            descendants.forEach(dId => {
                const dNode = nodeById.get(dId);
                if (dNode && dNode.type !== "grup") {
                    sum += Number(dNode.data?.duration || 0);
                }
            });
            groupDurationById.set(node.id, sum);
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

    const onBackClick = () => navigate("/golden-line");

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
                Golden Line yükleniyor...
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
                onExportExcel={handleExportExcel}
                onImportMSProject={(file) => handleImportFromMSProject(file)}
                onTriggerImport={() => importInputRef.current?.click()}
                importInputRef={importInputRef}
                hideMSProjectButtons={true}
                hideCriticalPathToggle={true}
            />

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
                                        onDragStart(event as any, "default", "Makine")
                                    }
                                >
                                    Makine Ekle
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    draggable
                                    onDragStart={(event) => onDragStart(event as any, "grup", "Hücre")}
                                >
                                    Hücre Ekle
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
                            updateNodeUtilities={updateNodeUtilities}
                            style={inspectorWidth ? { width: inspectorWidth } : undefined}
                            isSimpleMode={true}
                        />
                    </>
                )}
            </div>
        </div>
    );
}

function GoldenLine() {
    return (
        <ReactFlowProvider>
            <GoldenLineContent />
        </ReactFlowProvider>
    );
}

export default GoldenLine;
