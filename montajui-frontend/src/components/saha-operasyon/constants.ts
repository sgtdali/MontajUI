
import { 
  MachinePackage, 
  InstallationStatus, 
  BlockingReason, 
  OperationalStatus,
  ProgressMode,
  ProcessType,
  StepStatus,
  StopReason,
  TaskCard,
  UtilityStatus,
  MachineTemplate,
  Project
} from './types';

export const MOCK_MACHINE_ID = 'SAW116';

export const MOCK_PROJECTS: Project[] = [
  {
    id: 'HF905BC',
    code: 'HF905BC',
    name: 'Hat A Revizyon',
    targetStart: '2024-02-01',
    targetEnd: '2024-04-15',
    status: 'Devam'
  },
  {
    id: 'HF906BC',
    code: 'HF906BC',
    name: 'Kesim Hatti Genisleme',
    targetStart: '2024-03-05',
    targetEnd: '2024-05-20',
    status: 'Devam'
  },
  {
    id: 'HF906',
    code: 'HF906',
    name: 'Kalip Yenileme',
    targetStart: '2024-01-10',
    targetEnd: '2024-03-01',
    status: 'Durduruldu'
  },
  {
    id: 'HF903',
    code: 'HF903',
    name: 'Yeni Kurulum',
    targetStart: '2024-04-01',
    targetEnd: '2024-06-10',
    status: 'Blocked'
  },
  {
    id: 'HF908',
    code: 'HF908',
    name: 'Paketleme Hatti',
    targetStart: '2024-02-20',
    targetEnd: '2024-05-05',
    status: 'Devam'
  }
];

export const MOCK_TEMPLATES: MachineTemplate[] = [
  {
    id: 'T-SAW-HSP',
    vendorName: 'SawTech International',
    model: 'BMDO 160XS',
    machineType: 'High-Speed Precision Saw',
    version: 1,
    defaultInstallationDuration: 12,
    lastUpdated: '2024-01-15',
    performanceMetrics: {
      standardCrewSize: 3,
      crewComposition: "2 Mechanical fitters + 1 Electrician",
      plannedInstallationEffort: 12.0,
      performanceNotes: "Requires forklift availability (min 3T capacity); Vendor support assumed for final commissioning phase."
    },
    otherMacSpecs: {
      dimensions: '4500 x 3200 x 2800',
      weightTon: '8.5',
      foundation: '300mm reinforced concrete',
      footCount: '6',
      footDimensionMm: 'Ø150',
      anchorDimensionsMm: 'M20 x 250',
      drillHoleDepthMm: '200',
      loadType: 'Dynamic vibrational load'
    },
    utilities: [
      { 
        id: 'UT-1', 
        type: 'Electrical Power', 
        name: 'Main Electrical Connection', 
        specification: '400V, 32A', 
        connectionPoint: 'Rear Panel',
        responsibility: 'Customer', 
        requiredBeforePhase: 'Devreye Alma', 
        ready: false, 
        status: UtilityStatus.ToDo,
        notes: ''
      }
    ],
    consumables: [
      {
        id: 'CT-1',
        category: 'Hydraulic Oil',
        firstFillingQty: '120L',
        consumptionDuringOperation: '2L/month',
        specifications: 'ISO VG 46',
        brandExamples: 'Mobil DTE 25',
        sdsPiRef: 'SDS-46-HYD',
        customerSuggestions: '',
        repkonConfirmation: 'Approved'
      }
    ],
    defaultFlowItems: [
      { name: 'Mechanical Alignment', category: 'Kurulum' },
      { name: 'Leveling Check', category: 'Kurulum' }
    ]
  }
];

