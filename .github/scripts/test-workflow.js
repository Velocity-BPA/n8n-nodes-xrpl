// Writes test-workflow.json: a ready-made n8n workflow with one step for every operation of this node,
// read from the built node itself so it always matches what was built. Run after "npm run build".
const fs = require('fs');
const path = require('path');

const pkg = require(path.resolve('package.json'));
const mod = require(path.resolve(pkg.n8n.nodes[0]));
const Node = Object.values(mod).find(v => typeof v === 'function');
const d = new Node().description;
const type = pkg.name + '.' + d.name;
const typeVersion = Array.isArray(d.version) ? Math.max(...d.version) : (d.version || 1);
const props = d.properties || [];

// Does this field appear for the given resource and operation?
function shown(p, ctx) {
  const o = p.displayOptions || {};
  for (const [k, vals] of Object.entries(o.show || {})) if (k in ctx && !vals.includes(ctx[k])) return false;
  for (const [k, vals] of Object.entries(o.hide || {})) if (k in ctx && vals.includes(ctx[k])) return false;
  return true;
}
const readOnly = op => /^(get|list|search|find|read|lookup|query|fetch|count|check|validate|verify|reverse|ping|test)/i.test(String(op));

const resourceProp = props.find(p => p.name === 'resource' && Array.isArray(p.options));
const resources = resourceProp ? resourceProp.options : [{ value: undefined, name: d.displayName }];
const steps = [];
for (const r of resources) {
  const ctx = r.value === undefined ? {} : { resource: r.value };
  const opProp = props.find(p => p.name === 'operation' && Array.isArray(p.options) && shown(p, ctx));
  for (const o of (opProp ? opProp.options : [{ value: undefined, name: 'Run' }])) {
    const full = Object.assign({}, ctx, o.value === undefined ? {} : { operation: o.value });
    const required = props.filter(p => p.required && !['resource', 'operation'].includes(p.name) && shown(p, full)).map(p => p.displayName || p.name);
    steps.push({ resource: r, op: o, params: full, required, changes: !readOnly(o.value) });
  }
}

const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const nodes = [{ parameters: {}, id: id(1), name: 'Run the test', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [0, 0] }];
const targets = [];
const used = new Set();
steps.forEach((s, i) => {
  let name = (resources.length > 1 ? s.resource.name + ': ' : '') + (s.op.name || s.op.value || 'Run');
  while (used.has(name)) name += ' ';
  used.add(name);
  const notes = [
    s.changes ? 'This step changes data in your account. It is switched off. Switch it on only when you mean to run it.' : '',
    s.required.length ? 'Fill in before running: ' + s.required.join(', ') + '.' : 'Nothing to fill in.',
  ].filter(Boolean).join(' ');
  const node = { parameters: s.params, id: id(i + 10), name, type, typeVersion, position: [320, i * 140], notes, notesInFlow: true, onError: 'continueRegularOutput' };
  if (s.changes) node.disabled = true;
  nodes.push(node);
  targets.push({ node: name, type: 'main', index: 0 });
});
const needsKey = Array.isArray(d.credentials) && d.credentials.length > 0;
const guide = [
  '## Test ' + d.displayName,
  '',
  '1. Install the package in n8n (Settings, Community Nodes) and import this workflow.',
  needsKey ? '2. Open any step and choose or create its credential. Your key stays in your own n8n.' : '2. This node needs no credential.',
  '3. Each step has a note saying which fields to fill in.',
  '4. Click **Execute workflow**. Every switched-on step runs once; a step that fails shows its error and the others still run.',
  '',
  'Steps that change data are switched off. ' + steps.filter(s => s.changes).length + ' of ' + steps.length + ' steps are switched off.',
].join('\n');
nodes.push({ parameters: { content: guide, height: 300, width: 420 }, id: id(2), name: 'How to use this', type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: [-520, -80] });

const workflow = { name: 'Test ' + d.displayName, nodes, connections: { 'Run the test': { main: [targets] } }, settings: { executionOrder: 'v1' }, active: false };
fs.writeFileSync('test-workflow.json', JSON.stringify(workflow, null, 2) + '\n');
console.log('test-workflow.json: ' + steps.length + ' steps for ' + type + ', ' + steps.filter(s => s.changes).length + ' switched off');
