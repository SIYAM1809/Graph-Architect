import type { Topology, budget, schema, failures } from './analysis';

// The runtime is constant. All untrusted diagram data lives in JSON, never in JS source.
const runtime = String.raw`import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const read = file => readFileSync(new URL(file, import.meta.url),'utf8');
const {parts,stores}=JSON.parse(read('topology.json'));
const db=new DatabaseSync(new URL('local.sqlite',import.meta.url));
db.exec(read('schema.sql'));
const byId=new Map(parts.map(p=>[p.id,p]));
const resources=new Map();
for(const {id,table,columns} of stores){
  if(!/^records_c[0-9]+$/.test(table))throw Error('Bad table');
  const names=columns.map(c=>c.name);
  if(names.some(n=>!/^[a-z][a-z0-9_]*$/.test(n)))throw Error('Bad field');
  const fields=names.map(n=>'"'+n+'"').join(', ');
  const params=names.map(()=>'?').join(', ');
  resources.set('/records/'+id,{
    names,
    list:db.prepare('SELECT * FROM '+table+' ORDER BY id DESC LIMIT 100'),
    add:db.prepare('INSERT INTO '+table+' ('+fields+') VALUES ('+params+')')
  });
}
const routes=new Map(parts.map(p=>['/components/'+p.id,p]));
const app=createServer(async(req,res)=>{
  const send=(status,data)=>{
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify(data));
  };
  if(req.headers.origin)return send(403,{error:'Use a local command-line client'});
  const route=req.url.split('?')[0];
  if(req.method==='GET'&&route==='/')return send(200,{components:[...routes.keys()],records:[...resources.keys()]});
  const component=routes.get(route);
  if(component&&req.method==='GET'){
    const unavailable=new Set((process.env.DOWN||'').split(','));
    const seen=new Set([component.id]);
    for(const id of seen)for(const key of byId.get(id).calls)seen.add(key);
    const blocked=[...seen].filter(k=>unavailable.has(k));
    return send(blocked.length?503:200,{component,blocked});
  }
  const store=resources.get(route);
  if(!store)return send(404,{error:'Unknown route'});
  if(req.method==='GET')return send(200,store.list.all());
  if(req.method!=='POST')return send(405,{error:'Use GET or POST'});
  if(req.headers['content-type']?.split(';')[0]!=='application/json')return send(415,{error:'Expected application/json'});
  try{
    let raw='';
    req.setEncoding('utf8');
    for await(const chunk of req){
      raw+=chunk;
      if(raw.length>16384)return send(413,{error:'Request too large'});
    }
    const record=JSON.parse(raw);
    if(!record||typeof record!=='object'||Array.isArray(record)||!Object.keys(record).length||
       Object.keys(record).some(key=>!store.names.includes(key)))return send(400,{fields:store.names});
    const result=store.add.run(...store.names.map(name=>Object.hasOwn(record,name)?record[name]:null));
    return send(201,{id:result.lastInsertRowid});
  }catch{return send(400,{error:'Check the JSON fields and SQLite types'});}
});
app.listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('Listening on http://127.0.0.1:'+app.address().port));
`;

// Keep user content in indented Markdown code blocks.
const line = (s: string) => '    ' + s.replace(/[\r\n\u2028\u2029]/g, ' ');
export function componentCheck(part: Topology[number]) {
  const ids = [part.id, ...part.calls];
  if (ids.some((id) => !/^c[0-9]+$/.test(id)))
    throw Error('Invalid component ID');
  return `// Start server.mjs in a separate terminal first.
const port = Number(process.env.PORT || 8787);
for (const id of ${JSON.stringify(ids)}) {
  const response = await fetch('http://127.0.0.1:' + port + '/components/' + id);
  const { component, blocked } = await response.json();
  console.log(id, component.name, response.status, blocked);
  if (!response.ok) process.exitCode = 1;
}
`;
}

