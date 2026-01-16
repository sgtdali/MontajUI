
export enum InstallationStatus {
  NotStarted = 'Not Started',
  InProgress = 'In Progress',
  Blocked = 'Blocked',
  Completed = 'Completed'
}

export enum OperationalStatus {
  NotStarted = 'NOT_STARTED',
  Running = 'RUNNING',
  Paused = 'PAUSED',
  Completed = 'COMPLETED',
  Cancelled = 'CANCELLED'
}

export enum ProgressMode {
  MANUAL = 'MANUAL',
  AUTO = 'AUTO'
}

export enum StopReason {
  MissingShipment = 'MISSING_SHIPMENT',
  SiteNotReady = 'SITE_NOT_READY',
  MissingTools = 'MISSING_TOOLS',
  MissingPart = 'MISSING_PART',
  Nonconformity = 'NONCONFORMITY',
  InsufficientResources = 'INSUFFICIENT_RESOURCES',
  Other = 'OTHER'
}

export enum StepStatus {
  Todo = 'TODO',
  Wip = 'WIP',
  Done = 'DONE',
  Blocked = 'BLOCKED'
}

export enum UtilityStatus {
  Done = 'Done',
  Pending = 'Pending',
  ToDo = 'To Do',
  Delayed = 'Delayed'
}

export enum ActivityGroup {
  Mechanical = 'Mechanical',
  Electrical = 'Electrical',
  Utility = 'Utility',
  Commissioning = 'Commissioning'
}

export enum BlockingReason {
  None = 'None',
  Utility = 'Utility',
  Material = 'Material',
  Resource = 'Resource',
  Other = 'Other'
}

export enum ProcessType {
  Installation = 'Installation',
  Commissioning = 'Commissioning',
  ProcessSetup = 'Process Setup',
  Process = 'Process'
}

export type UtilityCategory = 
  | 'Electrical Power' 
  | 'Compressed Air' 
  | 'Flammable Gas'
  | 'Cooling Water' 
  | 'Domestic Water' 
  | 'Other Gases'
  | 'Exhaust / Ventilation'
  | 'Drainage';

export interface Crate {
  id: string;
  dimensions: string;
  weight: string;
  damaged: boolean;
  damageNotes: string;
  status: 'Arrived' | 'Missing';
  contentSummary: string;
}

export type WorkBlockValue = 0.0 | 0.5 | 1.0 | 1.5 | 2.0;

export interface WorkBlock {
  id: string;
  date: string;
  value: WorkBlockValue;
  enteredBy: string;
  stopReason?: StopReason;
  note?: string;
}

export interface BlockerEntry {
  id: string;
  type: StopReason;
  startDate: string;
  endDate?: string;
  note: string;
  resolved: boolean;
  linkedStepId?: string;
}

export interface FlowStep {
  id: string;
  name: string;
  category: string;
  status: StepStatus;
  assignee: string;
  startDate: string;
  dueDate: string;
  notes: string;
  completedAt?: string;
  isManual?: boolean;
  utilityId?: string; 
}

export interface FlowPhase {
  id: string;
  name: string;
  steps: FlowStep[];
}

export interface VendorProcessScope {
  id: string;
  vendorId: string;
  vendorName: string;
  processType: ProcessType;
  included: boolean;
  plannedDurationDays: number;
  plannedHeadcount: number;
  plannedStartDate?: string;
  plannedEndDate?: string;
  notes?: string;
}

export interface OtherMacSpecs {
  dimensions: string;
  weightTon: string;
  foundation: string;
  footCount: string;
  footDimensionMm: string;
  anchorDimensionsMm: string;
  drillHoleDepthMm: string;
  loadType: string;
}

export interface PerformanceMetrics {
  standardCrewSize: number;
  crewComposition: string;
  plannedInstallationEffort: number;
  performanceNotes: string;
}

export interface MachineMaster {
  projectCode: string;
  cellArea: string;
  machineCode: string;
  machineName: string;
  layoutCode: string;
  crateNumber: string;
  shipmentDate: string;
  siteArrivalDate: string;
  targetStartDate: string;
  targetFinishDate: string;
  actualStartDate?: string;
  actualFinishDate?: string;
  responsibleEngineer: string;
  vendorRequired: boolean;
  vendorName?: string;
  remarks: string;
  operationalStatus: OperationalStatus;
  progressMode: ProgressMode;
  progressPercent: number;
  plannedEffortDays: number;
  actualEffortDays: number;
  lastStatusChangeDate: string;
  workBlocks: WorkBlock[];
  vendorSupportRequired: boolean;
  vendorScopes: VendorProcessScope[];
  crates: Crate[];
  status: InstallationStatus;
  blockingReason: BlockingReason;
  // Snapped from library
  baselineMetrics?: PerformanceMetrics;
}

