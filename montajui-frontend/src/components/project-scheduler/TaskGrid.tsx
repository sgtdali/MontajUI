import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format } from 'date-fns';
import {
  AlertTriangle,
  ChevronDown,
  Diamond,
  GripVertical,
  Settings2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { memo, useMemo } from 'react';

import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Input } from '../ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { cn } from '../ui/utils';
import type { ProjectTask, ResourceConflictMap, ResourceOption } from './types';

type TaskGridProps = {
  tasks: ProjectTask[];
  resources: ResourceOption[];
  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;
  onTaskNameChange: (taskId: string, value: string) => void;
  onDurationChange: (taskId: string, value: number) => void;
  onProgressChange: (taskId: string, value: number) => void;
  onStartDateChange: (taskId: string, value: Date) => void;
  onEndDateChange: (taskId: string, value: Date) => void;
  onDependenciesChange: (taskId: string, dependencyTokens: string[]) => void;
  onResourceChange: (taskId: string, resourceIds: string[]) => void;
  onReorder: (activeId: string, overId: string | null) => void;
  conflictMap: ResourceConflictMap;
  rowNumberLookup: Record<string, number>;
  onDeleteTask: (taskId: string) => void;
  onModeChange: (taskId: string, mode: 'auto' | 'manual') => void;
};

const dateToInputValue = (value: Date) => format(value, 'yyyy-MM-dd');

const modeLookup = {
  manual: {
    icon: Settings2,
    label: 'Manual scheduling',
  },
  auto: {
    icon: Sparkles,
    label: 'Auto scheduling',
  },
} as const;

