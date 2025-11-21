export enum DependencyType {
    FS = 0, // Finish-to-Start
    SS = 1, // Start-to-Start
    FF = 2, // Finish-to-Finish
    SF = 3, // Start-to-Finish
}

export enum ConstraintType {
    ASAP = 'ASAP',
    ALAP = 'ALAP',
    StartNoEarlierThan = 'SNET',
    StartNoLaterThan = 'SNLT',
    FinishNoEarlierThan = 'FNET',
    FinishNoLaterThan = 'FNLT',
    MustStartOn = 'MSO',
    MustFinishOn = 'MFO',
}

export interface SchedulingTask {
    id: string;
    type: 'task' | 'milestone' | 'project';
    mode: 'auto' | 'manual';

    // Core Attributes
    durationDays: number;
    start: Date;
    end: Date;

    // Hierarchy
    parentId: string | null;
    children: string[];

    // Constraints
    constraintType?: ConstraintType;
    constraintDate?: Date;

    // Calendars
    calendarId?: string;

    // Calculated Fields
    earlyStart: Date;
    earlyFinish: Date;
    lateStart: Date;
    lateFinish: Date;
    totalFloat: number;
}

export interface DependencyEdge {
    sourceId: string;
    targetId: string;
    type: DependencyType;
    lag: number; // Days
}

export interface WorkCalendar {
    id: string;
    isDefault: boolean;
    weekdays: number[]; // 0=Sun, 1=Mon...
    holidays: string[]; // YYYY-MM-DD
}
