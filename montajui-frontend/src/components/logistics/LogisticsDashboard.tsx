import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import type { Container, Crate, Product } from './types';
import { PRODUCT_COLORS } from './constants';

type LogisticsDashboardProps = {
  products: Product[];
  crates: Crate[];
  containers: Container[];
  totalWeight: number;
};

const LogisticsDashboard: React.FC<LogisticsDashboardProps> = ({
  products,
  crates,
  containers,
  totalWeight,
}) => (
  <div className="p-8 space-y-8">
    <div>
      <h2 className="text-slate-900 text-2xl font-bold">Gösterge Paneli</h2>
    </div>

    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Bekleyen Ürün</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-slate-900">{products.length}</div>
          <p className="text-sm text-slate-600 mt-1">Paketlenmeyi bekleyen ürünler</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Oluşturulan Kasa</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-slate-900">{crates.length}</div>
          <p className="text-sm text-slate-600 mt-1">Hazırlanan kasa sayısı</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Aktif Konteyner</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-slate-900">{containers.length}</div>
          <p className="text-sm text-slate-600 mt-1">Yükleme planındaki konteyner</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Toplam Ağırlık</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-slate-900">{totalWeight} kg</div>
          <p className="text-sm text-slate-600 mt-1">Toplam sevkiyat yükü</p>
        </CardContent>
      </Card>
    </div>

    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="h-80">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Hacim Özeti</CardTitle>
        </CardHeader>
        <CardContent className="h-full pb-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={[
                { name: 'Ürün', count: products.length + crates.reduce((a, c) => a + c.contents.length, 0) },
                { name: 'Kasa', count: crates.length },
                { name: 'Konteyner', count: containers.length },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="h-80">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Konteyner Kullanımı</CardTitle>
        </CardHeader>
        <CardContent className="h-full pb-6">
          {containers.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={containers.map(c => ({
                    name: c.name,
                    value: crates.filter(cr => cr.containerId === c.id).length,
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
            <div className="flex items-center justify-center h-full text-slate-400">
              Henüz konteyner eklenmedi.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  </div>
);

export default LogisticsDashboard;
