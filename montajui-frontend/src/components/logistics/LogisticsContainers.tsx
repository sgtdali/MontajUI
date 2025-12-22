import React from 'react';
import { Box, Container as ContainerIcon, GripVertical, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/card';
import type { Container, Crate } from './types';
import { CONTAINER_TYPES } from './constants';

type LogisticsContainersProps = {
  containers: Container[];
  crates: Crate[];
  onAddContainer: (type: '20ft' | '40ft' | 'Truck') => void;
  onDeleteContainer: (id: string) => void;
  onDragStart: (e: React.DragEvent, crateId: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDropOnContainer: (e: React.DragEvent, containerId: string) => void;
  onDropOnUnassigned: (e: React.DragEvent) => void;
};

const LogisticsContainers: React.FC<LogisticsContainersProps> = ({
  containers,
  crates,
  onAddContainer,
  onDeleteContainer,
  onDragStart,
  onDragOver,
  onDropOnContainer,
  onDropOnUnassigned,
}) => {
  const unassignedCrates = crates.filter(c => !c.containerId);

  return (
    <div className="flex h-full gap-6">
      <Card
        className="w-72 flex flex-col shrink-0"
        onDragOver={onDragOver}
        onDrop={onDropOnUnassigned}
      >
        <CardHeader className="flex flex-row items-center justify-between border-b bg-slate-50">
          <CardTitle className="text-sm font-semibold text-slate-700">Unassigned Crates</CardTitle>
          <Badge variant="secondary" className="bg-slate-200 text-slate-600 border-transparent">
            {unassignedCrates.length}
          </Badge>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/50">
          {unassignedCrates.length === 0 && (
            <div className="text-center p-4 text-slate-400 text-sm">
              No unassigned crates.
            </div>
          )}
          {unassignedCrates.map(crate => (
            <Card
              key={crate.id}
              draggable="true"
              onDragStart={(e) => onDragStart(e, crate.id)}
              className="p-0 cursor-move hover:border-blue-400 hover:shadow-md transition-all active:opacity-50 group"
            >
              <CardContent className="p-3">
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
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex gap-4 mb-4 overflow-x-auto pb-2">
          {Object.keys(CONTAINER_TYPES).map(type => (
            <Button
              key={type}
              onClick={() => onAddContainer(type as '20ft' | '40ft' | 'Truck')}
              variant="outline"
              className="whitespace-nowrap"
            >
              <Plus size={16} className="text-blue-500" />
              <span className="text-sm font-medium">Add {type}</span>
            </Button>
          ))}
        </div>

        <div className="flex-1 overflow-x-auto pb-4">
          <div className="flex gap-6 h-full min-w-max">
            {containers.map(container => {
              const containerCrates = crates.filter(c => c.containerId === container.id);
              return (
                <Card
                  key={container.id}
                  className="w-80 flex flex-col shadow-md transition-colors"
                  onDragOver={onDragOver}
                  onDrop={(e) => onDropOnContainer(e, container.id)}
                >
                  <CardHeader className="flex flex-row items-center justify-between bg-slate-800 text-white rounded-t-xl">
                    <div>
                      <h3 className="font-bold">{container.name}</h3>
                      <p className="text-xs text-slate-400">{container.type} - {container.maxWeight}kg Max</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <ContainerIcon className="text-slate-500" size={20} />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteContainer(container.id)}
                        className="text-slate-400 hover:text-red-400 hover:bg-slate-700"
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 p-4 bg-slate-100 space-y-2 overflow-y-auto custom-scrollbar">
                    {containerCrates.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 border-2 border-dashed border-slate-300 rounded opacity-60">
                        <p>Drop crates here</p>
                      </div>
                    ) : (
                      containerCrates.map(crate => (
                        <Card
                          key={crate.id}
                          draggable="true"
                          onDragStart={(e) => onDragStart(e, crate.id)}
                          className="flex flex-row items-center justify-between gap-2 bg-amber-100 border-amber-300 p-2 text-sm cursor-move hover:bg-amber-50"
                        >
                          <span className="font-medium text-amber-900 flex items-center gap-2">
                            <Box size={14} />
                            {crate.name}
                          </span>
                          <span className="text-amber-700 text-xs">{crate.contents.length} Items</span>
                        </Card>
                      ))
                    )}
                  </CardContent>

                  <CardFooter className="p-2 bg-slate-50 text-center text-xs text-slate-400 border-t rounded-b-xl justify-center">
                    {containerCrates.length} crates loaded
                  </CardFooter>
                </Card>
              );
            })}

            {containers.length === 0 && (
              <Card className="w-full h-64 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-300">
                <ContainerIcon size={48} className="mb-2 opacity-50" />
                <p>No containers yet. Add one to start loading.</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogisticsContainers;
