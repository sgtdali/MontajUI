import React, {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createPlanningAssignment,
  createPlanningLink,
  createPlanningProject,
  createPlanningTask,
  deletePlanningAssignment,
  deletePlanningLink,
  deletePlanningTask,
  fetchPlanningAssignments,
  fetchPlanningLinks,
  fetchPlanningProjects,
  fetchPlanningTasks,
  recalculatePlanningSchedule,
  updatePlanningProject,
  updatePlanningTask,
} from '../../api/planning';
import { fetchPersonnelList } from '../../api/personnel';
import type {
  PlanningProject,
  PlanningTask,
  PlanningTaskLink,
} from '../../types/planning';
import type { PersonnelSummary } from '../../types/personnel';
import './PlanningPage.css';

type TaskFormState = {
  taskId?: number | null;
  name: string;
  durationDays: number;
  parentTaskId: number | null;
  wbsCode: string;
  percentComplete: number;
  isSummary: boolean;
  sortOrder: number;
};

const emptyTaskForm: TaskFormState = {
  taskId: null,
  name: '',
  durationDays: 1,
  parentTaskId: null,
  wbsCode: '',
  percentComplete: 0,
  isSummary: false,
  sortOrder: 0,
};

const formatDateLabel = (value?: string | null) => {
  if (!value) {
    return '--';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '--';
  }
  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
  });
};

const addDays = (date: Date, days: number) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const differenceInDays = (start: Date, end: Date) => {
  const diff = end.getTime() - start.getTime();
  return Math.max(0, Math.round(diff / (1000 * 60 * 60 * 24)));
};