const BASE_PACKAGE: MachinePackage = {
  id: MOCK_MACHINE_ID,
  projectId: 'HF906BC',
  templateId: 'T-SAW-HSP',
  templateVersion: 1,
  master: {
    projectCode: 'HF906BC',
    cellArea: 'Line A - Cutting',
    machineCode: 'SAW116',
    machineName: 'High-Speed Precision Saw',
    layoutCode: 'LAY-SAW-004',
    crateNumber: 'CR-112-AB',
    shipmentDate: '2023-10-15',
    siteArrivalDate: '2023-11-01',
    targetStartDate: '2023-11-05',
    targetFinishDate: '2023-11-20',
    actualStartDate: '2023-11-06',
    responsibleEngineer: 'J. Reynolds',
    vendorRequired: true,
    vendorName: 'SawTech International',
    remarks: 'Awaiting compressed air connection for pneumatic clamp testing.',
    operationalStatus: OperationalStatus.Paused,
    progressMode: ProgressMode.AUTO,
    progressPercent: 45,
    plannedEffortDays: 12.0,
    actualEffortDays: 5.5,
    lastStatusChangeDate: '2023-11-12T17:00:00Z',
    workBlocks: [],
    vendorSupportRequired: true,
    vendorScopes: [
      {
        id: 'vs1',
        vendorId: 'v1',
        vendorName: 'SawTech International',
        processType: ProcessType.Installation,
        included: true,
        plannedDurationDays: 5,
        plannedHeadcount: 2,
        plannedStartDate: '2023-11-05',
        plannedEndDate: '2023-11-10',
        notes: 'Mechanical assembly and leveling.'
      },
      {
        id: 'vs2',
        vendorId: 'v1',
        vendorName: 'SawTech International',
        processType: ProcessType.Commissioning,
        included: true,
        plannedDurationDays: 3,
        plannedHeadcount: 1,
        plannedStartDate: '2023-11-12',
        plannedEndDate: '2023-11-15',
        notes: 'Software and safety circuit verification.'
      },
      {
        id: 'vs3',
        vendorId: 'v1',
        vendorName: 'SawTech International',
        processType: ProcessType.Process,
        included: false,
        plannedDurationDays: 0,
        plannedHeadcount: 0,
        notes: ''
      }
    ],
    crates: [
      { id: 'CR-112-A', dimensions: '240x120x150', weight: '1200kg', damaged: false, damageNotes: '', status: 'Arrived', contentSummary: 'Main Chassis' }
    ],
    status: InstallationStatus.Blocked,
    blockingReason: BlockingReason.Utility,
    // Snapped metrics
    baselineMetrics: MOCK_TEMPLATES[0].performanceMetrics
  },
  layouts: [
    {
      id: 'L1',
      drawingRef: 'DWG-SAW-116-FLOOR',
      revision: 'C',
      imageUrl: 'https://picsum.photos/800/600',
      workingAxis: 'X: 1250mm from col B4',
      centerAxis: 'Y: 4500mm from wall N',
      criticalDim1: 1500,
      criticalDim2: 2200,
      criticalDim3: 850,
      heightRef: 0,
      tolerance: 0.5,
      method: 'Laser Tracker',
      checkedBy: 'M. Chen',
      checkedDate: '2023-11-02',
      notes: 'Ensure floor flatness is within 2mm/m before positioning.'
    }
  ],
  activities: [],
  utilities: MOCK_TEMPLATES[0].utilities,
  consumables: MOCK_TEMPLATES[0].consumables,
  otherMacSpecs: MOCK_TEMPLATES[0].otherMacSpecs,
  timeLog: [],
  nextWeekFocus: 'Complete air connection and start safety circuit commissioning.',
  blockerLog: [
    { id: 'B1', type: StopReason.SiteNotReady, startDate: '2023-11-10', note: 'Customer air supply not yet connected.', resolved: false }
  ],
  flowPhases: [
    {
      id: 'PH-1',
      name: 'Installation Flow Data',
      steps: [
        { 
          id: 's1-1', 
          name: 'Markalama ve Yerleşim Kontrolü', 
          category: 'Kurulum',
          status: StepStatus.Done, 
          assignee: 'M. Chen',
          startDate: '2023-11-05',
          dueDate: '2023-11-06',
          notes: 'Lazer takibi ile yapıldı.', 
          completedAt: '2023-11-06' 
        }
      ]
    }
  ]
};

