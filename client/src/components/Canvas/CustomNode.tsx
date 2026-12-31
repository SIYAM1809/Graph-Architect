'use client';

import { Advanced } from './Journey';
import React, { useState, useCallback, useContext } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { parts } from './palette';
import Editor from '@monaco-editor/react';
import useCanvasStore from '../../store/useCanvasStore';

export default function CustomNode({
  id,
  data,
  isConnectable,
  selected,
}: NodeProps) {
  const advanced = useContext(Advanced);
  const [editing, setIsEditing] = useState(false);
  const isEditing = advanced && editing;
  const readOnly = useCanvasStore((s) => s.role === 'viewer');
  const updateNodeCode = useCanvasStore((state) => state.updateNodeCode);

  const onDoubleClick = () => {
    if (advanced) setIsEditing(true);
  };

  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (!readOnly && value !== undefined) {
        updateNodeCode(id, value);
        window.dispatchEvent(
          new CustomEvent('code-change-sync', {
            detail: { nodeId: id, code: value },
          }),
        );
      }
    },
    [id, updateNodeCode, readOnly],
  );

  const getLanguage = (label: string) => {
    const l = (label || '').toLowerCase();
    if (l === 'database') return 'sql';
    if (l === 'api') return 'json';
    if (l === 'client' || l === 'server') return 'typescript';
    return 'javascript';
  };

  const editorLanguage = getLanguage(data.label);

  const Icon = parts.find((p) => p.type === data.label)?.Icon || parts[0].Icon;
  return (
    <div
      className={
        'component ' +
        (isEditing ? 'editing ' : '') +
        (selected ? 'chosen' : '')
      }
      onDoubleClick={onDoubleClick}
    >
      <Handle
        type="target"
        position={Position.Top}
        isConnectable={isConnectable}
        className="w-4 h-4 bg-slate-800 border-2 border-blue-400 z-10"
      />

      <div className="component-title">
        <Icon className={'kind-' + data.label} size={20} />
        <div>
          <small>{data.label}</small>
          <strong>{data.name || data.label}</strong>
        </div>
        {advanced && !isEditing && (
          <button
            className="nodrag"
            aria-label={'Edit code for ' + (data.name || data.label)}
            onClick={onDoubleClick}
          >
            {'</>'}
          </button>
        )}
        {isEditing && (
          <button
            onClick={() => setIsEditing(false)}
            className="text-[10px] uppercase font-bold tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded transition"
          >
            Done
          </button>
        )}
      </div>

      <div className="p-3 min-h-[60px] flex items-center justify-center text-slate-400 text-xs">
        {isEditing ? (
          <div
            className="nodrag nowheel w-[min(400px,70vw)] h-[300px] cursor-text rounded-md overflow-hidden border border-slate-700"
            onDoubleClick={(e) => e.stopPropagation()}
          >
            <Editor
              height="100%"
              defaultLanguage={editorLanguage}
              language={editorLanguage}
              theme="vs-dark"
              value={data.code ?? ''}
              onChange={handleEditorChange}
              options={{
                readOnly,
                minimap: { enabled: false },
                fontSize: 13,
                wordWrap: 'on',
                padding: { top: 10 },
              }}
            />
          </div>
        ) : (
          <div className="snippet">
            {!advanced
              ? data.technology ||
                (
                  {
                    Client: 'User interface',
                    API: 'Handles requests',
                    Server: 'Runs business logic',
                    Database: 'Stores records',
                  } as Record<string, string>
                )[data.label]
              : data.code
                ? `${data.code.substring(0, 35)}`
                : data.technology || 'Add code'}
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        isConnectable={isConnectable}
        className="w-4 h-4 bg-slate-800 border-2 border-emerald-400 z-10"
      />
    </div>
  );
}
