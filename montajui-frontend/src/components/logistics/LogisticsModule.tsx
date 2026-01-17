import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { bridge } from '../../api/bridge';
import LayoutEditor from './LayoutEditor';
import { CONTAINER_TYPES, generateId, PRODUCT_COLORS } from './constants';
import type { Container, Crate, Product, Shipment, ViewState } from './types';
import LogisticsSidebar from './LogisticsSidebar';
import LogisticsShipmentsLoading from './LogisticsShipmentsLoading';
import LogisticsProducts from './LogisticsProducts';
import LogisticsPackaging from './LogisticsPackaging';
import LogisticsReports from './LogisticsReports';
import LogisticsMasterList from './LogisticsMasterList';
import LogisticsEditProductDialog from './LogisticsEditProductDialog';
import LogisticsShipmentDialog from './LogisticsShipmentDialog';
import LogisticsAssignCratesDialog from './LogisticsAssignCratesDialog';

const LogisticsModule: React.FC = () => {
  // --- STATE ---
  const [view, setView] = useState<ViewState>('packing-list');
  const { logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const isToolUser = hasRole('ToolUser');

  // Inventory
  const [products, setProducts] = useState<Product[]>([]);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    dimensions: { length: 0, width: 0, height: 0 },
  });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Crates
  const [crates, setCrates] = useState<Crate[]>([]);
  const [selectedProductsForCrate, setSelectedProductsForCrate] = useState<string[]>([]);

  // Containers
  const [containers, setContainers] = useState<Container[]>([]);

  // Shipments
  const initialShipment: Omit<Shipment, 'id'> = {
    name: '',
    code: '',
    destination: '',
    status: 'planned',
    shipmentType: 'land',
    projectId: null,
    projectName: '',
  };
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [newShipment, setNewShipment] = useState<Omit<Shipment, 'id'>>(initialShipment);
  const [isShipmentDialogOpen, setShipmentDialogOpen] = useState(false);
  const [activeShipmentId, setActiveShipmentId] = useState<string>('');
  const [assignShipment, setAssignShipment] = useState<Shipment | null>(null);

  type ProjectOption = {
    id: number;
    name: string;
    parentProjectId?: number | null;
    projectType?: 'line' | 'machine' | null;
  };
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [isProjectsLoading, setIsProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [selectedLineProjectId, setSelectedLineProjectId] = useState<string>('');
  const [selectedMachineProjectId, setSelectedMachineProjectId] = useState<string>('');

  // Report
  const [reportHtml, setReportHtml] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [shipmentsError, setShipmentsError] = useState<string | null>(null);
  const [selectedReportShipmentId, setSelectedReportShipmentId] = useState<string>('');


  // --- ACTIONS ---
  const inferProjectType = (name: string): 'line' | 'machine' => {
    if (/^hf\d+/i.test(name.trim())) {
      return 'line';
    }
    return 'machine';
  };

  const addProduct = async () => {
    if (!newProduct.name || !newProduct.dimensions) return;
    const selectedMachineId = Number(selectedMachineProjectId);
    if (!Number.isFinite(selectedMachineId) || selectedMachineId <= 0) return;
    const selectedMachine = projects.find((project) => project.id === selectedMachineId);
    if (!selectedMachine) return;
    const selectedLineId = Number(selectedLineProjectId);
    const resolvedLineId = Number.isFinite(selectedLineId) && selectedLineId > 0
      ? selectedLineId
      : selectedMachine.parentProjectId ?? null;
    const product: Product = {
      id: generateId(),
      name: newProduct.name,
      dimensions: {
        length: Number(newProduct.dimensions.length) || 100,
        width: Number(newProduct.dimensions.width) || 100,
        height: Number(newProduct.dimensions.height) || 100,
      },
      weight: Number(newProduct.weight) || 1,
      color: PRODUCT_COLORS[Math.floor(Math.random() * PRODUCT_COLORS.length)],
      projectId: selectedMachineId,
      lineProjectId: resolvedLineId,
    };
    try {
      const created = await bridge.createLogisticsProduct(product);
      setProducts((prev) => [...prev, created as Product]);
    } catch (error) {
      console.error('Urun kaydedilemedi', error);
      toast.error('Urun kaydedilemedi.');
    }
    setNewProduct({ dimensions: { length: 0, width: 0, height: 0 } });
  };

  const normalizeShipmentStatus = (value?: string | null): Shipment['status'] => {
    if (value === 'in-transit' || value === 'delivered' || value === 'planned') {
      return value;
    }
    return 'planned';
  };

  const normalizeShipmentType = (value?: string | null): Shipment['shipmentType'] => {
    if (value === 'air' || value === 'sea' || value === 'land') {
      return value;
    }
    return 'land';
  };

  type ShipmentApi = {
    shipmentId: number;
    name: string;
    code?: string | null;
    destination: string;
    status?: string | null;
    shipmentType?: string | null;
    projectId: number;
    projectName?: string | null;
  };

  useEffect(() => {
    const loadProjects = async () => {
      try {
        setProjectsError(null);
        setIsProjectsLoading(true);
        const response = await bridge.getProjects();
        const mapped = (response as Array<{
          projeID: number;
          projeAdi: string;
          parentProjectId?: number | null;
          projectType?: 'line' | 'machine' | null;
        }>).map((project) => ({
          id: project.projeID,
          name: project.projeAdi,
          parentProjectId: project.parentProjectId ?? null,
          projectType: project.projectType ?? inferProjectType(project.projeAdi),
        }));
        setProjects(mapped);
      } catch (error) {
        console.error('Projeler yuklenemedi', error);
        toast.error('Projeler yuklenemedi.');
        setProjectsError('Proje listesi yuklenemedi.');
      } finally {
        setIsProjectsLoading(false);
      }
    };

    void loadProjects();
  }, []);

  useEffect(() => {
    const loadShipments = async () => {
      try {
        setShipmentsError(null);
        const response = await bridge.getShipments();
        const mapped = (response as ShipmentApi[]).map((item) => ({
          id: item.shipmentId,
          name: item.name,
          code: item.code ?? '',
          destination: item.destination,
          status: normalizeShipmentStatus(item.status),
          shipmentType: normalizeShipmentType(item.shipmentType),
          projectId: item.projectId,
          projectName: item.projectName ?? '',
        }));
        setShipments(mapped);
      } catch (error) {
        console.error('Sevkiyatlar yuklenemedi', error);
        toast.error('Sevkiyatlar yuklenemedi.');
        setShipmentsError('Sevkiyat listesi yuklenemedi.');
      }
    };

    void loadShipments();
  }, []);

  useEffect(() => {
    const loadLogisticsState = async () => {
      try {
        const response = await bridge.getLogisticsState();
        setProducts((response as { products?: Product[] }).products ?? []);
        setCrates((response as { crates?: Crate[] }).crates ?? []);
        setContainers((response as { containers?: Container[] }).containers ?? []);
      } catch (error) {
        console.error('Lojistik veriler yuklenemedi', error);
        toast.error('Lojistik veriler yuklenemedi.');
      }
    };

    void loadLogisticsState();
  }, []);

  const addShipment = async () => {
    if (!newShipment.name.trim() || !newShipment.destination.trim() || !newShipment.projectId) {
      return;
    }

    try {
      setShipmentsError(null);
      const payload = {
        name: newShipment.name.trim(),
        code: newShipment.code.trim() || null,
        destination: newShipment.destination.trim(),
        status: newShipment.status,
        shipmentType: newShipment.shipmentType,
        projectId: newShipment.projectId,
      };
      const response = await bridge.createShipment(payload);
      const created = response as ShipmentApi;
      const mapped: Shipment = {
        id: created.shipmentId,
        name: created.name,
        code: created.code ?? payload.code ?? '',
        destination: created.destination,
        status: normalizeShipmentStatus(created.status),
        shipmentType: normalizeShipmentType(created.shipmentType),
        projectId: created.projectId,
        projectName: created.projectName ?? newShipment.projectName ?? '',
      };
      setShipments((prev) => [...prev, mapped]);
      setNewShipment(initialShipment);
      setShipmentDialogOpen(false);
    } catch (error) {
      console.error('Sevkiyat kaydedilemedi', error);
      toast.error('Sevkiyat kaydedilemedi.');
      setShipmentsError('Sevkiyat kaydedilemedi.');
    }
  };

  const deleteProduct = async (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    try {
      await bridge.deleteLogisticsProduct(id);
    } catch (error) {
      console.error('Urun silinemedi', error);
      toast.error('Urun silinemedi.');
    }

    setProducts(prev => prev.filter(p => p.id !== id));
    setSelectedProductsForCrate(prev => prev.filter(pid => pid !== id));
  };

  const deleteMultipleProducts = async (ids: string[]) => {
    try {
      // In a real scenario, we'd want a bulk delete API. For now, we loop or let the server handle it if bridge supports it.
      // Assuming singular delete for safety since I don't see a bulk one in bridge.
      await Promise.all(ids.map(id => bridge.deleteLogisticsProduct(id)));
      toast.success(`${ids.length} adet ürün silindi.`);
    } catch (error) {
      console.error('Bazı urunler silinemedi', error);
      toast.error('Bazı urunler silinemedi.');
    }

    setProducts(prev => prev.filter(p => !ids.includes(p.id)));
    setSelectedProductsForCrate(prev => prev.filter(pid => !ids.includes(pid)));
  };

  const deleteCrate = async (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    const crate = crates.find((item) => item.id === id);
    if (crate) {
      const projectId = crate.lineProjectId ?? crate.projectId;
      const projectName = projectsById.get(projectId ?? -1);
      if (projectName) {
        void bridge.deleteShipmentCratePhotos({
          projectName,
          crateName: crate.name,
        });
      }
    }

    try {
      await bridge.deleteLogisticsCrate(id);
    } catch (error) {
      console.error('Kasa silinemedi', error);
      toast.error('Kasa silinemedi.');
    }

    setCrates(prev => prev.filter(c => c.id !== id));
  };

  const deleteContainer = async (id: string) => {
    setCrates(prev => prev.map(c => {
      if (c.containerId !== id) return c;
      const nextStatus = c.shipmentId ? 'allocated' : 'staged';
      return { ...c, containerId: null, status: nextStatus };
    }));
    setContainers(prev => prev.filter(c => c.id !== id));

    try {
      await bridge.deleteLogisticsContainer(id);
      const cratesToUpdate = crates.filter((crate) => crate.containerId === id);
      await Promise.all(
        cratesToUpdate.map((crate) =>
          bridge.updateLogisticsCrate(crate.id, {
            containerId: null,
            setContainerId: true,
            status: crate.shipmentId ? 'allocated' : 'staged',
          }),
        ),
      );
    } catch (error) {
      console.error('Konteyner silinemedi', error);
      toast.error('Konteyner silinemedi.');
    }
  };

  const cloneProduct = (product: Product, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const clonedProduct: Product = {
      ...product,
      id: generateId(),
      name: `${product.name} (Copy)`,
    };
    setEditingProduct(clonedProduct);
  };

  const cloneMultipleProducts = async (ids: string[]) => {
    const prodsToClone = products.filter(p => ids.includes(p.id));
    const clones = prodsToClone.map(p => ({
      ...p,
      id: generateId(),
      name: `${p.name} (Copy)`,
    }));

    setProducts(prev => [...prev, ...clones]);

    try {
      await Promise.all(clones.map(c => bridge.createLogisticsProduct(c)));
      toast.success(`${ids.length} adet ürün kopyalandı.`);
    } catch (error) {
      console.error('Kopyalama sırasında hata oluştu', error);
      toast.error('Bazı ürünler kopyalanamadı.');
    }
  };

  const startEditing = (product: Product, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setEditingProduct({ ...product });
  };

  const saveEditedProduct = async () => {
    if (!editingProduct) return;

    setProducts(prev => {
      const exists = prev.some(p => p.id === editingProduct.id);

      if (exists) {
        return prev.map(p => p.id === editingProduct.id ? editingProduct : p);
      }
      return [...prev, editingProduct];
    });

    try {
      const exists = products.some(p => p.id === editingProduct.id);
      if (exists) {
        await bridge.updateLogisticsProduct(editingProduct.id, editingProduct);
      } else {
        await bridge.createLogisticsProduct(editingProduct);
      }
    } catch (error) {
      console.error('Urun kaydedilemedi', error);
      toast.error('Urun kaydedilemedi.');
    }

    setEditingProduct(null);
  };

  const createCrate = async (
    name: string,
    options?: { grossWeight?: number; packagingType?: string; description?: string }
  ) => {
    if (selectedProductsForCrate.length === 0) return;
    const lineId = Number(selectedLineProjectId);
    const machineId = Number(selectedMachineProjectId);
    if (!Number.isFinite(machineId) || machineId <= 0) return;
    const selectedProjectId = machineId;
    const selectedProject = projects.find((item) => item.id === selectedProjectId);
    if (!selectedProject) return;
    const resolvedLineId = selectedProject.projectType === 'line'
      ? selectedProjectId
      : (Number.isFinite(lineId) && lineId > 0 ? lineId : selectedProject.parentProjectId ?? null);

    const selectedProds = products.filter(p => selectedProductsForCrate.includes(p.id));
    const maxH = Math.max(...selectedProds.map(p => p.dimensions.height));
    const maxW = Math.max(...selectedProds.map(p => p.dimensions.width));
    const totalL = selectedProds.reduce((acc, p) => acc + p.dimensions.length, 0);

    const resolvedName = name.trim() || `Crate-${crates.length + 1}`;
    const crate: Crate = {
      id: generateId(),
      name: resolvedName,
      dimensions: {
        length: totalL + (selectedProds.length * 5) + 20,
        width: maxW + 20,
        height: maxH + 20,
      },
      weightCapacity: 1000,
      contents: selectedProds,
      projectId: selectedProjectId,
      shipmentId: null,
      lineProjectId: resolvedLineId,
      status: 'staged',
      position: { x: 0, y: 0, rotation: 0 },
      grossWeight: options?.grossWeight,
      packagingType: options?.packagingType,
      description: options?.description,
    };

    try {
      const created = await bridge.createLogisticsCrate({
        id: crate.id,
        name: crate.name,
        dimensions: crate.dimensions,
        weightCapacity: crate.weightCapacity,
        status: crate.status,
        projectId: crate.projectId,
        lineProjectId: crate.lineProjectId,
        shipmentId: crate.shipmentId,
        containerId: crate.containerId,
        position: crate.position,
        productIds: selectedProds.map((item) => item.id),
        grossWeight: crate.grossWeight,
        packagingType: crate.packagingType,
        description: crate.description,
      });
      setCrates((prev) => [...prev, created as Crate]);
    } catch (error) {
      console.error('Kasa kaydedilemedi', error);
      toast.error('Kasa kaydedilemedi.');
    }
    setSelectedProductsForCrate([]);
  };

  const uploadCratePhotos = async (payload: {
    projectName: string;
    crateName: string;
    files: Array<{ fileName: string; base64Data: string }>;
  }) => {
    await bridge.uploadShipmentCratePhotos(payload);
  };

  const addContainer = async (
    type: '20ft' | '40ft' | 'Truck',
    shipmentId: number,
    options?: { containerNumber?: string; plannedLoadingDate?: string }
  ) => {
    const template = CONTAINER_TYPES[type];
    const container: Container = {
      id: generateId(),
      name: `${type} #${containers.length + 1}`,
      ...template,
      shipmentId,
      containerNumber: options?.containerNumber,
      plannedLoadingDate: options?.plannedLoadingDate,
    };
    try {
      const created = await bridge.createLogisticsContainer({
        id: container.id,
        name: container.name,
        type: container.type,
        dimensions: container.dimensions,
        maxWeight: container.maxWeight,
        shipmentId: container.shipmentId,
        containerNumber: container.containerNumber,
        plannedLoadingDate: container.plannedLoadingDate,
      });
      setContainers((prev) => [...prev, created as Container]);
    } catch (error) {
      console.error('Konteyner kaydedilemedi', error);
      toast.error('Konteyner kaydedilemedi.');
    }
  };

  const assignCrateToContainer = (crateId: string, containerId: string | null) => {
    const container = containerId ? containers.find((item) => item.id === containerId) : null;
    const crate = crates.find((item) => item.id === crateId);
    setCrates(prev => prev.map(c => {
      if (c.id !== crateId) return c;
      const nextContainerId = containerId ?? null;
      const isLoaded = Boolean(nextContainerId);
      const nextStatus = isLoaded ? 'loaded' : c.shipmentId ? 'allocated' : 'staged';
      const nextShipmentId = container?.shipmentId ?? c.shipmentId ?? null;
      return { ...c, containerId: nextContainerId, status: nextStatus, shipmentId: nextShipmentId };
    }));

    const nextStatus = containerId ? 'loaded' : crate?.shipmentId ? 'allocated' : 'staged';
    void bridge.updateLogisticsCrate(crateId, {
      containerId,
      setContainerId: true,
      shipmentId: container?.shipmentId ?? null,
      setShipmentId: Boolean(container?.shipmentId),
      status: nextStatus,
    }).catch((error) => {
      console.error('Kasa guncellenemedi', error);
      toast.error('Kasa guncellenemedi.');
    });
  };

  const updateCratePosition = (id: string, x: number, y: number, rotation: number) => {
    setCrates(prev => prev.map(c => c.id === id ? { ...c, position: { x, y, rotation } } : c));
    void bridge.updateLogisticsCrate(id, {
      position: { x, y, rotation },
    }).catch((error) => {
      console.error('Kasa pozisyonu guncellenemedi', error);
      toast.error('Kasa pozisyonu guncellenemedi.');
    });
  };

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const buildShipmentReportHtml = (shipmentId?: string) => {
    const sId = shipmentId ? Number(shipmentId) : null;
    const selectedShipment = shipments.find((s) => s.id === sId);

    if (!selectedShipment && sId) {
      return '<div style="padding: 40px; text-align: center; color: #64748b;">Sevkiyat bulunamadı.</div>';
    }

    const filteredContainers = sId ? containers.filter((c) => c.shipmentId === sId) : containers;
    const filteredContainerIds = new Set(filteredContainers.map((c) => c.id));
    const filteredCrates = sId
      ? crates.filter((c) => c.shipmentId === sId || (c.containerId && filteredContainerIds.has(c.containerId)))
      : crates;

    const totalProducts = filteredCrates.reduce((acc, c) => acc + c.contents.length, 0);
    const totalCrates = filteredCrates.length;
    const totalContainers = filteredContainers.length;
    const totalWeight = filteredCrates.reduce(
      (acc, crate) => acc + crate.contents.reduce((sum, product) => sum + product.weight, 0),
      0,
    );

    // Build the hierarchical content
    let containersHtml = '';

    if (filteredContainers.length === 0) {
      containersHtml = '<div class="no-data">Bu sevkiyat için yüklenmiş konteyner bulunmuyor.</div>';
    } else {
      filteredContainers.forEach((container) => {
        const containerCrates = filteredCrates.filter((crate) => crate.containerId === container.id);

        let cratesHtml = '';
        if (containerCrates.length === 0) {
          cratesHtml = '<div class="no-data-sub">Bu konteyner içerisinde henüz kasa bulunmamaktadır.</div>';
        } else {
          containerCrates.forEach((crate) => {
            const productRows = crate.contents.map((product, idx) => `
              <tr>
                <td style="width: 40px; text-align: center;">${idx + 1}</td>
                <td>${escapeHtml(product.name)}</td>
                <td style="text-align: right;">${product.weight.toFixed(2)} kg</td>
              </tr>
            `).join('');

            cratesHtml += `
              <div class="crate-card">
                <div class="crate-card-header">
                  <div class="crate-name">Kasa: ${escapeHtml(crate.name)} 
                    <span style="font-size: 11px; font-weight: 500; color: #64748b; margin-left: 8px;">
                      (${escapeHtml(crate.packagingType || 'Standart')})
                    </span>
                  </div>
                  <div class="crate-details">
                    Brüt: <strong>${(crate.grossWeight || crate.contents.reduce((sum, p) => sum + p.weight, 0)).toFixed(2)} kg</strong> | 
                    Ürün: ${crate.contents.length}
                  </div>
                </div>
                ${crate.description ? `<div style="padding: 8px 16px; font-size: 11px; color: #64748b; border-bottom: 1px solid #f1f5f9; background: #fff;">İçerik Detayı: ${escapeHtml(crate.description)}</div>` : ''}
                <table class="product-table">
                  <thead>
                    <tr>
                      <th style="width: 40px; text-align: center;">#</th>
                      <th>Ürün Adı</th>
                      <th style="text-align: right;">Ağırlık</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${productRows}
                  </tbody>
                </table>
              </div>
            `;
          });
        }

        containersHtml += `
          <div class="container-section">
            <div class="container-header">
              <div class="container-title">
                <span class="type-badge">${container.type}</span>
                ${escapeHtml(container.name)} 
                ${container.containerNumber ? `<span style="font-size: 12px; opacity: 0.7; font-weight: 500; margin-left: 8px;">[No: ${escapeHtml(container.containerNumber)}]</span>` : ''}
              </div>
              <div class="container-stats">
                ${container.plannedLoadingDate ? `Tarih: ${new Date(container.plannedLoadingDate).toLocaleDateString('tr-TR')} | ` : ''}
                Kasa Sayısı: ${containerCrates.length}
              </div>
            </div>
            <div class="container-body">
              ${cratesHtml}
            </div>
          </div>
        `;
      });
    }

    return `
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        
        .report-body {
          font-family: 'Inter', -apple-system, sans-serif;
          color: #1e293b;
          line-height: 1.6;
          padding: 0;
          margin: 0;
          background-color: #f8fafc;
        }

        .report-page {
          max-width: 900px;
          margin: 0 auto;
          background: #fff;
          padding: 40px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          min-height: 297mm; /* A4 Height */
        }

        .report-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #0f172a;
          padding-bottom: 24px;
          margin-bottom: 32px;
        }

        .brand-section h1 {
          font-size: 26px;
          font-weight: 800;
          color: #0f172a;
          margin: 0;
          letter-spacing: -0.02em;
        }

        .brand-section p {
          color: #64748b;
          font-size: 14px;
          margin: 4px 0 0 0;
        }

        .shipment-details {
          text-align: right;
        }

        .detail-row {
          font-size: 13px;
          color: #64748b;
          margin-bottom: 2px;
        }

        .detail-row strong {
          color: #0f172a;
          font-weight: 600;
        }

        .metrics-bar {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 40px;
        }

        .metric-item {
          background: #f1f5f9;
          padding: 20px;
          border-radius: 12px;
          text-align: center;
          border: 1px solid #e2e8f0;
        }

        .metric-val {
          display: block;
          font-size: 24px;
          font-weight: 700;
          color: #2563eb;
        }

        .metric-lbl {
          display: block;
          font-size: 11px;
          font-weight: 600;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-top: 4px;
        }

        .container-section {
          margin-bottom: 40px;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          overflow: hidden;
        }

        .container-header {
          background: #0f172a;
          color: #fff;
          padding: 16px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .container-title {
          font-size: 18px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .type-badge {
          background: #2563eb;
          color: #fff;
          font-size: 10px;
          padding: 4px 8px;
          border-radius: 4px;
          text-transform: uppercase;
          font-weight: 800;
        }

        .container-stats {
          font-size: 13px;
          opacity: 0.8;
        }

        .container-body {
          padding: 20px;
          background: #fff;
        }

        .crate-card {
          border: 1px solid #f1f5f9;
          border-radius: 8px;
          background: #f8fafc;
          margin-bottom: 20px;
          overflow: hidden;
        }

        .crate-card:last-child {
          margin-bottom: 0;
        }

        .crate-card-header {
          padding: 12px 16px;
          background: #e2e8f0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #cbd5e1;
        }

        .crate-name {
          font-weight: 700;
          font-size: 14px;
          color: #0f172a;
        }

        .crate-details {
          font-size: 12px;
          color: #475569;
        }

        .product-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }

        .product-table th {
          background: #fff;
          color: #64748b;
          text-align: left;
          padding: 8px 16px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          border-bottom: 1px solid #f1f5f9;
        }

        .product-table td {
          padding: 8px 16px;
          border-bottom: 1px solid #f1f5f9;
          background: #fff;
        }

        .product-table tr:hover td {
          background: #f8fafc;
        }

        .no-data {
          padding: 40px;
          text-align: center;
          color: #94a3b8;
          border: 2px dashed #e2e8f0;
          border-radius: 12px;
          font-style: italic;
        }

        .no-data-sub {
          padding: 20px;
          text-align: center;
          color: #94a3b8;
          font-size: 13px;
          font-style: italic;
        }

        .signature-grid {
          margin-top: 60px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 60px;
        }

        .sig-box {
          text-align: center;
        }

        .sig-line {
          border-top: 2px solid #0f172a;
          margin-top: 50px;
          padding-top: 8px;
          font-size: 12px;
          font-weight: 700;
          color: #0f172a;
        }

        .sig-label {
          font-size: 10px;
          color: #64748b;
          margin-bottom: 4px;
          text-transform: uppercase;
        }

        @media print {
          body { background: #fff; }
          .report-page { box-shadow: none; padding: 0; width: 100%; }
          .report-body { background-color: #fff !important; }
          .metric-item { background: #f1f5f9 !important; -webkit-print-color-adjust: exact; }
          .container-header { background: #0f172a !important; -webkit-print-color-adjust: exact; }
          .type-badge { background: #2563eb !important; -webkit-print-color-adjust: exact; }
          .crate-card-header { background: #e2e8f0 !important; -webkit-print-color-adjust: exact; }
        }
      </style>

      <div class="report-body">
        <div class="report-page">
          <header class="report-header">
            <div class="brand-section">
              <h1>PACKING LIST</h1>
              <p>Sevkiyat Detaylı Çeki Listesi</p>
            </div>
            <div class="shipment-details">
              <div class="detail-row">Sevkiyat: <strong>${escapeHtml(selectedShipment?.name || '---')}</strong></div>
              <div class="detail-row">Kod: <strong>${escapeHtml(selectedShipment?.code || '---')}</strong></div>
              <div class="detail-row">Varış: <strong>${escapeHtml(selectedShipment?.destination || '---')}</strong></div>
              <div class="detail-row">Tarih: <strong>${new Date().toLocaleDateString('tr-TR')}</strong></div>
            </div>
          </header>

          <div class="metrics-bar">
            <div class="metric-item">
              <span class="metric-val">${totalWeight.toFixed(2)} kg</span>
              <span class="metric-lbl">Toplam Brüt Ağırlık</span>
            </div>
            <div class="metric-item">
              <span class="metric-val">${totalContainers}</span>
              <span class="metric-lbl">Toplam Konteyner</span>
            </div>
            <div class="metric-item">
              <span class="metric-val">${totalCrates}</span>
              <span class="metric-lbl">Toplam Kasa</span>
            </div>
          </div>

          <div style="font-size: 14px; font-weight: 700; margin-bottom: 16px; color: #0f172a; text-transform: uppercase;">
            Sevkiyat Hiyerarşisi (Konteyner > Kasa > Ürün)
          </div>

          ${containersHtml}

          <div class="signature-grid">
            <div class="sig-box">
              <div class="sig-label">Depo Operasyon / Warehouse Staff</div>
              <div class="sig-line">HAZIRLAYAN / PREPARED BY</div>
            </div>
            <div class="sig-box">
              <div class="sig-label">Lojistik Birimi / Logistics Dept.</div>
              <div class="sig-line">ONAYLAYAN / APPROVED BY</div>
            </div>
          </div>

          <footer style="margin-top: 60px; border-top: 1px solid #f1f5f9; padding-top: 20px; text-align: center; font-size: 10px; color: #94a3b8;">
            LogiPlan Logistics Management System - ${new Date().getFullYear()} | Bu doküman resmi çeki listesi yerine geçer.
          </footer>
        </div>
      </div>
    `;
  };



  const handleGenerateReport = () => {
    setIsGeneratingReport(true);
    const report = buildShipmentReportHtml(selectedReportShipmentId);
    setReportHtml(report);
    setIsGeneratingReport(false);
  };


  // --- DRAG AND DROP HANDLERS ---
  const handleDragStart = (e: React.DragEvent, crateId: string) => {
    e.dataTransfer.setData('crateId', crateId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropOnContainer = (e: React.DragEvent, containerId: string) => {
    e.preventDefault();
    const crateId = e.dataTransfer.getData('crateId');
    if (crateId) {
      const container = containers.find((item) => item.id === containerId);
      const crate = crates.find((item) => item.id === crateId);
      if (!container || !crate) return;

      // Eğer kasa başka bir sevkiyata aitse ve zaten bir konteynerdeyse engelle
      if (crate.containerId && crate.shipmentId && crate.shipmentId !== container.shipmentId) {
        toast.error('Bu kasa zaten başka bir sevkiyatın konteynerine atanmış.');
        return;
      }

      assignCrateToContainer(crateId, containerId);
    }
  };

  const handleDropOnUnassigned = (e: React.DragEvent) => {
    e.preventDefault();
    const crateId = e.dataTransfer.getData('crateId');
    if (crateId) {
      assignCrateToContainer(crateId, null);
    }
  };

  const assignCratesToShipment = (shipmentId: number, crateIds: string[]) => {
    setCrates((prev) => prev.map((crate) => {
      if (!crateIds.includes(crate.id)) {
        return crate;
      }
      return {
        ...crate,
        shipmentId,
        containerId: null,
        status: 'allocated',
      };
    }));

    void Promise.all(
      crateIds.map((crateId) =>
        bridge.updateLogisticsCrate(crateId, {
          shipmentId,
          setShipmentId: true,
          containerId: null,
          setContainerId: true,
          status: 'allocated',
        }),
      ),
    ).catch((error) => {
      console.error('Kasalar sevkiyata atanamadi', error);
      toast.error('Kasalar sevkiyata atanamadi.');
    });
  };

  const updateShipmentStatus = async (shipmentId: number, status: Shipment['status']) => {
    try {
      await bridge.updateShipment(shipmentId, { status });
      setShipments((prev) =>
        prev.map((s) => (s.id === shipmentId ? { ...s, status } : s)),
      );
      toast.success(`Sevkiyat durumu guncellendi: ${status}`);
    } catch (error) {
      console.error('Sevkiyat durumu guncellenemedi', error);
      toast.error('Sevkiyat durumu guncellenemedi.');
    }
  };

  // --- EXCEL HANDLING ---

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(products.map(p => ({
      'Ürün Adı': p.name,
      'En (mm)': p.dimensions.width,
      'Boy (mm)': p.dimensions.length,
      'Yükseklik (mm)': p.dimensions.height,
      'Ağırlık (kg)': p.weight,
      'Açıklama': p.description || '',
      'Adet': 1,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    XLSX.writeFile(wb, 'LogiPlan_Inventory.xlsx');
  };

  const handleExportShipmentsExcel = () => {
    const ws = XLSX.utils.json_to_sheet(shipments.map((shipment) => ({
      'Project': shipment.projectName || '-',
      'Shipment Code': shipment.code,
      'Shipment Name': shipment.name,
      'Destination': shipment.destination,
      'Status': shipment.status,
      'Shipment Type': shipment.shipmentType,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Shipments');
    XLSX.writeFile(wb, 'LogiPlan_Shipments.xlsx');
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedMachineId = Number(selectedMachineProjectId);
    if (!Number.isFinite(selectedMachineId) || selectedMachineId <= 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const selectedMachine = projects.find((project) => project.id === selectedMachineId);
    if (!selectedMachine) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const selectedLineId = Number(selectedLineProjectId);
    const resolvedLineId = Number.isFinite(selectedLineId) && selectedLineId > 0
      ? selectedLineId
      : selectedMachine.parentProjectId ?? null;

    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const arrayBuffer = evt.target?.result;
      const wb = XLSX.read(arrayBuffer, { type: 'array' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      const importedProducts: Product[] = [];

      data.forEach((row: any) => {
        const quantity = Number(row['Adet']) || 1;
        const name = row['Ürün Adı'] || row['Ürün'] || row['Name'] || row['orǬn AdZ'];
        const width = Number(row['En (mm)']) || Number(row['Width']);
        const length = Number(row['Boy (mm)']) || Number(row['Length']);
        const height = Number(row['Yükseklik (mm)']) || Number(row['Height']);
        const weight = Number(row['Ağırlık (kg)']) || Number(row['Weight']) || Number(row['AZYZrlZk (kg)']);
        const description = row['Açıklama'] || row['Not'] || row['Notlar'] || row['Description'] || '';

        if (name && (width || length || height)) {
          for (let i = 0; i < quantity; i++) {
            importedProducts.push({
              id: generateId(),
              name: String(name),
              dimensions: { width, length, height },
              weight: weight || 0,
              color: PRODUCT_COLORS[importedProducts.length % PRODUCT_COLORS.length],
              projectId: selectedMachineId,
              lineProjectId: resolvedLineId,
              description: String(description),
            });
          }
        }
      });

      void bridge.createLogisticsProducts(importedProducts)
        .then((created) => {
          setProducts(prev => [...prev, ...(created as Product[])]);
        })
        .catch((error) => {
          console.error('Urunler kaydedilemedi', error);
          toast.error('Urunler kaydedilemedi.');
        });
    };
    reader.readAsArrayBuffer(file);

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  // --- DERIVED STATS ---
  const stats = useMemo(() => {
    const totalWeight = crates.reduce((acc, c) => acc + c.contents.reduce((w, p) => w + p.weight, 0), 0);
    return { totalWeight };
  }, [crates]);

  const projectsById = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  const lineProjects = useMemo(
    () => projects.filter((project) => project.projectType === 'line'),
    [projects],
  );

  const machineProjects = useMemo(
    () => projects.filter((project) => project.projectType === 'machine'),
    [projects],
  );

  const topLevelProjects = useMemo(
    () => projects.filter((project) => project.parentProjectId == null),
    [projects],
  );
  const assignableCrates = useMemo(() => {
    if (!assignShipment) return [];
    return crates.filter((crate) => {
      const crateLineId = crate.lineProjectId ?? crate.projectId;
      return crateLineId === assignShipment.projectId && !crate.shipmentId && !crate.containerId;
    });
  }, [assignShipment, crates]);

  const filteredLayoutCrates = useMemo(() => {
    const machineId = Number(selectedMachineProjectId);
    const lineId = Number(selectedLineProjectId);

    if (machineId) {
      return crates.filter((c) => c.projectId === machineId);
    }
    if (lineId) {
      return crates.filter((c) => c.lineProjectId === lineId);
    }
    return [];
  }, [crates, selectedLineProjectId, selectedMachineProjectId]);

  const handleToggleProductSelection = (id: string) => {
    setSelectedProductsForCrate(prev => (
      prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]
    ));
  };

  const handleEditingProductChange = (next: Product) => {
    setEditingProduct(next);
  };

  const handleOpenNewShipment = () => {
    const activeMachineId = Number(selectedMachineProjectId);
    const activeLineId = Number(selectedLineProjectId);

    let preselectedProjectId: number | null = null;
    let preselectedProjectName = '';

    if (activeMachineId && activeMachineId > 0) {
      preselectedProjectId = activeMachineId;
    } else if (activeLineId && activeLineId > 0) {
      preselectedProjectId = activeLineId;
    }

    if (!preselectedProjectId) {
      toast.error('Lütfen önce bir proje seçin.');
      return;
    }

    const proj = projects.find(p => p.id === preselectedProjectId);
    preselectedProjectName = proj?.name || '';

    setNewShipment({
      ...initialShipment,
      projectId: preselectedProjectId,
      projectName: preselectedProjectName,
    });
    setShipmentDialogOpen(true);
  };

  const renderView = () => {
    switch (view) {
      case 'shipments':
        return (
          <LogisticsShipmentsLoading
            shipments={shipments}
            crates={crates}
            containers={containers}
            activeShipmentId={activeShipmentId}
            errorMessage={shipmentsError}
            onOpenNewShipment={handleOpenNewShipment}
            onExportExcel={handleExportShipmentsExcel}
            onShipmentChange={setActiveShipmentId}
            onAddContainer={addContainer}
            onDeleteContainer={deleteContainer}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDropOnContainer={handleDropOnContainer}
            onDropOnUnassigned={handleDropOnUnassigned}
            onUpdateShipmentStatus={updateShipmentStatus}
            selectedLineProjectId={selectedLineProjectId}
            selectedMachineProjectId={selectedMachineProjectId}
          />
        );
      case 'products':
        return (
          <LogisticsProducts
            products={products}
            crates={crates}
            newProduct={newProduct}
            lineProjects={lineProjects}
            machineProjects={machineProjects}
            isProjectsLoading={isProjectsLoading}
            projectsError={projectsError}
            selectedLineProjectId={selectedLineProjectId}
            selectedMachineProjectId={selectedMachineProjectId}
            onLineProjectChange={setSelectedLineProjectId}
            onMachineProjectChange={setSelectedMachineProjectId}
            projectsById={projectsById}
            fileInputRef={fileInputRef}
            onNewProductChange={setNewProduct}
            onAddProduct={addProduct}
            onImportExcel={handleImportExcel}
            onExportExcel={handleExportExcel}
            onTriggerFileUpload={triggerFileUpload}
            onStartEditing={startEditing}
            onCloneProduct={cloneProduct}
            onDeleteProduct={deleteProduct}
            onDeleteMultipleProducts={deleteMultipleProducts}
            onCloneMultipleProducts={cloneMultipleProducts}
          />
        );
      case 'crates':
        return (
          <LogisticsPackaging
            products={products}
            crates={crates}
            lineProjects={lineProjects}
            machineProjects={machineProjects}
            projectsError={projectsError}
            isProjectsLoading={isProjectsLoading}
            selectedLineProjectId={selectedLineProjectId}
            selectedMachineProjectId={selectedMachineProjectId}
            onLineProjectChange={setSelectedLineProjectId}
            onMachineProjectChange={setSelectedMachineProjectId}
            selectedProductIds={selectedProductsForCrate}
            onToggleProductSelection={handleToggleProductSelection}
            onCreateCrate={(name, options) => createCrate(name, options)}
            onUploadCratePhotos={uploadCratePhotos}
            onDeleteCrate={deleteCrate}
            containers={containers}
            shipments={shipments}
            projectsById={projectsById}
          />
        );
      case 'reports':
        const filteredReportShipments = shipments.filter(s => {
          const lineId = Number(selectedLineProjectId);
          const machineId = Number(selectedMachineProjectId);
          if (machineId && machineId > 0) return s.projectId === machineId;
          if (lineId && lineId > 0) return s.projectId === lineId;
          return true;
        });
        return (
          <LogisticsReports
            reportHtml={reportHtml}
            isGenerating={isGeneratingReport}
            onGenerate={handleGenerateReport}
            shipments={filteredReportShipments}
            selectedShipmentId={selectedReportShipmentId}
            onSelectShipment={setSelectedReportShipmentId}
          />

        );
      case 'packing-list':
        return (
          <LogisticsMasterList
            products={products}
            crates={crates}
            containers={containers}
            shipments={shipments}
            selectedMachineProjectId={selectedMachineProjectId}
            selectedLineProjectId={selectedLineProjectId}
            projectsById={projectsById}
          />
        );
      case 'field-layout':
        return (
          <LayoutEditor
            crates={filteredLayoutCrates}
            onUpdateCratePosition={updateCratePosition}
            lineProjects={lineProjects}
            machineProjects={machineProjects}
            selectedLineProjectId={selectedLineProjectId}
            selectedMachineProjectId={selectedMachineProjectId}
            onLineProjectChange={(value) => {
              setSelectedLineProjectId(value);
              setSelectedMachineProjectId('');
            }}
            onMachineProjectChange={setSelectedMachineProjectId}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="grid h-screen overflow-hidden grid-cols-[16rem_1fr] gap-6 bg-inventory-bg">
      <LogisticsSidebar
        activeView={view}
        onViewChange={setView}
        isToolUser={isToolUser}
        onNavigateHome={() => navigate('/home')}
        onLogout={logout}
        lineProjects={lineProjects}
        machineProjects={machineProjects}
        selectedLineProjectId={selectedLineProjectId}
        selectedMachineProjectId={selectedMachineProjectId}
        onLineProjectChange={(id) => {
          setSelectedLineProjectId(id);
          setSelectedMachineProjectId('none');
          setSelectedProductsForCrate([]);
        }}
        onMachineProjectChange={(id) => {
          setSelectedMachineProjectId(id);
          setSelectedProductsForCrate([]);
        }}
      />

      <main className="flex-1 min-w-0 inventory-workspace">
        {renderView()}
      </main>

      <LogisticsEditProductDialog
        editingProduct={editingProduct}
        onChange={handleEditingProductChange}
        onClose={() => setEditingProduct(null)}
        onSave={saveEditedProduct}
      />
      <LogisticsShipmentDialog
        isOpen={isShipmentDialogOpen}
        shipment={newShipment}
        projects={projects.map((project) => ({ id: project.id, name: project.name }))}
        isLoadingProjects={isProjectsLoading}
        projectsError={projectsError}
        onChange={setNewShipment}
        onClose={() => {
          setShipmentDialogOpen(false);
          setNewShipment(initialShipment);
        }}
        onSave={addShipment}
        isProjectFixed={(!!selectedMachineProjectId && selectedMachineProjectId !== 'none') || (!!selectedLineProjectId && selectedLineProjectId !== 'none')}
      />
      <LogisticsAssignCratesDialog
        shipment={assignShipment}
        projectsById={projectsById}
        availableCrates={assignableCrates}
        onClose={() => setAssignShipment(null)}
        onAssign={(shipmentId, crateIds) => {
          assignCratesToShipment(shipmentId, crateIds);
          setAssignShipment(null);
        }}
      />
    </div>
  );
};

export default LogisticsModule;
