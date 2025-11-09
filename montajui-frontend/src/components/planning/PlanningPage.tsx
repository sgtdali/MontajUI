import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createPlanningAssignment,
  deletePlanningAssignment,
  recalculatePlanningSchedule,
} from '../../api/planning';
import { fetchPersonnelList } from '../../api/personnel';
import type { PersonnelSummary } from '../../types/personnel';
import type { PlanningTask } from '../../types/planning';
import {
  usePlanningLinks,
  usePlanningProjects,
  usePlanningTasks,
} from '../../hooks/usePlanningData';
import PlanningAssignmentModal from './PlanningAssignmentModal';
import PlanningGanttPanel from './PlanningGanttPanel';
import PlanningLayout from './PlanningLayout';
import PlanningProjectModal from './PlanningProjectModal';
import PlanningTaskGrid from './PlanningTaskGrid';
import PlanningTaskModal, { PlanningTaskFormValues } from './PlanningTaskModal';
import PlanningToolbar from './PlanningToolbar';
import './PlanningPage.css';

const PlanningPage: React.FC = () => {
  const {
    projects,
    selectedProjectId,
    selectProject,
    areProjectsLoading,
    projectsError,
    createProject,
  } = usePlanningProjects();

  const {
    tasks,
    areTasksLoading,
    tasksError,
    reloadTasks,
    setTasks,
    createTaskEntry,
    updateTaskEntry,
    deleteTaskEntry,
  } = usePlanningTasks(selectedProjectId);

  const {
    links,
    linksError,
    addLink,
    removeLink,
    reloadLinks,
  } = usePlanningLinks(selectedProjectId);

  const [taskFilter, setTaskFilter] = useState('');
  const [dependencyDrafts, setDependencyDrafts] = useState<Record<number, string>>({});
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalState, setTaskModalState] = useState<{ open: boolean; task: PlanningTask | null }>({ open: false, task: null });
  const [assignmentModalTask, setAssignmentModalTask] = useState<PlanningTask | null>(null);
  const [personnel, setPersonnel] = useState<PersonnelSummary[]>([]);
  const [isProjectSaving, setIsProjectSaving] = useState(false);
  const [isTaskSaving, setIsTaskSaving] = useState(false);
  const [isAssignmentSaving, setIsAssignmentSaving] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [uiMessage, setUiMessage] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  useEffect(() => {
    setUiMessage(null);
  }, [selectedProjectId]);

  useEffect(() => {
    const populate = async () => {
      try {
        const directory = await fetchPersonnelList({});
        setPersonnel(directory);
      } catch (err) {
        console.error('Failed to load personnel directory', err);
      }
    };
    void populate();
  }, []);

  useEffect(() => {
    if (!tasks.length) {
      setDependencyDrafts({});
      return;
    }
    const drafts: Record<number, string> = {};
    tasks.forEach((task) => {
      const predecessors = links
        .filter((link) => link.successorTaskId === task.id)
        .map((link) => link.predecessorTaskId);
      drafts[task.id] = predecessors.join(', ');
    });
    setDependencyDrafts(drafts);
  }, [tasks, links]);

  const orderedTasks = useMemo(
    () => [...tasks].sort((a, b) => (a.sortOrder - b.sortOrder) || (a.id - b.id)),
    [tasks],
  );

  const displayedTasks = useMemo(() => {
    const normalizedFilter = taskFilter.trim().toLowerCase();
    if (!normalizedFilter) {
      return orderedTasks;
    }
    return orderedTasks.filter((task) => (
      task.name.toLowerCase().includes(normalizedFilter)
      || (task.wbsCode ?? '').toLowerCase().includes(normalizedFilter)
    ));
  }, [orderedTasks, taskFilter]);

  const handleCreateProject = async (payload: Parameters<typeof createProject>[0]) => {
    setIsProjectSaving(true);
    try {
      await createProject(payload);
      setProjectModalOpen(false);
      setUiMessage('Yeni proje olusturuldu.');
    } catch (err) {
      console.error('Project creation failed', err);
      setUiMessage('Proje olusturulamadi.');
    } finally {
      setIsProjectSaving(false);
    }
  };

  const handleTaskSubmit = async (values: PlanningTaskFormValues) => {
    setIsTaskSaving(true);
    try {
      if (taskModalState.task) {
        await updateTaskEntry(taskModalState.task.id, {
          parentTaskId: values.parentTaskId,
          name: values.name.trim(),
          wbsCode: values.wbsCode.trim() || null,
          durationDays: values.durationDays,
          actualStart: taskModalState.task.actualStart,
          actualFinish: taskModalState.task.actualFinish,
          percentComplete: values.percentComplete,
          isSummary: values.isSummary,
          sortOrder: values.sortOrder,
        });
      } else {
        await createTaskEntry({
          parentTaskId: values.parentTaskId,
          name: values.name.trim(),
          wbsCode: values.wbsCode.trim() || null,
          durationDays: values.durationDays,
          isSummary: values.isSummary,
          sortOrder: values.sortOrder,
        });
      }
      setTaskModalState({ open: false, task: null });
      setUiMessage('Gorev kaydedildi.');
    } catch (err) {
      console.error('Task save failed', err);
      setUiMessage('Gorev kaydedilemedi.');
    } finally {
      setIsTaskSaving(false);
    }
  };

  const confirmAndDeleteTask = async (task: PlanningTask) => {
    if (!window.confirm('Gorev ve bagli alt gorevleri silinecek. Devam edilsin mi?')) {
      return;
    }
    try {
      await deleteTaskEntry(task.id);
      setUiMessage('Gorev silindi.');
    } catch (err) {
      console.error('Failed to delete task', err);
      setUiMessage('Gorev silinemedi.');
    }
  };

  const handleDependencyDraftChange = (taskId: number, value: string) => {
    setDependencyDrafts((prev) => ({ ...prev, [taskId]: value }));
  };

  const handleDependencyDraftBlur = async (taskId: number) => {
    const rawValue = (dependencyDrafts[taskId] ?? '').trim();
    const allowedIds = new Set(orderedTasks.map((task) => task.id));
    const tokens = rawValue.length === 0
      ? []
      : rawValue.split(/[,;\s]+/).filter(Boolean);
    const desiredIds: number[] = [];
    for (const token of tokens) {
      const parsed = Number(token);
      if (Number.isNaN(parsed) || !allowedIds.has(parsed) || parsed === taskId) {
        setUiMessage('Bagimlilik icin ayni projedeki gorev ID degerlerini kullanin.');
        setDependencyDrafts((prev) => ({
          ...prev,
          [taskId]: links
            .filter((link) => link.successorTaskId === taskId)
            .map((link) => link.predecessorTaskId)
            .join(', '),
        }));
        return;
      }
      if (!desiredIds.includes(parsed)) {
        desiredIds.push(parsed);
      }
    }

    const existingLinks = links.filter((link) => link.successorTaskId === taskId);
    const toAdd = desiredIds.filter(
      (predecessorId) => !existingLinks.some((link) => link.predecessorTaskId === predecessorId),
    );
    const toRemove = existingLinks
      .filter((link) => !desiredIds.includes(link.predecessorTaskId))
      .map((link) => link.id);

    if (!toAdd.length && !toRemove.length) {
      return;
    }

    try {
      await Promise.all([
        ...toAdd.map((predecessorTaskId) => addLink({ predecessorTaskId, successorTaskId: taskId })),
        ...toRemove.map((linkId) => removeLink(linkId)),
      ]);
      await reloadLinks();
      setUiMessage('Bagimliliklar guncellendi.');
    } catch (err) {
      console.error('Failed to update dependencies', err);
      setUiMessage('Bagimlilik guncellemesi basarisiz.');
    }
  };

  const handleAssignmentSave = async (selectedPersonnelIds: number[]) => {
    if (!assignmentModalTask || !selectedProjectId || !selectedPersonnelIds.length) {
      return;
    }
    setIsAssignmentSaving(true);
    try {
      await Promise.all(selectedPersonnelIds.map((personnelId) => createPlanningAssignment(
        assignmentModalTask.id,
        { personnelId },
      )));
      await reloadTasks();
      setAssignmentModalTask(null);
      setUiMessage('Kaynaklar atandi.');
    } catch (err) {
      console.error('Failed to assign personnel', err);
      setUiMessage('Kaynak atamasi yapilamadi.');
    } finally {
      setIsAssignmentSaving(false);
    }
  };

  const handleAssignmentRemoval = async (assignmentId: number) => {
    try {
      await deletePlanningAssignment(assignmentId);
      await reloadTasks();
      setUiMessage('Atama kaldirildi.');
    } catch (err) {
      console.error('Failed to remove assignment', err);
      setUiMessage('Atama kaldirilamadi.');
    }
  };

  const handleIndentTask = async (task: PlanningTask) => {
    const index = orderedTasks.findIndex((item) => item.id === task.id);
    if (index <= 0) {
      return;
    }
    const newParent = orderedTasks[index - 1];
    try {
      await updateTaskEntry(task.id, buildUpdatePayload(task, { parentTaskId: newParent.id }));
      setUiMessage('Gorev iceri alindi.');
    } catch (err) {
      console.error('Indent failed', err);
      setUiMessage('Gorev iceri alinamadi.');
    }
  };

  const handleOutdentTask = async (task: PlanningTask) => {
    if (!task.parentTaskId) {
      return;
    }
    const parentTask = orderedTasks.find((item) => item.id === task.parentTaskId);
    const newParentId = parentTask?.parentTaskId ?? null;
    try {
      await updateTaskEntry(task.id, buildUpdatePayload(task, { parentTaskId: newParentId }));
      setUiMessage('Gorev disari alinmistir.');
    } catch (err) {
      console.error('Outdent failed', err);
      setUiMessage('Gorev disari alinamadi.');
    }
  };

  const handleRecalculate = async () => {
    if (!selectedProjectId) {
      return;
    }
    setIsRecalculating(true);
    try {
      const updated = await recalculatePlanningSchedule(selectedProjectId);
      setTasks(updated);
      setUiMessage('Takvim basariyla guncellendi.');
    } catch (err) {
      console.error('Recalculate failed', err);
      setUiMessage('Takvim hesaplanamadi. Bagimlilik dongusu olabilir.');
    } finally {
      setIsRecalculating(false);
    }
  };

  const aggregatedError = projectsError || tasksError || linksError;

  return (
    <PlanningLayout>
      <PlanningToolbar
        projects={projects}
        selectedProjectId={selectedProjectId}
        onProjectChange={selectProject}
        onOpenProjectModal={() => setProjectModalOpen(true)}
        onRecalculate={handleRecalculate}
        isRecalculating={isRecalculating}
        filterValue={taskFilter}
        onFilterChange={setTaskFilter}
        isProjectLoading={areProjectsLoading}
      />

      {aggregatedError && (
        <div className="planning-error">
          {aggregatedError}
        </div>
      )}

      {uiMessage && (
        <div className="planning-message">
          {uiMessage}
        </div>
      )}

      <div className="planning-board">
        <PlanningTaskGrid
          tasks={displayedTasks}
          isLoading={areTasksLoading}
          dependencyDrafts={dependencyDrafts}
          onDependencyDraftChange={handleDependencyDraftChange}
          onDependencyDraftBlur={handleDependencyDraftBlur}
          onAddTask={() => setTaskModalState({ open: true, task: null })}
          onEditTask={(task) => setTaskModalState({ open: true, task })}
          onDeleteTask={confirmAndDeleteTask}
          onAssignTask={setAssignmentModalTask}
          onRemoveAssignment={handleAssignmentRemoval}
          onIndentTask={handleIndentTask}
          onOutdentTask={handleOutdentTask}
        />
        <PlanningGanttPanel
          tasks={displayedTasks}
          projectStartDate={selectedProject?.startDate}
        />
      </div>

      <PlanningProjectModal
        isOpen={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSubmit={handleCreateProject}
        isSaving={isProjectSaving}
      />

      <PlanningTaskModal
        isOpen={taskModalState.open}
        onClose={() => setTaskModalState({ open: false, task: null })}
        onSubmit={handleTaskSubmit}
        isSaving={isTaskSaving}
        existingTask={taskModalState.task}
        tasks={orderedTasks}
      />

      <PlanningAssignmentModal
        isOpen={Boolean(assignmentModalTask)}
        task={assignmentModalTask}
        personnel={personnel}
        onClose={() => setAssignmentModalTask(null)}
        onSubmit={handleAssignmentSave}
        isSaving={isAssignmentSaving}
      />
    </PlanningLayout>
  );
};

const buildUpdatePayload = (
  task: PlanningTask,
  overrides: Partial<PlanningTask>,
) => ({
  parentTaskId: overrides.parentTaskId ?? task.parentTaskId,
  name: overrides.name ?? task.name,
  wbsCode: overrides.wbsCode ?? task.wbsCode ?? null,
  durationDays: overrides.durationDays ?? task.durationDays,
  actualStart: overrides.actualStart ?? task.actualStart ?? null,
  actualFinish: overrides.actualFinish ?? task.actualFinish ?? null,
  percentComplete: overrides.percentComplete ?? task.percentComplete,
  isSummary: overrides.isSummary ?? task.isSummary,
  sortOrder: overrides.sortOrder ?? task.sortOrder,
});

export default PlanningPage;
