import { useState, useMemo } from 'react';
import { ColumnVisibility } from '../types';

export const useColumnManagement = () => {
    const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility[]>([
        { id: 'name', label: 'Task Name', visible: true, width: 250 },
        { id: 'duration', label: 'Duration', visible: true, width: 100 },
        { id: 'start', label: 'Planned Start Date', visible: true, width: 120 },
        { id: 'finish', label: 'Planned Finish Date', visible: true, width: 120 },
        { id: 'assigned', label: 'Assigned', visible: true, width: 150 },
        { id: 'progress', label: 'Percent Complete', visible: true, width: 120 },
        { id: 'priority', label: 'Priority', visible: true, width: 100 },
        { id: 'actualCost', label: 'Actual Cost', visible: true, width: 120 },
        { id: 'actualDuration', label: 'Actual Duration', visible: false, width: 120 },
        { id: 'actualFinish', label: 'Actual Finish Date', visible: false, width: 120 },
        { id: 'actualHours', label: 'Actual Hours', visible: true, width: 120 },
        { id: 'actualResourceCost', label: 'Actual Resource Cost', visible: true, width: 150 },
        { id: 'actualStart', label: 'Actual Start Date', visible: false, width: 120 },
        { id: 'baselineFinish', label: 'Baseline Finish Date', visible: false, width: 120 },
        { id: 'baselineStart', label: 'Baseline Start Date', visible: false, width: 120 },
        { id: 'complete', label: 'Complete', visible: true, width: 100 },
        { id: 'info', label: 'Info', visible: true, width: 150 },
        { id: 'linkedFrom', label: 'Linked From', visible: true, width: 150 },
        { id: 'linkedTo', label: 'Linked To', visible: true, width: 150 },
        { id: 'milestone', label: 'Milestone', visible: true, width: 100 },
        { id: 'plannedCost', label: 'Planned Cost', visible: true, width: 120 },
        { id: 'plannedHours', label: 'Planned Hours', visible: true, width: 120 },
        { id: 'plannedResourceCost', label: 'Planned Resource Cost', visible: true, width: 150 },
        { id: 'remainingHours', label: 'Remaining Hours', visible: false, width: 120 },
        { id: 'status', label: 'Status', visible: true, width: 100 },
        { id: 'tags', label: 'Tags', visible: false, width: 120 },
        { id: 'type', label: 'Task Type', visible: false, width: 100 },
        { id: 'wbs', label: 'WBS', visible: false, width: 100 },
    ]);

    const handleColumnResize = (id: string, newWidth: number) => {
        setVisibleColumns(prev => prev.map(col => col.id === id ? { ...col, width: newWidth } : col));
    };

    const addCustomColumn = (name: string, type: string) => {
        const id = name.toLowerCase().replace(/\s+/g, '-');
        setVisibleColumns(prev => [...prev, { id, label: name, visible: true, custom: true, type, width: 150 }]);
    };

    const toggleColumn = (id: string) => {
        setVisibleColumns(prev => prev.map(col => col.id === id ? { ...col, visible: !col.visible } : col));
    };

    const visibleTableWidth = useMemo(() => {
        const colsWidth = visibleColumns
            .filter(c => c.visible)
            .reduce((sum, col) => sum + (col.width || 150), 0);
        return colsWidth + 40;
    }, [visibleColumns]);

    return {
        visibleColumns,
        setVisibleColumns,
        handleColumnResize,
        addCustomColumn,
        toggleColumn,
        visibleTableWidth
    };
};
