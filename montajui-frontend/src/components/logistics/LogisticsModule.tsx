import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bridge } from '../../api/bridge';
import LayoutEditor from './LayoutEditor';
import { CONTAINER_TYPES, generateId, PRODUCT_COLORS } from './constants';
import type { Container, Crate, Product, Shipment, ViewState } from './types';
import LogisticsSidebar from './LogisticsSidebar';
import LogisticsDashboard from './LogisticsDashboard';
import LogisticsShipments from './LogisticsShipments';
import LogisticsProducts from './LogisticsProducts';
import LogisticsPackaging from './LogisticsPackaging';
import LogisticsContainers from './LogisticsContainers';
import LogisticsReports from './LogisticsReports';
import LogisticsEditProductDialog from './LogisticsEditProductDialog';
import LogisticsShipmentDialog from './LogisticsShipmentDialog';
import LogisticsAssignCratesDialog from './LogisticsAssignCratesDialog';

const LogisticsModule: React.FC = () => {
  // --- STATE ---
  const [view, setView] = useState<ViewState>('dashboard');
  const { logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const isToolUser = hasRole('ToolUser');

  // Inventory
  const [products, setProducts] = useState<Product[]>([]);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    dimensions: { length: 0, width: 0, height: 0 },
  });
  const [productLineProjectId, setProductLineProjectId] = useState<string>('');
  const [productMachineProjectId, setProductMachineProjectId] = useState<string>('');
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

  // --- ACTIONS ---
  const inferProjectType = (name: string): 'line' | 'machine' => {
    if (/^hf\d+/i.test(name.trim())) {
      return 'line';
    }
    return 'machine';
  };

  const addProduct = () => {
    if (!newProduct.name || !newProduct.dimensions) return;
    const selectedMachineId = Number(productMachineProjectId);
    if (!Number.isFinite(selectedMachineId) || selectedMachineId <= 0) return;
    const selectedMachine = projects.find((project) => project.id === selectedMachineId);
    if (!selectedMachine) return;
    const selectedLineId = Number(productLineProjectId);
    const resolvedLineId = Number.isFinite(selectedLineId) && selectedLineId > 0
      ? selectedLineId
      : selectedMachine.parentProjectId ?? null;
    const product: Product = {
      id: generateId(),
      name: newProduct.name,
      sku: `SKU-${Math.floor(Math.random() * 1000)}`,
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
    setProducts([...products, product]);
    setNewProduct({ dimensions: { length: 0, width: 0, height: 0 } });
    setProductLineProjectId('');
    setProductMachineProjectId('');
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
        setShipmentsError('Sevkiyat listesi yuklenemedi.');
      }
    };

    void loadShipments();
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
      setShipmentsError('Sevkiyat kaydedilemedi.');
    }
  };

  const deleteProduct = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    setProducts(prev => prev.filter(p => p.id !== id));
    setSelectedProductsForCrate(prev => prev.filter(pid => pid !== id));
  };

  const deleteCrate = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    const crateToDelete = crates.find(c => c.id === id);
    if (crateToDelete) {
      setProducts(prev => [...prev, ...crateToDelete.contents]);
      setCrates(prev => prev.filter(c => c.id !== id));
    }
  };

  const deleteContainer = (id: string) => {
    setCrates(prev => prev.map(c => {
      if (c.containerId !== id) return c;
      const nextStatus = c.shipmentId ? 'allocated' : 'staged';
      return { ...c, containerId: null, status: nextStatus };
    }));
    setContainers(prev => prev.filter(c => c.id !== id));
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
      sku: `${product.sku}-COPY`,
    };
    setEditingProduct(clonedProduct);
  };

  const startEditing = (product: Product, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setEditingProduct({ ...product });
  };

  const saveEditedProduct = () => {
    if (!editingProduct) return;

    setProducts(prev => {
      const exists = prev.some(p => p.id === editingProduct.id);

      if (exists) {
        return prev.map(p => p.id === editingProduct.id ? editingProduct : p);
      }
      return [...prev, editingProduct];
    });

    setEditingProduct(null);
  };

  const createCrate = () => {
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

    const crate: Crate = {
      id: generateId(),
      name: `Crate-${crates.length + 1}`,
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
    };

    setCrates([...crates, crate]);
    setProducts(products.filter(p => !selectedProductsForCrate.includes(p.id)));
    setSelectedProductsForCrate([]);
  };

  const addContainer = (type: '20ft' | '40ft' | 'Truck', shipmentId: number) => {
    const template = CONTAINER_TYPES[type];
    const container: Container = {
      id: generateId(),
      name: `${type} #${containers.length + 1}`,
      ...template,
      shipmentId,
    };
    setContainers([...containers, container]);
  };

  const assignCrateToContainer = (crateId: string, containerId: string | null) => {
    const container = containerId ? containers.find((item) => item.id === containerId) : null;
    setCrates(prev => prev.map(c => {
      if (c.id !== crateId) return c;
      const nextContainerId = containerId ?? null;
      const isLoaded = Boolean(nextContainerId);
      const nextStatus = isLoaded ? 'loaded' : c.shipmentId ? 'allocated' : 'staged';
      return { ...c, containerId: nextContainerId, status: nextStatus };
    }));
  };

  const updateCratePosition = (id: string, x: number, y: number, rotation: number) => {
    setCrates(prev => prev.map(c => c.id === id ? { ...c, position: { x, y, rotation } } : c));
  };

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const buildShipmentReportHtml = () => {
    const totalProducts = products.length + crates.reduce((acc, c) => acc + c.contents.length, 0);
    const totalCrates = crates.length;
    const totalContainers = containers.length;
    const totalWeight = crates.reduce(
      (acc, crate) => acc + crate.contents.reduce((sum, product) => sum + product.weight, 0),
      0,
    );

    const rows = containers.map((container) => {
      const crateCount = crates.filter((crate) => crate.containerId === container.id).length;
      return `<tr><td>${escapeHtml(container.name)}</td><td>${container.type}</td><td>${crateCount}</td></tr>`;
    });

    const containerTable =
      rows.length > 0
        ? `<table><thead><tr><th>Container</th><th>Type</th><th>Crates</th></tr></thead><tbody>${rows.join(
            '',
          )}</tbody></table>`
        : '<p>No containers loaded yet.</p>';

    return `
      <h2>Shipment Summary</h2>
      <ul>
        <li>Total Products: ${totalProducts}</li>
        <li>Total Crates: ${totalCrates}</li>
        <li>Total Containers: ${totalContainers}</li>
        <li>Total Weight: ${Math.round(totalWeight * 100) / 100} kg</li>
      </ul>
      <h3>Container Breakdown</h3>
      ${containerTable}
    `;
  };

  const handleGenerateReport = () => {
    setIsGeneratingReport(true);
    const report = buildShipmentReportHtml();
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
      if (crate.shipmentId !== container.shipmentId) return;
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
  };

  // --- EXCEL HANDLING ---

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(products.map(p => ({
      'Makine Kodu': p.sku,
      '�orǬn AdZ�': p.name,
      'En (mm)': p.dimensions.width,
      'Boy (mm)': p.dimensions.length,
      'YǬkseklik (mm)': p.dimensions.height,
      'AZYZ�rlZ�k (kg)': p.weight,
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
    const selectedMachineId = Number(productMachineProjectId);
    if (!Number.isFinite(selectedMachineId) || selectedMachineId <= 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const selectedMachine = projects.find((project) => project.id === selectedMachineId);
    if (!selectedMachine) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const selectedLineId = Number(productLineProjectId);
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
        const name = row['�orǬn AdZ�'];
        const sku = row['Makine Kodu'];
        const width = Number(row['En (mm)']);
        const length = Number(row['Boy (mm)']);
        const height = Number(row['YǬkseklik (mm)']);
        const weight = Number(row['AZYZ�rlZ�k (kg)']);

        if (name) {
          for (let i = 0; i < quantity; i++) {
            importedProducts.push({
              id: generateId(),
              name: name,
              sku: sku || `SKU-${Math.floor(Math.random() * 10000)}`,
              dimensions: {
                width: width || 100,
                length: length || 100,
                height: height || 100,
              },
              weight: weight || 1,
              color: PRODUCT_COLORS[Math.floor(Math.random() * PRODUCT_COLORS.length)],
              projectId: selectedMachineId,
              lineProjectId: resolvedLineId,
            });
          }
        }
      });

      setProducts(prev => [...prev, ...importedProducts]);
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

  const handleToggleProductSelection = (id: string) => {
    setSelectedProductsForCrate(prev => (
      prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]
    ));
  };

  const handleEditingProductChange = (next: Product) => {
    setEditingProduct(next);
  };

  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return (
          <LogisticsDashboard
            products={products}
            crates={crates}
            containers={containers}
            totalWeight={stats.totalWeight}
          />
        );
      case 'shipments':
        return (
          <LogisticsShipments
            shipments={shipments}
            errorMessage={shipmentsError}
            onOpenNewShipment={() => setShipmentDialogOpen(true)}
            onOpenAssignCrates={setAssignShipment}
            onExportExcel={handleExportShipmentsExcel}
          />
        );
      case 'products':
        return (
          <LogisticsProducts
            products={products}
            newProduct={newProduct}
            lineProjects={lineProjects}
            machineProjects={machineProjects}
            isProjectsLoading={isProjectsLoading}
            projectsError={projectsError}
            selectedLineProjectId={productLineProjectId}
            selectedMachineProjectId={productMachineProjectId}
            onLineProjectChange={(value) => {
              setProductLineProjectId(value);
              setProductMachineProjectId('');
            }}
            onMachineProjectChange={setProductMachineProjectId}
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
            onLineProjectChange={(value) => {
              setSelectedLineProjectId(value);
              setSelectedMachineProjectId('');
              setSelectedProductsForCrate([]);
            }}
            onMachineProjectChange={(value) => {
              setSelectedMachineProjectId(value);
              setSelectedProductsForCrate([]);
            }}
            selectedProductIds={selectedProductsForCrate}
            onToggleProductSelection={handleToggleProductSelection}
            onCreateCrate={createCrate}
            onDeleteCrate={deleteCrate}
          />
        );
      case 'containers':
        return (
          <LogisticsContainers
            containers={containers}
            crates={crates}
            shipments={shipments}
            activeShipmentId={activeShipmentId}
            onShipmentChange={setActiveShipmentId}
            onAddContainer={addContainer}
            onDeleteContainer={deleteContainer}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDropOnContainer={handleDropOnContainer}
            onDropOnUnassigned={handleDropOnUnassigned}
          />
        );
      case 'reports':
        return (
          <LogisticsReports
            reportHtml={reportHtml}
            isGenerating={isGeneratingReport}
            onGenerate={handleGenerateReport}
          />
        );
      case 'field-layout':
        return (
          <LayoutEditor
            crates={crates}
            onUpdateCratePosition={updateCratePosition}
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
        projects={topLevelProjects.map((project) => ({ id: project.id, name: project.name }))}
        isLoadingProjects={isProjectsLoading}
        projectsError={projectsError}
        onChange={setNewShipment}
        onClose={() => {
          setShipmentDialogOpen(false);
          setNewShipment(initialShipment);
        }}
        onSave={addShipment}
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
