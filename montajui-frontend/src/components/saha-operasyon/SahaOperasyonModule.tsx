
import React, { useState } from 'react';
import { Layout } from './SahaOperasyonLayout';
import { MachineView } from './MachineView';
import { ProjectsList } from './ProjectsList';
import { ProjectDetail } from './ProjectDetail';
import { TaskProjectsList } from './TaskProjectsList';
import { TaskCardsByProject } from './TaskCardsByProject';
import { TaskCardView } from './TaskCardView';
import DashboardPage from '../../pages/Dashboard';
import { LibraryView } from './MachineLibrary/LibraryView';
import { MOCK_MACHINES, MOCK_TASK_CARDS, MOCK_TEMPLATES, MOCK_PROJECTS } from './constants';
import { MachinePackage, MachineTemplate, InstallationStatus, OperationalStatus, ProgressMode, BlockingReason, StepStatus, Project } from './types';

const SahaOperasyonModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'installations' | 'tasks' | 'dashboard' | 'settings' | 'library'>('installations');
  const [machines, setMachines] = useState<MachinePackage[]>(MOCK_MACHINES);
  const [projects] = useState<Project[]>(MOCK_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [selectedTaskProjectId, setSelectedTaskProjectId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isSelectingFromLibrary, setIsSelectingFromLibrary] = useState(false);

  const currentMachine = machines.find(m => m.id === selectedMachineId);
  const currentProject = projects.find(p => p.id === selectedProjectId);
  const currentTaskProject = projects.find(p => p.id === selectedTaskProjectId);
  const currentTask = MOCK_TASK_CARDS.find(t => t.id === selectedTaskId);

  const handleTabChange = (tab: 'installations' | 'tasks' | 'dashboard' | 'settings' | 'library') => {
    setActiveTab(tab);
    setSelectedProjectId(null);
    setSelectedMachineId(null);
    setSelectedTaskProjectId(null);
    setSelectedTaskId(null);
    setIsSelectingFromLibrary(false);
  };

  const handleOpenTask = (taskId: string) => {
    setActiveTab('tasks');
    setSelectedTaskId(taskId);
    const taskProjectId = MOCK_TASK_CARDS.find(t => t.id === taskId)?.projectId || null;
    setSelectedTaskProjectId(taskProjectId);
    setSelectedMachineId(null);
  };

  const handleOpenLibrary = () => {
    if (!selectedProjectId) return;
    setIsSelectingFromLibrary(true);
  };

  const addDays = (date: Date, days: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  };

  const createMachineFromTemplate = (template: MachineTemplate, index: number, project: Project): MachinePackage => {
    const base = MOCK_MACHINES[0];
    const now = new Date();
    const startDate = project.targetStart || now.toISOString().split('T')[0];
    const finishDate = project.targetEnd || addDays(now, template.defaultInstallationDuration).toISOString().split('T')[0];
    const machineCode = `LIB-${String(index).padStart(3, '0')}`;
    const machineId = `LIB-${Date.now()}`;

    return {
      ...base,
      id: machineId,
      projectId: project.id,
      templateId: template.id,
      templateVersion: template.version,
      master: {
        ...base.master,
        projectCode: project.code,
        machineCode,
        machineName: template.model,
        cellArea: 'Yeni Kurulumlar',
        layoutCode: `LAY-${machineCode}`,
        crateNumber: `CR-${machineCode}`,
        shipmentDate: startDate,
        siteArrivalDate: startDate,
        targetStartDate: startDate,
        targetFinishDate: finishDate,
        actualStartDate: undefined,
        actualFinishDate: undefined,
        responsibleEngineer: base.master.responsibleEngineer,
        operationalStatus: OperationalStatus.NotStarted,
        progressMode: ProgressMode.AUTO,
        progressPercent: 0,
        plannedEffortDays: template.defaultInstallationDuration,
        actualEffortDays: 0,
        lastStatusChangeDate: new Date().toISOString(),
        workBlocks: [],
        status: InstallationStatus.NotStarted,
        blockingReason: BlockingReason.None,
        remarks: 'Makine kutuphanesinden eklendi.',
        vendorRequired: true,
        vendorName: template.vendorName,
        vendorSupportRequired: false,
        vendorScopes: [],
        crates: [],
        baselineMetrics: template.performanceMetrics
      },
      layouts: base.layouts.map(layout => ({ ...layout })),
      activities: [],
      utilities: template.utilities.map(util => ({ ...util })),
      consumables: template.consumables.map(consumable => ({ ...consumable })),
      otherMacSpecs: { ...template.otherMacSpecs },
      timeLog: [],
      flowPhases: [
        {
          id: `PH-${machineId}`,
          name: 'Installation Flow',
          steps: template.defaultFlowItems.map((item, stepIndex) => ({
            id: `STEP-${machineId}-${stepIndex + 1}`,
            name: item.name || `Adim ${stepIndex + 1}`,
            category: item.category || 'Kurulum',
            status: StepStatus.Todo,
            assignee: '',
            startDate,
            dueDate: finishDate,
            notes: '',
          }))
        }
      ],
      blockerLog: [],
      nextWeekFocus: 'Yeni kurulum planlaniyor.'
    };
  };

  const handleAddFromLibrary = (templateId: string) => {
    const template = MOCK_TEMPLATES.find(t => t.id === templateId);
    const project = projects.find(p => p.id === selectedProjectId);
    if (!template || !project) {
      return;
    }

    setMachines(prev => {
      const nextIndex = prev.length + 1;
      const newMachine = createMachineFromTemplate(template, nextIndex, project);
      return [...prev, newMachine];
    });
    setIsSelectingFromLibrary(false);
  };

  return (
    <Layout activeTab={activeTab} onTabChange={handleTabChange}>
      {activeTab === 'installations' ? (
        isSelectingFromLibrary ? (
          <LibraryView
            selectionMode
            onSelectTemplate={handleAddFromLibrary}
            onExitSelection={() => setIsSelectingFromLibrary(false)}
          />
        ) : selectedMachineId && currentMachine ? (
          <MachineView 
            data={currentMachine} 
            onBack={() => setSelectedMachineId(null)} 
            onOpenTask={handleOpenTask}
          />
        ) : selectedProjectId && currentProject ? (
          <ProjectDetail
            project={currentProject}
            machines={machines.filter(m => m.projectId === currentProject.id)}
            onSelectMachine={(id) => setSelectedMachineId(id)}
            onOpenLibrary={handleOpenLibrary}
            onBack={() => setSelectedProjectId(null)}
          />
        ) : (
          <ProjectsList
            projects={projects}
            machines={machines}
            onSelectProject={(id) => setSelectedProjectId(id)}
          />
        )
      ) : activeTab === 'tasks' ? (
        selectedTaskId && currentTask ? (
          <TaskCardView 
            task={currentTask} 
            projectMachines={machines.filter(m => m.projectId === currentTask.projectId)}
            onBack={() => setSelectedTaskId(null)} 
          />
        ) : selectedTaskProjectId && currentTaskProject ? (
          <TaskCardsByProject
            project={currentTaskProject}
            tasks={MOCK_TASK_CARDS.filter(t => t.projectId === currentTaskProject.id)}
            onBack={() => setSelectedTaskProjectId(null)}
            onSelectTask={(id) => setSelectedTaskId(id)}
            onCreateTask={() => {}}
          />
        ) : (
          <TaskProjectsList
            projects={projects}
            tasks={MOCK_TASK_CARDS}
            onSelectProject={(id) => setSelectedTaskProjectId(id)}
          />
        )
      ) : activeTab === 'library' ? (
        <LibraryView />
      ) : activeTab === 'dashboard' ? (
        <DashboardPage />
      ) : (
        <div className="flex h-full flex-col items-center justify-center text-slate-500">
          <h2 className="text-xl font-bold uppercase tracking-widest">{activeTab} Bolumu</h2>
          <p className="mt-2 text-sm italic">Bu alan sonraki surumde aktif olacak.</p>
        </div>
      )}
    </Layout>
  );
};

export default SahaOperasyonModule;