const ResourceMultiSelect = ({
  value,
  onChange,
  options,
  hasWarning,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  options: ResourceOption[];
  hasWarning: boolean;
}) => {
  const selected = useMemo(
    () => options.filter((option) => value.includes(option.id)),
    [options, value],
  );

  const label =
    selected.length === 0
      ? 'Assign resource'
      : selected.map((item) => item.name).join(', ');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'h-8 w-full justify-between gap-2 border-dashed text-xs',
            selected.length === 0 && 'text-muted-foreground',
            hasWarning &&
            'border-amber-400 text-amber-600 hover:border-amber-400 hover:text-amber-600',
          )}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="truncate">{label}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {options.map((option) => {
          const checked = value.includes(option.id);
          return (
            <DropdownMenuCheckboxItem
              key={option.id}
              checked={checked}
              onCheckedChange={(nextValue) => {
                if (nextValue) {
                  onChange([...value, option.id]);
                } else {
                  onChange(value.filter((item) => item !== option.id));
                }
              }}
            >
              <span className="flex flex-col">
                <span className="text-sm font-medium">{option.name}</span>
                {option.role && (
                  <span className="text-xs text-muted-foreground">{option.role}</span>
                )}
              </span>
            </DropdownMenuCheckboxItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const SortableTaskRow = memo(
  ({
    task,
    index,
    isSelected,
    resources,
    conflictMap,
    rowNumberLookup,
    onSelectTask,
    onTaskNameChange,
    onDurationChange,
    onProgressChange,
    onStartDateChange,
    onEndDateChange,
    onDependenciesChange,
    onResourceChange,
    onDeleteTask,
    onModeChange,
  }: Omit<TaskGridProps, 'tasks' | 'onReorder' | 'selectedTaskId'> & {
    task: ProjectTask;
    index: number;
    isSelected: boolean;
  }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
      id: task.id,
    });

    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
    };

    const indentPadding = task.indentLevel * 16;
    const conflictResources = conflictMap[task.id] ?? [];
    const hasConflict = conflictResources.length > 0;
    const ModeIcon = modeLookup[task.taskMode].icon;
    const modeLabel = modeLookup[task.taskMode].label;
    const dependencyValue = (task.dependencies ?? [])
      .map((dependencyId) => rowNumberLookup[dependencyId] ?? dependencyId)
      .join(', ');
    const dependencyInputKey = `${task.id}-${dependencyValue}`;

    return (
      <TableRow
        ref={setNodeRef}
        style={style}
        className={cn('text-xs data-[state=selected]:bg-blue-50', isDragging && 'bg-primary/5 shadow-lg')}
        data-state={isSelected ? 'selected' : undefined}
        onClick={() => onSelectTask(task.id)}
      >
        <TableCell className="w-8">
          <button
            type="button"
            className="flex h-6 w-6 items-center justify-center rounded border border-transparent text-muted-foreground transition hover:border-border"
            {...attributes}
            {...listeners}
            aria-label="Reorder task"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        </TableCell>
        <TableCell className="w-8 text-center text-muted-foreground">{index + 1}</TableCell>
        <TableCell className="w-12 text-center">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 rounded-full bg-muted text-muted-foreground hover:bg-muted/80"
                onClick={(e) => {
                  e.stopPropagation();
                  onModeChange(task.id, task.taskMode === 'auto' ? 'manual' : 'auto');
                }}
              >
                <ModeIcon className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{modeLabel}</p>
              <p className="text-[10px] text-muted-foreground">Click to toggle</p>
            </TooltipContent>
          </Tooltip>
        </TableCell>
        <TableCell className="min-w-[220px]">
          <div className="flex items-center gap-2" style={{ paddingLeft: indentPadding }}>
            {task.type === 'milestone' && (
              <Tooltip>
                <TooltipTrigger className="inline-flex items-center text-amber-500">
                  <Diamond className="h-3.5 w-3.5 fill-current" />
                </TooltipTrigger>
                <TooltipContent>Milestone (0 duration)</TooltipContent>
              </Tooltip>
            )}
            <Input
              value={task.name}
              onChange={(event) => onTaskNameChange(task.id, event.target.value)}
              className={cn(
                'h-8 border-none bg-transparent px-2 text-xs focus-visible:ring-0',
                task.type === 'project' ? 'font-semibold' : 'font-medium',
              )}
            />
          </div>
        </TableCell>
        <TableCell className="w-24">
          <Input
            type="number"
            min={task.type === 'milestone' ? 0 : 1}
            className="h-8 text-center text-xs"
            value={task.type === 'milestone' ? 0 : task.durationDays}
            onChange={(event) => onDurationChange(task.id, Number(event.target.value) || 0)}
            disabled={task.type === 'milestone'}
          />
        </TableCell>
        <TableCell className="w-28">
          <Input
            type="number"
            min={0}
            max={100}
            className="h-8 text-center text-xs"
            value={task.progress}
            onChange={(event) => onProgressChange(task.id, Number(event.target.value) || 0)}
          />
        </TableCell>
        <TableCell className="w-32">
          <Input
            type="date"
            className="h-8 text-xs"
            value={dateToInputValue(task.start)}
            onChange={(event) => onStartDateChange(task.id, new Date(`${event.target.value}T00:00:00`))}
          />
        </TableCell>
        <TableCell className="w-32">
          <Input
            type="date"
            className="h-8 text-xs"
            value={dateToInputValue(task.end)}
            onChange={(event) => onEndDateChange(task.id, new Date(`${event.target.value}T00:00:00`))}
            disabled={task.type === 'milestone'}
          />
        </TableCell>
        <TableCell className="w-40">
          <Input
            key={dependencyInputKey}
            placeholder="1, 2"
            className="h-8 text-xs"
            defaultValue={dependencyValue}
            onBlur={(event) => {
              const tokens = event.target.value
                .split(',')
                .map((token) => token.trim())
                .filter(Boolean);
              onDependenciesChange(task.id, tokens);
            }}
          />
        </TableCell>
        <TableCell className="min-w-[180px]">
          <div className="flex items-center gap-2">
            <ResourceMultiSelect
              value={task.resourceIds}
              onChange={(next) => onResourceChange(task.id, next)}
              options={resources}
              hasWarning={hasConflict}
            />
            {hasConflict && (
              <Tooltip>
                <TooltipTrigger className="text-amber-500">
                  <AlertTriangle className="h-4 w-4" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs space-y-1">
                  <p className="font-medium">Resource conflict</p>
                  <ul className="list-disc pl-4 text-xs text-muted-foreground">
                    {conflictResources.map((resource) => (
                      <li key={resource}>{resource}</li>
                    ))}
                  </ul>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </TableCell>
        <TableCell className="w-10 text-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-muted-foreground hover:text-red-600"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteTask(task.id);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </TableCell>
      </TableRow>
    );
  },
);

SortableTaskRow.displayName = 'SortableTaskRow';

const TaskGrid = ({
  tasks,
  resources,
  selectedTaskId,
  onSelectTask,
  onTaskNameChange,
  onDurationChange,
  onProgressChange,
  onStartDateChange,
  onEndDateChange,
  onDependenciesChange,
  onResourceChange,
  onReorder,
  conflictMap,
  rowNumberLookup,
  onDeleteTask,
  onModeChange,
}: TaskGridProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }
    onReorder(String(active.id), String(over.id));
  };

  if (tasks.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
        No tasks available. Add a task to get started.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col rounded-xl border bg-card">
      <div className="flex-1 overflow-auto">
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
            <Table className="min-w-[960px]">
              <TableHeader className="sticky top-0 z-10 bg-muted/40 backdrop-blur">
                <TableRow className="text-[11px] uppercase text-muted-foreground">
                  <TableHead className="w-8" />
                  <TableHead className="w-8">ID</TableHead>
                  <TableHead className="w-12 text-center">Mode</TableHead>
                  <TableHead className="min-w-[220px]">Task Name</TableHead>
                  <TableHead className="w-24">Duration (d)</TableHead>
                  <TableHead className="w-28">% Comp.</TableHead>
                  <TableHead className="w-32">Start</TableHead>
                  <TableHead className="w-32">Finish</TableHead>
                  <TableHead className="w-40">Predecessors</TableHead>
                  <TableHead className="min-w-[180px]">Resource Names</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((task, index) => (
                  <SortableTaskRow
                    key={task.id}
                    task={task}
                    index={index}
                    resources={resources}
                    conflictMap={conflictMap}
                    rowNumberLookup={rowNumberLookup}
                    isSelected={task.id === selectedTaskId}
                    onSelectTask={onSelectTask}
                    onTaskNameChange={onTaskNameChange}
                    onDurationChange={onDurationChange}
                    onProgressChange={onProgressChange}
                    onStartDateChange={onStartDateChange}
                    onEndDateChange={onEndDateChange}
                    onDependenciesChange={onDependenciesChange}
                    onResourceChange={onResourceChange}
                    onDeleteTask={onDeleteTask}
                    onModeChange={onModeChange}
                  />
                ))}
              </TableBody>
            </Table>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
};

export default TaskGrid;
