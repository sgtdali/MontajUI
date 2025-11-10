import React, { useMemo } from 'react';
import type { PlanningTask } from '../../types/planning';

type PlanningGanttPanelProps = {
  tasks: PlanningTask[];
  projectStartDate?: string | null;
  zoomMode: 'days' | 'weeks';
};

type GanttColumn = {
  key: string;
  label: string;
  width: number;
  isWeekend?: boolean;
};

const DAY_PIXEL_WIDTH = 24;
const WEEK_PIXEL_WIDTH = 8;

const PlanningGanttPanel: React.FC<PlanningGanttPanelProps> = ({ tasks, projectStartDate, zoomMode }) => {
  const ganttModel = useMemo(() => buildGanttModel(tasks, projectStartDate, zoomMode), [tasks, projectStartDate, zoomMode]);

  if (!ganttModel) {
    return (
      <section className="planning-gantt">
        <div>
          <h2>Gantt Zaman Cizelgesi</h2>
          <p>Planlanan tarihleri gormek icin proje ve gorevleri secin.</p>
        </div>
        <div className="planning-empty">Gosterilecek planli tarih bulunamadi.</div>
      </section>
    );
  }

  const { baseDate, columns, pxPerDay } = ganttModel;
  const headerWidth = columns.reduce((sum, column) => sum + column.width, 0);

  return (
    <section className="planning-gantt">
      <div>
        <h2>Gantt Zaman Cizelgesi</h2>
        <p>Hafta sonlari gri, kritik yol koyu renkle vurgulanir.</p>
      </div>
      <div className="planning-gantt-body">
        <div className="planning-gantt-header" style={{ width: `${headerWidth}px` }}>
          {columns.map((column) => (
            <span
              key={column.key}
              style={{ width: `${column.width}px` }}
              className={column.isWeekend ? 'weekend' : undefined}
            >
              {column.label}
            </span>
          ))}
        </div>
        <div className="planning-gantt-rows">
          {tasks.map((task) => (
            <div className="planning-gantt-row" key={`gantt-${task.id}`}>
              {task.plannedStart && task.plannedFinish ? (
                <div
                  className={[
                    'planning-gantt-bar',
                    task.isSummary ? 'summary' : '',
                    task.isCritical ? 'critical' : '',
                  ].filter(Boolean).join(' ')}
                  style={{
                    left: `${differenceInDays(baseDate, new Date(task.plannedStart)) * pxPerDay}px`,
                    width: `${Math.max(1, differenceInDays(new Date(task.plannedStart), new Date(task.plannedFinish)) + 1) * pxPerDay}px`,
                  }}
                >
                  {task.name}
                </div>
              ) : (
                <div className="planning-gantt-bar unscheduled">
                  Tarih Bekleniyor
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

type GanttModel = {
  baseDate: Date;
  columns: GanttColumn[];
  pxPerDay: number;
};

const buildGanttModel = (
  tasks: PlanningTask[],
  projectStartDate: string | null | undefined,
  zoomMode: 'days' | 'weeks',
): GanttModel | null => {
  if (!projectStartDate || tasks.length === 0) {
    return null;
  }

  const validTasks = tasks.filter((task) => task.plannedStart && task.plannedFinish);
  if (validTasks.length === 0) {
    return null;
  }

  const earliest = new Date(Math.min(
    new Date(projectStartDate).getTime(),
    ...validTasks.map((task) => new Date(task.plannedStart as string).getTime()),
  ));
  const latest = new Date(Math.max(...validTasks.map((task) => new Date(task.plannedFinish as string).getTime())));

  if (zoomMode === 'weeks') {
    const baseDate = startOfWeek(earliest);
    const lastWeekStart = startOfWeek(latest);
    const columns: GanttColumn[] = [];
    const pxPerDay = WEEK_PIXEL_WIDTH;
    for (
      let cursor = new Date(baseDate);
      cursor <= lastWeekStart;
      cursor.setDate(cursor.getDate() + 7)
    ) {
      const key = cursor.toISOString();
      columns.push({
        key,
        label: `W${getWeekNumber(cursor)}`,
        width: pxPerDay * 7,
      });
    }
    return { baseDate, columns, pxPerDay };
  }

  const totalDays = Math.max(1, differenceInDays(earliest, latest)) + 1;
  const pxPerDay = DAY_PIXEL_WIDTH;
  const columns: GanttColumn[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    const current = new Date(earliest);
    current.setDate(current.getDate() + i);
    columns.push({
      key: current.toISOString(),
      label: current.getDate().toString().padStart(2, '0'),
      width: pxPerDay,
      isWeekend: isWeekend(current),
    });
  }

  return { baseDate: earliest, columns, pxPerDay };
};

const differenceInDays = (start: Date, end: Date) => {
  const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  const diff = endUTC - startUTC;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
};

const startOfWeek = (date: Date) => {
  const result = new Date(date);
  const day = result.getDay();
  const back = (day + 6) % 7; // convert Sunday(0) to 6
  result.setDate(result.getDate() - back);
  result.setHours(0, 0, 0, 0);
  return result;
};

const getWeekNumber = (date: Date) => {
  const target = new Date(date.valueOf());
  target.setHours(0, 0, 0, 0);
  target.setDate(target.getDate() + 3 - ((target.getDay() + 6) % 7));
  const week1 = new Date(target.getFullYear(), 0, 4);
  return Math.floor(1 + ((target.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
};

const isWeekend = (date: Date) => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

export default PlanningGanttPanel;