const HF905BC_MACHINE: MachinePackage = {
  ...BASE_PACKAGE,
  id: 'SAW117',
  projectId: 'HF905BC',
  master: {
    ...BASE_PACKAGE.master,
    projectCode: 'HF905BC',
    machineCode: 'SAW117',
    machineName: 'Precision Saw',
    cellArea: 'Line A - Cutting',
    layoutCode: 'LAY-SAW-005',
    operationalStatus: OperationalStatus.Running,
    progressPercent: 62,
    status: InstallationStatus.InProgress,
  }
};

const HF908_MACHINE: MachinePackage = {
  ...BASE_PACKAGE,
  id: 'SAW118',
  projectId: 'HF908',
  master: {
    ...BASE_PACKAGE.master,
    projectCode: 'HF908',
    machineCode: 'SAW118',
    machineName: 'Packaging Saw',
    cellArea: 'Line B - Packaging',
    layoutCode: 'LAY-SAW-006',
    operationalStatus: OperationalStatus.Paused,
    progressPercent: 38,
    status: InstallationStatus.Blocked,
  }
};

const HF906_MACHINE: MachinePackage = {
  ...BASE_PACKAGE,
  id: 'SAW119',
  projectId: 'HF906',
  master: {
    ...BASE_PACKAGE.master,
    projectCode: 'HF906',
    machineCode: 'SAW119',
    machineName: 'High-Speed Saw',
    cellArea: 'Line C - Finishing',
    layoutCode: 'LAY-SAW-007',
    operationalStatus: OperationalStatus.Completed,
    progressPercent: 100,
    status: InstallationStatus.Completed,
  }
};

const HF903_MACHINE: MachinePackage = {
  ...BASE_PACKAGE,
  id: 'SAW120',
  projectId: 'HF903',
  master: {
    ...BASE_PACKAGE.master,
    projectCode: 'HF903',
    machineCode: 'SAW120',
    machineName: 'Assembly Saw',
    cellArea: 'Line D - Assembly',
    layoutCode: 'LAY-SAW-008',
    operationalStatus: OperationalStatus.NotStarted,
    progressPercent: 0,
    status: InstallationStatus.NotStarted,
  }
};

export const MOCK_MACHINES: MachinePackage[] = [
  BASE_PACKAGE,
  HF905BC_MACHINE,
  HF908_MACHINE,
  HF906_MACHINE,
  HF903_MACHINE
];

