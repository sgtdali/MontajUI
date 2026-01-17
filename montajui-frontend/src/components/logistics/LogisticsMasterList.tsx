import React, { useMemo, useState } from 'react';
import {
    ClipboardList,
    Search,
    Box,
    Container as ContainerIcon,
    Weight,
    Maximize,
    Info,
    Layers,
    CheckCircle2,
    Ship,
    Truck as TruckIcon,
    X
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Card, CardContent } from '../ui/card';
import type { Crate, Container, Shipment, CrateStatus, Product } from './types';

interface LogisticsMasterListProps {
    products: Product[];
    crates: Crate[];
    containers: Container[];
    shipments: Shipment[];
    selectedMachineProjectId?: string;
    selectedLineProjectId?: string;
    projectsById: Map<number, string>;
}

const statusConfig: Record<CrateStatus, { label: string; color: string; icon: any }> = {
    staged: { label: 'Paketlendi', color: 'bg-slate-100 text-slate-700 border-slate-200', icon: Box },
    allocated: { label: 'Sevkiyata Ayrıldı', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: Ship },
    loaded: { label: 'Yüklendi', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2 },
};

const LogisticsMasterList: React.FC<LogisticsMasterListProps> = ({
    products,
    crates,
    containers,
    shipments,
    selectedMachineProjectId,
    selectedLineProjectId,
    projectsById
}) => {
    const [searchTerm, setSearchTerm] = useState('');

    const activeProjectId = Number(selectedMachineProjectId) || Number(selectedLineProjectId) || null;
    const activeProjectName = activeProjectId ? projectsById.get(activeProjectId) : "TÜM PROJELER";

    const projectProducts = useMemo(() => {
        if (!activeProjectId) return products;
        return products.filter(p => p.projectId === activeProjectId || p.lineProjectId === activeProjectId);
    }, [products, activeProjectId]);

    const projectCrates = useMemo(() => {
        if (!activeProjectId) return crates;
        return crates.filter(c => c.projectId === activeProjectId || c.lineProjectId === activeProjectId);
    }, [crates, activeProjectId]);

    const packedProductIds = useMemo(() => {
        const ids = new Set<string>();
        crates.forEach(c => c.contents.forEach(p => ids.add(p.id)));
        return ids;
    }, [crates]);

    const pendingProducts = useMemo(() => {
        return projectProducts.filter(p => !packedProductIds.has(p.id));
    }, [projectProducts, packedProductIds]);

    const filteredCrates = useMemo(() => {
        const q = searchTerm.toLowerCase().trim();
        if (!q) return projectCrates;
        return projectCrates.filter(c =>
            c.name.toLowerCase().includes(q) ||
            (c.description || '').toLowerCase().includes(q) ||
            c.contents.some(p => p.name.toLowerCase().includes(q))
        );
    }, [projectCrates, searchTerm]);

    const stats = useMemo(() => {
        const totalWeight = projectProducts.reduce((sum, p) => sum + p.weight, 0);
        const packedWeight = projectProducts.filter(p => packedProductIds.has(p.id)).reduce((sum, p) => sum + p.weight, 0);

        return {
            totalCrates: projectCrates.length,
            totalProducts: projectProducts.length,
            packedProducts: projectProducts.length - pendingProducts.length,
            staged: projectCrates.filter(c => c.status === 'staged').length,
            loaded: projectCrates.filter(c => c.status === 'loaded').length,
            totalGrossWeight: projectCrates.reduce((sum, c) => sum + (c.grossWeight || c.contents.reduce((s, p) => s + p.weight, 0)), 0),
            completionRate: projectProducts.length > 0 ? Math.round(((projectProducts.length - pendingProducts.length) / projectProducts.length) * 100) : 0,
        };
    }, [projectCrates, projectProducts, pendingProducts, packedProductIds]);

    return (
        <div className="p-8 flex flex-col h-full min-h-0 gap-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-slate-900 text-2xl font-bold flex items-center gap-2">
                        <ClipboardList className="text-inventory-primary" />
                        Çeki Listesi Genel Bakış (Packing List Overview)
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">Tüm operasyonel süreci tek bir ekrandan izleyin.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-none shadow-sm bg-inventory-panel/40">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-2 rounded-xl bg-white shadow-sm">
                            <Layers className="text-slate-500" size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">Paketleme Durumu</p>
                            <p className="text-xl font-bold text-slate-900">%{stats.completionRate}</p>
                            <p className="text-[10px] text-slate-500 font-bold">{stats.packedProducts} / {stats.totalProducts} Ürün</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-amber-50/50">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-2 rounded-xl bg-white shadow-sm">
                            <Box className="text-amber-500" size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 leading-tight">Mevcut Kasalar</p>
                            <p className="text-xl font-bold text-slate-900">{stats.totalCrates}</p>
                            <p className="text-[10px] text-amber-500 font-bold">{stats.staged} Beklemede</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-green-50/50">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-2 rounded-xl bg-white shadow-sm">
                            <CheckCircle2 className="text-green-500" size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-green-600 leading-tight">Yükleme Tamamlanan</p>
                            <p className="text-xl font-bold text-slate-900">{stats.loaded}</p>
                            <p className="text-[10px] text-green-500 font-bold">{stats.totalCrates > 0 ? Math.round((stats.loaded / stats.totalCrates) * 100) : 0}% Yüklendi</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-blue-50/50">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-2 rounded-xl bg-white shadow-sm">
                            <Weight className="text-blue-500" size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 leading-tight">Toplam Brüt Ağırlık</p>
                            <p className="text-xl font-bold text-slate-900">{stats.totalGrossWeight.toLocaleString('tr-TR')} kg</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="flex-1 min-h-0 flex flex-col gap-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <Input
                        placeholder="Kasa adı, içerik veya ürün ara..."
                        className="pl-10 h-11 bg-white border-slate-200"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                <div className="flex-1 min-h-0 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col shadow-sm">
                    <div className="overflow-auto flex-1 inventory-scroll">
                        <Table>
                            <TableHeader className="bg-slate-50/50 sticky top-0 z-20">
                                <TableRow className="hover:bg-transparent border-slate-200">
                                    <TableHead className="w-40 font-bold text-slate-900">Kasa No / Adı</TableHead>
                                    <TableHead className="min-w-[300px] font-bold text-slate-900">Açıklama / İçerik</TableHead>
                                    <TableHead className="w-48 font-bold text-slate-900">Boyutlar (mm)</TableHead>
                                    <TableHead className="w-32 font-bold text-slate-900">Ağırlık (N/B)</TableHead>
                                    <TableHead className="w-32 font-bold text-slate-900">Paket Tipi</TableHead>
                                    <TableHead className="w-40 font-bold text-slate-900">Durum</TableHead>
                                    <TableHead className="w-56 font-bold text-slate-900">Lojistik Bilgi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredCrates.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-64 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <div className="p-4 bg-slate-50 rounded-3xl">
                                                    <Box size={40} className="text-slate-300" strokeWidth={1} />
                                                </div>
                                                <div>
                                                    <p className="text-slate-900 font-bold">Henüz oluşturulmuş kasa bulunmuyor.</p>
                                                    <p className="text-slate-500 text-sm">{pendingProducts.length} Ürün paketlenmeyi bekliyor.</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredCrates.map((crate) => {
                                        const status = statusConfig[crate.status];
                                        const container = crate.containerId ? containers.find(c => c.id === crate.containerId) : null;
                                        const shipment = crate.shipmentId ? shipments.find(s => s.id === crate.shipmentId) : null;
                                        const netWeight = crate.contents.reduce((sum, p) => sum + p.weight, 0);
                                        const grossWeight = crate.grossWeight || netWeight;

                                        return (
                                            <TableRow key={crate.id} className="hover:bg-slate-50/50 border-slate-100 transition-colors">
                                                <TableCell className="font-bold text-slate-900">
                                                    <div className="flex items-center gap-2">
                                                        <Box size={16} className="text-amber-600" />
                                                        {crate.name}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="max-w-[400px]">
                                                        {crate.description ? (
                                                            <p className="text-slate-600 text-xs font-medium mb-1 line-clamp-2">{crate.description}</p>
                                                        ) : null}
                                                        <div className="flex flex-wrap gap-1">
                                                            {crate.contents.map((p, idx) => (
                                                                <Badge key={idx} variant="outline" className="text-[10px] font-normal py-0 px-2 bg-slate-50 border-slate-200">
                                                                    {p.name}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs text-slate-600 font-mono">
                                                    {Math.round(crate.dimensions.length)}x{Math.round(crate.dimensions.width)}x{Math.round(crate.dimensions.height)}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="text-[10px] text-slate-400 font-bold uppercase leading-tight">NET: {netWeight.toFixed(1)}</span>
                                                        <span className="text-sm font-bold text-inventory-primary leading-tight">BRÜT: {grossWeight.toFixed(1)}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="border-slate-200 text-slate-600 bg-white">
                                                        {crate.packagingType || 'Kasa'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge className={`${status.color} border shadow-none flex items-center w-fit gap-1.5 px-2 py-0.5`}>
                                                        <status.icon size={12} />
                                                        {status.label}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    {container ? (
                                                        <div className="flex flex-col gap-1">
                                                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                                                                <ContainerIcon size={14} className="text-slate-400" />
                                                                {container.containerNumber || container.name}
                                                            </div>
                                                            {shipment && (
                                                                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                                                    <TruckIcon size={12} />
                                                                    {shipment.name} ({shipment.code})
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-300 text-xs italic">Henüz yüklenmedi</span>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="p-4 bg-slate-50/50 border-t border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">
                        Logiplan Pro - Real-time Database Connected
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LogisticsMasterList;
