const fs = require('fs');
const path = require('path');

function die(err) { console.error(err && err.stack ? err.stack : String(err)); process.exit(1); }
try {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) throw new Error('Usage: node ua-arch-analyze.js <input.json> <output.json>');
  const input = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  const nodes = input.fileNodes || [], imports = input.importEdges || [], allEdges = input.allEdges || [];
  const byId = new Map(nodes.map(n => [n.id, n]));
  const paths = nodes.map(n => String(n.filePath || '').replace(/\\/g, '/')).filter(Boolean);
  const split = paths.map(p => p.split('/'));
  let common = [];
  if (split.length) {
    for (let i = 0; i < Math.min(...split.map(x => x.length)); i++) {
      if (split.every(x => x[i] === split[0][i])) common.push(split[0][i]); else break;
    }
    if (common.length && paths.some(p => p.split('/').length === common.length)) common = common.slice(0, -1);
  }
  const flat = split.every(x => x.length - common.length <= 1);
  function extGroup(p) {
    const b = path.posix.basename(p).toLowerCase();
    if (/((\.test|\.spec)\.|_test\.|test_)/.test(b)) return 'test';
    if (/config|composer\.json|\.code-workspace/.test(b)) return 'config';
    return (path.posix.extname(b).slice(1) || 'root');
  }
  function groupOf(n) {
    const p = String(n.filePath || '').replace(/\\/g, '/');
    const seg = p.split('/');
    if (flat) return extGroup(p);
    return seg[common.length] || 'root';
  }
  const directoryGroups = {}, nodeTypeGroups = {}, idGroup = new Map();
  for (const n of nodes) {
    const g = groupOf(n); idGroup.set(n.id, g);
    (directoryGroups[g] ||= []).push(n.id);
    (nodeTypeGroups[n.type] ||= []).push(n.id);
  }
  const fanIn = Object.fromEntries(nodes.map(n => [n.id, 0]));
  const fanOut = Object.fromEntries(nodes.map(n => [n.id, 0]));
  const adjacency = Object.fromEntries(nodes.map(n => [n.id, []]));
  const inter = new Map(), internal = {}, involved = {}, groupImports = {};
  for (const g of Object.keys(directoryGroups)) { internal[g] = 0; involved[g] = 0; groupImports[g] = {importsFrom:[], importedBy:[]}; }
  for (const e of imports) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    fanOut[e.source]++; fanIn[e.target]++; adjacency[e.source].push(e.target);
    const a=idGroup.get(e.source), b=idGroup.get(e.target);
    involved[a]++; if (b !== a) involved[b]++; else internal[a]++;
    if (a !== b) inter.set(`${a}\u0000${b}`, (inter.get(`${a}\u0000${b}`)||0)+1);
  }
  for (const k of inter.keys()) { const [a,b]=k.split('\u0000'); if (!groupImports[a].importsFrom.includes(b)) groupImports[a].importsFrom.push(b); if (!groupImports[b].importedBy.includes(a)) groupImports[b].importedBy.push(a); }
  const cross = new Map();
  for (const e of allEdges) {
    const s=byId.get(e.source), t=byId.get(e.target); if (!s || !t) continue;
    const k=`${s.type}\u0000${t.type}\u0000${e.type}`; cross.set(k,(cross.get(k)||0)+1);
  }
  const patterns = [
    [/^(routes|api|controllers|endpoints|handlers|serializers|controller|routers|blueprints)$/i,'api'],
    [/^(services|core|lib|domain|logic|internal|signals|mailers|jobs|channels|composables)$/i,'service'],
    [/^(models|db|data|persistence|repository|entities|entity|migrations|sql|database|schema)$/i,'data'],
    [/^(components|views|pages|ui|layouts|screens)$/i,'ui'], [/^(middleware|plugins|interceptors|guards)$/i,'middleware'],
    [/^(utils|helpers|common|shared|tools|pkg|templatetags)$/i,'utility'], [/^(config|constants|env|settings|management|commands)$/i,'config'],
    [/^(__tests__|test|tests|spec|specs)$/i,'test'], [/^(types|interfaces|schemas|contracts|dtos|dto|request|response)$/i,'types'],
    [/^(hooks)$/i,'hooks'], [/^(store|state|reducers|actions|slices)$/i,'state'], [/^(assets|static|public)$/i,'assets'],
    [/^(cmd|bin)$/i,'entry'], [/^(docs|documentation|wiki)$/i,'documentation'], [/^(deploy|deployment|infra|infrastructure|k8s|kubernetes|helm|charts|terraform|tf|docker)$/i,'infrastructure'],
    [/^(\.github|\.gitlab|\.circleci)$/i,'ci-cd']
  ];
  const patternMatches = {};
  for (const g of Object.keys(directoryGroups)) { for (const [re,label] of patterns) if (re.test(g)) { patternMatches[g]=label; break; } }
  const filePatternMatches = {};
  for (const n of nodes) {
    const p=String(n.filePath||'').replace(/\\/g,'/'), b=path.posix.basename(p), l=b.toLowerCase(); let m;
    if (/((\.test|\.spec)\.|_test\.php$|test_)/i.test(b)) m='test'; else if (/\.d\.ts$/i.test(b)) m='types';
    else if (/^(index\.(ts|js)|__init__\.py)$/i.test(b)) m='entry'; else if (/^(composer\.json|cargo\.toml|go\.mod|gemfile|pom\.xml|build\.gradle)$/i.test(b)) m='config';
    else if (/^dockerfile/i.test(b)||/^docker-compose\./i.test(b)||/makefile/i.test(b)||/\.tf(vars)?$/i.test(b)) m='infrastructure';
    else if (/\.github\/workflows\//i.test(p)||/^(\.gitlab-ci\.yml|jenkinsfile)$/i.test(b)) m='ci-cd'; else if (/\.sql$/i.test(b)) m='data';
    else if (/\.(graphql|gql|proto)$/i.test(b)) m='types'; else if (/\.(md|rst|txt)$/i.test(b)) m='documentation';
    if (m) filePatternMatches[n.id]=m;
  }
  const infraFiles=nodes.filter(n=>{const p=String(n.filePath||'').toLowerCase(); return /(^|\/)(dockerfile|docker-compose|k8s|kubernetes|helm|charts|terraform|\.github\/workflows|\.gitlab-ci|jenkinsfile)|\.(tf|tfvars)$/.test(p)}).map(n=>n.filePath);
  const deploymentTopology={hasDockerfile:infraFiles.some(x=>/(^|\/)dockerfile/i.test(x)),hasCompose:infraFiles.some(x=>/docker-compose/i.test(x)),hasK8s:infraFiles.some(x=>/(k8s|kubernetes|helm|charts)/i.test(x)),hasTerraform:infraFiles.some(x=>/(terraform|\.tf)/i.test(x)),hasCI:infraFiles.some(x=>/(\.github\/workflows|\.gitlab-ci|jenkinsfile)/i.test(x)),infraFiles};
  const dataPipeline={
    schemaFiles:nodes.filter(n=>['schema','table'].includes(n.type)||/\.(sql|graphql|gql|proto)$/i.test(n.filePath||'')).map(n=>n.filePath),
    migrationFiles:nodes.filter(n=>/migrations?\//i.test((n.filePath||'').replace(/\\/g,'/'))).map(n=>n.filePath),
    dataModelFiles:nodes.filter(n=>/(^|\/)(models?|entities|repository)(\/|$)/i.test((n.filePath||'').replace(/\\/g,'/'))).map(n=>n.filePath),
    apiHandlerFiles:nodes.filter(n=>/(^|\/)(routes?|controllers?|handlers?|endpoints?)(\/|$)/i.test((n.filePath||'').replace(/\\/g,'/'))).map(n=>n.filePath)
  };
  const docs=nodes.filter(n=>n.type==='document'||/\.(md|rst|txt)$/i.test(n.filePath||''));
  const groupsWithDocs=new Set(docs.map(groupOf));
  const totalGroups=Object.keys(directoryGroups).length;
  const docCoverage={groupsWithDocs:groupsWithDocs.size,totalGroups,coverageRatio:totalGroups?groupsWithDocs.size/totalGroups:0,undocumentedGroups:Object.keys(directoryGroups).filter(g=>!groupsWithDocs.has(g))};
  const interGroupImports=[...inter].map(([k,count])=>{const [from,to]=k.split('\u0000');return{from,to,count}});
  const dependencyDirection=[]; const seen=new Set();
  for(const x of interGroupImports){const pair=[x.from,x.to].sort().join('\u0000');if(seen.has(pair))continue;seen.add(pair);const ab=inter.get(`${x.from}\u0000${x.to}`)||0,ba=inter.get(`${x.to}\u0000${x.from}`)||0;if(ab>ba)dependencyDirection.push({dependent:x.from,dependsOn:x.to});else if(ba>ab)dependencyDirection.push({dependent:x.to,dependsOn:x.from});}
  const results={scriptCompleted:true,commonPrefix:common.join('/'),directoryGroups,nodeTypeGroups,adjacency,groupAdjacency:groupImports,crossCategoryEdges:[...cross].map(([k,count])=>{const[fromType,toType,edgeType]=k.split('\u0000');return{fromType,toType,edgeType,count}}),interGroupImports,intraGroupDensity:Object.fromEntries(Object.keys(directoryGroups).map(g=>[g,{internalEdges:internal[g],totalEdges:involved[g],density:involved[g]?internal[g]/involved[g]:0}])),patternMatches,filePatternMatches,deploymentTopology,dataPipeline,docCoverage,dependencyDirection,fileStats:{totalFileNodes:nodes.length,filesPerGroup:Object.fromEntries(Object.entries(directoryGroups).map(([k,v])=>[k,v.length])),nodeTypeCounts:Object.fromEntries(Object.entries(nodeTypeGroups).map(([k,v])=>[k,v.length]))},fileFanIn:fanIn,fileFanOut:fanOut};
  fs.writeFileSync(outputPath, JSON.stringify(results,null,2));
} catch (e) { die(e); }
