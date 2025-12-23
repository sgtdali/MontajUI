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
  projectId: number;
  lineProjectId?: number | null;
}

export interface Crate {
  id: string;
  name: string;
  dimensions: Dimensions;
  weightCapacity: number;
  contents: Product[];
  containerId?: string | null;
  shipmentId?: number | null;
  lineProjectId?: number | null;
  projectId: number;
  status: CrateStatus;
  position?: { x: number; y: number; rotation: number };
}

export interface Container {
  id: string;
  name: string;
  type: '20ft' | '40ft' | 'Truck';
  dimensions: Dimensions;
  maxWeight: number;
  shipmentId?: number | null;
}

export interface FieldLayout {
  width: number;
  length: number;
  name: string;
}

export type CrateStatus = 'staged' | 'allocated' | 'loaded';

export type ShipmentStatus = 'planned' | 'in-transit' | 'delivered';

export type ShipmentType = 'land' | 'air' | 'sea';

export interface Shipment {
  id: number;
  name: string;
  code: string;
  destination: string;
  status: ShipmentStatus;
  shipmentType: ShipmentType;
  projectId?: number | null;
  projectName?: string | null;
}

export type ViewState =
  | 'dashboard'
  | 'shipments'
  | 'products'
  | 'crates'
  | 'containers'
  | 'reports'
  | 'field-layout';
