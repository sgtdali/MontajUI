import React, { useState } from "react";
import type { AppNode } from "../types/flow";
import { uploadNodeImage, resolveMediaUrl } from "../api/media";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import GoldenLineCatalog from "./golden-line/GoldenLineCatalog";
import { BookOpen } from "lucide-react";


type Props = {
  selectedNode: AppNode | null;
  predecessors: AppNode[];
  successors: AppNode[];
  updateNodeLabel: (nodeId: string, label: string) => void;
  updateNodeMachineType?: (nodeId: string, machineType: string) => void;
  updateNodeDepartment: (nodeId: string, department: string) => void;
  updateNodeCompletion: (nodeId: string, completion: number) => void;
  updateNodeDuration: (nodeId: string, duration: number) => void;
  updateNodeImage: (nodeId: string, imagePath: string | null) => void;
  updateNodeUtilities?: (nodeId: string, utilities: any) => void;
  style?: React.CSSProperties;
  isSimpleMode?: boolean;
};

export default function InspectorPanel({
  selectedNode,
  predecessors,
  successors,
  updateNodeLabel,
  updateNodeMachineType,
  updateNodeDepartment,
  updateNodeCompletion,
  updateNodeDuration,
  updateNodeImage,
  updateNodeUtilities,
  style,
  isSimpleMode = false,
}: Props) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // Utilities state
  const [utilityState, setUtilityState] = useState({
    electrical: {
      ups: "",
      nominalPower: "",
      voltageHzPhase: "",
    },
    air: {
      consumption: "",
      connectionType: "",
      connectionSize: "",
    },
    naturalGas: {
      consumption: "",
      pressure: "",
      connectionType: "",
      connectionSize: "",
    },
    coolingWater: {
      flow: "",
      pressure: "",
      circuitType: "",
      inletTemp: "",
      outletTemp: "",
      connectionType: "",
      connectionSize: "",
    },
    mainWater: {
      flow: "",
      connectionType: "",
      connectionSize: "",
    },
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCatalogDialogOpen, setIsCatalogDialogOpen] = useState(false);

  const handleCatalogSelect = (item: any) => {
    if (selectedNode) {
      updateNodeLabel(selectedNode.id, `${item.vendor} ${item.model}`);
      if (updateNodeMachineType) {
        updateNodeMachineType(selectedNode.id, item.name || '');
      }
      if (updateNodeUtilities) {
        updateNodeUtilities(selectedNode.id, item.utilities);
      }
      setIsCatalogDialogOpen(false);
    }
  };

  // Sync state when dialog opens or node changes
  React.useEffect(() => {
    if (selectedNode && isDialogOpen) {
      const utils = (selectedNode.data as any)?.utilities || {};
      setUtilityState({
        electrical: {
          ups: utils.electrical?.ups || "",
          nominalPower: utils.electrical?.nominalPower || "",
          voltageHzPhase: utils.electrical?.voltageHzPhase || "",
        },
        air: {
          consumption: utils.air?.consumption || "",
          connectionType: utils.air?.connectionType || "",
          connectionSize: utils.air?.connectionSize || "",
        },
        naturalGas: {
          consumption: utils.naturalGas?.consumption || "",
          pressure: utils.naturalGas?.pressure || "",
          connectionType: utils.naturalGas?.connectionType || "",
          connectionSize: utils.naturalGas?.connectionSize || "",
        },
        coolingWater: {
          flow: utils.coolingWater?.flow || "",
          pressure: utils.coolingWater?.pressure || "",
          circuitType: utils.coolingWater?.circuitType || "",
          inletTemp: utils.coolingWater?.inletTemp || "",
          outletTemp: utils.coolingWater?.outletTemp || "",
          connectionType: utils.coolingWater?.connectionType || "",
          connectionSize: utils.coolingWater?.connectionSize || "",
        },
        mainWater: {
          flow: utils.mainWater?.flow || "",
          connectionType: utils.mainWater?.connectionType || "",
          connectionSize: utils.mainWater?.connectionSize || "",
        },
      });
    }
  }, [selectedNode, isDialogOpen]);

  const handleSaveUtilities = () => {
    if (selectedNode && updateNodeUtilities) {
      updateNodeUtilities(selectedNode.id, utilityState);
      setIsDialogOpen(false);
    }
  };


  const nodeLabel =
    (selectedNode?.data as any)?.label !== undefined
      ? (selectedNode?.data as any)?.label
      : "";

  const imagePath = (selectedNode?.data as any)?.imagePath ?? null;
  const imageUrl = resolveMediaUrl(imagePath);

  const handleImageChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!selectedNode) {
      return;
    }
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setImageError(null);
    setIsUploadingImage(true);
    try {
      const response = await uploadNodeImage(file);
      updateNodeImage(selectedNode.id, response.relativePath);
    } catch (error) {
      console.error("Node resmi yuklenemedi:", error);
      setImageError("Resim yuklenemedi. Lutfen tekrar deneyin.");
    } finally {
      setIsUploadingImage(false);
      event.target.value = "";
    }
  };

  const handleRemoveImage = () => {
    if (!selectedNode) {
      return;
    }
    updateNodeImage(selectedNode.id, null);
  };

  return (
    <aside className="inspector-panel" style={style}>
      {!selectedNode ? (
        <>
          <h3>Detaylar</h3>
          <p>Bir dugum secin ve detaylarini goruntuleyin.</p>
        </>
      ) : (
        <>
          {!isSimpleMode && <h3>Dugum Detaylari</h3>}
          {isSimpleMode && (
            <div className="form-group">
              <label htmlFor="machineType">Makine Tipi</label>
              <input
                type="text"
                id="machineType"
                value={(selectedNode?.data as any)?.machineType || ""}
                onChange={(e) => updateNodeMachineType?.(selectedNode.id, e.target.value)}
                className="inspector-input"
                placeholder="Örn: CNC Torna"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="label">{isSimpleMode ? "Isim" : "Etiket (Montaj adi)"}</label>
            <input
              type="text"
              id="label"
              value={nodeLabel}
              onChange={(e) => updateNodeLabel(selectedNode.id, e.target.value)}
              className="inspector-input"
            />
          </div>

          {isSimpleMode && (
            <div className="form-group">
              <Dialog open={isCatalogDialogOpen} onOpenChange={setIsCatalogDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="w-full gap-2 bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100 font-semibold mb-4">
                    <BookOpen className="w-4 h-4" /> Katalogdan Seç
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0">
                  <DialogHeader className="p-6 border-b bg-yellow-50/30">
                    <DialogTitle className="flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-yellow-500" />
                      Makine Kataloğundan Seç
                    </DialogTitle>
                  </DialogHeader>
                  <div className="flex-1 overflow-y-auto">
                    <GoldenLineCatalog isEmbedded={true} onItemSelect={handleCatalogSelect} />
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}

          {selectedNode.type !== "grup" && !isSimpleMode && (
            <>
              <div className="form-group">
                <label htmlFor="department">Departman</label>
                <select
                  id="department"
                  value={(selectedNode.data as any)?.department ?? ""}
                  onChange={(e) =>
                    updateNodeDepartment(selectedNode.id, e.target.value)
                  }
                  className="inspector-input"
                >
                  <option value="">Departman seciniz...</option>
                  <option value="Mekanik">Mekanik</option>
                  <option value="Elektrik">Elektrik</option>
                  <option value="Akışkan">Akışkan</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="duration">Sure (gun)</label>
                <input
                  type="number"
                  id="duration"
                  min="0"
                  value={(selectedNode.data as any)?.duration ?? 0}
                  onChange={(e) =>
                    updateNodeDuration(
                      selectedNode.id,
                      parseFloat(e.target.value)
                    )
                  }
                  className="inspector-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="completion">Tamamlanma (%)</label>
                <input
                  type="number"
                  id="completion"
                  min="0"
                  max="100"
                  value={(selectedNode.data as any)?.completion ?? 0}
                  onChange={(e) =>
                    updateNodeCompletion(
                      selectedNode.id,
                      parseInt(e.target.value, 10)
                    )
                  }
                  className="inspector-input"
                />
              </div>
            </>
          )}

          {selectedNode.type !== "grup" && (
            <>

              <div className="form-group">
                <label htmlFor="node-image">Resim</label>
                {imageUrl && (
                  <div className="inspector-image-preview">
                    <img src={imageUrl} alt="Node" />
                    <button
                      type="button"
                      className="inspector-button"
                      onClick={handleRemoveImage}
                    >
                      Resmi Kaldir
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  id="node-image"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={isUploadingImage}
                />
                {isUploadingImage && (
                  <div className="inspector-image-status">Yukleniyor...</div>
                )}
                {imageError && (
                  <div className="inspector-image-error">{imageError}</div>
                )}
              </div>

              <div className="form-group">
                <label>Oncekiler</label>
                <ul className="dependency-list">
                  {predecessors.length > 0 ? (
                    predecessors.map((node) => (
                      <li key={node.id}>
                        {(node.data as any)?.label ?? node.id}
                      </li>
                    ))
                  ) : (
                    <li className="empty">Oncek bulunmuyor</li>
                  )}
                </ul>
              </div>

              <div className="form-group">
                <label>Sonrakiler</label>
                <ul className="dependency-list">
                  {successors.length > 0 ? (
                    successors.map((node) => (
                      <li key={node.id}>
                        {(node.data as any)?.label ?? node.id}
                      </li>
                    ))
                  ) : (
                    <li className="empty">Sonraki bulunmuyor</li>
                  )}
                </ul>
              </div>

              {isSimpleMode && (
                <div className="form-group pt-4 border-t mt-4">
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full bg-slate-50 hover:bg-slate-100">
                        Utilities
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-xl">
                      <DialogHeader>
                        <DialogTitle>Utilities - {nodeLabel}</DialogTitle>
                      </DialogHeader>
                      <div className="flex flex-col gap-6 py-4 max-h-[70vh] overflow-y-auto px-1 pr-4">
                        {/* Elektrik Sub-Section */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-sm border-b pb-2">Elektrik</h4>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">UPS</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.electrical.ups}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                electrical: { ...prev.electrical, ups: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Nominal Güç</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.electrical.nominalPower}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                electrical: { ...prev.electrical, nominalPower: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Voltage&Hz&Phase</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.electrical.voltageHzPhase}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                electrical: { ...prev.electrical, voltageHzPhase: e.target.value }
                              }))}
                            />
                          </div>
                        </div>

                        {/* Hava Sub-Section */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-sm border-b pb-2">Hava</h4>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Tüketim</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.air.consumption}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                air: { ...prev.air, consumption: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Bağlantı Tipi</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.air.connectionType}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                air: { ...prev.air, connectionType: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Eleman Ölçüleri</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.air.connectionSize}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                air: { ...prev.air, connectionSize: e.target.value }
                              }))}
                            />
                          </div>
                        </div>

                        {/* Doğalgaz Sub-Section */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-sm border-b pb-2">Doğalgaz</h4>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Tüketim</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.naturalGas.consumption}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                naturalGas: { ...prev.naturalGas, consumption: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Basınç</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.naturalGas.pressure}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                naturalGas: { ...prev.naturalGas, pressure: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Bağlantı Tipi</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.naturalGas.connectionType}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                naturalGas: { ...prev.naturalGas, connectionType: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Eleman Ölçüleri</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.naturalGas.connectionSize}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                naturalGas: { ...prev.naturalGas, connectionSize: e.target.value }
                              }))}
                            />
                          </div>
                        </div>

                        {/* Soğutma Suyu Sub-Section */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-sm border-b pb-2">Soğutma Suyu</h4>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Debi</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.coolingWater.flow}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                coolingWater: { ...prev.coolingWater, flow: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Basınç</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.coolingWater.pressure}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                coolingWater: { ...prev.coolingWater, pressure: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Devre Tipi</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.coolingWater.circuitType}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                coolingWater: { ...prev.coolingWater, circuitType: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Giriş Sıcaklık</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.coolingWater.inletTemp}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                coolingWater: { ...prev.coolingWater, inletTemp: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Çıkış Sıcaklık</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.coolingWater.outletTemp}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                coolingWater: { ...prev.coolingWater, outletTemp: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Bağlantı Tipi</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.coolingWater.connectionType}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                coolingWater: { ...prev.coolingWater, connectionType: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Eleman Ölçüleri</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.coolingWater.connectionSize}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                coolingWater: { ...prev.coolingWater, connectionSize: e.target.value }
                              }))}
                            />
                          </div>
                        </div>

                        {/* Şebeke Suyu Sub-Section */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-sm border-b pb-2">Şebeke Suyu</h4>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Debi</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.mainWater.flow}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                mainWater: { ...prev.mainWater, flow: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Bağlantı Tipi</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.mainWater.connectionType}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                mainWater: { ...prev.mainWater, connectionType: e.target.value }
                              }))}
                            />
                          </div>

                          <div className="flex items-center gap-4 pl-2">
                            <Label className="min-w-[140px] text-xs">Eleman Ölçüleri</Label>
                            <Input
                              placeholder="Veri..."
                              className="h-8 text-xs"
                              value={utilityState.mainWater.connectionSize}
                              onChange={(e) => setUtilityState(prev => ({
                                ...prev,
                                mainWater: { ...prev.mainWater, connectionSize: e.target.value }
                              }))}
                            />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button onClick={handleSaveUtilities}>Kaydet</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </>
          )}
        </>
      )}
    </aside>

  );
}
