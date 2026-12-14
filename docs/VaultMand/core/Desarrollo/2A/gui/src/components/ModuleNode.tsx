import { memo } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

export type ModuleData = {
  title: string
  value: string
  family: 'register' | 'memory' | 'logic' | 'bus' | 'control' | 'stack'
  active?: boolean
  error?: boolean
}

function ModuleNode({ data, selected }: NodeProps<Node<ModuleData>>) {
  return (
    <article className={`module-node family-${data.family} ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <small>{data.family.toUpperCase()}</small>
      <strong>{data.title}</strong>
      <code>{data.value}</code>
      <Handle type="source" position={Position.Right} />
    </article>
  )
}

export default memo(ModuleNode)
