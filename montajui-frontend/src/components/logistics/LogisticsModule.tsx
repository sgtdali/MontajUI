import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../ui/badge';
import { useAuth } from '../../context/AuthContext';
import LayoutEditor from './LayoutEditor';
import { CONTAINER_TYPES, generateId, PRODUCT_COLORS } from './constants';
import type { Container, Crate, Product, ViewState } from './types';
import LogisticsSidebar from './LogisticsSidebar';
import LogisticsDashboard from './LogisticsDashboard';
import LogisticsProducts from './LogisticsProducts';
import LogisticsPackaging from './LogisticsPackaging';
import LogisticsContainers from './LogisticsContainers';
import LogisticsReports from './LogisticsReports';
import LogisticsEditProductDialog from './LogisticsEditProductDialog';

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
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Crates
  const [crates, setCrates] = useState<Crate[]>([]);
  const [selectedProductsForCrate, setSelectedProductsForCrate] = useState<string[]>([]);

  // Containers
  const [containers, setContainers] = useState<Container[]>([]);

  // Report
  const [reportHtml, setReportHtml] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // --- ACTIONS ---

  const addProduct = () => {
    if (!newProduct.name || !newProduct.dimensions) return;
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
    };
    setProducts([...products, product]);
    setNewProduct({ dimensions: { length: 0, width: 0, height: 0 } });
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
    setCrates(prev => prev.map(c => c.containerId === id ? { ...c, containerId: null } : c));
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
      position: { x: 0, y: 0, rotation: 0 },
    };

    setCrates([...crates, crate]);
    setProducts(products.filter(p => !selectedProductsForCrate.includes(p.id)));
    setSelectedProductsForCrate([]);
  };

  const addContainer = (type: '20ft' | '40ft' | 'Truck') => {
    const template = CONTAINER_TYPES[type];
    const container: Container = {
      id: generateId(),
      name: `${type} #${containers.length + 1}`,
      ...template,
    };
    setContainers([...containers, container]);
  };

  const assignCrateToContainer = (crateId: string, containerId: string | null) => {
    setCrates(prev => prev.map(c => c.id === crateId ? { ...c, containerId } : c));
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

  // --- EXCEL HANDLING ---

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(products.map(p => ({
      'Makine Kodu': p.sku,
      '«or«¨n AdZÒ': p.name,
      'En (mm)': p.dimensions.width,
      'Boy (mm)': p.dimensions.length,
      'Y«¨kseklik (mm)': p.dimensions.height,
      'AZYZÒrlZÒk (kg)': p.weight,
      'Adet': 1,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    XLSX.writeFile(wb, 'LogiPlan_Inventory.xlsx');
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        const name = row['«or«¨n AdZÒ'];
        const sku = row['Makine Kodu'];
        const width = Number(row['En (mm)']);
        const length = Number(row['Boy (mm)']);
        const height = Number(row['Y«¨kseklik (mm)']);
        const weight = Number(row['AZYZÒrlZÒk (kg)']);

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
      case 'products':
        return (
          <LogisticsProducts
            products={products}
            newProduct={newProduct}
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

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <h2 className="text-lg font-semibold text-slate-700 capitalize">
            {view.replace('-', ' ')}
          </h2>
          <div className="flex items-center gap-4">
            <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-transparent">
              {crates.length} Crates Ready
            </Badge>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6">
          {renderView()}
        </div>
      </main>

      <LogisticsEditProductDialog
        editingProduct={editingProduct}
        onChange={handleEditingProductChange}
        onClose={() => setEditingProduct(null)}
        onSave={saveEditedProduct}
      />
    </div>
  );
};

export default LogisticsModule;
