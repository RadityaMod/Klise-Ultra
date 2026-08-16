const fs = require('fs');
const [resultsPath, outputPath] = process.argv.slice(2);
if (!resultsPath || !outputPath) throw new Error('Usage: node build-layers.js <results.json> <layers.json>');
const r = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
const ids = Object.values(r.nodeTypeGroups).flat();
const layers = [
  {id:'layer:delivery',name:'HTTP and Command Delivery',description:'CodeIgniter controllers, route definitions, and web or CLI entry points that receive kiosk requests and start the application.',nodeIds:[]},
  {id:'layer:presentation',name:'Kiosk Presentation',description:'Server-rendered kiosk, payment-result, and framework error views together with browser-facing presentation resources.',nodeIds:[]},
  {id:'layer:application',name:'Application and Payment Integration',description:'Shared application hooks, localization, extension points, and the Midtrans helper that support the photo-payment workflow.',nodeIds:[]},
  {id:'layer:data-runtime',name:'Data and Runtime State',description:'Database extension points and writable runtime locations used for counters, cache, logs, sessions, uploads, and persisted kiosk state.',nodeIds:[]},
  {id:'layer:config',name:'Configuration and Bootstrap',description:'CodeIgniter environment, security, service, dependency, workspace, and bootstrap settings that assemble the PHP application.',nodeIds:[]},
  {id:'layer:test',name:'Tests and Fixtures',description:'PHPUnit configuration, framework sample tests, database fixtures, support utilities, and the error-page test harness.',nodeIds:[]},
  {id:'layer:infrastructure',name:'Windows Installation and Printer Infrastructure',description:'Windows installer materials and the bundled DNP DS-RX1 driver package required to deploy the kiosk and its photo printer.',nodeIds:[]},
  {id:'layer:documentation',name:'Documentation',description:'Project, CodeIgniter, and Windows setup guides that explain installation, dependencies, operation, and troubleshooting.',nodeIds:[]}
];
const byId=Object.fromEntries(layers.map(x=>[x.id,x]));
function assign(id) {
  const p=id.slice(id.indexOf(':')+1).replace(/\\/g,'/');
  if (/^KLISE V3\/(driver|installer)\//.test(p)) return 'layer:infrastructure';
  if (/^KLISE V3\/KLISE_V3\.0\/tests\//.test(p) || /\/(phpunit\.xml\.dist|test_error_pages\.html)$/.test('/'+p)) return 'layer:test';
  if (id.startsWith('document:') && !/(public|writable)\/order_counter\.txt$/.test(p) && !/public\/robots\.txt$/.test(p)) return 'layer:documentation';
  if (/\/app\/Views\//.test(p) || /\/app\/index\.html$/.test(p) || /\/public\/robots\.txt$/.test(p)) return 'layer:presentation';
  if (/\/app\/Controllers\//.test(p) || /\/app\/Config\/(Routes|Routing)\.php$/.test(p) || /\/public\/index\.php$/.test(p) || /\/spark$/.test(p)) return 'layer:delivery';
  if (/\/writable\//.test(p) || /\/public\/order_counter\.txt$/.test(p) || /\/app\/(Database|Models)\//.test(p)) return 'layer:data-runtime';
  if (/\/app\/(Helpers|Filters|Language|Libraries|ThirdParty)\//.test(p) || /\/app\/Common\.php$/.test(p)) return 'layer:application';
  return 'layer:config';
}
for(const id of ids) byId[assign(id)].nodeIds.push(id);
const flat=layers.flatMap(l=>l.nodeIds);
const missing=ids.filter(id=>!flat.includes(id)); const dup=[...new Set(flat.filter((id,i)=>flat.indexOf(id)!==i))]; const extra=flat.filter(id=>!ids.includes(id));
if(missing.length||dup.length||extra.length||flat.length!==r.fileStats.totalFileNodes||layers.some(l=>!l.nodeIds.length)||layers.length<3||layers.length>10) throw new Error(JSON.stringify({expected:r.fileStats.totalFileNodes,actual:flat.length,missing,dup,extra,empty:layers.filter(l=>!l.nodeIds.length).map(l=>l.id)}));
fs.writeFileSync(outputPath,JSON.stringify(layers,null,2));
console.log(JSON.stringify(layers.map(l=>({id:l.id,name:l.name,count:l.nodeIds.length}))));