export const MOCK_TASK_CARDS: TaskCard[] = [
  {
    id: 'TC-001',
    projectId: 'HF906BC',
    taskId: 'WP-SAW-01',
    taskName: 'Mechanical Installation & Alignment',
    title: 'Mechanical Installation & Alignment',
    projectCode: 'HF906BC',
    status: OperationalStatus.Running,
    cellArea: 'Line A - Cutting',
    layoutRef: 'LAY-SAW-004',
    machineCode: 'SAW116',
    machineIds: [MOCK_MACHINE_ID],
    plannedStart: '2023-11-05',
    plannedEnd: '2023-11-15',
    durationDays: 10,
    otherAssets: { fence: true, platform: false },
    plannedStartDate: '2023-11-05',
    plannedEndDate: '2023-11-15',
    plannedDurationDays: 10,
    vendorScopes: BASE_PACKAGE.master.vendorScopes,
    resources: [
      { id: 'r1', name: 'John Doe', role: 'Mechanical Lead', skills: 'Leveling, Alignment' }
    ],
    tools: [
      { id: 't1', item: 'Laser Tracker', spec: 'FARO V2', qty: 1, provider: 'Internal', isConfirmed: true }
    ],
    consumables: [
      { id: 'c1', item: 'Chemical Anchor', spec: 'Hilti HIT-HY 200', qty: 12, unit: 'cartridges', isCritical: true }
    ],
    steps: [
      { id: 'st1', name: 'Baseplate Drilling', estTime: '4h', isDone: true, signOff: 'JD' }
    ],
    technicalNotes: 'Ensure floor curing time is respected.',
    safetyNotes: 'Standard PPE required.',
    workWindow: '08:00 - 18:00',
    attachments: [],
    updatedAt: '2023-11-10'
  },
  {
    id: 'TC-002',
    projectId: 'HF905BC',
    taskId: 'WP-SAW-02',
    taskName: 'Electrical Hookup & Safety Circuits',
    title: 'Electrical Hookup & Safety Circuits',
    projectCode: 'HF905BC',
    status: OperationalStatus.Paused,
    cellArea: 'Line A - Cutting',
    layoutRef: 'LAY-SAW-005',
    machineCode: 'SAW117',
    machineIds: ['SAW117'],
    plannedStart: '2024-02-02',
    plannedEnd: '2024-02-08',
    durationDays: 6,
    otherAssets: { fence: false, platform: true },
    plannedStartDate: '2024-02-02',
    plannedEndDate: '2024-02-08',
    plannedDurationDays: 6,
    vendorScopes: BASE_PACKAGE.master.vendorScopes,
    resources: [],
    tools: [],
    consumables: [],
    steps: [],
    technicalNotes: 'Switchgear integration required.',
    safetyNotes: 'Lockout/tagout mandatory.',
    workWindow: '08:00 - 17:00',
    attachments: [],
    updatedAt: '2024-02-04'
  },
  {
    id: 'TC-003',
    projectId: 'HF908',
    taskId: 'WP-SAW-03',
    taskName: 'Utility Connections',
    title: 'Utility Connections',
    projectCode: 'HF908',
    status: OperationalStatus.Running,
    cellArea: 'Line B - Packaging',
    layoutRef: 'LAY-SAW-006',
    machineCode: 'SAW118',
    machineIds: ['SAW118'],
    plannedStart: '2024-03-01',
    plannedEnd: '2024-03-06',
    durationDays: 5,
    otherAssets: {},
    plannedStartDate: '2024-03-01',
    plannedEndDate: '2024-03-06',
    plannedDurationDays: 5,
    vendorScopes: BASE_PACKAGE.master.vendorScopes,
    resources: [],
    tools: [],
    consumables: [],
    steps: [],
    technicalNotes: 'Compressed air line routing.',
    safetyNotes: 'PPE required.',
    workWindow: '09:00 - 18:00',
    attachments: [],
    updatedAt: '2024-03-02'
  },
  {
    id: 'TC-004',
    projectId: 'HF903',
    taskId: 'WP-SAW-04',
    taskName: 'Foundation & Anchoring',
    title: 'Foundation & Anchoring',
    projectCode: 'HF903',
    status: OperationalStatus.NotStarted,
    cellArea: 'Line D - Assembly',
    layoutRef: 'LAY-SAW-008',
    machineCode: 'SAW120',
    machineIds: ['SAW120'],
    plannedStart: '2024-04-05',
    plannedEnd: '2024-04-12',
    durationDays: 7,
    otherAssets: {},
    plannedStartDate: '2024-04-05',
    plannedEndDate: '2024-04-12',
    plannedDurationDays: 7,
    vendorScopes: BASE_PACKAGE.master.vendorScopes,
    resources: [],
    tools: [],
    consumables: [],
    steps: [],
    technicalNotes: 'Concrete curing before alignment.',
    safetyNotes: 'Area isolation required.',
    workWindow: '08:00 - 18:00',
    attachments: [],
    updatedAt: '2024-04-01'
  },
  {
    id: 'TC-005',
    projectId: 'HF906',
    taskId: 'WP-SAW-05',
    taskName: 'Final Commissioning',
    title: 'Final Commissioning',
    projectCode: 'HF906',
    status: OperationalStatus.Completed,
    cellArea: 'Line C - Finishing',
    layoutRef: 'LAY-SAW-007',
    machineCode: 'SAW119',
    machineIds: ['SAW119'],
    plannedStart: '2024-01-15',
    plannedEnd: '2024-01-18',
    durationDays: 3,
    otherAssets: {},
    plannedStartDate: '2024-01-15',
    plannedEndDate: '2024-01-18',
    plannedDurationDays: 3,
    vendorScopes: BASE_PACKAGE.master.vendorScopes,
    resources: [],
    tools: [],
    consumables: [],
    steps: [],
    technicalNotes: 'Final checks completed.',
    safetyNotes: 'Standard PPE.',
    workWindow: '08:00 - 16:00',
    attachments: [],
    updatedAt: '2024-01-19'
  }
];
