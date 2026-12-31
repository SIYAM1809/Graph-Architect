'use client';

import React, { useEffect, useCallback, useState, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  EdgeChange,
  NodeChange,
  BackgroundVariant,
  MiniMap,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import useCanvasStore from '../../store/useCanvasStore';
import io, { Socket } from 'socket.io-client';
import type { ReactFlowInstance } from 'reactflow';
import type { materialize } from '../../utils/plan';
import { createNode, parts } from './palette';
import { apiOrigin } from '../../utils/account';
import CustomNode from './CustomNode';

const nodeTypes = {
  custom: CustomNode,
};

const defaultEdgeOptions = {
  type: 'smoothstep',
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: '#94a3b8',
  },
};

interface DiagramCanvasProps {
  canvasId?: string;
}

export default function DiagramCanvas({ canvasId }: DiagramCanvasProps) {
  const {
    nodes,
    edges,
    cursors,
    onNodesChange,
    onEdgesChange,
    onConnect,
    setNodes,
    setEdges,
    updateCursors,
    removeCursor,
  } = useCanvasStore();

  const connection = useRef<Socket | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const revisionRef = useRef<number>(0);

  const flow = useRef<ReactFlowInstance | null>(null);
  const reframe = useCallback(() => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        flow.current?.fitView({ padding: 0.2, maxZoom: 1.12, duration: 250 });
      }),
    );
  }, []);

  useEffect(() => {
    const apply = (event: Event) => {
      const { nodes, edges, done } = (
        event as CustomEvent<
          ReturnType<typeof materialize> & { done: (ok: boolean) => void }
        >
      ).detail;
      if (!canvasId) {
        useCanvasStore.setState((s) => ({
          nodes: s.nodes.concat(nodes),
          edges: s.edges.concat(edges),
        }));
        reframe();
        return done(true);
      }
      const socket = connection.current;
      if (!socket?.connected || revisionRef.current < 0) return done(false);
      socket
        .timeout(8000)
        .emit(
          'apply-plan',
          { nodes, edges, baseRevision: revisionRef.current },
          (error: Error | null, accepted: boolean) => done(!error && accepted),
        );
    };
    window.addEventListener('frame-design', reframe);
    window.addEventListener('apply-plan', apply);
    return () => {
      window.removeEventListener('apply-plan', apply);
      window.removeEventListener('frame-design', reframe);
    };
  }, [canvasId, reframe]);

  // Socket.IO preserves send order. Reserve one revision per outgoing change
  // so a burst from one editor does not conflict with its preceding keystroke.
  const send = useCallback((event: string, change: object) => {
    const socket = connection.current;
    if (socket?.connected && revisionRef.current >= 0) {
      socket.emit(event, { ...change, baseRevision: revisionRef.current++ });
    }
  }, []);

  useEffect(() => {
    useCanvasStore.setState({
      nodes: [],
      edges: [],
      cursors: {},
      role: null,
      title: '',
      status: 'Connecting',
    });
    if (!canvasId) {
      const demo = [
        ['Client', 'Storefront', 200, 0],
        ['API', 'Checkout', 0, 200],
        ['Server', 'Inventory', 400, 200],
        ['Database', 'Orders', 200, 400],
      ] as const;
      useCanvasStore.setState({
        status: 'Demo · changes reset on reload',
        nodes: demo.map(([label, name, x, y]) => ({
          id: name,
          type: 'custom',
          position: { x, y },
          data: { label, name, code: '' },
        })),
        edges: [
          ['Storefront', 'Checkout'],
          ['Storefront', 'Inventory'],
          ['Checkout', 'Orders'],
          ['Inventory', 'Orders'],
        ].map(([source, target]) => ({ id: source + target, source, target })),
      });
      const play = () => {
        setIsPlaying(true);
        setTimeout(() => setIsPlaying(false), 3000);
      };
      const add = (e: Event) =>
        setNodes([
          ...useCanvasStore.getState().nodes,
          (e as CustomEvent).detail,
        ]);
      window.addEventListener('add-node', add);
      window.addEventListener('play-simulation', play);
      return () => {
        window.removeEventListener('add-node', add);
        window.removeEventListener('play-simulation', play);
      };
    }
    revisionRef.current = -1;
    const newSocket = io(apiOrigin(), { withCredentials: true });
    connection.current = newSocket;
    const reset = (status: string) => {
      revisionRef.current = -1;
      useCanvasStore.setState({
        nodes: [],
        edges: [],
        cursors: {},
        role: null,
        title: '',
        status,
      });
    };
    newSocket.on('disconnect', () => reset('Disconnected · reopen workspace'));
    newSocket.on('access-denied', () =>
      reset('Access denied · sign in or ask the owner'),
    );
    newSocket.on('connect_error', () => reset('Project server unavailable'));
    newSocket.on('access-changed', () => {
      newSocket.disconnect();
      newSocket.connect();
    });
    newSocket.on('connect', () => {
      newSocket.emit('join-canvas', canvasId);
    });

    newSocket.on('canvas-state', (state) => {
      useCanvasStore.setState({
        status: 'Connected',
        role: state.role,
        title: state.title || '',
      });
      setNodes(state.nodes || []);
      setEdges(state.edges || []);
      revisionRef.current =
        typeof state.revision === 'number' ? state.revision : 0;
      reframe();
    });

    newSocket.on('plan-applied', (state) => {
      revisionRef.current = state.revision;
      useCanvasStore.setState({
        nodes: state.nodes,
        edges: state.edges,
        status: 'Connected',
      });
      reframe();
    });

    newSocket.on('canvas-resync', (state) => {
      useCanvasStore.setState({ status: 'Conflict · recheck edits' });
      setNodes(state.nodes || []);
      setEdges(state.edges || []);
      revisionRef.current =
        typeof state.revision === 'number'
          ? state.revision
          : revisionRef.current;
    });

    newSocket.on('cursor-update', ({ userId, position }) => {
      updateCursors(userId, position);
    });

    newSocket.on('user-left', ({ userId }) => {
      removeCursor(userId);
    });

    newSocket.on('nodes-sync', (payload) => {
      const syncedNodes = payload?.nodes ?? payload;
      setNodes(syncedNodes);
      if (typeof payload?.revision === 'number')
        revisionRef.current = payload.revision;
    });

    newSocket.on('edges-sync', (payload) => {
      const syncedEdges = payload?.edges ?? payload;
      setEdges(syncedEdges);
      if (typeof payload?.revision === 'number')
        revisionRef.current = payload.revision;
    });

    newSocket.on('code-sync', ({ nodeId, code, revision }) => {
      useCanvasStore.getState().updateNodeCode(nodeId, code);
      if (typeof revision === 'number') revisionRef.current = revision;
    });

    const handlePlay = () => {
      setIsPlaying(true);
      setTimeout(() => {
        setIsPlaying(false);
      }, 3000);
    };

    newSocket.on('simulate-flow', () => {
      handlePlay();
    });

    const handlePlaySync = () => {
      handlePlay();
      newSocket.emit('simulate-flow');
    };

    const handleAddNode = (e: Event) => {
      const customEvent = e as CustomEvent;
      const newNode = customEvent.detail;
      const latestNodes = useCanvasStore.getState().nodes;
      const newNodes = [...latestNodes, newNode];
      setNodes(newNodes);
      send('nodes-change', { nodes: newNodes });
    };

    const handleCodeChangeSync = (e: Event) => {
      const { nodeId, code } = (e as CustomEvent).detail;
      send('code-change', { nodeId, code });
    };

    window.addEventListener('play-simulation', handlePlaySync);
    window.addEventListener('add-node', handleAddNode);
    window.addEventListener('code-change-sync', handleCodeChangeSync);

    return () => {
      connection.current = null;
      newSocket.disconnect();
      window.removeEventListener('play-simulation', handlePlaySync);
      window.removeEventListener('add-node', handleAddNode);
      window.removeEventListener('code-change-sync', handleCodeChangeSync);
    };
  }, [
    canvasId,
    setNodes,
    setEdges,
    updateCursors,
    removeCursor,
    send,
    reframe,
  ]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const socket = connection.current;
    if (!socket?.connected || !containerRef.current) return;

    // Calculate position relative to container
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    socket.emit('cursor-move', { x, y });
  }, []);

  // Wrap the store's change handlers to emit changes to the server
  const onNodesChangeWithSync = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);
      if (
        useCanvasStore.getState().role !== 'viewer' &&
        changes.some((c) => c.type !== 'dimensions' && c.type !== 'select')
      ) {
        send('nodes-change', { nodes: useCanvasStore.getState().nodes });
      }
    },
    [onNodesChange, send],
  );

  const onEdgesChangeWithSync = useCallback(
    (changes: EdgeChange[]) => {
      onEdgesChange(changes);
      if (
        useCanvasStore.getState().role !== 'viewer' &&
        changes.some((c) => c.type !== 'select')
      ) {
        send('edges-change', { edges: useCanvasStore.getState().edges });
      }
    },
    [onEdgesChange, send],
  );

  const onConnectWithSync = useCallback(
    (connection: import('reactflow').Connection) => {
      onConnect(connection);
      send('edges-change', { edges: useCanvasStore.getState().edges });
    },
    [onConnect, send],
  );

  // Apply animation flag to edges dynamically
  const displayedEdges = React.useMemo(() => {
    return edges.map((edge) => {
      const baseEdge = {
        ...edge,
        type: edge.type || 'smoothstep',
        markerEnd: edge.markerEnd || {
          type: MarkerType.ArrowClosed,
          color: isPlaying ? '#3b82f6' : '#94a3b8',
        },
      };

      if (!isPlaying) return baseEdge;

      return {
        ...baseEdge,
        animated: true,
        style: { ...edge.style, stroke: '#3b82f6', strokeWidth: 2 },
      };
    });
  }, [edges, isPlaying]);

  const status = useCanvasStore((s) => s.status);
  const viewer = useCanvasStore((s) => s.role === 'viewer');
  const paused =
    canvasId && !['Connected', 'Conflict · recheck edits'].includes(status);
  return (
    <div
      className="w-full h-full relative overflow-hidden"
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onDragOver={(e) => {
        if (!paused) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData('application/graph-part');
        if (
          paused ||
          viewer ||
          !parts.some((p) => p.type === type) ||
          !flow.current
        )
          return;
        const pos = flow.current.screenToFlowPosition({
          x: e.clientX,
          y: e.clientY,
        });
        window.dispatchEvent(
          new CustomEvent('add-node', { detail: createNode(type, pos) }),
        );
      }}
    >
      {paused && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/90 text-white">
          <div>
            {status} ·{' '}
            <a className="underline" href="/workspace">
              Workspace
            </a>
          </div>
        </div>
      )}
      <ReactFlow
        onInit={(instance) => {
          flow.current = instance;
        }}
        nodesDraggable={!viewer}
        nodesConnectable={!viewer}
        deleteKeyCode={paused || viewer ? null : 'Backspace'}
        nodes={nodes}
        edges={displayedEdges}
        onNodesChange={onNodesChangeWithSync}
        onEdgesChange={onEdgesChangeWithSync}
        onConnect={onConnectWithSync}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        fitViewOptions={{ padding: 0.2, maxZoom: 1.12 }}
        minZoom={0.15}
        fitView
      >
        <Background
          color="var(--dot)"
          gap={20}
          size={1.5}
          variant={BackgroundVariant.Dots}
        />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            switch (node.data?.label?.toLowerCase()) {
              case 'database':
                return '#f59e0b';
              case 'server':
                return '#3b82f6';
              case 'api':
                return '#10b981';
              default:
                return '#6b7280';
            }
          }}
          nodeStrokeWidth={3}
          zoomable
          pannable
          className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl"
          maskColor="rgba(2, 6, 23, 0.7)"
        />
      </ReactFlow>

      {/* Render Remote Cursors */}
      {Object.entries(cursors).map(([userId, { x, y, color }]) => (
        <div
          key={userId}
          className="absolute top-0 left-0 z-50 pointer-events-none transition-all duration-75 flex items-center justify-center"
          style={{ transform: `translate(${x}px, ${y}px)` }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill={color}
            className="drop-shadow-md"
          >
            <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.45 0 .67-.54.35-.85L6.35 2.85a.5.5 0 0 0-.85.36Z" />
          </svg>
        </div>
      ))}
    </div>
  );
}