export function starterFiles(
  parts: Topology,
  stores: ReturnType<typeof schema>,
  cost: ReturnType<typeof budget>,
  risk: ReturnType<typeof failures>,
  notes: string[] = [],
) {
  const top = risk[0];
  const docs = [
    '# Architecture handoff',
    '',
    'The diagram uses caller → dependency arrows. Each component has a local status endpoint. Labels are descriptive only.',
    '',
    '## Components',
    '',
    ...parts.map((p) =>
      line(
        'GET /components/' +
          p.id +
          '  ' +
          p.name +
          ' (' +
          p.type +
          ') ' +
          p.technology +
          ' → ' +
          (p.calls.join(', ') || 'no dependencies'),
      ),
    ),
    '',
    '## Data model',
    '',
    ...stores.map((s) =>
      line(
        'GET / POST /records/' +
          s.id +
          '  ' +
          s.table +
          '  ' +
          s.columns.map((c) => c.name + ' ' + c.type).join(', '),
      ),
    ),
    ...(stores.length
      ? []
      : [
          'No database components were drawn. Add a database to generate a records API.',
        ]),
    '',
    '## Failure scenarios',
    '',
    ...risk.map((r) =>
      line(
        r.part.id +
          ' offline → ' +
          r.affected.length +
          ' affected (' +
          r.direct +
          ' direct)' +
          (r.cycle ? ' · dependency cycle' : '') +
          ' · ' +
          (r.affected.join(', ') || 'no callers'),
      ),
    ),
    '',
    'These are dependency paths. Retries, redundancy and load are outside the model.',
    '',
    '## Monthly planning estimate',
    '',
    ...cost.rows.map((r) =>
      line(
        r.type +
          ' × ' +
          r.count +
          ' at $' +
          r.rate +
          ' = $' +
          r.cost.toFixed(2),
      ),
    ),
    line(
      'Transfer ' +
        cost.rates.trafficGB +
        ' GB × $' +
        cost.rates.perGB +
        ' = $' +
        cost.transfer.toFixed(2),
    ),
    line('Other monthly costs $' + cost.rates.fixed),
    '',
    '**USD ' +
      cost.total.toFixed(2) +
      ' per month** using scenario inputs. One allocation per component. Verify actual prices, taxes and usage separately.',
    ...(notes.length
      ? ['', '## Local AI suggestions for verification', '', ...notes.map(line)]
      : []),
  ].join('\n');
  const instructions = [
    '# Local architecture prototype',
    '',
    'Once the server is running, use a second terminal to run node check-c1.mjs. Each check tests one component and its direct dependencies. A blocked route returns a nonzero exit code.',
    'Use Node.js 24. From this folder, run `node server.mjs`. Open http://127.0.0.1:8787/ to list routes. No install is required.',
    '',
    'This single local process models dependency availability and provides SQLite record storage. It omits authentication, production deployment and application-specific business rules. Do not expose it publicly. Canvas snippets are excluded.',
    ...(top
      ? [
          '',
          'For an outage test set the environment variable DOWN to ' +
            top.part.id +
            ' and restart. Affected component endpoints return HTTP 503. Remove DOWN to recover.',
        ]
      : []),
    ...(stores.length
      ? [
          '',
          '## Try a record',
          '',
          line('POST /records/' + stores[0].id),
          line('Content-Type: application/json'),
          line(
            JSON.stringify(
              Object.fromEntries(
                stores[0].columns.map((c) => [
                  c.name,
                  c.type === 'TEXT' ? 'example' : 1,
                ]),
              ),
            ),
          ),
          '',
          'GET the same route to list the latest 100 records. Data stays in local.sqlite. Start in a fresh folder after schema changes.',
        ]
      : []),
    '',
    'See architecture.md for component IDs and assumptions.',
  ].join('\n');
  return {
    ...Object.fromEntries(
      parts.map((p) => ['check-' + p.id + '.mjs', componentCheck(p)]),
    ),
    'README.md': instructions,
    'architecture.md': docs,
    'server.mjs': runtime,
    'schema.sql': stores.map((s) => s.sql).join('\n\n') + '\n',
    'topology.json': JSON.stringify(
      {
        parts,
        stores: stores.map(({ id, table, columns }) => ({
          id,
          table,
          columns,
        })),
      },
      null,
      2,
    ),
  };
}
