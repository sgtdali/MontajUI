import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import './CustomNode.css';

type CustomNodeData = {
  label: string;
  completion?: number;
  department?: string;
  duration?: number | string;
};

type CustomNodeProps = { data: CustomNodeData; isConnectable?: boolean };

const CustomNode = memo((props: CustomNodeProps) => {
  const { data, isConnectable } = props;

  const getDepartmentClass = (department: string | undefined) => {
    if (!department) return '';
    switch (department) {
      case 'Mekanik':
        return 'node-mekanik';
      case 'Elektrik':
        return 'node-elektrik';
      case 'Akışkan':
        return 'node-akiskan';
      default:
        return '';
    }
  };

  const departmentClass = getDepartmentClass(data?.department);

  return (
    <div className={`custom-node-wrapper ${departmentClass}`}>
      <Handle type={'both' as any} position={Position.Top} id="top" isConnectable={isConnectable} />
      <Handle type={'both' as any} position={Position.Right} id="right" isConnectable={isConnectable} />
      <Handle type={'both' as any} position={Position.Bottom} id="bottom" isConnectable={isConnectable} />
      <Handle type={'both' as any} position={Position.Left} id="left" isConnectable={isConnectable} />

      {/* Node İçeriği */}
      <div style={{ textAlign: 'center' }}>
        <div>{data?.label}</div>
        {data?.department && (
          <div style={{ fontSize: '10px', color: '#555', marginTop: '3px' }}>
            Departman: {data.department}
          </div>
        )}
        {(data?.duration !== undefined && data?.duration !== null) && (
          <div style={{ fontSize: '10px', color: '#555', marginTop: '2px' }}>
            Süre: {data.duration} {Number(data.duration) === 1 ? 'gün' : 'gün'}
          </div>
        )}
      </div>
    </div>
  );
});

export default CustomNode;

