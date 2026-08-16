const fs=require('fs'), path=require('path');
function fail(e){console.error(e&&e.stack?e.stack:String(e));process.exit(1)}
try{
 const [inputPath,outputPath]=process.argv.slice(2); if(!inputPath||!outputPath)throw new Error('Usage: node ua-tour-analyze.js <input.json> <output.json>');
 const input=JSON.parse(fs.readFileSync(inputPath,'utf8')), nodes=input.nodes||[], edges=input.edges||[], layers=input.layers||[];
 const byId=new Map(nodes.map(n=>[n.id,n])), fanIn=Object.fromEntries(nodes.map(n=>[n.id,0])), fanOut=Object.fromEntries(nodes.map(n=>[n.id,0]));
 for(const e of edges){if(byId.has(e.source)&&byId.has(e.target)){fanOut[e.source]++;fanIn[e.target]++;}}
 const rank=(obj,key)=>nodes.map(n=>({id:n.id,[key]:obj[n.id],name:n.name})).sort((a,b)=>b[key]-a[key]||a.id.localeCompare(b.id)).slice(0,20);
 const fanInRanking=rank(fanIn,'fanIn'), fanOutRanking=rank(fanOut,'fanOut');
 const fanOutValues=nodes.map(n=>fanOut[n.id]).sort((a,b)=>a-b), fanInValues=nodes.map(n=>fanIn[n.id]).sort((a,b)=>a-b);
 const out90=fanOutValues[Math.max(0,Math.floor(fanOutValues.length*.9))]||0, in25=fanInValues[Math.max(0,Math.floor(fanInValues.length*.25))]||0;
 const entryRe=/^(index\.(ts|js|php)|main\.(ts|js|go|py|rs|cpp|c)|app\.(ts|js|py)|server\.(ts|js)|mod\.rs|manage\.py|wsgi\.py|asgi\.py|run\.py|__main__\.py|Application\.java|Main\.java|Program\.cs|config\.ru|App\.swift|Application\.kt)$/i;
 const scored=[];
 for(const n of nodes){let score=0;const p=String(n.filePath||'').replace(/\\/g,'/'), base=path.posix.basename(p), depth=p.split('/').length;
   if(n.type==='file'){if(entryRe.test(base))score+=3;if(depth<=2)score++;if(fanOut[n.id]>=out90&&fanOut[n.id]>0)score++;if(fanIn[n.id]<=in25)score++;}
   if(n.type==='document'&&base.toLowerCase()==='readme.md'&&depth===1)score+=5;else if(n.type==='document'&&/\.md$/i.test(base)&&depth===1)score+=2;
   if(score)scored.push({id:n.id,score,name:n.name,summary:n.summary||''});
 }
 const entryPointCandidates=scored.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,5);
 const codeEntry=entryPointCandidates.find(x=>byId.get(x.id)?.type==='file')||nodes.find(n=>n.type==='file'&&entryRe.test(n.name||''));
 const traversable=new Map(); for(const e of edges){if(!['imports','calls'].includes(e.type)||!byId.has(e.source)||!byId.has(e.target))continue;(traversable.get(e.source)||traversable.set(e.source,[]).get(e.source)).push(e.target);}
 const order=[],depthMap={},byDepth={};
 if(codeEntry){const q=[codeEntry.id];depthMap[codeEntry.id]=0;while(q.length){const id=q.shift(),d=depthMap[id];order.push(id);(byDepth[d]||=[]).push(id);for(const t of traversable.get(id)||[])if(depthMap[t]===undefined){depthMap[t]=d+1;q.push(t)}}}
 const nonCodeFiles={documentation:[],infrastructure:[],data:[],config:[]};
 for(const n of nodes){const v={id:n.id,name:n.name,type:n.type,summary:n.summary||''};if(n.type==='document')nonCodeFiles.documentation.push(v);else if(['service','pipeline','resource'].includes(n.type))nonCodeFiles.infrastructure.push(v);else if(['table','schema','endpoint'].includes(n.type))nonCodeFiles.data.push(v);else if(n.type==='config')nonCodeFiles.config.push(v);}
 const types=new Set(['imports','calls']), directed=new Set(edges.filter(e=>types.has(e.type)).map(e=>`${e.source}\u0000${e.target}`)), pairs=[];
 for(const e of edges){if(!types.has(e.type))continue;if(directed.has(`${e.target}\u0000${e.source}`)&&e.source<e.target)pairs.push([e.source,e.target]);}
 const clusters=[]; for(const pair of pairs){let c=new Set(pair),changed=true;while(changed&&c.size<5){changed=false;for(const n of nodes){if(c.has(n.id))continue;let connections=0;for(const x of c)if(directed.has(`${n.id}\u0000${x}`)||directed.has(`${x}\u0000${n.id}`))connections++;if(connections>=2){c.add(n.id);changed=true;if(c.size>=5)break}}}const a=[...c];let edgeCount=edges.filter(e=>a.includes(e.source)&&a.includes(e.target)).length;clusters.push({nodes:a,edgeCount});}
 const unique=[];const seen=new Set();for(const c of clusters.sort((a,b)=>b.edgeCount-a.edgeCount)){const k=[...c.nodes].sort().join('|');if(!seen.has(k)){seen.add(k);unique.push(c)}if(unique.length===10)break;}
 const nodeSummaryIndex=Object.fromEntries(nodes.map(n=>[n.id,{name:n.name,type:n.type,summary:n.summary||'',filePath:n.filePath||''}]));
 const result={scriptCompleted:true,entryPointCandidates,fanInRanking,fanOutRanking,bfsTraversal:{startNode:codeEntry?.id||null,order,depthMap,byDepth},nonCodeFiles,clusters:unique,layers:{count:layers.length,list:layers.map(({id,name,description})=>({id,name,description}))},nodeSummaryIndex,totalNodes:nodes.length,totalEdges:edges.length};
 fs.writeFileSync(outputPath,JSON.stringify(result,null,2));
}catch(e){fail(e)}
