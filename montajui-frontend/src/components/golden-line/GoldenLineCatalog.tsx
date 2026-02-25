import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
    Plus, Trash2, Search, Zap, Wind,
    ChevronLeft, Package, Pencil, LogOut
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '../ui/dialog';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'sonner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "../ui/table";

interface MachineCatalogItem {
    id: string;
    name: string; // "Testere", "Torna" vb.
    vendor: string; // "Kasto", "Mazak" vb.
    model: string; // "X-200", "VTC-800" vb.
    description: string;
    category: string;
    utilities: {
        electrical: { ups: string; nominalPower: string; voltageHzPhase: string };
        air: { consumption: string; connectionType: string; connectionSize: string };
        naturalGas: { consumption: string; pressure: string; connectionType: string; connectionSize: string };
        coolingWater: { flow: string; pressure: string; circuitType: string; inletTemp: string; outletTemp: string; connectionType: string; connectionSize: string };
        mainWater: { flow: string; connectionType: string; connectionSize: string };
    };
}

const CATALOG_STORAGE_KEY = 'golden_line_machine_catalog_v2';

interface GoldenLineCatalogProps {
    isEmbedded?: boolean;
    onItemDragStart?: (event: React.DragEvent, nodeType: string, label: string, catalogData: MachineCatalogItem) => void;
    onItemSelect?: (item: MachineCatalogItem) => void;
}

