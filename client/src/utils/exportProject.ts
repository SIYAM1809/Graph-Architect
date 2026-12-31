import { topology, exampleRates, failures, budget, schema } from './analysis';
import { starterFiles } from './starter';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { review } from './review';
import type { Node, Edge } from 'reactflow';
import { NodeData } from '../store/useCanvasStore';

export const generateProjectZip = async (
  nodes: Node<NodeData>[],
  edges: Edge[],
) => {
  const zip = new JSZip();

  const parts = topology({ nodes, edges });
  const starter = starterFiles(
    parts,
    schema(parts, {}),
    budget(parts, exampleRates),
    failures(parts),
  );
  for (const [file, body] of Object.entries(starter))
    zip.file('prototype/' + file, body);

  // Create folder structure
  const clientFolder = zip.folder('client');
  const clientSrcFolder = clientFolder?.folder('src');

  const serverFolder = zip.folder('server');
  const serverRoutesFolder = serverFolder?.folder('routes');

  const databaseFolder = zip.folder('database');

  // Basic package.json files to make it realistic
  clientFolder?.file(
    'package.json',
    JSON.stringify(
      {
        name: 'graph-architect-client',
        version: '1.0.0',
        dependencies: {
          react: '^18.2.0',
          'react-dom': '^18.2.0',
        },
      },
      null,
      2,
    ),
  );

  serverFolder?.file(
    'package.json',
    JSON.stringify(
      {
        name: 'graph-architect-server',
        version: '1.0.0',
        dependencies: {
          express: '^4.18.2',
          cors: '^2.8.5',
        },
      },
      null,
      2,
    ),
  );

  zip.file(
    'README.md',
    '# Graph Architect\n\nDesign snapshot and source snippets. Review the files before use. For an independent runnable prototype with default settings see prototype/README.md. For custom estimates and fields use Review impact → Build.',
  );
  zip.file('diagram.json', JSON.stringify({ nodes, edges }, null, 2));
  zip.file('review.txt', review(nodes, edges).summary);

  const counts = new Map<string, number>();
  for (const node of nodes) {
    const type = node.data.label.toLowerCase();
    const index = (counts.get(type) ?? 0) + 1;
    counts.set(type, index);
    const suffix = index === 1 ? '' : '-' + index;
    const code = node.data.code ?? '';
    switch (type) {
      case 'client':
        clientSrcFolder?.file('App' + suffix + '.tsx', code);
        break;
      case 'server':
        serverFolder?.file('index' + suffix + '.ts', code);
        break;
      case 'database':
        databaseFolder?.file('schema' + suffix + '.sql', code);
        break;
      case 'api':
        serverRoutesFolder?.file('api' + suffix + '.json', code);
        break;
      default:
        zip.file('custom/' + nodes.indexOf(node) + '.txt', code);
    }
  }
  // Generate and download zip
  const content = await zip.generateAsync({ type: 'blob' });
  saveAs(content, 'graph-architect-project.zip');
};
