import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { GripHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import type { Crate, FieldLayout } from './types';
import { Button } from '../ui/button';

interface LayoutEditorProps {
  crates: Crate[];
  onUpdateCratePosition: (id: string, x: number, y: number, rotation: number) => void;
}

const LayoutEditor: React.FC<LayoutEditorProps> = ({ crates, onUpdateCratePosition }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [field] = useState<FieldLayout>({
    width: 20,
    length: 20,
    name: 'Main Storage Yard',
  });

  const [zoom, setZoom] = useState(1);
  const pixelsPerMeter = 40 * zoom;

  useEffect(() => {
    if (!svgRef.current || !wrapperRef.current) {
      return;
    }

    const svg = d3.select(svgRef.current);
    const width = wrapperRef.current.clientWidth;
    const height = wrapperRef.current.clientHeight;

    svg.selectAll('*').remove();

    const fieldWidthPx = field.width * pixelsPerMeter;
    const fieldHeightPx = field.length * pixelsPerMeter;

    const startX = (width - fieldWidthPx) / 2;
    const startY = (height - fieldHeightPx) / 2;

    const g = svg.append('g').attr('transform', `translate(${startX}, ${startY})`);

    g.append('rect')
      .attr('width', fieldWidthPx)
      .attr('height', fieldHeightPx)
      .attr('fill', '#f0fdf4')
      .attr('stroke', '#16a34a')
      .attr('stroke-width', 2);

    for (let i = 0; i <= field.width; i += 1) {
      g.append('line')
        .attr('x1', i * pixelsPerMeter)
        .attr('y1', 0)
        .attr('x2', i * pixelsPerMeter)
        .attr('y2', fieldHeightPx)
        .attr('stroke', '#bbf7d0')
        .attr('stroke-width', 1);
    }

    for (let i = 0; i <= field.length; i += 1) {
      g.append('line')
        .attr('x1', 0)
        .attr('y1', i * pixelsPerMeter)
        .attr('x2', fieldWidthPx)
        .attr('y2', i * pixelsPerMeter)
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
        const metersX = event.x / pixelsPerMeter;
        const metersY = event.y / pixelsPerMeter;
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
        const x = d.position ? d.position.x * pixelsPerMeter : 10;
        const y = d.position ? d.position.y * pixelsPerMeter : 10;
        const r = d.position?.rotation || 0;
        return `translate(${x}, ${y}) rotate(${r})`;
      })
      .call(drag);

    crateGroups
      .append('rect')
      .attr('width', (d) => (d.dimensions.width / 1000) * pixelsPerMeter)
      .attr('height', (d) => (d.dimensions.length / 1000) * pixelsPerMeter)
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
  }, [crates, field, pixelsPerMeter, onUpdateCratePosition]);

  return (
    <div className="p-8 h-full min-h-0">
      <div className="inventory-view flex h-full flex-col overflow-hidden">
        <div className="inventory-view-header">
          <div>
            <h1 className="flex items-center gap-2">
              <GripHorizontal className="h-5 w-5 text-inventory-primary" />
              Saha Yerleşimi
            </h1>
            <p>
              Gerçek ölçek. 1 kare = 1 metre. Alan: {field.width}m x {field.length}m.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="inventory-btn-outline"
              onClick={() => setZoom((current) => Math.max(0.5, current - 0.2))}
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
              onClick={() => setZoom((current) => Math.min(3, current + 0.2))}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="relative flex-1 overflow-hidden bg-inventory-panel/70 rounded-2xl" ref={wrapperRef}>
          <svg ref={svgRef} className="block h-full w-full touch-none" />
        </div>

        <div className="mt-4 rounded-2xl border border-inventory-border-subtle bg-inventory-panel/60 p-3 text-center text-xs text-inventory-text-muted">
          Kasaları sürükleyip konumlandırın. Pozisyonlar metre olarak kaydedilir.
        </div>
      </div>
    </div>
  );
};

export default LayoutEditor;
