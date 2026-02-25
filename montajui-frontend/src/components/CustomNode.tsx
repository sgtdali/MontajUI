import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import './CustomNode.css';
import { resolveMediaUrl } from '../api/media';

type CustomNodeData = {
  label: string;
  machineType?: string;
  completion?: number;
  department?: string;
  duration?: number | string;
  imagePath?: string | null;
  __isCritical?: boolean;
};

type CustomNodeProps = {
  data: CustomNodeData;
  isConnectable?: boolean;
  isSimpleMode?: boolean;
};

const CustomNode = memo((props: CustomNodeProps) => {
  const { data, isConnectable, isSimpleMode = false } = props;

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
  const isCritical = Boolean(data?.__isCritical);
  const wrapperClasses = ['custom-node-wrapper', departmentClass];
  if (isCritical) {
    wrapperClasses.push('critical');
  }
  const imageUrl = resolveMediaUrl(data?.imagePath ?? undefined);

  return (
    <div className={wrapperClasses.filter(Boolean).join(' ')}>
      <Handle type={'both' as any} position={Position.Top} id="top" isConnectable={isConnectable} />
      <Handle type={'both' as any} position={Position.Right} id="right" isConnectable={isConnectable} />
      <Handle type={'both' as any} position={Position.Bottom} id="bottom" isConnectable={isConnectable} />
      <Handle type={'both' as any} position={Position.Left} id="left" isConnectable={isConnectable} />

      <div className="custom-node-content">
        {data?.machineType && (
          <div className="custom-node-type">
            {data.machineType}
          </div>
        )}
        <div className="custom-node-title leading-tight">{data?.label}</div>
        {!isSimpleMode && (
          <>
            {data?.department && (
              <div className="custom-node-meta">
                Departman: {data.department}
              </div>
            )}
            {(data?.duration !== undefined && data?.duration !== null) && (
              <div className="custom-node-meta">
                Sure: {data.duration} {Number(data.duration) === 1 ? 'gun' : 'gun'}
              </div>
            )}
            {typeof data?.completion === 'number' && !Number.isNaN(data.completion) && (
              <div className="custom-node-meta">
                Tamamlanma: {data.completion}%
              </div>
            )}
          </>
        )}
        {imageUrl && (
          <div className="custom-node-image">
            <img src={imageUrl} alt={data?.label ?? 'Node'} />
          </div>
        )}
      </div>
    </div>
  );
});

export default CustomNode;
