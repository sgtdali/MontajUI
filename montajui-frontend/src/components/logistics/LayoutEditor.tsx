import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { GripHorizontal, ZoomIn, ZoomOut, Info } from 'lucide-react';
import type { Crate, FieldLayout } from './types';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface LayoutEditorProps {
  crates: Crate[];
  onUpdateCratePosition: (id: string, x: number, y: number, rotation: number) => void;
  lineProjects: Array<{ id: number; name: string }>;
  machineProjects: Array<{ id: number; name: string; parentProjectId?: number | null }>;
  selectedLineProjectId: string;
  selectedMachineProjectId: string;
  onLineProjectChange: (projectId: string) => void;
  onMachineProjectChange: (projectId: string) => void;
}

const LayoutEditor: React.FC<LayoutEditorProps> = ({
  crates,
  onUpdateCratePosition,
  lineProjects,
  machineProjects,
  selectedLineProjectId,
  selectedMachineProjectId,
  onLineProjectChange,
  onMachineProjectChange,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [field, setField] = useState<FieldLayout>({
    width: 20,
    length: 20,
    name: 'Main Storage Yard',
  });

  const [zoom, setZoom] = useState(1);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const filteredMachineOptions = React.useMemo(() => {
    if (!selectedLineProjectId) return machineProjects;
    return machineProjects.filter((mp) => String(mp.parentProjectId) === selectedLineProjectId);
  }, [machineProjects, selectedLineProjectId]);

  const selectedProjectName = React.useMemo(() => {
    const machine = machineProjects.find((p) => String(p.id) === selectedMachineProjectId);
    if (machine) return machine.name;
    const line = lineProjects.find((p) => String(p.id) === selectedLineProjectId);
    if (line) return line.name;
    return 'Main Storage Yard';
  }, [lineProjects, machineProjects, selectedLineProjectId, selectedMachineProjectId]);

  useEffect(() => {
    setField((prev) => ({ ...prev, name: selectedProjectName }));
  }, [selectedProjectName]);

  const isNoProjectSelected = !selectedLineProjectId && !selectedMachineProjectId;
  const BASE_PIXELS_PER_METER = 40;

  useEffect(() => {
    if (!svgRef.current || !wrapperRef.current) {
      return;
    }

    const svg = d3.select(svgRef.current);
    const width = wrapperRef.current.clientWidth;
    const height = wrapperRef.current.clientHeight;

    const ppm = BASE_PIXELS_PER_METER;

    // --- ZOOM BEHAVIOR ---
    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 5])
      .on('zoom', (event) => {
        svg.select('.zoom-container').attr('transform', event.transform);
        setZoom(event.transform.k);
      });

    zoomBehaviorRef.current = zoomBehavior;
    svg.call(zoomBehavior);

    // Clear and build groups
    svg.selectAll('*').remove();
    const g = svg.append('g').attr('class', 'zoom-container');

    // Initial positioning / Restore positioning
    const currentTransform = d3.zoomTransform(svgRef.current);
    const isInitial = currentTransform.k === 1 && currentTransform.x === 0 && currentTransform.y === 0;

    if (isInitial) {
      const fieldWidthPx = field.width * ppm;
      const fieldHeightPx = field.length * ppm;
      const startX = (width - fieldWidthPx) / 2;
      const startY = (height - fieldHeightPx) / 2;
      const initialTransform = d3.zoomIdentity.translate(startX, startY).scale(1);
      svg.call(zoomBehavior.transform, initialTransform);
    } else {
      g.attr('transform', currentTransform.toString());
    }

    // --- DRAWING ---
    const fieldWidthPx = field.width * ppm;
    const fieldHeightPx = field.length * ppm;

    g.append('rect')
      .attr('width', fieldWidthPx)
      .attr('height', fieldHeightPx)
      .attr('fill', '#f0fdf4')
      .attr('stroke', '#16a34a')
      .attr('stroke-width', 2);

    for (let i = 0; i <= field.width; i += 1) {
      g.append('line')
        .attr('x1', i * ppm)
        .attr('y1', 0)
        .attr('x2', i * ppm)
        .attr('y2', fieldHeightPx)
        .attr('stroke', '#bbf7d0')
        .attr('stroke-width', 1);
    }

    for (let i = 0; i <= field.length; i += 1) {
      g.append('line')
        .attr('x1', 0)
        .attr('y1', i * ppm)
        .attr('x2', fieldWidthPx)
        .attr('y2', i * ppm)
        .attr('stroke', '#bbf7d0')
        .attr('stroke-width', 1);
    }

    const drag = d3
      .drag<SVGGElement, Crate>()
      .on('start', function () {
        d3.select(this).attr('stroke', 'black').attr('stroke-width', 2);
        d3.select(this).raise();
      })
      .on('drag', function (event, d) {
        const newX = event.x;
        const newY = event.y;
        d3.select(this).attr('transform', `translate(${newX}, ${newY}) rotate(${d.position?.rotation || 0})`);
      })
      .on('end', function (event, d) {
        d3.select(this).attr('stroke', null);
        const metersX = event.x / ppm;
        const metersY = event.y / ppm;
        const snappedX = Math.round(metersX * 10) / 10;
        const snappedY = Math.round(metersY * 10) / 10;
        onUpdateCratePosition(d.id, snappedX, snappedY, d.position?.rotation || 0);
      });

    const crateGroups = g
      .selectAll('.crate')
      .data(crates)
      .enter()
      .append('g')
      .attr('class', 'crate cursor-move')
      .attr('transform', (d) => {
        const x = d.position ? d.position.x * ppm : 10;
        const y = d.position ? d.position.y * ppm : 10;
        const r = d.position?.rotation || 0;
        return `translate(${x}, ${y}) rotate(${r})`;
      })
      .call(drag);

    crateGroups
      .append('rect')
      .attr('width', (d) => (d.dimensions.width / 1000) * ppm)
      .attr('height', (d) => (d.dimensions.length / 1000) * ppm)
      .attr('fill', '#d97706')
      .attr('rx', 4)
      .attr('opacity', 0.9)
      .attr('stroke', '#78350f');

    crateGroups
      .append('text')
      .text((d) => d.name.substring(0, 5))
      .attr('x', 2)
      .attr('y', 12)
      .attr('font-size', '10px')
      .attr('fill', 'white')
      .style('pointer-events', 'none');
  }, [crates, field, onUpdateCratePosition]);

  return (
    <div className="p-8 h-full min-h-0">
      <div className="inventory-view flex h-full flex-col overflow-hidden">
        <div className="inventory-view-header">
          <div>
            <h1 className="flex items-center gap-2">
              <GripHorizontal className="h-5 w-5 text-inventory-primary" />
              Saha Yerleşimi: <span className="text-inventory-primary">{field.name}</span>
            </h1>
            <p>
              Gerçek ölçek. 1 kare = 1 metre. Alan: {field.width}m x {field.length}m.
            </p>
          </div>
          <div className="flex items-center gap-4">

            <div className="h-8 w-px bg-inventory-border-subtle mx-2" />

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="inventory-btn-outline"
                onClick={() => {
                  if (svgRef.current && zoomBehaviorRef.current) {
                    d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 0.8);
                  }
                }}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="flex w-12 items-center justify-center text-xs font-mono text-inventory-text-muted">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                type="button"
                variant="outline"
                className="inventory-btn-outline"
                onClick={() => {
                  if (svgRef.current && zoomBehaviorRef.current) {
                    d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 1.2);
                  }
                }}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="relative flex-1 overflow-hidden bg-white/50 border border-inventory-border-subtle rounded-2xl" ref={wrapperRef}>
          {isNoProjectSelected ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-inventory-panel/40 backdrop-blur-[2px]">
              <div className="flex flex-col items-center gap-4 p-8 rounded-3xl bg-white shadow-xl border border-inventory-border-subtle max-w-md text-center">
                <div className="p-4 rounded-full bg-inventory-primary/10">
                  <Info className="h-8 w-8 text-inventory-primary" />
                </div>
                <h3 className="text-lg font-semibold text-inventory-text-main">Proje Seçilmedi</h3>
                <p className="text-inventory-text-muted">
                  Saha yerleşimini görüntülemek ve kasaları konumlandırmak için lütfen üst menüden bir proje seçin.
                </p>
              </div>
            </div>
          ) : (
            <svg ref={svgRef} className="block h-full w-full touch-none" />
          )}
        </div>

        <div className="mt-4 rounded-2xl border border-inventory-border-subtle bg-inventory-panel/60 p-3 text-center text-xs text-inventory-text-muted">
          Kasaları sürükleyip konumlandırın. Pozisyonlar metre olarak kaydedilir.
        </div>
      </div>
    </div>
  );
};

export default LayoutEditor;
