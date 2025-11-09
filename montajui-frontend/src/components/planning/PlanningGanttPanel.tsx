import React, { useMemo } from 'react';
import type { PlanningTask } from '../../types/planning';

type PlanningGanttPanelProps = {
  tasks: PlanningTask[];
  projectStartDate?: string | null;
};

const DAY_WIDTH = 26;

const PlanningGanttPanel: React.FC<PlanningGanttPanelProps> = ({ tasks, projectStartDate }) => {
  const ganttModel = useMemo(() => {
    if (tasks.length === 0 || !projectStartDate) {
      return null;
    }

    const parsedProjectStart = new Date(projectStartDate);
    const validTasks = tasks.filter(
      (task) => task.plannedStart && task.plannedFinish,
    );

    if (validTasks.length === 0 || Number.isNaN(parsedProjectStart.getTime())) {
      return null;
    }

    const earliestTaskStart = new Date(
      Math.min(
        parsedProjectStart.getTime(),
        ...validTasks.map((task) => new Date(task.plannedStart as string).getTime()),
      ),
    );

    const latestTaskFinish = new Date(
      Math.max(...validTasks.map((task) => new Date(task.plannedFinish as string).getTime())),
    );

    const totalDays = Math.max(1, differenceInDays(earliestTaskStart, latestTaskFinish)) + 1;
    const days: Array<{ date: Date; isWeekend: boolean }> = [];
    for (let i = 0; i < totalDays; i += 1) {
      const current = new Date(earliestTaskStart);
      current.setDate(current.getDate() + i);
      days.push({
        date: current,
        isWeekend: current.getDay() === 0 || current.getDay() === 6,
      });
    }

    return {
      earliestTaskStart,
      days,
      totalDays,
      validTasks,
    };
  }, [projectStartDate, tasks]);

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

  const { earliestTaskStart, days, totalDays } = ganttModel;

  return (
    <section className="planning-gantt">
      <div>
        <h2>Gantt Zaman Cizelgesi</h2>
        <p>Hafta sonlari gri, planlanan calisma gunleri mavi tonlarda gosterilir.</p>
      </div>
      <div className="planning-gantt-body">
        <div
          className="planning-gantt-header"
          style={{ width: `${totalDays * DAY_WIDTH}px` }}
        >
          {days.map((day) => (
            <span
              key={day.date.toISOString()}
              style={{ width: `${DAY_WIDTH}px` }}
              className={day.isWeekend ? 'weekend' : undefined}
            >
              {day.date.getDate()}
            </span>
          ))}
        </div>
        <div className="planning-gantt-rows">
          {tasks.map((task) => (
            <div className="planning-gantt-row" key={`gantt-${task.id}`}>
              {task.plannedStart && task.plannedFinish ? (
                <div
                  className={`planning-gantt-bar${task.isSummary ? ' summary' : ''}`}
                  style={{
                    left: `${differenceInDays(earliestTaskStart, new Date(task.plannedStart)) * DAY_WIDTH}px`,
                    width: `${Math.max(1, differenceInDays(new Date(task.plannedStart), new Date(task.plannedFinish)) + 1) * DAY_WIDTH}px`,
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

const differenceInDays = (start: Date, end: Date) => {
  const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  const diff = endUTC - startUTC;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
};

export default PlanningGanttPanel;