export default function GoldenLineCatalog({ isEmbedded, onItemDragStart, onItemSelect }: GoldenLineCatalogProps) {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [catalog, setCatalog] = useState<MachineCatalogItem[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const initialData: MachineCatalogItem[] = [
        {
            id: '1',
            name: 'CNC Torna Tezgahı',
            vendor: 'Mazak',
            model: 'QT-200 L',
            description: 'Yüksek hassasiyetli evrensel CNC torna.',
            category: 'İşleme',
            utilities: {
                electrical: { ups: 'Var', nominalPower: '15kW', voltageHzPhase: '380V/50Hz/3P' },
                air: { consumption: '100 lt/dk', connectionType: 'Pnömatik Jack', connectionSize: '1/2"' },
                naturalGas: { consumption: '-', pressure: '-', connectionType: '-', connectionSize: '-' },
                coolingWater: { flow: '10 lt/dk', pressure: '4 Bar', circuitType: 'Kapalı Devre', inletTemp: '20°C', outletTemp: '25°C', connectionType: 'Hortum Reakor', connectionSize: '3/4"' },
                mainWater: { flow: '-', connectionType: '-', connectionSize: '-' }
            }
        },
        {
            id: '2',
            name: 'CNC Torna Tezgahı',
            vendor: 'DMG Mori',
            model: 'NLX 2500',
            description: 'Yüksek rijitlikte torna merkezi.',
            category: 'İşleme',
            utilities: {
                electrical: { ups: 'Var', nominalPower: '18.5kW', voltageHzPhase: '400V/50Hz/3P' },
                air: { consumption: '120 lt/dk', connectionType: 'Pnömatik Jack', connectionSize: '1/2"' },
                naturalGas: { consumption: '-', pressure: '-', connectionType: '-', connectionSize: '-' },
                coolingWater: { flow: '12 lt/dk', pressure: '5 Bar', circuitType: 'Açık Devre', inletTemp: '18°C', outletTemp: '24°C', connectionType: 'Hortum Reakor', connectionSize: '3/4"' },
                mainWater: { flow: '-', connectionType: '-', connectionSize: '-' }
            }
        },
        {
            id: '3',
            name: 'Şerit Testere',
            vendor: 'Kasto',
            model: 'Kastowin A 4.6',
            description: 'Tam otomatik yüksek performanslı şerit testere.',
            category: 'Kesme',
            utilities: {
                electrical: { ups: 'Yok', nominalPower: '4kW', voltageHzPhase: '380V/50Hz/3P' },
                air: { consumption: '20 lt/dk', connectionType: 'Hızlı Kaplin', connectionSize: '1/4"' },
                naturalGas: { consumption: '-', pressure: '-', connectionType: '-', connectionSize: '-' },
                coolingWater: { flow: '5 lt/dk', pressure: '2 Bar', circuitType: '-', inletTemp: '-', outletTemp: '-', connectionType: '-', connectionSize: '-' },
                mainWater: { flow: '-', connectionType: '-', connectionSize: '-' }
            }
        }
    ];

    useEffect(() => {
        const saved = localStorage.getItem(CATALOG_STORAGE_KEY);
        if (saved) {
            setCatalog(JSON.parse(saved));
        } else {
            setCatalog(initialData);
            localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(initialData));
        }
    }, []);

    const [newItem, setNewItem] = useState<Partial<MachineCatalogItem>>({
        name: '',
        vendor: '',
        model: '',
        description: '',
        category: 'Genel',
        utilities: {
            electrical: { ups: '', nominalPower: '', voltageHzPhase: '' },
            air: { consumption: '', connectionType: '', connectionSize: '' },
            naturalGas: { consumption: '', pressure: '', connectionType: '', connectionSize: '' },
            coolingWater: { flow: '', pressure: '', circuitType: '', inletTemp: '', outletTemp: '', connectionType: '', connectionSize: '' },
            mainWater: { flow: '', connectionType: '', connectionSize: '' }
        }
    });

    const resetForm = () => {
        setNewItem({
            name: '',
            vendor: '',
            model: '',
            description: '',
            category: 'Genel',
            utilities: {
                electrical: { ups: '', nominalPower: '', voltageHzPhase: '' },
                air: { consumption: '', connectionType: '', connectionSize: '' },
                naturalGas: { consumption: '', pressure: '', connectionType: '', connectionSize: '' },
                coolingWater: { flow: '', pressure: '', circuitType: '', inletTemp: '', outletTemp: '', connectionType: '', connectionSize: '' },
                mainWater: { flow: '', connectionType: '', connectionSize: '' }
            }
        });
        setEditingId(null);
    };

    const handleSave = () => {
        if (!newItem.name || !newItem.vendor || !newItem.model) {
            toast.error('İsim, Tedarikçi ve Model alanları zorunludur.');
            return;
        }

        let updatedCatalog: MachineCatalogItem[];

        if (editingId) {
            updatedCatalog = catalog.map(item =>
                item.id === editingId ? { ...newItem, id: editingId } as MachineCatalogItem : item
            );
            toast.success('Makine varyantı güncellendi.');
        } else {
            const itemToAdd = { ...newItem, id: crypto.randomUUID() } as MachineCatalogItem;
            updatedCatalog = [...catalog, itemToAdd];
            toast.success('Makine varyantı kataloğa eklendi.');
        }

        setCatalog(updatedCatalog);
        localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(updatedCatalog));
        setIsAddDialogOpen(false);
        resetForm();
    };

    const startEdit = (item: MachineCatalogItem, e: React.MouseEvent) => {
        e.stopPropagation();
        setNewItem(item);
        setEditingId(item.id);
        setIsAddDialogOpen(true);
    };

    const deleteVariant = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (window.confirm('Bu varyantı katalogdan silmek istediğinize emin misiniz?')) {
            const updated = catalog.filter(i => i.id !== id);
            setCatalog(updated);
            localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(updated));
            toast.success('Varyant silindi.');
        }
    };

    const sortedCatalog = useMemo(() => {
        return [...catalog]
            .filter(item =>
                item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.vendor.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.category.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [catalog, searchTerm]);
    return (
        <div className={`min-h-screen ${isEmbedded ? 'bg-transparent overflow-y-auto' : 'bg-[#f8fafc]'}`}>
            {/* Header Section - Hide if embedded */}
            {!isEmbedded && (
                <div className="bg-white border-b px-8 py-6 sticky top-0 z-10 shadow-sm">
                    <div className="max-w-7xl mx-auto flex items-center justify-between">
                        <div className="flex items-center gap-6">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => navigate('/golden-line')}
                                className="rounded-full hover:bg-slate-100"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </Button>
                            <div>
                                <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                                    <Package className="w-6 h-6 text-yellow-500" />
                                    Makine Kataloğu
                                </h1>
                                <p className="text-sm text-slate-500 font-medium">Fonksiyon, Tedarikçi ve Model kütüphanesi</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input
                                    placeholder="Makine, marka veya model ara..."
                                    className="pl-10 w-80 h-10 border-slate-200 focus:ring-yellow-500/20 focus:border-yellow-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
                                if (!open) resetForm();
                                setIsAddDialogOpen(open);
                            }}>
                                <DialogTrigger asChild>
                                    <Button
                                        className="gap-2 bg-yellow-500 hover:bg-yellow-600 text-white shadow-lg shadow-yellow-500/20"
                                        onClick={() => {
                                            resetForm();
                                            setIsAddDialogOpen(true);
                                        }}
                                    >
                                        <Plus className="w-4 h-4" /> Yeni Model Ekle
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle>
                                            {editingId ? 'Makine Varyantını Düzenle' : 'Kataloğa Yeni Makine Varyantı Ekle'}
                                        </DialogTitle>
                                    </DialogHeader>
                                    <div className="grid grid-cols-2 gap-x-6 gap-y-4 py-4">
                                        <div className="space-y-4 col-span-2 grid grid-cols-3 gap-4">
                                            <div className="space-y-2">
                                                <Label>Makine Tipi (Fonksiyon)</Label>
                                                <Input
                                                    list="machine-names"
                                                    placeholder="Örn: Testere"
                                                    value={newItem.name}
                                                    onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                                                />
                                                <datalist id="machine-names">
                                                    {Array.from(new Set(catalog.map(i => i.name))).map(name => (
                                                        <option key={name} value={name} />
                                                    ))}
                                                </datalist>
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Tedarikçi (Marka)</Label>
                                                <Input
                                                    list="vendor-names"
                                                    placeholder="Örn: Kasto"
                                                    value={newItem.vendor}
                                                    onChange={e => setNewItem({ ...newItem, vendor: e.target.value })}
                                                />
                                                <datalist id="vendor-names">
                                                    {Array.from(new Set(catalog.map(i => i.vendor))).map(v => (
                                                        <option key={v} value={v} />
                                                    ))}
                                                </datalist>
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Model No</Label>
                                                <Input placeholder="Örn: Kastowin A 4.6" value={newItem.model} onChange={e => setNewItem({ ...newItem, model: e.target.value })} />
                                            </div>
                                        </div>

                                        <div className="space-y-2 col-span-2">
                                            <Label>Açıklama</Label>
                                            <Input placeholder="Ek açıklama..." value={newItem.description} onChange={e => setNewItem({ ...newItem, description: e.target.value })} />
                                        </div>

                                        {/* Utility Sections */}
                                        <div className="col-span-2 border-t pt-4 mt-2">
                                            <h3 className="font-bold text-sm text-slate-700 mb-4">Teknik Özellikler (Utilities)</h3>

                                            <div className="grid grid-cols-2 gap-6">
                                                {/* Elektrik Tanımları */}
                                                <div className="p-3 border rounded-lg bg-slate-50/50 space-y-3">
                                                    <Label className="text-xs font-bold uppercase text-slate-500">Elektrik</Label>
                                                    <div className="grid grid-cols-1 gap-2">
                                                        <Input placeholder="UPS (Var/Yok)" value={newItem.utilities?.electrical.ups} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, electrical: { ...newItem.utilities!.electrical, ups: e.target.value } } })} />
                                                        <Input placeholder="Güç (kW)" value={newItem.utilities?.electrical.nominalPower} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, electrical: { ...newItem.utilities!.electrical, nominalPower: e.target.value } } })} />
                                                        <Input placeholder="Voltaj/Hz/Faz" value={newItem.utilities?.electrical.voltageHzPhase} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, electrical: { ...newItem.utilities!.electrical, voltageHzPhase: e.target.value } } })} />
                                                    </div>
                                                </div>

                                                {/* Hava Tanımları */}
                                                <div className="p-3 border rounded-lg bg-slate-50/50 space-y-3">
                                                    <Label className="text-xs font-bold uppercase text-slate-500">Hava</Label>
                                                    <div className="grid grid-cols-1 gap-2">
                                                        <Input placeholder="Tüketim" value={newItem.utilities?.air.consumption} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, air: { ...newItem.utilities!.air, consumption: e.target.value } } })} />
                                                        <Input placeholder="Bağlantı Tipi" value={newItem.utilities?.air.connectionType} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, air: { ...newItem.utilities!.air, connectionType: e.target.value } } })} />
                                                        <Input placeholder="Eleman Ölçüleri" value={newItem.utilities?.air.connectionSize} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, air: { ...newItem.utilities!.air, connectionSize: e.target.value } } })} />
                                                    </div>
                                                </div>

                                                {/* Doğalgaz Tanımları */}
                                                <div className="p-3 border rounded-lg bg-slate-50/50 space-y-3">
                                                    <Label className="text-xs font-bold uppercase text-slate-500">Doğalgaz</Label>
                                                    <div className="grid grid-cols-1 gap-2">
                                                        <Input placeholder="Tüketim" value={newItem.utilities?.naturalGas.consumption} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, naturalGas: { ...newItem.utilities!.naturalGas, consumption: e.target.value } } })} />
                                                        <Input placeholder="Basınç" value={newItem.utilities?.naturalGas.pressure} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, naturalGas: { ...newItem.utilities!.naturalGas, pressure: e.target.value } } })} />
                                                        <Input placeholder="Bağlantı Tipi" value={newItem.utilities?.naturalGas.connectionType} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, naturalGas: { ...newItem.utilities!.naturalGas, connectionType: e.target.value } } })} />
                                                        <Input placeholder="Eleman Ölçüleri" value={newItem.utilities?.naturalGas.connectionSize} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, naturalGas: { ...newItem.utilities!.naturalGas, connectionSize: e.target.value } } })} />
                                                    </div>
                                                </div>

                                                {/* Şebeke Suyu Tanımları */}
                                                <div className="p-3 border rounded-lg bg-slate-50/50 space-y-3">
                                                    <Label className="text-xs font-bold uppercase text-slate-500">Şebeke Suyu</Label>
                                                    <div className="grid grid-cols-1 gap-2">
                                                        <Input placeholder="Debi" value={newItem.utilities?.mainWater.flow} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, mainWater: { ...newItem.utilities!.mainWater, flow: e.target.value } } })} />
                                                        <Input placeholder="Bağlantı Tipi" value={newItem.utilities?.mainWater.connectionType} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, mainWater: { ...newItem.utilities!.mainWater, connectionType: e.target.value } } })} />
                                                        <Input placeholder="Eleman Ölçüleri" value={newItem.utilities?.mainWater.connectionSize} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, mainWater: { ...newItem.utilities!.mainWater, connectionSize: e.target.value } } })} />
                                                    </div>
                                                </div>

                                                {/* Soğutma Suyu Tanımları - Tam Genişlik */}
                                                <div className="p-3 border rounded-lg bg-slate-50/50 space-y-3 col-span-2">
                                                    <Label className="text-xs font-bold uppercase text-slate-500">Soğutma Suyu</Label>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        <Input placeholder="Debi" value={newItem.utilities?.coolingWater.flow} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, coolingWater: { ...newItem.utilities!.coolingWater, flow: e.target.value } } })} />
                                                        <Input placeholder="Basınç" value={newItem.utilities?.coolingWater.pressure} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, coolingWater: { ...newItem.utilities!.coolingWater, pressure: e.target.value } } })} />
                                                        <Input placeholder="Devre Tipi" value={newItem.utilities?.coolingWater.circuitType} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, coolingWater: { ...newItem.utilities!.coolingWater, circuitType: e.target.value } } })} />
                                                        <Input placeholder="Giriş Sıcaklık" value={newItem.utilities?.coolingWater.inletTemp} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, coolingWater: { ...newItem.utilities!.coolingWater, inletTemp: e.target.value } } })} />
                                                        <Input placeholder="Çıkış Sıcaklık" value={newItem.utilities?.coolingWater.outletTemp} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, coolingWater: { ...newItem.utilities!.coolingWater, outletTemp: e.target.value } } })} />
                                                        <Input placeholder="Bağlantı Tipi" value={newItem.utilities?.coolingWater.connectionType} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, coolingWater: { ...newItem.utilities!.coolingWater, connectionType: e.target.value } } })} />
                                                        <Input className="col-span-3" placeholder="Eleman Ölçüleri" value={newItem.utilities?.coolingWater.connectionSize} onChange={e => setNewItem({ ...newItem, utilities: { ...newItem.utilities!, coolingWater: { ...newItem.utilities!.coolingWater, connectionSize: e.target.value } } })} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>İptal</Button>
                                        <Button onClick={handleSave} className="bg-yellow-500 hover:bg-yellow-600 text-white font-semibold">
                                            {editingId ? 'Değişiklikleri Kaydet' : 'Tedarikçi Modelini Kaydet'}
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                            <Button
                                variant="outline"
                                className="gap-2 border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors font-semibold h-10"
                                onClick={logout}
                            >
                                <LogOut className="w-4 h-4" /> Çıkış Yap
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className={isEmbedded ? 'p-2' : 'p-8 max-w-7xl mx-auto'}>
                {isEmbedded && (
                    <div className="mb-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Katalogda ara..."
                                className="pl-10 w-full h-9 text-xs border-slate-200"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                )}
                <div className={`bg-white rounded-2xl shadow-sm ring-1 ring-slate-200 overflow-hidden ${isEmbedded ? 'max-h-[60vh] overflow-y-auto' : ''}`}>
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="hover:bg-transparent border-slate-100">
                                <TableHead className="pl-6 font-bold text-slate-500 text-[11px] uppercase tracking-wider">Makine Tipi</TableHead>
                                <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Tedarikçi</TableHead>
                                <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Model</TableHead>
                                <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider text-center">Güç</TableHead>
                                <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider text-center">Hava</TableHead>
                                {!isEmbedded && <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Kategori</TableHead>}
                                <TableHead className="pr-6 text-right font-bold text-slate-500 text-[11px] uppercase tracking-wider">İşlemler</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedCatalog.map((item) => (
                                <TableRow
                                    key={item.id}
                                    className={`group hover:bg-yellow-50/30 border-slate-50 transition-colors ${isEmbedded ? 'cursor-pointer' : ''}`}
                                    draggable={isEmbedded}
                                    onClick={() => {
                                        if (isEmbedded && onItemSelect) {
                                            onItemSelect(item);
                                        }
                                    }}
                                    onDragStart={(e) => {
                                        if (isEmbedded && onItemDragStart) {
                                            onItemDragStart(e, 'custom', `${item.vendor} ${item.model}`, item);
                                        }
                                    }}
                                >
                                    <TableCell className="pl-6 py-3">
                                        <span className="font-bold text-slate-900 text-sm">{item.name}</span>
                                    </TableCell>
                                    <TableCell className="font-semibold text-slate-600 italic text-sm">
                                        {item.vendor}
                                    </TableCell>
                                    <TableCell className="font-medium text-slate-800 text-sm">{item.model}</TableCell>
                                    <TableCell className="text-center py-3">
                                        <div className="inline-flex items-center px-1.5 py-0.5 rounded bg-yellow-50 text-yellow-700 text-[10px] font-bold border border-yellow-100">
                                            {item.utilities.electrical.nominalPower || '-'}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center py-3">
                                        <div className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-100">
                                            {item.utilities.air.consumption || '-'}
                                        </div>
                                    </TableCell>
                                    {!isEmbedded && (
                                        <TableCell>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">
                                                {item.category}
                                            </span>
                                        </TableCell>
                                    )}
                                    <TableCell className="pr-6 text-right">
                                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {!isEmbedded ? (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-slate-400 hover:text-yellow-600 hover:bg-yellow-50"
                                                        onClick={(e) => startEdit(item, e)}
                                                        title="Düzenle"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
                                                        onClick={(e) => deleteVariant(item.id, e)}
                                                        title="Sil"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </>
                                            ) : (
                                                <div className="text-[10px] font-bold text-yellow-600 uppercase">Sürükle Ekle</div>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                    {sortedCatalog.length === 0 && (
                        <div className="py-20 text-center bg-white">
                            <Package className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                            <h3 className="text-lg font-bold text-slate-800">Hiçbir Kayıt Bulunmuyor</h3>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
