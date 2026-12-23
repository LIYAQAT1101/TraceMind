import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Unlock,
  Wrench,
} from 'lucide-react';
import type { DiagnosticBranch, NodeStatus } from '../types';
import { computeGraphLayout, GRAPH_HEIGHT, GRAPH_WIDTH } from '../utils/graphLayout';

interface KnowledgeGraphProps {
  branch: DiagnosticBranch;
  repaired: boolean;
  solvedIndependently: boolean;
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  expandPrereqSignal?: number;
  highlightSection?: boolean;
}

const STATUS_META: Record<
  NodeStatus,
  {
    badgeLabel: string;
    containerClass: string;
    labelClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  broken: {
    badgeLabel: 'Click to Repair',
    containerClass:
      'border-red-500 bg-red-50 text-red-950 hover:border-red-600 shadow-sm',
    labelClass: 'text-red-700',
    icon: Wrench,
  },
  shaky: {
    badgeLabel: 'Shaky Bridge',
    containerClass:
      'border-amber-400 bg-amber-50 text-amber-950 hover:border-amber-500',
    labelClass: 'text-amber-800',
    icon: AlertTriangle,
  },
  stable: {
    badgeLabel: 'Prior Knowledge',
    containerClass:
      'border-slate-300 bg-white text-slate-900 hover:border-slate-400',
    labelClass: 'text-slate-600',
    icon: CheckCircle2,
  },
  locked: {
    badgeLabel: 'Locked Target',
    containerClass:
      'border-slate-300 border-dashed bg-slate-100 text-slate-700 hover:border-slate-400',
    labelClass: 'text-slate-600',
    icon: Lock,
  },
  unlocked: {
    badgeLabel: 'Unlocked · Solve Now',
    containerClass:
      'border-emerald-500 bg-emerald-50 text-emerald-950 hover:border-emerald-600 shadow-sm',
    labelClass: 'text-emerald-800',
    icon: Unlock,
  },
  repaired: {
    badgeLabel: 'Repaired',
    containerClass:
      'border-emerald-500 bg-emerald-50 text-emerald-950 hover:border-emerald-600',
    labelClass: 'text-emerald-800',
    icon: CheckCircle2,
  },
  mastered: {
    badgeLabel: 'Mastered',
    containerClass:
      'border-emerald-600 bg-emerald-100/80 text-emerald-950 hover:border-emerald-700 shadow-sm',
    labelClass: 'text-emerald-900',
    icon: CheckCircle2,
  },
};

