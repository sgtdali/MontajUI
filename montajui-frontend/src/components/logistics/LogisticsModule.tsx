import React, { useState, useMemo, useRef } from 'react';
import {
  Package,
  Box,
  Container as ContainerIcon,
  FileText,
  Map,
  LayoutDashboard,
  Plus,
  Trash2,
  Upload,
  Download,
  Pencil,
  Copy,
  X,
  Save,
  GripVertical,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Product, Crate, Container, ViewState } from './types';
import { PRODUCT_COLORS, CONTAINER_TYPES, generateId } from './constants';
import LayoutEditor from './LayoutEditor';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const LogisticsModule: React.FC = () => {
  // --- STATE ---
  const [view, setView] = useState<ViewState>('dashboard');
  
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
        height: Number(newProduct.dimensions.height) || 100
      },
      weight: Number(newProduct.weight) || 1,
      color: PRODUCT_COLORS[Math.floor(Math.random() * PRODUCT_COLORS.length)]
    };
    setProducts([...products, product]);
    setNewProduct({ dimensions: { length: 0, width: 0, height: 0 } });
  };

  const deleteProduct = (id: string, e?: React.MouseEvent) => {
    // Prevent event bubbling to row click handlers if any
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    
    // Removed window.confirm to ensure immediate action if popups were blocking it
    setProducts(prev => prev.filter(p => p.id !== id));
    // Also remove from selection if selected
    setSelectedProductsForCrate(prev => prev.filter(pid => pid !== id));
  };

  const deleteCrate = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    
    const crateToDelete = crates.find(c => c.id === id);
    if (crateToDelete) {
      // Restore products to inventory (Unpack)
      setProducts(prev => [...prev, ...crateToDelete.contents]);
      
      // Remove crate
      setCrates(prev => prev.filter(c => c.id !== id));
    }
  };

  const deleteContainer = (id: string) => {
    // 1. Unload crates currently in this container (set their containerId to null)
    setCrates(prev => prev.map(c => c.containerId === id ? { ...c, containerId: null } : c));
    
    // 2. Remove the container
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
      sku: `${product.sku}-COPY`
    };
    // Open edit modal for the new clone so user can confirm/edit before saving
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
      // Check if this is an update to an existing product or a new one (like a clone)
      const exists = prev.some(p => p.id === editingProduct.id);
      
      if (exists) {
        return prev.map(p => p.id === editingProduct.id ? editingProduct : p);
      } else {
        return [...prev, editingProduct];
      }
    });
    
    setEditingProduct(null);
  };

  const createCrate = () => {
    if (selectedProductsForCrate.length === 0) return;
    
    const selectedProds = products.filter(p => selectedProductsForCrate.includes(p.id));
    
    // LOGIC CHANGE: Products are NEVER stacked vertically.
    // They are arranged side-by-side (single layer).
    
    // 1. Height is determined by the tallest product (plus padding)
    const maxH = Math.max(...selectedProds.map(p => p.dimensions.height));
    
    // 2. Width is determined by the widest product (plus padding)
    const maxW = Math.max(...selectedProds.map(p => p.dimensions.width));
    
    // 3. Length is the SUM of all product lengths (placed in a row)
    const totalL = selectedProds.reduce((acc, p) => acc + p.dimensions.length, 0);

    const crate: Crate = {
      id: generateId(),
      name: `Crate-${crates.length + 1}`,
      // Add padding: 20mm general padding + 5mm gap between items
      dimensions: { 
        length: totalL + (selectedProds.length * 5) + 20, 
        width: maxW + 20, 
        height: maxH + 20 
      }, 
      weightCapacity: 1000, // Default generic high capacity
      contents: selectedProds,
      position: { x: 0, y: 0, rotation: 0 }
    };

    setCrates([...crates, crate]);
    
    // Remove packed products from inventory
    setProducts(products.filter(p => !selectedProductsForCrate.includes(p.id)));
    setSelectedProductsForCrate([]);
  };

  const addContainer = (type: '20ft' | '40ft' | 'Truck') => {
    const template = CONTAINER_TYPES[type];
    const container: Container = {
      id: generateId(),
      name: `${type} #${containers.length + 1}`,
      ...template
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
      .replace(/\"/g, '&quot;')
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
    e.dataTransfer.setData("crateId", crateId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
    e.dataTransfer.dropEffect = "move";
  };

  const handleDropOnContainer = (e: React.DragEvent, containerId: string) => {
    e.preventDefault();
    const crateId = e.dataTransfer.getData("crateId");
    if (crateId) {
      assignCrateToContainer(crateId, containerId);
    }
  };

  const handleDropOnUnassigned = (e: React.DragEvent) => {
    e.preventDefault();
    const crateId = e.dataTransfer.getData("crateId");
    if (crateId) {
      assignCrateToContainer(crateId, null);
    }
  };

  // --- EXCEL HANDLING ---
  
  const handleExportExcel = () => {
    // Export format matching the import format
    const ws = XLSX.utils.json_to_sheet(products.map(p => ({
      'Makine Kodu': p.sku,
      'Ürün Adı': p.name,
      'En (mm)': p.dimensions.width,
      'Boy (mm)': p.dimensions.length,
      'Yükseklik (mm)': p.dimensions.height,
      'Ağırlık (kg)': p.weight,
      'Adet': 1
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    XLSX.writeFile(wb, "LogiPlan_Inventory.xlsx");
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
        // Parse the Turkish headers specifically
        // Headers: Makine Kodu | Ürün Adı | En (mm) | Boy (mm) | Yükseklik (mm) | Ağırlık (kg) | Adet
        const quantity = Number(row['Adet']) || 1;
        const name = row['Ürün Adı'];
        const sku = row['Makine Kodu'];
        const width = Number(row['En (mm)']);
        const length = Number(row['Boy (mm)']);
        const height = Number(row['Yükseklik (mm)']);
        const weight = Number(row['Ağırlık (kg)']);

        // Only add if basic data is present
        if (name) {
          for (let i = 0; i < quantity; i++) {
            importedProducts.push({
              id: generateId(),
              name: name,
              sku: sku || `SKU-${Math.floor(Math.random() * 10000)}`,
              dimensions: {
                width: width || 100,
                length: length || 100,
                height: height || 100
              },
              weight: weight || 1,
              color: PRODUCT_COLORS[Math.floor(Math.random() * PRODUCT_COLORS.length)]
            });
          }
        }
      });

      setProducts(prev => [...prev, ...importedProducts]);
    };
    reader.readAsArrayBuffer(file);
    
    // Reset
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  // --- DERIVED STATS ---
  const stats = useMemo(() => {
    const totalWeight = crates.reduce((acc, c) => acc + c.contents.reduce((w, p) => w + p.weight, 0), 0);
    const packedCrates = crates.filter(c => c.containerId).length;
    return { totalWeight, packedCrates };
  }, [crates]);

  // --- RENDERERS ---

  const renderSidebar = () => (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full shrink-0">
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Box className="text-blue-500" /> LogiPlan Pro
        </h1>
        <p className="text-xs mt-2 text-slate-500">Warehouse & Shipment Management</p>
      </div>
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'products', label: '1. Inventory', icon: Package },
          { id: 'crates', label: '2. Packaging', icon: Box },
          { id: 'containers', label: '3. Load Containers', icon: ContainerIcon },
          { id: 'reports', label: '4. Shipment Report', icon: FileText },
          { id: 'field-layout', label: '5. Field Layout', icon: Map },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as ViewState)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              view === item.id 
                ? 'bg-blue-600 text-white shadow-lg' 
                : 'hover:bg-slate-800'
            }`}
          >
            <item.icon size={20} />
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="p-4 bg-slate-800 m-4 rounded-lg">
        <p className="text-xs text-slate-400 mb-1">System Status</p>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          <span className="text-sm text-green-400">Operational</span>
        </div>
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-slate-500 text-sm font-medium">Pending Products</h3>
        <p className="text-3xl font-bold text-slate-800 mt-2">{products.length}</p>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-slate-500 text-sm font-medium">Created Crates</h3>
        <p className="text-3xl font-bold text-indigo-600 mt-2">{crates.length}</p>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-slate-500 text-sm font-medium">Active Containers</h3>
        <p className="text-3xl font-bold text-blue-600 mt-2">{containers.length}</p>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-slate-500 text-sm font-medium">Total Shipment Weight</h3>
        <p className="text-3xl font-bold text-emerald-600 mt-2">{stats.totalWeight} kg</p>
      </div>

      <div className="col-span-1 lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-80">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Volume Overview</h3>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[
            { name: 'Products', count: products.length + crates.reduce((a,c) => a + c.contents.length, 0) },
            { name: 'Crates', count: crates.length },
            { name: 'Containers', count: containers.length },
          ]}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="col-span-1 lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-80">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Container Usage</h3>
        {containers.length > 0 ? (
           <ResponsiveContainer width="100%" height="100%">
           <PieChart>
             <Pie
               data={containers.map(c => ({
                  name: c.name,
                  value: crates.filter(cr => cr.containerId === c.id).length
               }))}
               dataKey="value"
               cx="50%"
               cy="50%"
               outerRadius={80}
               fill="#8884d8"
               label
             >
               {containers.map((entry, index) => (
                 <Cell key={`cell-${index}`} fill={PRODUCT_COLORS[index % PRODUCT_COLORS.length]} />
               ))}
             </Pie>
             <Tooltip />
           </PieChart>
         </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-400">No containers loaded yet</div>
        )}
      </div>
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">Add New Product</h3>
          <div className="flex gap-2">
            <input 
              type="file" 
              accept=".xlsx, .xls" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleImportExcel}
            />
            <button 
              onClick={triggerFileUpload}
              className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded text-sm transition-colors"
            >
              <Upload size={16} /> Import Excel
            </button>
            <button 
              onClick={handleExportExcel}
              className="flex items-center gap-1 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 px-3 py-1.5 rounded text-sm transition-colors"
            >
              <Download size={16} /> Export
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">Product Name</label>
            <input 
              type="text" 
              className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="e.g. Engine Part A"
              value={newProduct.name || ''}
              onChange={e => setNewProduct({...newProduct, name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Dims (LxWxH mm)</label>
            <div className="flex gap-1">
              <input type="number" placeholder="L" className="w-full p-2 border rounded" value={newProduct.dimensions?.length || ''} onChange={e => setNewProduct({...newProduct, dimensions: {...newProduct.dimensions!, length: Number(e.target.value)}})} />
              <input type="number" placeholder="W" className="w-full p-2 border rounded" value={newProduct.dimensions?.width || ''} onChange={e => setNewProduct({...newProduct, dimensions: {...newProduct.dimensions!, width: Number(e.target.value)}})} />
              <input type="number" placeholder="H" className="w-full p-2 border rounded" value={newProduct.dimensions?.height || ''} onChange={e => setNewProduct({...newProduct, dimensions: {...newProduct.dimensions!, height: Number(e.target.value)}})} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Weight (kg)</label>
            <input 
              type="number" 
              className="w-full p-2 border border-slate-300 rounded"
              value={newProduct.weight || ''}
              onChange={e => setNewProduct({...newProduct, weight: Number(e.target.value)})}
            />
          </div>
          <button 
            onClick={addProduct}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white p-2 rounded flex items-center justify-center gap-2"
          >
            <Plus size={18} /> Add
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-4 font-semibold text-slate-600">Product Name</th>
              <th className="p-4 font-semibold text-slate-600">SKU</th>
              <th className="p-4 font-semibold text-slate-600">Dimensions (mm)</th>
              <th className="p-4 font-semibold text-slate-600">Weight</th>
              <th className="p-4 font-semibold text-slate-600">Status</th>
              <th className="p-4 font-semibold text-slate-600 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-slate-400">No products in inventory yet.</td></tr>
            )}
            {products.map(p => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="p-4 font-medium text-slate-800 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: p.color}}></div>
                  {p.name}
                </td>
                <td className="p-4 text-slate-500">{p.sku}</td>
                <td className="p-4 text-slate-500">{p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height} mm</td>
                <td className="p-4 text-slate-500">{p.weight} kg</td>
                <td className="p-4">
                  <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs">Unpacked</span>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button 
                      onClick={(e) => startEditing(p, e)}
                      className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Edit Product"
                    >
                      <Pencil size={16} />
                    </button>
                    <button 
                      onClick={(e) => cloneProduct(p, e)}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                      title="Clone Product"
                    >
                      <Copy size={16} />
                    </button>
                    <button 
                      onClick={(e) => deleteProduct(p.id, e)}
                      className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete Product"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderPackaging = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b bg-slate-50 font-semibold text-slate-700">Available Products</div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {products.length === 0 && <div className="text-center p-4 text-slate-400">No loose products.</div>}
          {products.map(p => (
            <div 
              key={p.id} 
              onClick={() => {
                if(selectedProductsForCrate.includes(p.id)) {
                  setSelectedProductsForCrate(prev => prev.filter(id => id !== p.id));
                } else {
                  setSelectedProductsForCrate(prev => [...prev, p.id]);
                }
              }}
              className={`p-3 border rounded cursor-pointer transition-all flex justify-between items-center ${
                selectedProductsForCrate.includes(p.id) ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-300'
              }`}
            >
              <div>
                <div className="font-medium text-sm">{p.name}</div>
                <div className="text-xs text-slate-500">{p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height} mm</div>
              </div>
              <input type="checkbox" checked={selectedProductsForCrate.includes(p.id)} readOnly className="pointer-events-none" />
            </div>
          ))}
        </div>
        <div className="p-4 border-t bg-slate-50">
          <button 
            disabled={selectedProductsForCrate.length === 0}
            onClick={createCrate}
            className="w-full bg-indigo-600 disabled:bg-slate-300 hover:bg-indigo-700 text-white py-2 rounded font-medium transition-colors"
          >
            Pack Selected into Crate
          </button>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4 overflow-y-auto pr-1">
        <h3 className="font-bold text-lg text-slate-800">Packed Crates</h3>
        {crates.length === 0 && <div className="text-slate-400 italic">No crates created yet. Pack products to see them here.</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {crates.map(crate => (
            <div key={crate.id} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm relative group">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <Box className="text-amber-600" />
                  <span className="font-bold text-slate-800">{crate.name}</span>
                </div>
                <div className="flex items-center gap-2">
                   {crate.containerId && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Loaded</span>}
                   <button 
                      onClick={(e) => deleteCrate(crate.id, e)}
                      className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                      title="Delete Crate (Unpack)"
                    >
                      <Trash2 size={16} />
                    </button>
                </div>
              </div>
              <div className="text-xs text-slate-500 mb-3">
                Dims: {crate.dimensions.length}x{crate.dimensions.width}x{crate.dimensions.height} mm
              </div>
              <div className="bg-slate-50 p-2 rounded text-xs space-y-1">
                <div className="font-semibold text-slate-600">Contents:</div>
                {crate.contents.map(p => (
                  <div key={p.id} className="flex justify-between">
                    <span>{p.name}</span>
                    <span className="text-slate-400">x1</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderContainers = () => {
    // Filter crates that are not assigned to any container
    const unassignedCrates = crates.filter(c => !c.containerId);

    return (
      <div className="flex h-full gap-6">
        {/* Left Sidebar: Unassigned Crates */}
        <div 
          className="w-72 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col shrink-0"
          onDragOver={handleDragOver}
          onDrop={handleDropOnUnassigned}
        >
          <div className="p-4 border-b bg-slate-50 font-semibold text-slate-700 flex justify-between items-center">
            <span>Unassigned Crates</span>
            <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{unassignedCrates.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/50">
            {unassignedCrates.length === 0 && (
              <div className="text-center p-4 text-slate-400 text-sm">
                No unassigned crates.
              </div>
            )}
            {unassignedCrates.map(crate => (
              <div 
                key={crate.id}
                draggable="true"
                onDragStart={(e) => handleDragStart(e, crate.id)}
                className="bg-white p-3 rounded border border-slate-200 shadow-sm cursor-move hover:border-blue-400 hover:shadow-md transition-all active:opacity-50 group"
              >
                <div className="flex items-center gap-2 mb-2">
                  <GripVertical size={16} className="text-slate-300 group-hover:text-slate-500" />
                  <div className="flex items-center gap-2 font-medium text-slate-700">
                    <Box size={16} className="text-amber-600" />
                    {crate.name}
                  </div>
                </div>
                <div className="text-xs text-slate-500 pl-6">
                  <div>Dims: {crate.dimensions.length}x{crate.dimensions.width}mm</div>
                  <div>Items: {crate.contents.length}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Area: Containers */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Action Bar */}
          <div className="flex gap-4 mb-4 overflow-x-auto pb-2">
            {Object.keys(CONTAINER_TYPES).map(type => (
              <button
                key={type}
                onClick={() => addContainer(type as '20ft' | '40ft' | 'Truck')}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded hover:bg-slate-50 shadow-sm transition-all whitespace-nowrap"
              >
                <Plus size={16} className="text-blue-500" />
                <span className="text-sm font-medium">Add {type}</span>
              </button>
            ))}
          </div>

          {/* Container List */}
          <div className="flex-1 overflow-x-auto pb-4">
            <div className="flex gap-6 h-full min-w-max">
              {containers.map(container => {
                 const containerCrates = crates.filter(c => c.containerId === container.id);
                 return (
                  <div 
                    key={container.id} 
                    className="w-80 bg-white border border-slate-300 rounded-xl flex flex-col shadow-md transition-colors"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropOnContainer(e, container.id)}
                  >
                    <div className="p-4 bg-slate-800 text-white rounded-t-xl flex justify-between items-center">
                      <div>
                        <h3 className="font-bold">{container.name}</h3>
                        <p className="text-xs text-slate-400">{container.type} • {container.maxWeight}kg Max</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <ContainerIcon className="text-slate-500" size={20} />
                        <button 
                          onClick={() => deleteContainer(container.id)}
                          className="text-slate-400 hover:text-red-400 hover:bg-slate-700 p-1 rounded transition-colors"
                          title="Delete Container"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex-1 p-4 bg-slate-100 space-y-2 overflow-y-auto custom-scrollbar">
                      {containerCrates.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 border-2 border-dashed border-slate-300 rounded opacity-60">
                          <p>Drop crates here</p>
                        </div>
                      ) : (
                        containerCrates.map(crate => (
                          <div 
                            key={crate.id} 
                            draggable="true"
                            onDragStart={(e) => handleDragStart(e, crate.id)}
                            className="bg-amber-100 border border-amber-300 p-2 rounded shadow-sm text-sm flex justify-between items-center cursor-move hover:bg-amber-50"
                          >
                            <span className="font-medium text-amber-900 flex items-center gap-2">
                              <Box size={14} />
                              {crate.name}
                            </span>
                            <span className="text-amber-700 text-xs">{crate.contents.length} Items</span>
                          </div>
                        ))
                      )}
                    </div>
                    
                    <div className="p-2 bg-slate-50 text-center text-xs text-slate-400 border-t rounded-b-xl">
                      {containerCrates.length} crates loaded
                    </div>
                  </div>
                );
              })}
              
              {containers.length === 0 && (
                <div className="w-full h-64 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-300 rounded-xl">
                  <ContainerIcon size={48} className="mb-2 opacity-50" />
                  <p>No containers yet. Add one to start loading.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderReports = () => (
    <div className="max-w-4xl mx-auto w-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Shipment Manifest</h2>
        <button 
          onClick={handleGenerateReport}
          disabled={isGeneratingReport}
          className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg shadow-md flex items-center gap-2 disabled:opacity-50 transition-all"
        >
          {isGeneratingReport ? (
            <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
          ) : <FileText className="w-5 h-5"/>}
          Generate Summary
        </button>
      </div>

      {reportHtml ? (
        <div className="bg-white p-8 rounded-xl shadow-lg border border-slate-100 prose prose-slate max-w-none">
          <div dangerouslySetInnerHTML={{ __html: reportHtml }} />
        </div>
      ) : (
        <div className="bg-white p-12 rounded-xl shadow-sm border border-dashed border-slate-300 text-center">
          <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-600">No Report Generated Yet</h3>
          <p className="text-slate-500 mt-2">Click the button above to create a shipment summary.</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-100 font-sans relative">
      {renderSidebar()}
      
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <h2 className="text-lg font-semibold text-slate-700 capitalize">
            {view.replace('-', ' ')}
          </h2>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {crates.length} Crates Ready
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6">
          {view === 'dashboard' && renderDashboard()}
          {view === 'products' && renderProducts()}
          {view === 'crates' && renderPackaging()}
          {view === 'containers' && renderContainers()}
          {view === 'reports' && renderReports()}
          {view === 'field-layout' && (
             <LayoutEditor 
               crates={crates} 
               onUpdateCratePosition={updateCratePosition} 
             />
          )}
        </div>
      </main>

      {/* Edit Modal */}
      {editingProduct && (
        <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-slate-800 text-white rounded-lg shadow-xl p-6 w-96 max-w-full m-4 border border-slate-700">
            <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
              <h3 className="font-bold text-lg text-white">Edit Product</h3>
              <button onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Product Name</label>
                <input 
                  type="text" 
                  value={editingProduct.name} 
                  onChange={e => setEditingProduct({...editingProduct, name: e.target.value})}
                  className="w-full p-2 border border-slate-600 bg-slate-700 text-white rounded focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">SKU</label>
                <input 
                  type="text" 
                  value={editingProduct.sku} 
                  onChange={e => setEditingProduct({...editingProduct, sku: e.target.value})}
                  className="w-full p-2 border border-slate-600 bg-slate-700 text-white rounded focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Dimensions (mm)</label>
                <div className="flex gap-2">
                  <input 
                    type="number" 
                    value={editingProduct.dimensions.length} 
                    onChange={e => setEditingProduct({...editingProduct, dimensions: {...editingProduct.dimensions, length: Number(e.target.value)}})} 
                    className="w-full p-2 border border-slate-600 bg-slate-700 text-white rounded placeholder-slate-400" 
                    placeholder="L" 
                  />
                  <input 
                    type="number" 
                    value={editingProduct.dimensions.width} 
                    onChange={e => setEditingProduct({...editingProduct, dimensions: {...editingProduct.dimensions, width: Number(e.target.value)}})} 
                    className="w-full p-2 border border-slate-600 bg-slate-700 text-white rounded placeholder-slate-400" 
                    placeholder="W" 
                  />
                  <input 
                    type="number" 
                    value={editingProduct.dimensions.height} 
                    onChange={e => setEditingProduct({...editingProduct, dimensions: {...editingProduct.dimensions, height: Number(e.target.value)}})} 
                    className="w-full p-2 border border-slate-600 bg-slate-700 text-white rounded placeholder-slate-400" 
                    placeholder="H" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Weight (kg)</label>
                <input 
                  type="number" 
                  value={editingProduct.weight} 
                  onChange={e => setEditingProduct({...editingProduct, weight: Number(e.target.value)})}
                  className="w-full p-2 border border-slate-600 bg-slate-700 text-white rounded focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400"
                />
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <button 
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border border-slate-600 rounded text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={saveEditedProduct}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-2 transition-colors"
                >
                  <Save size={16} /> Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogisticsModule;
