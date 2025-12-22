import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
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
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    <Card>
      <CardHeader>
        <CardDescription>Pending Products</CardDescription>
        <CardTitle className="text-3xl text-slate-800">{products.length}</CardTitle>
      </CardHeader>
    </Card>
    <Card>
      <CardHeader>
        <CardDescription>Created Crates</CardDescription>
        <CardTitle className="text-3xl text-indigo-600">{crates.length}</CardTitle>
      </CardHeader>
    </Card>
    <Card>
      <CardHeader>
        <CardDescription>Active Containers</CardDescription>
        <CardTitle className="text-3xl text-blue-600">{containers.length}</CardTitle>
      </CardHeader>
    </Card>
    <Card>
      <CardHeader>
        <CardDescription>Total Shipment Weight</CardDescription>
        <CardTitle className="text-3xl text-emerald-600">{totalWeight} kg</CardTitle>
      </CardHeader>
    </Card>

    <Card className="col-span-1 lg:col-span-2 h-80">
      <CardHeader>
        <CardTitle className="text-lg text-slate-800">Volume Overview</CardTitle>
      </CardHeader>
      <CardContent className="h-full pb-6">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={[
              { name: 'Products', count: products.length + crates.reduce((a, c) => a + c.contents.length, 0) },
              { name: 'Crates', count: crates.length },
              { name: 'Containers', count: containers.length },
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

    <Card className="col-span-1 lg:col-span-2 h-80">
      <CardHeader>
        <CardTitle className="text-lg text-slate-800">Container Usage</CardTitle>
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
          <div className="flex items-center justify-center h-full text-slate-400">No containers loaded yet</div>
        )}
      </CardContent>
    </Card>
  </div>
);

export default LogisticsDashboard;