export function KnowledgeGraph({
  branch,
  repaired,
  solvedIndependently,
  selectedNodeId,
  onSelectNode,
  expandPrereqSignal = 0,
  highlightSection = false,
}: KnowledgeGraphProps) {
  const layout = useMemo(
    () => computeGraphLayout(branch, repaired, solvedIndependently),
    [branch, repaired, solvedIndependently],
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const [fitZoom, setFitZoom] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [activeChainId, setActiveChainId] = useState<string | null>(null);
  const dragState = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const rootNode = branch.nodes.find((n) => n.role === 'root') ?? branch.nodes[0];
  const bridgeNode = branch.nodes.find((n) => n.role === 'bridge') ?? branch.nodes[1] ?? rootNode;
  const targetNode =
    branch.nodes.find((n) => n.role === 'target') ?? branch.nodes[branch.nodes.length - 1];

  const firstSentence = (text: string) => {
    const clean = text.trim();
    const match = clean.match(/^.*?[.!?](?:\s|$)/);
    return match ? match[0].trim() : clean;
  };

  const chainNodes = useMemo(
    () => [
      {
        id: 'core',
        label: 'Core Concept',
        subtitle: targetNode?.shortLabel || 'Context',
        nodeId: targetNode?.id ?? rootNode.id,
        tone: repaired ? 'emerald' : 'neutral',
        microLesson: firstSentence(targetNode?.summary || branch.diagnosisSummary),
      },
      {
        id: 'prereq',
        label: 'Hidden Prerequisite',
        subtitle: rootNode.shortLabel || rootNode.title,
        nodeId: rootNode.id,
        tone: repaired ? 'emerald' : 'red',
        microLesson: firstSentence(rootNode.summary),
      },
      {
        id: 'mistake',
        label: repaired ? 'Mistake Resolved' : 'Your Mistake',
        subtitle: branch.errorType,
        nodeId: bridgeNode.id,
        tone: repaired ? 'emerald' : 'amber',
        microLesson: firstSentence(branch.diagnosisSummary),
      },
      {
        id: 'rule',
        label: solvedIndependently ? 'Repaired Rule · Mastered' : repaired ? 'Repaired Rule · Active' : 'Repaired Rule',
        subtitle: repaired ? 'Unlocked' : 'Complete repair',
        nodeId: repaired ? targetNode.id : rootNode.id,
        tone: repaired ? 'emerald' : 'neutral',
        microLesson: repaired
          ? firstSentence(bridgeNode.summary || rootNode.whyItMatters)
          : `Pass the Socratic check and own-words Feynman validator on "${rootNode.title}" to turn the broken link solid green.`,
      },
    ],
    [branch.diagnosisSummary, branch.errorType, bridgeNode, repaired, rootNode, solvedIndependently, targetNode],
  );

  const activeChainNode = chainNodes.find((n) => n.id === activeChainId) ?? null;

  useEffect(() => {
    setActiveChainId(expandPrereqSignal > 0 ? 'prereq' : null);
  }, [branch.rootCauseTitle, expandPrereqSignal]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateFit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      const scaleW = (w - 24) / GRAPH_WIDTH;
      const scaleH = (h - 44) / GRAPH_HEIGHT;
      const computed = Math.max(0.45, Math.min(1, Number(Math.min(scaleW, scaleH).toFixed(2))));
      setFitZoom(computed);
      setZoom(computed);
      setPan({ x: 0, y: 0 });
    };
    updateFit();
    const ro = new ResizeObserver(updateFit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    setPan({
      x: dragState.current.origX + (e.clientX - dragState.current.startX),
      y: dragState.current.origY + (e.clientY - dragState.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handleReset = () => {
    setZoom(fitZoom);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      id="prerequisite-graph-section"
      className={`flex scroll-mt-24 flex-col overflow-hidden rounded-xl border bg-white transition-all duration-300 ${
        highlightSection
          ? 'border-indigo-500 ring-2 ring-indigo-500/35'
          : 'border-slate-200'
      }`}
    >
      {/* Graph Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <span className="font-medium text-slate-900">Prerequisite Graph</span>
          <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
            Root Cause
          </span>
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            Shaky Bridge
          </span>
          <span className="inline-flex items-center gap-1.5">
            {repaired ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Repaired / Unlocked
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Target Locked
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out graph"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.12).toFixed(2))))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="w-11 text-center font-mono text-[11px] font-medium text-slate-600 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in graph"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.12).toFixed(2))))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Reset graph view"
            onClick={handleReset}
            className="ml-1 inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            Fit
          </button>
        </div>
      </div>

      {/* Interactive 4-Node Diagnostic Chain (Click any node for 1-sentence micro-lesson) */}
      <div
        aria-label="Diagnostic prerequisite chain"
        className="border-b border-slate-100 bg-slate-50/80 px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {chainNodes.map((cn, idx) => {
            const expanded = activeChainId === cn.id;
            const toneClasses =
              cn.tone === 'emerald'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 hover:border-emerald-400'
                : cn.tone === 'red'
                  ? 'border-red-300 bg-red-50 text-red-950 hover:border-red-400'
                  : cn.tone === 'amber'
                    ? 'border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-400'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300';
            return (
              <React.Fragment key={cn.id}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => {
                    setActiveChainId((prev) => (prev === cn.id ? null : cn.id));
                    onSelectNode(cn.nodeId);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-indigo-700 ${toneClasses} ${
                    expanded ? 'ring-2 ring-indigo-500/40' : ''
                  }`}
                >
                  {cn.tone === 'emerald' ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : cn.tone === 'red' ? (
                    <Wrench className="h-3 w-3 shrink-0 text-red-700" aria-hidden="true" />
                  ) : cn.tone === 'amber' ? (
                    <AlertTriangle className="h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
                  ) : null}
                  <span>{cn.label}</span>
                </button>
                {idx < chainNodes.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center transition-colors duration-300 ${
                      repaired ? 'chain-link-repaired text-emerald-600' : idx === 1 ? 'text-red-500' : 'text-slate-400'
                    }`}
                  >
                    <ArrowRight className="h-3 w-3 shrink-0" />
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {activeChainNode ? (
          <div
            role="status"
            className="mt-2.5 flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800"
          >
            <p>
              <strong className="font-semibold text-slate-950">{activeChainNode.label}:</strong>{' '}
              {activeChainNode.microLesson}
            </p>
            <button
              type="button"
              onClick={() => setActiveChainId(null)}
              className="shrink-0 text-[11px] font-medium text-indigo-700 hover:text-indigo-900"
            >
              Hide
            </button>
          </div>
        ) : (
          <p className="mt-1.5 text-[11px] text-slate-500">
            Click any stage node above to expand its 1-sentence micro-lesson.
          </p>
        )}
      </div>

      {/* Interactive Pan/Zoom Canvas */}
      <div
        ref={containerRef}
        className="graph-dot-grid relative flex h-[340px] w-full cursor-grab items-center justify-center overflow-hidden select-none active:cursor-grabbing sm:h-[490px]"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        data-testid="knowledge-graph-canvas"
        data-repaired={repaired ? 'true' : 'false'}
      >
        <div
          className="relative shrink-0 transition-transform duration-150 ease-out"
          style={{
            width: `${GRAPH_WIDTH}px`,
            height: `${GRAPH_HEIGHT}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          {/* SVG Directional Edges */}
          <svg
            width={GRAPH_WIDTH}
            height={GRAPH_HEIGHT}
            viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="arrow-broken"
                markerWidth="10"
                markerHeight="10"
                refX="4"
                refY="4"
                orient="auto"
              >
                <path d="M0,0.5 L8,4 L0,7.5 z" fill="#DC2626" />
              </marker>
              <marker
                id="arrow-active"
                markerWidth="10"
                markerHeight="10"
                refX="4"
                refY="4"
                orient="auto"
              >
                <path d="M0,0.5 L8,4 L0,7.5 z" fill="#64748B" />
              </marker>
              <marker
                id="arrow-resolved"
                markerWidth="10"
                markerHeight="10"
                refX="4"
                refY="4"
                orient="auto"
              >
                <path d="M0,0.5 L8,4 L0,7.5 z" fill="#059669" />
              </marker>
            </defs>

            {layout.edges.map((edge) => {
              const strokeColor =
                edge.state === 'resolved'
                  ? '#059669'
                  : edge.state === 'broken'
                    ? '#DC2626'
                    : '#64748B';
              const markerId = `url(#arrow-${edge.state})`;
              return (
                <g key={`${edge.data.from}-${edge.data.to}`}>
                  <path
                    d={edge.path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={edge.state === 'resolved' ? 2.75 : 2}
                    strokeOpacity={edge.state === 'active' ? 0.55 : 0.9}
                    className={
                      edge.state === 'broken'
                        ? 'edge-flow'
                        : edge.state === 'resolved'
                          ? 'edge-repaired-seal'
                          : ''
                    }
                    style={{ transition: 'stroke 450ms ease, stroke-width 300ms ease' }}
                    markerEnd={markerId}
                  />
                  {edge.data.label && (
                    <g transform={`translate(${edge.labelX}, ${edge.labelY})`}>
                      <rect
                        x={-36}
                        y={-10}
                        width={72}
                        height={20}
                        rx={4}
                        fill="#FFFFFF"
                        stroke="#E2E8F0"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={edge.state === 'resolved' ? '#065F46' : '#475569'}
                        fontSize="10.5"
                        fontWeight="500"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {edge.data.label.slice(0, 12)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Accessible Interactive Node Buttons */}
          {layout.nodes.map((node) => {
            const meta = STATUS_META[node.status];
            const Icon = meta.icon;
            const isSelected = selectedNodeId === node.data.id;
            const isBrokenRoot = node.status === 'broken';

            return (
              <div
                key={node.data.id}
                className="absolute"
                style={{
                  left: `${node.x - node.width / 2}px`,
                  top: `${node.y - node.height / 2}px`,
                  width: `${node.width}px`,
                  height: `${node.height}px`,
                }}
              >
                {isBrokenRoot && (
                  <span
                    aria-hidden="true"
                    className="root-pulse-ring pointer-events-none absolute -inset-2 rounded-2xl border-2 border-red-400/70"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onSelectNode(node.data.id)}
                  aria-pressed={isSelected}
                  aria-label={`${node.data.title} — ${meta.badgeLabel}`}
                  className={`relative flex h-full w-full flex-col justify-between rounded-xl border-2 p-3.5 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
                    meta.containerClass
                  } ${
                    isSelected
                      ? 'ring-2 ring-indigo-600/40 ring-offset-2'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${meta.labelClass}`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {meta.badgeLabel}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {node.data.role === 'root'
                        ? 'Base'
                        : node.data.role === 'target'
                          ? 'Target'
                          : node.data.role === 'support'
                            ? 'Prior'
                            : 'Bridge'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="line-clamp-2 text-sm font-semibold leading-snug text-slate-950">
                      {node.data.title}
                    </span>
                    {node.data.role === 'root' && repaired && (
                      <span className="mt-1 block truncate text-[10.5px] font-medium text-emerald-800">
                        Next Review: In 24h (Spaced Repetition)
                      </span>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom Canvas Hint */}
        <p className="pointer-events-none absolute bottom-2.5 left-3.5 rounded bg-white/85 px-2 py-0.5 text-[11px] text-slate-500 backdrop-blur-xs">
          Drag to pan · Click any node to inspect or repair
        </p>
      </div>
    </div>
  );
}
