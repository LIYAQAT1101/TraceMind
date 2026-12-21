import type {
  DiagnosticBranch,
  DiagnosticEdgeData,
  DiagnosticNodeData,
  NodeStatus,
} from '../types';

export interface PositionedNode {
  data: DiagnosticNodeData;
  status: NodeStatus;
  x: number; // center X in graph coordinate space
  y: number; // center Y in graph coordinate space
  width: number;
  height: number;
}

export interface PositionedEdge {
  data: DiagnosticEdgeData;
  path: string;
  labelX: number;
  labelY: number;
  state: 'broken' | 'active' | 'resolved';
}

export interface GraphLayoutResult {
  width: number;
  height: number;
  nodes: PositionedNode[];
  edges: PositionedEdge[];
}

export const GRAPH_WIDTH = 760;
export const GRAPH_HEIGHT = 480;
export const NODE_WIDTH = 250;
export const NODE_HEIGHT = 104;

export function resolveNodeStatus(
  role: DiagnosticNodeData['role'],
  repaired: boolean,
  solvedIndependently: boolean,
): NodeStatus {
  if (role === 'root') {
    return repaired ? 'repaired' : 'broken';
  }
  if (role === 'bridge') {
    return repaired ? 'repaired' : 'shaky';
  }
  if (role === 'support') {
    return repaired ? 'repaired' : 'stable';
  }
  // target
  if (solvedIndependently) return 'mastered';
  if (repaired) return 'unlocked';
  return 'locked';
}

/**
 * Computes clean bottom-to-top prerequisite hierarchy positions:
 * Level 2 (Target Problem) at top -> Level 1 (Bridge/Support) in middle -> Level 0 (Root Cause) at bottom.
 */
export function computeGraphLayout(
  branch: DiagnosticBranch,
  repaired: boolean,
  solvedIndependently: boolean,
): GraphLayoutResult {
  const levels: Record<number, DiagnosticNodeData[]> = { 0: [], 1: [], 2: [] };

  for (const node of branch.nodes) {
    const lvl = node.level === 0 || node.level === 1 || node.level === 2 ? node.level : 1;
    levels[lvl].push(node);
  }

  // Ensure visual separation if all nodes ended up in one row.
  const yByLevel: Record<number, number> = {
    2: 88, // Top: Target problem
    1: 242, // Middle: Bridge / support concepts
    0: 396, // Bottom: Foundational root prerequisite
  };

  const positionedNodes: PositionedNode[] = [];
  const byId = new Map<string, PositionedNode>();

  for (const lvl of [2, 1, 0]) {
    const row = levels[lvl];
    if (row.length === 0) continue;

    const count = row.length;
    const horizontalGap = count === 1 ? 0 : count === 2 ? 320 : 240;
    const totalSpan = (count - 1) * horizontalGap;
    const startX = GRAPH_WIDTH / 2 - totalSpan / 2;

    row.forEach((node, idx) => {
      const pn: PositionedNode = {
        data: node,
        status: resolveNodeStatus(node.role, repaired, solvedIndependently),
        x: startX + idx * horizontalGap,
        y: yByLevel[lvl],
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      };
      positionedNodes.push(pn);
      byId.set(node.id, pn);
    });
  }

  const edges: PositionedEdge[] = [];
  for (const edge of branch.edges) {
    const source = byId.get(edge.from);
    const target = byId.get(edge.to);
    if (!source || !target) continue;

    // Directional flow upward from prerequisite (source) to dependent concept (target).
    const goesUp = source.y >= target.y;
    const startX = source.x;
    const startY = goesUp ? source.y - source.height / 2 : source.y + source.height / 2;
    const endX = target.x;
    const endY = goesUp ? target.y + target.height / 2 + 8 : target.y - target.height / 2 - 8;

    const dy = endY - startY;
    const ctrlY1 = startY + dy * 0.62;
    const ctrlY2 = endY - dy * 0.62;
    const path = `M ${startX} ${startY} C ${startX} ${ctrlY1}, ${endX} ${ctrlY2}, ${endX} ${endY}`;

    let state: PositionedEdge['state'] = 'broken';
    if (repaired) {
      state = 'resolved';
    } else if (source.data.role === 'support') {
      state = 'active';
    }

    edges.push({
      data: edge,
      path,
      labelX: (startX + endX) / 2,
      labelY: (startY + endY) / 2 - 2,
      state,
    });
  }

  return {
    width: GRAPH_WIDTH,
    height: GRAPH_HEIGHT,
    nodes: positionedNodes,
    edges,
  };
}
