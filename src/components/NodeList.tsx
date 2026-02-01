import { Node } from 'reactflow';

interface NodeListProps {
  nodes: Node[];
  selectedNodes: string[];
  onSelectNode: (id: string) => void;
}

export function NodeList({ nodes, selectedNodes, onSelectNode }: NodeListProps) {
  return (
    <div className="node-list">
      <h4>Nodes</h4>
      <ul>
        {nodes.map(node => (
          <li
            key={node.id}
            className={selectedNodes.includes(node.id) ? 'selected' : ''}
            onClick={() => onSelectNode(node.id)}
          >
            {node.data.label} <span style={{ color: '#888' }}>({node.data.type})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
