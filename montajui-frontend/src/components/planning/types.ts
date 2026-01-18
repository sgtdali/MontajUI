export interface Task {
    id: number;
    name: string;
    duration: string;
    start: string;
    finish: string;
    assigned: string;
    progress: string;
    priority: string;
    type: 'parent' | 'child';
    color: 'blue' | 'green' | 'orange';
    parentId?: number;
}

export interface TimelineSettings {
    fromDate: string;
    toDate: string;
    topTier: string;
    topFormat: string;
    bottomTier: string;
    bottomFormat: string;
}

export interface SelectedCell {
    taskId: number | string;
    field: string;
}

export interface ColumnVisibility {
    id: string;
    label: string;
    visible: boolean;
    custom?: boolean;
    type?: string;
    width?: number;
}
