import { Edge } from 'reactflow';

interface EdgeListProps {
  edges: Edge[];
}

export function EdgeList({ edges }: EdgeListProps) {
  return (
    <div className="edge-list">
      <h4>Edges</h4>
      <ul>
        {edges.map(edge => (
          <li key={edge.id}>
            {edge.source} → {edge.target} {edge.label ? `(${edge.label})` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}
