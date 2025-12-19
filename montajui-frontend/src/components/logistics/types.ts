export interface Dimensions {
  length: number;
  width: number;
  height: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  dimensions: Dimensions;
  weight: number;
  color: string;
}

export interface Crate {
  id: string;
  name: string;
  dimensions: Dimensions;
  weightCapacity: number;
  contents: Product[];
  containerId?: string | null;
  position?: { x: number; y: number; rotation: number };
}

export interface Container {
  id: string;
  name: string;
  type: '20ft' | '40ft' | 'Truck';
  dimensions: Dimensions;
  maxWeight: number;
}

export interface FieldLayout {
  width: number;
  length: number;
  name: string;
}

export type ViewState =
  | 'dashboard'
  | 'products'
  | 'crates'
  | 'containers'
  | 'reports'
  | 'field-layout';
