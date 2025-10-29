import React, { memo } from 'react';
import { NodeResizer } from '@xyflow/react';
import './GrupNode.css';
type GrupNodeProps = {
  data: { label?: string };
  selected?: boolean;
};
const GrupNode = memo((props: GrupNodeProps) => {
  const { data, selected } = props;

  return (
    <>
      <NodeResizer minWidth={200} minHeight={150} isVisible={selected} />
      <div className="grup-node-wrapper">
        <div className="grup-node-header">{data?.label || 'Grup'}</div>
        {/** Children will be rendered inside by React Flow based on parentId */}
      </div>
    </>
  );
});
export default GrupNode;
