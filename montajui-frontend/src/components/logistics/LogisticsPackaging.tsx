import React from 'react';
import { Box, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { Checkbox } from '../ui/checkbox';
import type { Crate, Product } from './types';

type LogisticsPackagingProps = {
  products: Product[];
  crates: Crate[];
  selectedProductIds: string[];
  onToggleProductSelection: (id: string) => void;
  onCreateCrate: () => void;
  onDeleteCrate: (id: string, e?: React.MouseEvent) => void;
};

const LogisticsPackaging: React.FC<LogisticsPackagingProps> = ({
  products,
  crates,
  selectedProductIds,
  onToggleProductSelection,
  onCreateCrate,
  onDeleteCrate,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
    <Card className="lg:col-span-1 flex flex-col overflow-hidden">
      <CardHeader className="border-b bg-slate-50">
        <CardTitle className="text-sm font-semibold text-slate-700">Available Products</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-2 space-y-2">
        {products.length === 0 && <div className="text-center p-4 text-slate-400">No loose products.</div>}
        {products.map(p => {
          const isSelected = selectedProductIds.includes(p.id);
          return (
            <Card
              key={p.id}
              onClick={() => onToggleProductSelection(p.id)}
              className={`cursor-pointer transition-all ${
                isSelected ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-300'
              }`}
            >
              <CardContent className="flex items-center justify-between p-3">
                <div>
                  <div className="font-medium text-sm">{p.name}</div>
                  <div className="text-xs text-slate-500">
                    {p.dimensions.length}x{p.dimensions.width}x{p.dimensions.height} mm
                  </div>
                </div>
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => onToggleProductSelection(p.id)}
                  onClick={(event) => event.stopPropagation()}
                />
              </CardContent>
            </Card>
          );
        })}
      </CardContent>
      <CardFooter className="border-t bg-slate-50">
        <Button
          disabled={selectedProductIds.length === 0}
          onClick={onCreateCrate}
          className="w-full"
        >
          Pack Selected into Crate
        </Button>
      </CardFooter>
    </Card>

    <div className="lg:col-span-2 space-y-4 overflow-y-auto pr-1">
      <h3 className="font-bold text-lg text-slate-800">Packed Crates</h3>
      {crates.length === 0 && (
        <div className="text-slate-400 italic">No crates created yet. Pack products to see them here.</div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {crates.map(crate => (
          <Card key={crate.id}>
            <CardHeader className="pb-0">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <Box className="text-amber-600" />
                  <span className="font-bold text-slate-800">{crate.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  {crate.containerId && (
                    <Badge variant="secondary" className="bg-green-100 text-green-700 border-transparent">
                      Loaded
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-slate-400 hover:text-red-600"
                    onClick={(e) => onDeleteCrate(crate.id, e)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-xs text-slate-500">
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
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  </div>
);

export default LogisticsPackaging;
