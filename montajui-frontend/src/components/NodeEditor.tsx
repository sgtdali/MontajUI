import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ReactFlow, Controls, Background, ConnectionMode, ReactFlowProvider } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import Modal from './Modal';
import ModelViewer from './ModelViewer';
import CustomNode from './CustomNode';
import GrupNode from './GrupNode';
import useFlowState from '../hooks/useFlowState';
import useNodeInspector from '../hooks/useNodeInspector';
import { useFlowInteractions } from '../hooks/useFlowInteractions';
import { useEditorActions } from '../hooks/useEditorActions';
import NodeEditorHeader from './NodeEditorHeader';
import Sidebar from './Sidebar';
import InspectorPanel from './InspectorPanel';

function NodeEditorContent() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();

  const {
    nodes,
    setNodes,
    onNodesChange,
    edges,
    setEdges,
    onEdgesChange,
    reactFlowInstance,
    setReactFlowInstance,
    saveFlowToLocalStorage,
  } = useFlowState(projectId!);

  const {
    selectedNode,
    setSelectedNode,
    predecessors,
    successors,
    updateNodeLabel,
    updateNodeDepartment,
    updateNodeCompletion,
    updateNodeDuration,
  } = useNodeInspector({ nodes, edges, setNodes });

  const nodeTypes = useMemo(
    () => ({ custom: CustomNode, input: CustomNode, output: CustomNode, default: CustomNode, grup: GrupNode }),
    []
  );

  // Highlight children when a group node is selected
  useEffect(() => {
    if (selectedNode && (selectedNode as any).type === 'grup') {
      const selectedGroupId = (selectedNode as any).id;
      setNodes((nds: any) =>
        (nds as any).map((n: any) => {
          if ((n as any).parentId === selectedGroupId) {
            return { ...n, className: 'parent-selected' };
          }
          return { ...n, className: '' };
        })
      );
    } else {
      setNodes((nds: any) =>
        (nds as any).map((n: any) => ((n as any).className === 'parent-selected' ? { ...n, className: '' } : n))
      );
    }
  }, [selectedNode, setNodes]);

  const {
    isViewerOpen,
    setIsViewerOpen,
    viewerNode,
    setViewerNode,
    onDragStart,
    onDragOver,
    onDrop,
    onConnect,
    onNodeClick,
    onPaneClick,
    onNodeDoubleClick,
    onNodeDrag,
    onNodeDragStop,
    onNodesDelete,
    onEdgesDelete,
  } = useFlowInteractions({
    nodes,
    setNodes,
    edges,
    setEdges,
    reactFlowInstance,
    setSelectedNode,
    saveFlowToLocalStorage,
    nodeTypes,
  });

  // Helper: Convert day count to MS Project PT duration (8h per day)
  const convertDaysToDuration = (days: number | undefined | null): string => {
    const validDays = typeof days === 'number' && days > 0 ? days : 1;
    const hours = validDays * 8;
    return `PT${hours}H0M0S`;
  };

  const [projectName, setProjectName] = useState('Yükleniyor...');
  useEffect(() => {
    const projectListKey = 'montajui-projects';
    const savedProjects = localStorage.getItem(projectListKey);
    if (savedProjects) {
      const projects = JSON.parse(savedProjects);
      const currentProject = projects.find((p: any) => p.ProjeID == projectId);
      if (currentProject) {
        setProjectName(currentProject.ProjeAdi);
      } else {
        setProjectName('Bilinmeyen Proje');
      }
    }
  }, [projectId]);

  const [csvData, setCsvData] = useState<any[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<any[]>([]);
  const csvLinkRef = useRef<any>(null);
  const reactFlowWrapper = useRef<HTMLDivElement | null>(null);
  const ebomInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);

  const { handleImportFromMSProject, handleUploadEBOM, handleUpload3DModel } = useEditorActions({
    reactFlowInstance,
    projectId: projectId!,
  });

  // Task 1: Dynamic XML Project Header
  const handleExportToMSProject = () => {
    const projName = projectName || 'MontajUI Projesi';

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const projectDateTime = `${year}-${month}-${day}T08:00:00`;

    // Master Resource (Department) List
    const resources = [
      'Mekanik',
      'Elektrik',
      'Akışkan',
      // Add more default resources here if needed
    ];

    const xmlHeader = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Project xmlns="http://schemas.microsoft.com/project">
	<SaveVersion>14</SaveVersion>
	<Name>${projName}.xml</Name>
	<Title>${projName}</Title>
	<CreationDate>${projectDateTime}</CreationDate>
	<ScheduleFromStart>1</ScheduleFromStart>
	<StartDate>${projectDateTime}</StartDate>
	<FinishDate>${projectDateTime}</FinishDate>
	<CriticalSlackLimit>0</CriticalSlackLimit>
	<CalendarUID>1</CalendarUID>
	<DefaultStartTime>08:00:00</DefaultStartTime>
	<DefaultFinishTime>17:00:00</DefaultFinishTime>
	<MinutesPerDay>480</MinutesPerDay>
	<MinutesPerWeek>2400</MinutesPerWeek>
	<DaysPerMonth>20</DaysPerMonth>
	<DefaultTaskType>0</DefaultTaskType>
	<DefaultFixedCostAccrual>3</DefaultFixedCostAccrual>
	<DefaultStandardRate>0</DefaultStandardRate>
	<DefaultOvertimeRate>0</DefaultOvertimeRate>
	<DurationFormat>7</DurationFormat>
	<WorkFormat>2</WorkFormat>
	<HonorConstraints>0</HonorConstraints>
	<InsertedProjectsLikeSummary>1</InsertedProjectsLikeSummary>
	<MultipleCriticalPaths>0</MultipleCriticalPaths>
	<NewTasksEffortDriven>0</NewTasksEffortDriven>
	<NewTasksEstimated>1</NewTasksEstimated>
	<SplitsInProgressTasks>1</SplitsInProgressTasks>
	<SpreadActualCost>0</SpreadActualCost>
	<SpreadPercentComplete>0</SpreadPercentComplete>
	<TaskUpdatesResource>1</TaskUpdatesResource>
	<FiscalYearStart>0</FiscalYearStart>
	<WeekStartDay>1</WeekStartDay>
	<MoveCompletedEndsBack>0</MoveCompletedEndsBack>
	<MoveRemainingStartsBack>0</MoveRemainingStartsBack>
	<MoveRemainingStartsForward>0</MoveRemainingStartsForward>
	<MoveCompletedEndsForward>0</MoveCompletedEndsForward>
	<BaselineForEarnedValue>0</BaselineForEarnedValue>
	<AutoAddNewResourcesAndTasks>1</AutoAddNewResourcesAndTasks>
	<CurrentDate>${projectDateTime}</CurrentDate>
	<MicrosoftProjectServerURL>1</MicrosoftProjectServerURL>
	<Autolink>0</Autolink>
	<NewTaskStartDate>0</NewTaskStartDate>
	<NewTasksAreManual>1</NewTasksAreManual>
	<DefaultTaskEVMethod>0</DefaultTaskEVMethod>
	<ProjectExternallyEdited>0</ProjectExternallyEdited>
	<ExtendedCreationDate>1984-01-01T00:00:00</ExtendedCreationDate>
	<ActualsInSync>0</ActualsInSync>
	<RemoveFileProperties>0</RemoveFileProperties>
	<AdminProject>0</AdminProject>
	<UpdateManuallyScheduledTasksWhenEditingLinks>1</UpdateManuallyScheduledTasksWhenEditingLinks>
	<KeepTaskOnNearestWorkingTimeWhenMadeAutoScheduled>0</KeepTaskOnNearestWorkingTimeWhenMadeAutoScheduled>
	<OutlineCodes/>
	<WBSMasks/>
	<ExtendedAttributes/>
`;

    let xmlString = xmlHeader; // Start with the header

    // Generate Dynamic Resource Calendars (UID 3+)
    let resourceCalendarsXml = "";
    const baseCalendarUID = 3; // Start from 3 as requested

    resources.forEach((resourceName, index) => {
      const resourceCalendarUID = baseCalendarUID + index;
      resourceCalendarsXml += `
\t\t<Calendar>
\t\t\t<UID>${resourceCalendarUID}</UID>
\t\t\t<Name>${resourceName}</Name>
\t\t\t<IsBaseCalendar>0</IsBaseCalendar>
\t\t\t<IsBaselineCalendar>0</IsBaselineCalendar>
\t\t\t<BaseCalendarUID>1</BaseCalendarUID>
\t\t</Calendar>
      `;
    });

    // Append Calendars section
    xmlString += `
\t<Calendars>
${resourceCalendarsXml}
\t</Calendars>
    `;

    // --- MAPPINGS ---
    // Map resource names to UIDs and calendar UIDs
    const resourceDataMap = new Map<string, { resourceUID: number; calendarUID: number }>();
    const baseResourceUID = 1; // Standard practice

    resources.forEach((name, index) => {
      resourceDataMap.set(name, {
        resourceUID: baseResourceUID + index,
        calendarUID: baseCalendarUID + index,
      });
    });

    // Build Resources section
    let resourcesXml = `\n\t<Resources>\n`;
    resources.forEach((resourceName) => {
      const resourceInfo = resourceDataMap.get(resourceName);
      if (!resourceInfo) return;
      const resourceUID = resourceInfo.resourceUID;
      const resourceID = resourceUID; // match UID
      const calendarUID = resourceInfo.calendarUID;
      const initials = resourceName.substring(0, 1).toLowerCase();

      resourcesXml += `
\t\t<Resource>
\t\t\t<UID>${resourceUID}</UID>
\t\t\t<ID>${resourceID}</ID>
\t\t\t<Name>${resourceName}</Name>
\t\t\t<Type>1</Type>
\t\t\t<IsNull>0</IsNull>
\t\t\t<Initials>${initials}</Initials>
\t\t\t<WorkGroup>0</WorkGroup>
\t\t\t<MaxUnits>1.00</MaxUnits>
\t\t\t<PeakUnits>1.00</PeakUnits>
\t\t\t<OverAllocated>0</OverAllocated>
\t\t\t<CanLevel>1</CanLevel>
\t\t\t<AccrueAt>3</AccrueAt>
\t\t\t<OvertimeWork>PT0H0M0S</OvertimeWork>
\t\t\t<ActualWork>PT0H0M0S</ActualWork>
\t\t\t<ActualOvertimeWork>PT0H0M0S</ActualOvertimeWork>
\t\t\t<RemainingOvertimeWork>PT0H0M0S</RemainingOvertimeWork>
\t\t\t<PercentWorkComplete>0</PercentWorkComplete>
\t\t\t<StandardRate>0</StandardRate>
\t\t\t<StandardRateFormat>4</StandardRateFormat>
\t\t\t<Cost>0</Cost>
\t\t\t<OvertimeRate>0</OvertimeRate>
\t\t\t<OvertimeRateFormat>4</OvertimeRateFormat>
\t\t\t<OvertimeCost>0</OvertimeCost>
\t\t\t<CostPerUse>0</CostPerUse>
\t\t\t<ActualCost>0</ActualCost>
\t\t\t<ActualOvertimeCost>0</ActualOvertimeCost>
\t\t\t<RemainingCost>0</RemainingCost>
\t\t\t<RemainingOvertimeCost>0</RemainingOvertimeCost>
\t\t\t<WorkVariance>0.00</WorkVariance>
\t\t\t<CostVariance>0</CostVariance>
\t\t\t<SV>0.00</SV>
\t\t\t<CV>0.00</CV>
\t\t\t<ACWP>0.00</ACWP>
\t\t\t<CalendarUID>${calendarUID}</CalendarUID>
\t\t\t<BCWS>0.00</BCWS>
\t\t\t<BCWP>0.00</BCWP>
\t\t\t<IsGeneric>0</IsGeneric>
\t\t\t<IsInactive>0</IsInactive>
\t\t\t<IsEnterprise>0</IsEnterprise>
\t\t\t<BookingType>0</BookingType>
\t\t\t<CreationDate>${projectDateTime}</CreationDate>
\t\t\t<IsCostResource>0</IsCostResource>
\t\t\t<IsBudget>0</IsBudget>
\t\t</Resource>
      `;
    });
    resourcesXml += `\t</Resources>\n`;

    // Append Resources section before Tasks
    xmlString += resourcesXml;

    // ===== Tasks generation =====
    // Map string node IDs to unique integer UIDs starting from 101
    const nodeUidMap = new Map<string, number>();
    const baseTaskUID = 101;
    nodes.forEach((node, index) => {
      nodeUidMap.set((node as any).id, baseTaskUID + index);
    });

    let tasksXml = "<Tasks>\n";

    nodes.forEach((node: any, index: number) => {
      const taskUID = nodeUidMap.get(node.id) ?? baseTaskUID + index;
      const taskID = index + 1;
      const taskName = (node?.data?.label as string) || 'İsimsiz Görev';
      const durationString = convertDaysToDuration(node?.data?.duration);

      // Predecessors: edges targeting this node
      let predecessorsXml = '';
      const incomingEdges = edges.filter((edge: any) => edge.target === node.id);
      incomingEdges.forEach((edge: any) => {
        const predecessorNodeUID = nodeUidMap.get(edge.source);
        if (predecessorNodeUID) {
          predecessorsXml += `
\t\t\t<PredecessorLink>
\t\t\t\t<PredecessorUID>${predecessorNodeUID}</PredecessorUID>
\t\t\t\t<Type>1</Type>
\t\t\t\t<CrossProject>0</CrossProject>
\t\t\t\t<LinkLag>0</LinkLag>
\t\t\t\t<LagFormat>7</LagFormat>
\t\t\t</PredecessorLink>`;
        }
      });

      tasksXml += `
\t\t<Task>
\t\t\t<UID>${taskUID}</UID>
\t\t\t<ID>${taskID}</ID>
\t\t\t<Name>${taskName}</Name>
\t\t\t<Active>1</Active>
\t\t\t<Manual>0</Manual>
\t\t\t<Type>0</Type>
\t\t\t<IsNull>0</IsNull>
\t\t\t<CreateDate>${projectDateTime}</CreateDate>
\t\t\t<OutlineNumber>${taskID}</OutlineNumber>
\t\t\t<OutlineLevel>1</OutlineLevel>
\t\t\t<Priority>500</Priority>
\t\t\t<Start>${projectDateTime}</Start>
\t\t\t<Finish>${projectDateTime}</Finish>
\t\t\t<Duration>${durationString}</Duration>
\t\t\t<DurationFormat>7</DurationFormat>
\t\t\t<Work>${durationString}</Work>
\t\t\t<ResumeValid>0</ResumeValid>
\t\t\t<EffortDriven>0</EffortDriven>
\t\t\t<Recurring>0</Recurring>
\t\t\t<OverAllocated>0</OverAllocated>
\t\t\t<Estimated>0</Estimated>
\t\t\t<Milestone>0</Milestone>
\t\t\t<Summary>0</Summary>
\t\t\t<DisplayAsSummary>0</DisplayAsSummary>
\t\t\t<Critical>1</Critical>
\t\t\t<IsSubproject>0</IsSubproject>
\t\t\t<IsSubprojectReadOnly>0</IsSubprojectReadOnly>
\t\t\t<ExternalTask>0</ExternalTask>
\t\t\t<FreeSlack>0</FreeSlack>
\t\t\t<TotalSlack>0</TotalSlack>
\t\t\t<StartSlack>0</StartSlack>
\t\t\t<FinishSlack>0</FinishSlack>
\t\t\t<FixedCost>0</FixedCost>
\t\t\t<FixedCostAccrual>3</FixedCostAccrual>
\t\t\t<PercentComplete>0</PercentComplete>
\t\t\t<PercentWorkComplete>0</PercentWorkComplete>
\t\t\t<ActualDuration>PT0H0M0S</ActualDuration>
\t\t\t<ActualCost>0</ActualCost>
\t\t\t<ActualOvertimeCost>0</ActualOvertimeCost>
\t\t\t<ActualWork>PT0H0M0S</ActualWork>
\t\t\t<ActualOvertimeWork>PT0H0M0S</ActualOvertimeWork>
\t\t\t<RegularWork>${durationString}</RegularWork>
\t\t\t<RemainingDuration>${durationString}</RemainingDuration>
\t\t\t<RemainingCost>0</RemainingCost>
\t\t\t<RemainingWork>${durationString}</RemainingWork>
\t\t\t<RemainingOvertimeCost>0</RemainingOvertimeCost>
\t\t\t<RemainingOvertimeWork>PT0H0M0S</RemainingOvertimeWork>
\t\t\t<ACWP>0.00</ACWP>
\t\t\t<CV>0.00</CV>
\t\t\t<ConstraintType>0</ConstraintType>
\t\t\t<CalendarUID>-1</CalendarUID>
\t\t\t<LevelAssignments>1</LevelAssignments>
\t\t\t<LevelingCanSplit>1</LevelingCanSplit>
\t\t\t<LevelingDelay>0</LevelingDelay>
\t\t\t<LevelingDelayFormat>8</LevelingDelayFormat>
\t\t\t<IgnoreResourceCalendar>0</IgnoreResourceCalendar>
\t\t\t<HideBar>0</HideBar>
\t\t\t<Rollup>0</Rollup>
\t\t\t<BCWS>0.00</BCWS>
\t\t\t<BCWP>0.00</BCWP>
\t\t\t<PhysicalPercentComplete>0</PhysicalPercentComplete>
\t\t\t<EarnedValueMethod>0</EarnedValueMethod>
${predecessorsXml}
\t\t\t<IsPublished>1</IsPublished>
\t\t\t<CommitmentType>0</CommitmentType>
\t\t</Task>`;
    });

    tasksXml += "\t</Tasks>\n";

    // Append tasks to the main XML
    xmlString += tasksXml;

    // ===== Assignments generation =====
    let assignmentsXml = `\n\t<Assignments>\n`;
    let assignmentUIDCounter = 5001;

    nodes.forEach((node: any) => {
      const department = node?.data?.department as string | undefined;
      const resourceInfo = department ? resourceDataMap.get(department) : undefined;
      if (!resourceInfo) return;

      const taskUID = nodeUidMap.get(node.id);
      if (!taskUID) return;

      const resourceUID = resourceInfo.resourceUID;
      const durationString = convertDaysToDuration(node?.data?.duration);
      const currentAssignmentUID = assignmentUIDCounter++;

      assignmentsXml += `
\t\t<Assignment>
\t\t\t<UID>${currentAssignmentUID}</UID>
\t\t\t<TaskUID>${taskUID}</TaskUID>
\t\t\t<ResourceUID>${resourceUID}</ResourceUID>
\t\t\t<PercentWorkComplete>0</PercentWorkComplete>
\t\t\t<ActualCost>0</ActualCost>
\t\t\t<ActualOvertimeCost>0</ActualOvertimeCost>
\t\t\t<ActualOvertimeWork>PT0H0M0S</ActualOvertimeWork>
\t\t\t<ActualWork>PT0H0M0S</ActualWork>
\t\t\t<ACWP>0.00</ACWP>
\t\t\t<Confirmed>0</Confirmed>
\t\t\t<Cost>0</Cost>
\t\t\t<CostRateTable>0</CostRateTable>
\t\t\t<RateScale>0</RateScale>
\t\t\t<CostVariance>0</CostVariance>
\t\t\t<CV>0.00</CV>
\t\t\t<Delay>0</Delay>
\t\t\t<Finish>${projectDateTime}</Finish>
\t\t\t<FinishVariance>0</FinishVariance>
\t\t\t<WorkVariance>0.00</WorkVariance>
\t\t\t<HasFixedRateUnits>1</HasFixedRateUnits>
\t\t\t<FixedMaterial>0</FixedMaterial>
\t\t\t<LevelingDelay>0</LevelingDelay>
\t\t\t<LevelingDelayFormat>7</LevelingDelayFormat>
\t\t\t<LinkedFields>0</LinkedFields>
\t\t\t<Milestone>0</Milestone>
\t\t\t<Overallocated>0</Overallocated>
\t\t\t<OvertimeCost>0</OvertimeCost>
\t\t\t<OvertimeWork>PT0H0M0S</OvertimeWork>
\t\t\t<RegularWork>${durationString}</RegularWork>
\t\t\t<RemainingCost>0</RemainingCost>
\t\t\t<RemainingOvertimeCost>0</RemainingOvertimeCost>
\t\t\t<RemainingOvertimeWork>PT0H0M0S</RemainingOvertimeWork>
\t\t\t<RemainingWork>${durationString}</RemainingWork>
\t\t\t<ResponsePending>0</ResponsePending>
\t\t\t<Start>${projectDateTime}</Start>
\t\t\t<StartVariance>0</StartVariance>
\t\t\t<Units>1</Units>
\t\t\t<UpdateNeeded>0</UpdateNeeded>
\t\t\t<VAC>0.00</VAC>
\t\t\t<Work>${durationString}</Work>
\t\t\t<WorkContour>0</WorkContour>
\t\t\t<BCWS>0.00</BCWS>
\t\t\t<BCWP>0.00</BCWP>
\t\t\t<BookingType>0</BookingType>
\t\t\t<CreationDate>${projectDateTime}</CreationDate>
\t\t\t<BudgetCost>0</BudgetCost>
\t\t\t<BudgetWork>PT0H0M0S</BudgetWork>
\t\t</Assignment>`;
    });

    assignmentsXml += "\t</Assignments>\n";

    // Append Assignments and close project
    xmlString += assignmentsXml;
    xmlString += "</Project>";

    // Download file
    const blob = new Blob([xmlString], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const fileName = `${projName || 'MontajAkisi'}.xml`;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    console.log('XML Export initiated.');
  };

  return (
    <div className="node-editor-layout node-editor-container">
      <NodeEditorHeader projectName={projectName} onBackClick={() => navigate('/projects')} />
      <div className="editor-container">
        <Sidebar
          projectId={projectId!}
          onDragStart={onDragStart}
          handleExportToMSProject={handleExportToMSProject}
          handleImportFromMSProject={handleImportFromMSProject}
          handleUploadEBOM={handleUploadEBOM}
          handleUpload3DModel={handleUpload3DModel}
          csvData={csvData}
          csvHeaders={csvHeaders}
          csvLinkRef={csvLinkRef}
          ebomInputRef={ebomInputRef}
          projectInputRef={projectInputRef}
        />
        <div
          className="react-flow-wrapper"
          ref={reactFlowWrapper}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          <ReactFlow
            className="react-flow-wrapper"
            nodes={nodes as any}
            edges={edges as any}
            nodeTypes={nodeTypes}
            connectionMode={ConnectionMode.Loose}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance as any}
            fitView
            onNodeClick={onNodeClick as any}
            onPaneClick={onPaneClick}
            onNodeDoubleClick={onNodeDoubleClick as any}
            onNodeDrag={onNodeDrag as any}
            onNodeDragStop={onNodeDragStop as any}
            onNodesDelete={onNodesDelete as any}
            onEdgesDelete={onEdgesDelete as any}
          >
            <Controls />
            <Background />
          </ReactFlow>
        </div>
        <InspectorPanel
          selectedNode={selectedNode as any}
          predecessors={predecessors as any}
          successors={successors as any}
          updateNodeLabel={updateNodeLabel}
          updateNodeDepartment={updateNodeDepartment}
          updateNodeCompletion={updateNodeCompletion}
          updateNodeDuration={updateNodeDuration}
        />
      </div>
      <Modal
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        title={`3D Görüntüleyici - ${viewerNode?.data?.label || ''}`}
      >
        <ModelViewer />
      </Modal>
    </div>
  );
}

function NodeEditor() {
  return (
    <ReactFlowProvider>
      <NodeEditorContent />
    </ReactFlowProvider>
  );
}

export default NodeEditor;