const PlanningPage: React.FC = () => {
  const [projects, setProjects] = useState<PlanningProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<PlanningTask[]>([]);
  const [links, setLinks] = useState<PlanningTaskLink[]>([]);
  const [personnel, setPersonnel] = useState<PersonnelSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({
    code: '',
    name: '',
    startDate: new Date().toISOString().slice(0, 10),
    isActive: true,
  });

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState<TaskFormState>(emptyTaskForm);

  const [assignmentTaskId, setAssignmentTaskId] = useState<number | null>(null);
  const [assignmentSelection, setAssignmentSelection] = useState<number[]>([]);
  const [dependencyDrafts, setDependencyDrafts] = useState<Record<number, string>>({});

  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null;

  const loadProjects = useCallback(async () => {
    try {
      const data = await fetchPlanningProjects();
      setProjects(data);
      setSelectedProjectId((prev) => {
        if (prev) {
          return prev;
        }
        return data.length > 0 ? data[0].id : null;
      });
    } catch (err) {
      console.error(err);
      setError('Planlama projeleri yuklenemedi.');
    }
  }, []);

  const loadPersonnel = useCallback(async () => {
    try {
      const records = await fetchPersonnelList({});
      setPersonnel(records);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadProjectData = useCallback(async (projectId: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const [taskData, linkData] = await Promise.all([
        fetchPlanningTasks(projectId),
        fetchPlanningLinks(projectId),
      ]);
      setTasks(taskData);
      setLinks(linkData);
    } catch (err) {
      console.error(err);
      setError('Proje detaylari yuklenirken sorun olustu.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
    void loadPersonnel();
  }, [loadProjects, loadPersonnel]);

  useEffect(() => {
    if (selectedProjectId) {
      void loadProjectData(selectedProjectId);
    } else {
      setTasks([]);
      setLinks([]);
    }
  }, [selectedProjectId, loadProjectData]);

  const orderedTasks = useMemo(
    () => [...tasks].sort((a, b) => (a.sortOrder - b.sortOrder) || (a.id - b.id)),
    [tasks],
  );

  const taskLookup = useMemo(() => {
    const map = new Map<number, PlanningTask>();
    orderedTasks.forEach((task) => {
      map.set(task.id, task);
    });
    return map;
  }, [orderedTasks]);

  const getIndentLevel = useCallback(
    (task: PlanningTask) => {
      let level = 0;
      let current = task;
      while (current.parentTaskId) {
        const parent = taskLookup.get(current.parentTaskId);
        if (!parent) {
          break;
        }
        level += 1;
        current = parent;
      }
      return level;
    },
    [taskLookup],
  );

  const timeline = useMemo(() => {
    if (!selectedProject) {
      return null;
    }
    const plannedStarts = orderedTasks
      .map((task) => (task.plannedStart ? new Date(task.plannedStart) : null))
      .filter((date): date is Date => !!date);
    const plannedFinishes = orderedTasks
      .map((task) => (task.plannedFinish ? new Date(task.plannedFinish) : null))
      .filter((date): date is Date => !!date);

    const defaultStart = new Date(selectedProject.startDate);
    const startDate = plannedStarts.length > 0
      ? new Date(Math.min(...plannedStarts.map((date) => date.getTime())))
      : defaultStart;
    const lastFinish = plannedFinishes.length > 0
      ? new Date(Math.max(...plannedFinishes.map((date) => date.getTime())))
      : addDays(startDate, 30);
    const totalDays = differenceInDays(startDate, lastFinish) + 1;
    const dayWidth = 24;
    const days = Array.from({ length: totalDays }, (_, index) => {
      const date = addDays(startDate, index);
      return {
        date,
        label: date.getDate(),
        isWeekend: [0, 6].includes(date.getDay()),
      };
    });

    return {
      startDate,
      totalDays,
      dayWidth,
      days,
    };
  }, [orderedTasks, selectedProject]);

const getPredecessorIds = useCallback(
  (taskId: number) => links
    .filter((link) => link.successorTaskId === taskId)
    .map((link) => link.predecessorTaskId),
  [links],
);

useEffect(() => {
  setDependencyDrafts(() => {
    const next: Record<number, string> = {};
    tasks.forEach((task) => {
      next[task.id] = getPredecessorIds(task.id).join(', ');
    });
    return next;
  });
}, [tasks, getPredecessorIds]);

const handleDependencyDraftChange = (taskId: number, value: string) => {
  setDependencyDrafts((prev) => ({
    ...prev,
    [taskId]: value,
  }));
};

const handleDependencyDraftBlur = async (taskId: number) => {
  if (!selectedProjectId) {
    return;
  }

  const rawValue = (dependencyDrafts[taskId] ?? '').trim();
  const allowedIds = new Set(orderedTasks.map((task) => task.id));
  const tokens = rawValue.length === 0 ? [] : rawValue.split(/[,;\s]+/).filter(Boolean);
  const desired: number[] = [];

  for (const token of tokens) {
    const parsed = Number(token);
    if (Number.isNaN(parsed) || !allowedIds.has(parsed) || parsed === taskId) {
      setError('Bagimlilik girisi sadece ayni projedeki gorev ID degerlerini kabul eder.');
      setDependencyDrafts((prev) => ({
        ...prev,
        [taskId]: getPredecessorIds(taskId).join(', '),
      }));
      return;
    }
    if (!desired.includes(parsed)) {
      desired.push(parsed);
    }
  }

  setError(null);

  const existingIds = getPredecessorIds(taskId);
  const toAdd = desired.filter((id) => !existingIds.includes(id));
  const toRemove = links
    .filter((link) => link.successorTaskId === taskId && !desired.includes(link.predecessorTaskId))
    .map((link) => link.id);

  if (toAdd.length === 0 && toRemove.length === 0) {
    return;
  }

  try {
    await Promise.all([
      ...toAdd.map((predecessorId) => createPlanningLink(selectedProjectId, {
        predecessorTaskId: predecessorId,
        successorTaskId: taskId,
        linkType: 'FS',
      })),
      ...toRemove.map((linkId) => deletePlanningLink(linkId)),
    ]);
    const linkData = await fetchPlanningLinks(selectedProjectId);
    setLinks(linkData);
  } catch (err) {
    console.error(err);
    setError('Bagimliliklar guncellenirken bir hata olustu.');
    setDependencyDrafts((prev) => ({
      ...prev,
      [taskId]: getPredecessorIds(taskId).join(', '),
    }));
  }
};

  const assignmentNames = (task: PlanningTask) => {
    if (!task.assignments || task.assignments.length === 0) {
      return 'Atama yok';
    }
    return task.assignments.map((assignment) => assignment.personnelName).join(', ');
  };

  const openProjectModal = () => {
    setProjectForm({
      code: '',
      name: '',
      startDate: new Date().toISOString().slice(0, 10),
      isActive: true,
    });
    setProjectModalOpen(true);
  };

  const submitProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await createPlanningProject({
        code: projectForm.code.trim(),
        name: projectForm.name.trim(),
        startDate: projectForm.startDate,
        isActive: projectForm.isActive,
      });
      await loadProjects();
      setProjectModalOpen(false);
    } catch (err) {
      console.error(err);
      setError('Proje olusturulurken hata olustu.');
    } finally {
      setIsSaving(false);
    }
  };

  const openTaskModal = (task?: PlanningTask) => {
    if (!selectedProjectId) {
      return;
    }
    if (task) {
      setTaskForm({
        taskId: task.id,
        name: task.name,
        durationDays: task.durationDays,
        parentTaskId: task.parentTaskId ?? null,
        wbsCode: task.wbsCode ?? '',
        percentComplete: task.percentComplete,
        isSummary: task.isSummary,
        sortOrder: task.sortOrder,
      });
    } else {
      setTaskForm({
        ...emptyTaskForm,
        sortOrder: orderedTasks.length + 1,
      });
    }
    setTaskModalOpen(true);
  };

  const submitTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedProjectId) {
      return;
    }
    setIsSaving(true);
    try {
      if (taskForm.taskId) {
        await updatePlanningTask(taskForm.taskId, {
          parentTaskId: taskForm.parentTaskId ?? null,
          name: taskForm.name.trim(),
          wbsCode: taskForm.wbsCode.trim() || null,
          durationDays: Number(taskForm.durationDays),
          actualStart: null,
          actualFinish: null,
          percentComplete: Math.min(Math.max(taskForm.percentComplete, 0), 100),
          isSummary: taskForm.isSummary,
          sortOrder: taskForm.sortOrder,
        });
      } else {
        await createPlanningTask(selectedProjectId, {
          parentTaskId: taskForm.parentTaskId ?? null,
          name: taskForm.name.trim(),
          wbsCode: taskForm.wbsCode.trim() || null,
          durationDays: Number(taskForm.durationDays),
          isSummary: taskForm.isSummary,
          sortOrder: taskForm.sortOrder,
        });
      }
      await loadProjectData(selectedProjectId);
      setTaskModalOpen(false);
    } catch (err) {
      console.error(err);
      setError('Gorev kaydedilirken hata olustu.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!selectedProjectId) {
      return;
    }
    const shouldDelete = window.confirm('Bu gorev ve alt gorevleri silinecek. Devam edilsin mi?');
    if (!shouldDelete) {
      return;
    }
    try {
      await deletePlanningTask(taskId);
      await loadProjectData(selectedProjectId);
    } catch (err) {
      console.error(err);
      setError('Gorev silinirken hata olustu.');
    }
  };

  const openAssignmentModal = async (task: PlanningTask) => {
    setAssignmentTaskId(task.id);
    setAssignmentSelection([]);
    try {
      const assignments = await fetchPlanningAssignments(task.id);
      const updatedTasks = tasks.map((current) => {
        if (current.id === task.id) {
          return { ...current, assignments };
        }
        return current;
      });
      setTasks(updatedTasks);
    } catch (err) {
      console.error(err);
    }
  };

  const submitAssignments = async () => {
    if (!selectedProjectId || assignmentTaskId === null || assignmentSelection.length === 0) {
      setAssignmentTaskId(null);
      return;
    }
    try {
      await Promise.all(
        assignmentSelection.map((personnelId) => createPlanningAssignment(assignmentTaskId, {
          personnelId,
        })),
      );
      await loadProjectData(selectedProjectId);
      setAssignmentTaskId(null);
    } catch (err) {
      console.error(err);
      setError('Kaynak atamasi yapilirken hata olustu.');
    }
  };

  const removeAssignment = async (assignmentId: number) => {
    if (!selectedProjectId) {
      return;
    }
    try {
      await deletePlanningAssignment(assignmentId);
      await loadProjectData(selectedProjectId);
    } catch (err) {
      console.error(err);
      setError('Kaynak atamasi kaldirilamadi.');
    }
  };

  const handleRecalculate = async () => {
    if (!selectedProjectId) {
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const scheduledTasks = await recalculatePlanningSchedule(selectedProjectId);
      setTasks(scheduledTasks);
    } catch (err) {
      console.error(err);
      setError('Planlama hesaplanirken hata olustu (muhtemel dongu).');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="planning-page">
      <header className="planning-header">
        <div>
          <h1>Planlama Modulu (MVP)</h1>
          <p>Basit WBS, bagimlilik ve Gantt gorunumuyle projelerinizi hizlica planlayin.</p>
        </div>
        <div className="planning-header-actions">
          <button
            type="button"
            className="planning-secondary"
            onClick={openProjectModal}
          >
            Yeni Proje
          </button>
          <button
            type="button"
            className="planning-primary"
            disabled={!selectedProjectId || isLoading}
            onClick={handleRecalculate}
          >
            Takvimi Yeniden Hesapla
          </button>
        </div>
      </header>

      <section className="planning-controls">
        <label htmlFor="planning-project-select">
          Aktif Proje
          <select
            id="planning-project-select"
            value={selectedProjectId ?? ''}
            onChange={(event) => {
              const value = Number(event.target.value);
              setSelectedProjectId(Number.isNaN(value) ? null : value);
            }}
          >
            <option value="" disabled>Proje secin</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.code} -- {project.name}
              </option>
            ))}
          </select>
        </label>
        {selectedProject && (
          <div className="planning-project-meta">
            <span>Baslangic: {formatDateLabel(selectedProject.startDate)}</span>
            <span>Durum: {selectedProject.isActive ? 'Aktif' : 'Pasif'}</span>
            <button
              type="button"
              className="planning-link-button"
              onClick={() => {
                const confirmed = window.confirm('Projenin aktiflik durumunu degistirmek ister misiniz?');
                if (!confirmed) {
                  return;
                }
                void updatePlanningProject(selectedProject.id, {
                  name: selectedProject.name,
                  startDate: selectedProject.startDate,
                  isActive: !selectedProject.isActive,
                })
                  .then(() => loadProjects())
                  .catch((err) => {
                    console.error(err);
                    setError('Proje guncellenemedi.');
                  });
              }}
            >
              Durumu Degistir
            </button>
          </div>
        )}
      </section>

      {error && (
        <div className="planning-error">
          {error}
        </div>
      )}

      <div className="planning-layout">
        <section className="planning-grid">
          <div className="planning-grid-head">
            <h2>Gorev Listesi</h2>
            <button
              type="button"
              className="planning-primary"
              onClick={() => openTaskModal()}
              disabled={!selectedProjectId}
            >
              + Gorev
            </button>
          </div>
          <div className="planning-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>WBS</th>
                  <th>Gorev</th>
                  <th>Süre (gun)</th>
                  <th>Planlanan Baslangic</th>
                  <th>Planlanan Bitis</th>
                  <th>%</th>
                  <th>Özet</th>
                  <th>Bagimliliklar</th>
                  <th>Kaynaklar</th>
                  <th>Aksiyonlar</th>
                </tr>
              </thead>
              <tbody>
                {orderedTasks.map((task) => (
                  <tr key={task.id}>
                    <td>{task.wbsCode ?? '--'}</td>
                    <td>
                      <div
                        className="planning-task-label"
                        style={{ marginLeft: `${getIndentLevel(task) * 12}px` }}
                      >
                        {task.name}
                      </div>
                    </td>
                    <td>{task.durationDays}</td>
                    <td>{formatDateLabel(task.plannedStart)}</td>
                    <td>{formatDateLabel(task.plannedFinish)}</td>
                    <td>{task.percentComplete}%</td>
                    <td>{task.isSummary ? 'Evet' : 'Hayir'}</td>
                    <td>
                      <input
                        type="text"
                        className="planning-dependency-input"
                        placeholder="ID, ID"
                        value={dependencyDrafts[task.id] ?? ''}
                        onChange={(event) => handleDependencyDraftChange(task.id, event.target.value)}
                        onBlur={() => { void handleDependencyDraftBlur(task.id); }}
                      />
                      <small className="planning-input-hint">
                        Bagli gorev ID&apos;lerini virgulle girin.
                      </small>
                    </td>
                    <td>
                      <div className="planning-assignees">
                        <span>{assignmentNames(task)}</span>
                        <button
                          type="button"
                          className="planning-link-button"
                          onClick={() => openAssignmentModal(task)}
                        >
                          Atama Yap
                        </button>
                      </div>
                      {task.assignments?.length > 0 && (
                        <div className="planning-assignment-tags">
                          {task.assignments.map((assignment) => (
                            <button
                              type="button"
                              key={assignment.id}
                              className="planning-chip"
                              onClick={() => removeAssignment(assignment.id)}
                              title="Atamayi kaldir"
                            >
                              {assignment.personnelName}
                              <span aria-hidden="true">--</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="planning-actions">
                        <button type="button" onClick={() => openTaskModal(task)}>Duzenle</button>
                        <button type="button" onClick={() => handleDeleteTask(task.id)}>Sil</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {orderedTasks.length === 0 && (
                  <tr>
                    <td colSpan={10} className="planning-empty">
                      Bu projede henuz gorev bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="planning-gantt">
          <h2>Gantt Gorunumu</h2>
          {timeline ? (
            <div className="planning-gantt-body">
              <div
                className="planning-gantt-header"
                style={{ width: `${timeline.totalDays * timeline.dayWidth}px` }}
              >
                {timeline.days.map((day) => (
                  <span
                    key={day.date.toISOString()}
                    className={day.isWeekend ? 'weekend' : ''}
                    style={{ width: `${timeline.dayWidth}px` }}
                  >
                    {day.label}
                  </span>
                ))}
              </div>
              <div className="planning-gantt-rows">
                {orderedTasks.map((task) => {
                  const start = task.plannedStart ? new Date(task.plannedStart) : null;
                  const finish = task.plannedFinish ? new Date(task.plannedFinish) : null;
                  if (!start || !finish) {
                    return (
                      <div key={task.id} className="planning-gantt-row">
                        <div className="planning-gantt-bar unscheduled">
                          {task.name}
                        </div>
                      </div>
                    );
                  }
                  const offset = differenceInDays(timeline.startDate, start) * timeline.dayWidth;
                  const duration = (differenceInDays(start, finish) + 1) * timeline.dayWidth;
                  return (
                    <div key={task.id} className="planning-gantt-row">
                      <div
                        className={`planning-gantt-bar${task.isSummary ? ' summary' : ''}`}
                        style={{ left: `${offset}px`, width: `${Math.max(duration, 8)}px` }}
                      >
                        {task.name}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p>Gantt icin once proje secin.</p>
          )}
        </section>
      </div>

      {isLoading && (
        <div className="planning-loader">Yukleniyor...</div>
      )}

      {projectModalOpen && (
        <div className="planning-modal">
          <div className="planning-modal-content">
            <h3>Yeni Planlama Projesi</h3>
            <form onSubmit={submitProject}>
              <label htmlFor="project-code">
                Kod
                <input
                  id="project-code"
                  type="text"
                  value={projectForm.code}
                  onChange={(event) => setProjectForm((prev) => ({
                    ...prev,
                    code: event.target.value,
                  }))}
                  required
                />
              </label>
              <label htmlFor="project-name">
                Ad
                <input
                  id="project-name"
                  type="text"
                  value={projectForm.name}
                  onChange={(event) => setProjectForm((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))}
                  required
                />
              </label>
              <label htmlFor="project-start">
                Baslangic Tarihi
                <input
                  id="project-start"
                  type="date"
                  value={projectForm.startDate}
                  onChange={(event) => setProjectForm((prev) => ({
                    ...prev,
                    startDate: event.target.value,
                  }))}
                  required
                />
              </label>
              <label className="planning-checkbox">
                <input
                  type="checkbox"
                  checked={projectForm.isActive}
                  onChange={(event) => setProjectForm((prev) => ({
                    ...prev,
                    isActive: event.target.checked,
                  }))}
                />
                Aktif
              </label>
              <div className="planning-modal-actions">
                <button type="button" onClick={() => setProjectModalOpen(false)}>
                  Vazgec
                </button>
                <button type="submit" disabled={isSaving}>
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {taskModalOpen && (
        <div className="planning-modal">
          <div className="planning-modal-content">
            <h3>{taskForm.taskId ? 'Gorevi Duzenle' : 'Yeni Gorev'}</h3>
            <form onSubmit={submitTask}>
              <label htmlFor="task-name">
                Gorev Adi
                <input
                  id="task-name"
                  type="text"
                  value={taskForm.name}
                  onChange={(event) => setTaskForm((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))}
                  required
                />
              </label>
              <label htmlFor="task-duration">
                Süre (gun)
                <input
                  id="task-duration"
                  type="number"
                  min={1}
                  value={taskForm.durationDays}
                  onChange={(event) => setTaskForm((prev) => ({
                    ...prev,
                    durationDays: Number(event.target.value),
                  }))}
                />
              </label>
              <label htmlFor="task-wbs">
                WBS Kodu
                <input
                  id="task-wbs"
                  type="text"
                  value={taskForm.wbsCode}
                  onChange={(event) => setTaskForm((prev) => ({
                    ...prev,
                    wbsCode: event.target.value,
                  }))}
                />
              </label>
              <label htmlFor="task-percent">
                Tamamlanma %
                <input
                  id="task-percent"
                  type="number"
                  min={0}
                  max={100}
                  value={taskForm.percentComplete}
                  onChange={(event) => setTaskForm((prev) => ({
                    ...prev,
                    percentComplete: Number(event.target.value),
                  }))}
                />
              </label>
              <label htmlFor="task-parent">
                Parent Gorev
                <select
                  id="task-parent"
                  value={taskForm.parentTaskId ?? ''}
                  onChange={(event) => setTaskForm((prev) => ({
                    ...prev,
                    parentTaskId: event.target.value ? Number(event.target.value) : null,
                  }))}
                >
                  <option value="">(Yok)</option>
                  {orderedTasks
                    .filter((task) => !taskForm.taskId || task.id !== taskForm.taskId)
                    .map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className="planning-checkbox">
                <input
                  type="checkbox"
                  checked={taskForm.isSummary}
                  onChange={(event) => setTaskForm((prev) => ({
                    ...prev,
                    isSummary: event.target.checked,
                  }))}
                />
                Özet Gorev
              </label>
              <label htmlFor="task-sort">
                Siralama
                <input
                  id="task-sort"
                  type="number"
                  value={taskForm.sortOrder}
                  onChange={(event) => setTaskForm((prev) => ({
                    ...prev,
                    sortOrder: Number(event.target.value),
                  }))}
                />
              </label>
              <div className="planning-modal-actions">
                <button type="button" onClick={() => setTaskModalOpen(false)}>
                  Vazgec
                </button>
                <button type="submit" disabled={isSaving}>
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assignmentTaskId !== null && (
        <div className="planning-modal">
          <div className="planning-modal-content">
            <h3>Kaynak Ata</h3>
            {(() => {
              const currentAssignments = tasks.find((task) => task.id === assignmentTaskId)?.assignments ?? [];
              const assignedIds = new Set(currentAssignments.map((assignment) => assignment.personnelId));
              return (
                <div className="planning-list">
                  {personnel.map((person) => {
                    const alreadyAssigned = assignedIds.has(person.personnelId);
                    return (
                      <label key={person.personnelId} className="planning-checkbox">
                        <input
                          type="checkbox"
                          disabled={alreadyAssigned}
                          checked={assignmentSelection.includes(person.personnelId)}
                          onChange={(event) => {
                            setAssignmentSelection((prev) => {
                              if (event.target.checked) {
                                return [...prev, person.personnelId];
                              }
                              return prev.filter((id) => id !== person.personnelId);
                            });
                          }}
                        />
                        {person.fullName}
                        {person.department ? ` (${person.department})` : ''}
                        {alreadyAssigned && (
                          <span className="planning-tag">atanmis</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              );
            })()}
            <div className="planning-modal-actions">
              <button type="button" onClick={() => setAssignmentTaskId(null)}>
                Vazgec
              </button>
              <button type="button" onClick={submitAssignments}>
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanningPage;
