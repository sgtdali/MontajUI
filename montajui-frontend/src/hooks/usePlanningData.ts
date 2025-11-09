import {
  useCallback,
  useEffect,
  useState,
} from 'react';
import {
  createPlanningLink,
  createPlanningProject,
  createPlanningTask,
  deletePlanningLink,
  deletePlanningTask,
  fetchPlanningLinks,
  fetchPlanningProjects,
  fetchPlanningTasks,
  updatePlanningProject,
  updatePlanningTask,
} from '../api/planning';
import type {
  CreatePlanningProjectRequest,
  CreatePlanningTaskRequest,
  PlanningProject,
  PlanningTask,
  PlanningTaskLink,
  UpdatePlanningProjectRequest,
  UpdatePlanningTaskRequest,
} from '../types/planning';

export const usePlanningProjects = () => {
  const [projects, setProjects] = useState<PlanningProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async (preferredProjectId?: number | null) => {
    setIsLoading(true);
    try {
      const data = await fetchPlanningProjects();
      setProjects(data);
      setError(null);
      setSelectedProjectId((prev) => {
        if (typeof preferredProjectId !== 'undefined') {
          return preferredProjectId;
        }
        if (prev && data.some((project) => project.id === prev)) {
          return prev;
        }
        return data[0]?.id ?? null;
      });
    } catch (err) {
      console.error('Failed to load planning projects', err);
      setError('Projeler yuklenemedi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const selectProject = useCallback((projectId: number | null) => {
    setSelectedProjectId(projectId);
  }, []);

  const createProject = useCallback(
    async (payload: CreatePlanningProjectRequest) => {
      const project = await createPlanningProject(payload);
      await loadProjects(project.id);
      return project;
    },
    [loadProjects],
  );

  const editProject = useCallback(
    async (projectId: number, payload: UpdatePlanningProjectRequest) => {
      await updatePlanningProject(projectId, payload);
      await loadProjects(projectId);
    },
    [loadProjects],
  );

  return {
    projects,
    selectedProjectId,
    selectProject,
    areProjectsLoading: isLoading,
    projectsError: error,
    reloadProjects: loadProjects,
    createProject,
    editProject,
  };
};

export const usePlanningTasks = (projectId: number | null) => {
  const [tasks, setTasks] = useState<PlanningTask[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    if (!projectId) {
      setTasks([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    try {
      const data = await fetchPlanningTasks(projectId);
      setTasks(data);
      setError(null);
    } catch (err) {
      console.error('Failed to load planning tasks', err);
      setError('Gorevler yuklenemedi.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const createTaskEntry = useCallback(
    async (payload: CreatePlanningTaskRequest) => {
      if (!projectId) {
        return;
      }
      await createPlanningTask(projectId, payload);
      await loadTasks();
    },
    [projectId, loadTasks],
  );

  const updateTaskEntry = useCallback(
    async (taskId: number, payload: UpdatePlanningTaskRequest) => {
      await updatePlanningTask(taskId, payload);
      await loadTasks();
    },
    [loadTasks],
  );

  const deleteTaskEntry = useCallback(
    async (taskId: number) => {
      await deletePlanningTask(taskId);
      await loadTasks();
    },
    [loadTasks],
  );

  return {
    tasks,
    areTasksLoading: isLoading,
    tasksError: error,
    reloadTasks: loadTasks,
    setTasks,
    createTaskEntry,
    updateTaskEntry,
    deleteTaskEntry,
  };
};

export const usePlanningLinks = (projectId: number | null) => {
  const [links, setLinks] = useState<PlanningTaskLink[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    if (!projectId) {
      setLinks([]);
      setError(null);
      return;
    }
    setIsLoading(true);
    try {
      const data = await fetchPlanningLinks(projectId);
      setLinks(data);
      setError(null);
    } catch (err) {
      console.error('Failed to load planning links', err);
      setError('Bagimliliklar getirilemedi.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  const addLink = useCallback(
    async (payload: { predecessorTaskId: number; successorTaskId: number }) => {
      if (!projectId) {
        return;
      }
      await createPlanningLink(projectId, {
        ...payload,
        linkType: 'FS',
      });
      await loadLinks();
    },
    [projectId, loadLinks],
  );

  const removeLink = useCallback(
    async (linkId: number) => {
      await deletePlanningLink(linkId);
      await loadLinks();
    },
    [loadLinks],
  );

  return {
    links,
    areLinksLoading: isLoading,
    linksError: error,
    reloadLinks: loadLinks,
    addLink,
    removeLink,
  };
};
