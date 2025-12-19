import type { Container } from './types';

export const CONTAINER_TYPES: Record<string, Omit<Container, 'id' | 'name'>> = {
  '20ft': {
    type: '20ft',
    dimensions: { length: 5890, width: 2350, height: 2390 },
    maxWeight: 28000,
  },
  '40ft': {
    type: '40ft',
    dimensions: { length: 12030, width: 2350, height: 2390 },
    maxWeight: 26000,
  },
  Truck: {
    type: 'Truck',
    dimensions: { length: 13600, width: 2450, height: 2700 },
    maxWeight: 24000,
  },
};

export const PRODUCT_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#d946ef',
];

export const generateId = (): string => Math.random().toString(36).substring(2, 9);
