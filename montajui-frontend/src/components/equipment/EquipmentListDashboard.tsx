// src/components/EquipmentListDashboard.tsx (yolu projene göre ayarla)
import React from 'react';
import { Package, AlertCircle, TrendingUp } from 'lucide-react';

// Eğer ortak bir types dosyan yoksa, basit bir type'ı burada da tanımlayabilirsin.
// Tavsiye: EquipmentItem tipini ayrı bir dosyaya (örneğin src/types/equipment.ts) taşıyıp
// hem EquipmentList.tsx hem de buradan import etmek.
import type { EquipmentItem } from './EquipmentList';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

type DashboardView = 'dashboard' | 'products' | 'low-stock';

interface EquipmentListDashboardProps {
  items: EquipmentItem[];
  onViewChange: (view: DashboardView) => void;
}

const LOW_STOCK_THRESHOLD = 25; // EquipmentList.tsx ile senkron tut

export const EquipmentListDashboard: React.FC<EquipmentListDashboardProps> = ({
  items,
  onViewChange,
}) => {
  const totalProducts = items.length;
  const lowStockItems = items.filter((item) => (item.stok ?? 0) <= LOW_STOCK_THRESHOLD);
  const totalStock = items.reduce((sum, item) => sum + (item.stok ?? 0), 0);

  const categoryCounts = items.reduce((acc, item) => {
    const key = item.anaGrup || 'Diğer';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalCategories = Object.values(categoryCounts).reduce((sum, v) => sum + v, 0) || 1;

  return (
    <div className="p-8">
      {/* Sayfa başlığı */}
      <div className="mb-8">
        <h2 className="text-slate-900 mb-1">Envanter Dashboard</h2>
        <p className="text-slate-600">Genel stok durumunun özeti</p>
      </div>

      {/* Üst metrik kartları */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Malzeme</CardTitle>
            <Package className="size-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-slate-900">
              {totalProducts.toLocaleString('tr-TR')}
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Sistemde kayıtlı benzersiz kalem
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Stok</CardTitle>
            <TrendingUp className="size-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-slate-900">
              {totalStock.toLocaleString('tr-TR')} Adet
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Depolardaki toplam miktar
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Düşük Stok</CardTitle>
            <AlertCircle className="size-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-slate-900">
              {lowStockItems.length.toLocaleString('tr-TR')}
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Eşik değerin altında kalan kalem sayısı
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alt grid: Sol Low Stock listesi, sağ kategori dağılımı */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low stock kartı */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">Düşük Stok Listesi</CardTitle>
              <p className="text-sm text-slate-600">
                Eşik seviyenin altına inen malzemeler
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onViewChange('low-stock')}
            >
              Listeyi Aç
            </Button>
          </CardHeader>
          <CardContent>
            {lowStockItems.length === 0 ? (
              <p className="text-sm text-slate-600">
                Tüm malzemeler güvenli seviyede.
              </p>
            ) : (
              <div className="space-y-3">
                {lowStockItems.slice(0, 5).map((item) => (
                  <div
                    key={item.equipmentItemID}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.kalemTanim}
                      </p>
                      <p className="text-xs text-slate-600">
                        Stok: {((item.stok ?? 0)).toLocaleString('tr-TR')}
                      </p>
                    </div>
                    <Badge
                      variant={
                        (item.stok ?? 0) <= LOW_STOCK_THRESHOLD / 2
                          ? 'destructive'
                          : 'secondary'
                      }
                    >
                      {item.stok ?? 0} adet
                    </Badge>
                  </div>
                ))}

                {lowStockItems.length > 5 && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => onViewChange('low-stock')}
                  >
                    Tüm düşük stok kalemleri göster
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Kategori dağılımı kartı */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Kategori Dağılımı</CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(categoryCounts).length <= 1 ? (
              <p className="text-sm text-slate-600">
                Kategori verisi bulunamadı.
              </p>
            ) : (
              <div className="space-y-3">
                {Object.entries(categoryCounts).map(([category, count]) => (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900">
                        {category}
                      </span>
                      <span className="text-slate-600">
                        {count.toLocaleString('tr-TR')} kalem
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${(count / totalCategories) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
