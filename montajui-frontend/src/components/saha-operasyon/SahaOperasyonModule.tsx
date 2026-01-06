
import React, { useState } from 'react';
import { Layout } from './SahaOperasyonLayout';
import { MachineView } from './MachineView';
import { ProjectOverview } from './ProjectOverview';
import { TaskCardList } from './TaskCardList';
import { TaskCardView } from './TaskCardView';
import { LibraryView } from './MachineLibrary/LibraryView';
import { MOCK_MACHINES, MOCK_TASK_CARDS } from './constants';

const SahaOperasyonModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'installations' | 'tasks' | 'dashboard' | 'settings' | 'library'>('installations');
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const currentMachine = MOCK_MACHINES.find(m => m.id === selectedMachineId);
  const currentTask = MOCK_TASK_CARDS.find(t => t.id === selectedTaskId);

  const handleTabChange = (tab: 'installations' | 'tasks' | 'dashboard' | 'settings' | 'library') => {
    setActiveTab(tab);
    setSelectedMachineId(null);
    setSelectedTaskId(null);
  };

  const handleOpenTask = (taskId: string) => {
    setActiveTab('tasks');
    setSelectedTaskId(taskId);
    setSelectedMachineId(null);
  };

  return (
    <Layout activeTab={activeTab} onTabChange={handleTabChange}>
      {activeTab === 'installations' ? (
        selectedMachineId && currentMachine ? (
          <MachineView 
            data={currentMachine} 
            onBack={() => setSelectedMachineId(null)} 
            onOpenTask={handleOpenTask}
          />
        ) : (
          <ProjectOverview 
            machines={MOCK_MACHINES} 
            onSelectMachine={(id) => setSelectedMachineId(id)} 
          />
        )
      ) : activeTab === 'tasks' ? (
        selectedTaskId && currentTask ? (
          <TaskCardView 
            task={currentTask} 
            projectMachines={MOCK_MACHINES}
            onBack={() => setSelectedTaskId(null)} 
          />
        ) : (
          <TaskCardList 
            tasks={MOCK_TASK_CARDS} 
            onSelectTask={(id) => setSelectedTaskId(id)} 
          />
        )
      ) : activeTab === 'library' ? (
        <LibraryView />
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