/**
 * MACHINE LIBRARY TYPES
 */
export interface MachineTemplate {
  id: string;
  vendorName: string;
  model: string;
  machineType: string;
  version: number;
  defaultInstallationDuration: number;
  utilities: UtilityRequirement[];
  consumables: ConsumableItem[];
  otherMacSpecs: OtherMacSpecs;
  defaultFlowItems: Partial<FlowStep>[];
  lastUpdated: string;
  // New metrics
  performanceMetrics: PerformanceMetrics;
}

export interface MachinePackage {
  id: string;
  projectId: string;
  // Template Linking
  templateId?: string;
  templateVersion?: number;
  
  master: MachineMaster;
  layouts: LayoutReference[];
  activities: InstallationActivity[];
  utilities: UtilityRequirement[];
  consumables: ConsumableItem[];
  otherMacSpecs: OtherMacSpecs;
  timeLog: TimeEntry[];
  flowPhases: FlowPhase[]; 
  blockerLog: BlockerEntry[];
  nextWeekFocus: string;
}

export type ProjectStatus = 'Devam' | 'Durduruldu' | 'Blocked';

export interface Project {
  id: string;
  code: string;
  name?: string;
  targetStart: string;
  targetEnd: string;
  status: ProjectStatus;
}

export interface LayoutReference {
  id: string;
  drawingRef: string;
  revision: string;
  imageUrl: string;
  workingAxis: string;
  centerAxis: string;
  criticalDim1: number;
  criticalDim2: number;
  criticalDim3: number;
  heightRef: number;
  tolerance: number;
  method: string;
  checkedBy?: string;
  checkedDate?: string;
  notes: string;
}

export interface InstallationActivity {
  id: string;
  sequence: number;
  code: string;
  group: ActivityGroup;
  name: string;
  durationHours: number;
  assignedTo?: string;
  requiredSkill: string;
  preconditions: string[];
  notes: string;
  visualRefId?: string;
  status: InstallationStatus;
}

export interface UtilityRequirement {
  id: string;
  type: UtilityCategory;
  name: string;
  specification: string;
  connectionPoint: string;
  responsibility: 'Customer' | 'Internal' | 'Vendor';
  requiredBeforePhase: 'Kurulum' | 'Devreye Alma' | 'Proses';
  ready: boolean;
  status: UtilityStatus;
  notes: string;
  connectionType?: string;
  connectionDef?: string;
  fittingDimension?: string;
  upsKva?: number;
  consumptionKw?: number;
  voltage?: number;
  hz?: number;
  phaseValue?: number;
  airConsumptionM3h?: number;
  pressureBar?: number;
  airQuality?: 'Dry' | 'Oiled' | 'Instrument Air';
  gasType?: string;
  gasConsumptionNm3h?: number;
  gasPressureMbar?: number;
  gasSupplyState?: 'Vapor' | 'Liquid';
  regulationNotes?: string;
  coolingWaterRequirementM3h?: number;
  circulationPressureBar?: number;
  circuitType?: string;
  inletTempC?: number;
  outletTempC?: number;
  domesticWaterRequirementM3h?: number;
  otherGasConsumptionM3h?: number;
  otherGasPressureBar?: number;
  chimneyOutletSize?: string;
  exhaustGas?: string;
  exhaustMaxTempC?: number;
  insulationRequired?: 'Yes' | 'No';
  drainedFluid?: string;
  drainageOutletDesc?: string;
}

export type RepkonConfirmationStatus = 'Pending' | 'Approved' | 'Rejected';

export interface ConsumableItem {
  id: string;
  category: string;
  firstFillingQty: string;
  consumptionDuringOperation: string;
  specifications: string;
  brandExamples: string;
  sdsPiRef: string;
  customerSuggestions: string;
  repkonConfirmation: RepkonConfirmationStatus;
}

export interface TimeEntry {
  id: string;
  activityId: string;
  personnelName: string;
  role: string;
  plannedHours: number;
  actualHours: number;
  date: string;
  remarks: string;
}

export interface TaskCard {
  id: string;
  projectId: string;
  taskId: string;
  taskName: string;
  title?: string;
  projectCode: string;
  status: OperationalStatus;
  cellArea: string;
  layoutRef?: string;
  machineCode?: string;
  machineIds: string[];
  plannedStart?: string;
  plannedEnd?: string;
  durationDays?: number;
  otherAssets: any;
  plannedStartDate: string;
  plannedEndDate: string;
  plannedDurationDays: number;
  vendorScopes: VendorProcessScope[];
  resources: any[];
  tools: any[];
  consumables: any[];
  steps: any[];
  technicalNotes: string;
  safetyNotes: string;
  workWindow: string;
  attachments?: string[];
  updatedAt?: string;
}
