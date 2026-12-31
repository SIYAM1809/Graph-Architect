import { Monitor, Database, Server, Braces } from 'lucide-react';
export const parts = [
  { type: 'Client', Icon: Monitor },
  { type: 'API', Icon: Braces },
  { type: 'Server', Icon: Server },
  { type: 'Database', Icon: Database },
];
export function createNode(type: string, position: { x: number; y: number }) {
  return {
    id: type + '-' + crypto.randomUUID(),
    type: 'custom',
    position,
    data: { label: type, code: '' },
  };
}
