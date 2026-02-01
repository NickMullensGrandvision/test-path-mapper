import { create } from 'zustand'
import { Node, Edge } from 'reactflow'

type Updater<T> = T | ((prev: T) => T);
interface FlowState {
  nodes: Node[];
  edges: Edge[];
  setNodes: (nodes: Updater<Node[]>) => void;
  setEdges: (edges: Updater<Edge[]>) => void;
  clear: () => void;
}

export const useFlowStore = create<FlowState>((set, get) => ({
  nodes: [],
  edges: [],
  setNodes: (nodesOrUpdater) => {
    set((state) => ({
      nodes: typeof nodesOrUpdater === 'function' ? (nodesOrUpdater as (prev: Node[]) => Node[])(state.nodes) : nodesOrUpdater
    }));
  },
  setEdges: (edgesOrUpdater) => {
    set((state) => ({
      edges: typeof edgesOrUpdater === 'function' ? (edgesOrUpdater as (prev: Edge[]) => Edge[])(state.edges) : edgesOrUpdater
    }));
  },
  clear: () => set({ nodes: [], edges: [] })
}));
