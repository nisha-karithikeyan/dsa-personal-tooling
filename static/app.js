const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,data){
 const res=await fetch('/api/'+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Arena':'1'},body:JSON.stringify(data)});
 const body=await res.json().catch(()=>({}));if(!res.ok)throw Error(body.error||'Request failed. Refresh and sign in again.');return body
}
window.onunhandledrejection=e=>{$('error').textContent=e.reason?.message || 'Something went wrong. Please try again.'};
if($('login'))$('login').onsubmit=async e=>{e.preventDefault();await api('login',Object.fromEntries(new FormData(e.target)));location.reload()};
let db,view='Library',month='',topic='',query='',runtime,active=0,chat=[];
const state=k=>db.records[k]||{};
const months=()=>Array.from({length:12},(_,i)=>i+1);
const topics=rows=>[...new Set(rows.map(r=>r.topic))];
const options=(values,selected)=>values.map(v=>'<option '+(v==selected?'selected':'')+'>'+esc(v)+'</option>').join('');
const button=r=>{
 const completed=state(r.key).done, level={E:'Easy',M:'Medium',H:'Hard'}[r.level];
 return '<button class="problem" data-entry="'+r.key+'"><span class="problem-status" aria-label="'+(completed?'Completed':'To do')+'">'+(completed?'✓':'')+'</span><span class="problem-name"><span>'+esc(r.title)+'</span><small>'+(r.ids.length?'LC '+r.ids.join(' · LC '):'Concept practice')+' · Month '+r.month+(r.star?' · Priority':'')+'</small></span><span class="difficulty '+level.toLowerCase()+'">'+level+'</span></button>';
};
async function navigate(next){if(active&&dirty()&&!confirm('Leave without saving these changes?'))return;window.destroyPythonEditor?.();active=0;db=await api('workspace');view=next;draw()}
function draw(){
 document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const title={Library:'Problem library',Map:'Mind map',Revision:'Revision',Analytics:'Your progress'}[view];
 const subtitle={Library:'348 practice entries · 12 months',Map:'Explore topics and open any problem.',Revision:'Return to saved and scheduled practice.',Analytics:'Your activity and your group’s progress.'}[view];
 $('main').innerHTML='<div class="page-head"><div><h1>'+title+'</h1><p>'+subtitle+'</p></div></div><section id="body"></section>';
 const rows=db.road;
 if(view==='Analytics'){
 renderAnalytics(rows);return}
 if(view==='Map'){
  $('body').innerHTML='<roadmap-map></roadmap-map>';
  return;
 }
 $('body').innerHTML='<div class="filters"><label>Search<input id="q" placeholder="Problem name or LeetCode ID" value="'+esc(query)+'"></label><label>Month<select id="m"><option value="">All months</option>'+options(months(),month)+'</select></label><label>Topic<select id="t"><option value="">All topics</option>'+options(topics(rows.filter(r=>!month||r.month==month)),topic)+'</select></label></div><section id="list"></section>';
 $('q').oninput=e=>{query=e.target.value;listing()};$('m').onchange=e=>{month=e.target.value;topic='';draw()};$('t').onchange=e=>{topic=e.target.value;listing()};listing()
}
function listing(){
 const rows=db.road.filter(r=>{const s=state(r.key);return (!month||month==r.month)&&(!topic||topic===r.topic)&&(r.title+' '+r.ids.join(' ')).toLowerCase().includes(query.toLowerCase())&&(view!=='Revision'||s.bookmark||s.due||s.confidence==='Learning')});
 $('list').innerHTML='<div class="list-count"><span>'+rows.length+' entries</span><span>'+rows.filter(r=>state(r.key).done).length+' complete</span></div>'+topics(rows).map(t=>'<article class="card topic-card"><div class="topic-head"><h2>'+esc(t==='ARRAYS AND STRINGS'?'Arrays and strings':t)+'</h2><small>'+rows.filter(r=>r.topic===t).length+'</small></div>'+rows.filter(r=>r.topic===t).map(r=>button(r)+(view==='Revision'&&state(r.key).due?'<small class="review-date">Review '+esc(state(r.key).due)+'</small>':'')).join('')+'</article>').join('')+(rows.length?'':'<div class="card"><h2>No matching entries</h2><p>Try another filter or bookmark a problem for revision.</p></div>');
}

let saved='';
function fields(){return {code:$('code').value,confidence:$('confidence').value,insight:$('insight').value,due:$('due').value,done:$('done').checked,bookmark:$('bookmark').checked}}
function dirty(){return $('code')&&JSON.stringify(fields())!==saved}
async function save(){
 const entry=active, snapshot=fields(), button=$('save'), status=$('status');
 button.disabled=true;
 try{
   const record=await api('entry/'+entry,snapshot);
   db.records[entry]=record;
   if(status.isConnected&&active===entry){
     saved=JSON.stringify(snapshot);
     status.textContent=dirty()?'Unsaved changes':'Saved';
   }
 }finally{button.disabled=false}
}

function caseText(){
 return JSON.stringify(db.road[active-1].practice.map(p=>[p.sampleInput,p.sampleOutput]));
}
function openEntry(k){
 if(active && dirty() && !confirm('Discard unsaved changes?')) return;
 active=k; chat=[];
 document.querySelectorAll('[data-view]').forEach(b=>{const selected=b.dataset.view==='Library';b.classList.toggle('active',selected);if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const r=db.road[k-1], s=state(k), cases=r.practice.map(p=>[p.sampleInput,p.sampleOutput]);
 const related=db.road.filter(x=>x.key!==k && x.ids.some(i=>r.ids.includes(i)));
 const links=r.urls.map((u,i)=>'<a target="_blank" rel="noopener" href="'+esc(u)+'">LC '+r.ids[i]+' ↗</a>').join(' ');
 $('main').innerHTML=`
 <div class="practice-head"><div class="breadcrumb"><button data-view="Library">Problem library</button><span>Month ${r.month} · ${esc(r.topic)}</span></div><h1>${esc(r.title)}</h1></div>
 <div class="studio">
 <section class="card task"><div class="panel-head"><h2>Question</h2><span>${links}</span></div>
 <small class="practice-label">Original practice version</small>
 ${r.practice.map(p=>practiceQuestion(p,r.practice.length>1)).join('')}
 <details class="aux"><summary>Ask tutor</summary><p class="meta">${db.model?'Includes your current code, question, cases and results.':'Practice prompts available. Connect a provider to enable AI replies.'}</p><div id="history" aria-live="polite"></div><label>Ask about your solution<textarea id="ask" rows="2"></textarea></label><button id="send">Ask tutor</button> ${db.model?'<button id="full-solution">Show full solution</button>':''}</details>
 </section>
 <div class="workbench"><section class="card"><div class="panel-head"><h2>Python editor</h2><button id="save">Save</button></div><textarea id="code" hidden></textarea><div id="python-editor"></div><div class="editor-tools"><button id="indent-code" title="Indent selected lines">Indent</button><button id="outdent-code" title="Outdent selected lines">Outdent</button><small>4 spaces · Tab / Shift+Tab</small></div><div class="editor-footer"><small>Python 3 · JSON input/output</small><small id="status" role="status">Saved locally on your server</small></div></section>
 <section class="card"><div class="panel-head"><h2>Test cases</h2><small>Included samples</small></div><div id="case-list">${cases.map(([input,expected],index)=>'<div class="fixed-case"><h3>Case '+(index+1)+'</h3><div class="fixed-case-grid"><div><small>Input</small><pre>'+esc(input)+'</pre></div><div><small>Expected output</small><pre>'+esc(expected)+'</pre></div></div></div>').join('')}</div><div class="run-bar"><h3>Results</h3><button class="primary" id="run">Run tests</button></div><pre id="result" aria-live="polite">Ready</pre></section></div></div>
 <details class="aux"><summary>Learn the approach</summary><learn-lesson entry="${k}"></learn-lesson></details><details class="aux"><summary>Progress &amp; revision</summary><div class="row"><label><input id="done" type="checkbox"> Completed</label><label><input id="bookmark" type="checkbox"> Bookmarked</label><label>Confidence <select id="confidence">${options(["","Learning","Practising","Confident"],s.confidence)}</select></label></div><label>Next revision<input type="date" id="due"></label><label>What you learned<textarea id="insight"></textarea></label><button id="save-journal">Save progress</button><p>${related.map(x=>'<button data-entry="'+x.key+'">Month '+x.month+' · '+esc(x.topic)+'</button>').join(' ')} ${r.references.map(t=>'<button data-topic="'+esc(t)+'">'+esc(t)+'</button>').join(' ')}</p></details>`;
 $('code').value=s.code??'import json\n\ndef solve(data):\n    # Implement the task described on the left.\n    pass\n\ndata = json.loads(input())\nprint(json.dumps(solve(data)))\n';
 $('done').checked=!!s.done; $('bookmark').checked=!!s.bookmark; $('due').value=s.due||''; $('insight').value=s.insight||'';
 window.mountPythonEditor($('code'),$('python-editor'));
 $('indent-code').onclick=()=>window.indentPythonEditor();
 $('outdent-code').onclick=()=>window.indentPythonEditor(true);
 saved=JSON.stringify(fields());
 $('code').oninput=()=>{$('status').textContent='Unsaved changes'};
 $('main').oninput=()=>{if($('status'))$('status').textContent='Unsaved changes'};
 $('status').textContent=s.code===undefined?'Ready to code':'Saved';
 $('save').onclick=save; $('save-journal').onclick=save; $('run').onclick=run;
 const fullSolution=$('full-solution');
 if(fullSolution)fullSolution.onclick=()=>{
   $('ask').value='Explain the full problem and show the complete Python solution.';
   $('send').click();
 };
 $('send').onclick=async()=>{
   const q=$('ask').value.trim();if(!q)return;
   const btn=$('send');btn.disabled=true;if(fullSolution)fullSolution.disabled=true;btn.textContent='Asking…';
   try{
     const turns=[...chat,{role:'user',content:q}];
     const res=await api('tutor/'+k,{messages:turns.slice(-8),code:$('code').value,output:$('result').textContent.slice(-8000)});
     if(!btn.isConnected)return;
     chat=[...turns,{role:'assistant',content:res.reply}];
     $('history').innerHTML=chat.map(t=>'<article class="chat-message"><small class="chat-role">'+ (t.role==='user'?'You':'Tutor')+'</small><div class="chat-body">'+(t.role==='assistant'?renderTutorMarkdown(t.content):'<p class="chat-user">'+esc(t.content)+'</p>')+'</div></article>').join('');
     $('ask').value='';
   }finally{btn.disabled=false;if(fullSolution)fullSolution.disabled=false;btn.textContent='Ask tutor'}
 };
 scrollTo(0,0)
}

async function execute(source,data){
 const frame=document.createElement('iframe');frame.hidden=true;frame.sandbox='allow-scripts';frame.src='/static/frame.html';
 return new Promise(resolve=>{const finish=v=>{clearTimeout(timeout);window.removeEventListener('message',receive);frame.remove();resolve(v)};
 const receive=e=>{if(e.source===frame.contentWindow)finish(e.data)};const timeout=setTimeout(()=>finish({error:'Runner timed out.'}),6500);window.addEventListener('message',receive);frame.onload=()=>frame.contentWindow.postMessage({source,data},'*');document.body.append(frame)})
}
async function run(){
 const k=active,code=$('code').value,btn=$('run'),out=$('result');btn.disabled=true;
 try{const tests=JSON.parse(caseText());if(!Array.isArray(tests)||!tests.length||tests.length>12||tests.some(t=>!Array.isArray(t)||t.length!==2||t.some(x=>typeof x!=='string')))throw Error('Provide 1–12 pairs of strings.');
 out.dataset.state='running';out.textContent='Running tests…';btn.textContent='Running…';if(!runtime)runtime=(await Promise.all(['skulpt.min.js','skulpt-stdlib.js','worker.js'].map(async n=>(await fetch('/static/'+n)).text()))).join('\n;\n');
 let passed=true,lines=[];for(const [input,expected] of tests){const v=await execute(runtime,{code,input});const ok=!v.error&&matchesPracticeOutput(v.output,expected,input);passed&&=ok;lines.push((ok?'PASS':'FAIL')+' · Case '+(lines.length+1)+'\n\nInput\n'+input+'\n\nExpected\n'+expected+'\n\nActual\n'+(v.error||v.output));out.textContent=lines.join('\n\n')}out.dataset.state=passed?'passed':'failed';await api('run/'+k,{passed})
 }catch(e){out.dataset.state='failed';out.textContent=e.message}finally{btn.disabled=false;btn.textContent='Run tests'}
}
document.onclick=e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.view)navigate(b.dataset.view);if(b.dataset.entry)openEntry(+b.dataset.entry);if(b.dataset.topic){month=b.dataset.month||'';topic=b.dataset.topic;query='';navigate('Library')}};
if($('logout')){$('logout').onclick=async()=>{if(active&&dirty()&&!confirm('Sign out without saving?'))return;await api('logout',{});location.reload()};navigate('Library')}
window.onbeforeunload=e=>{if(active&&dirty())e.preventDefault()};


const mobileExit=document.getElementById('mobile-exit');
if(mobileExit)mobileExit.onclick=()=>document.getElementById('logout').click();

function practiceQuestion(p,showTitle){
 return (showTitle?'<h3>'+esc(p.title)+'</h3>':'')+
 '<p class="brief">'+esc(p.statement)+'</p>'+
 '<h3>Sample input</h3><pre class="sample">'+esc(p.sampleInput)+'</pre>'+
 '<h3>Sample output</h3><pre class="sample">'+esc(p.sampleOutput)+'</pre>'+
 '<p class="explanation">'+esc(p.explanation)+'</p>'+
 '<details open><summary>Constraints</summary><p>'+esc(p.rules)+'</p>'+
 '<details><summary>Practice limits</summary><p>'+esc(p.bounds)+'</p></details></details>'+
 '<details><summary>Input &amp; output format</summary><p>Read one JSON object with <code>json.loads(input())</code>. The <code>problem</code> field identifies the task.</p><p>Print the answer with <code>json.dumps(result)</code>. Use the shape shown in the sample output. JSON spacing and object-key order are ignored.</p>'+
 (p.representation?'<p>'+esc(p.representation)+'</p>':'')+'</details>';
}
function renderAnalytics(rows){
 const total=Object.values(db.records).filter(s=>s.done).length;
 const runs=db.runs.reduce((a,r)=>a+r[1],0),passed=db.runs.reduce((a,r)=>a+r[2],0);
 $('body').innerHTML='<div class="grid"><article class="card"><h2>Roadmap progress</h2><div class="stat-value">'+total+' <small>/ 348</small></div><p class="meta">Practice entries completed</p><progress aria-label="Roadmap completion" max="348" value="'+total+'"></progress></article><article class="card"><h2>Test runs</h2><div class="stat-value">'+passed+' <small>/ '+runs+'</small></div><p class="meta">Runs with all entered cases passing</p></article><article class="card"><h2>Group leaderboard</h2>'+Object.entries(db.scores).sort((a,b)=>b[1]-a[1]).map(([n,s])=>'<div class="leader-row"><span>'+esc(n)+'</span><strong>'+s+' <small>complete</small></strong></div>').join('')+'</article></div><article class="card"><h2>By topic</h2>'+topics(rows).map(t=>{const list=rows.filter(r=>r.topic===t),n=list.filter(r=>state(r.key).done).length;return '<div class="topic-progress"><span>'+esc(t==='ARRAYS AND STRINGS'?'Arrays and strings':t)+'</span><small>'+n+' / '+list.length+'</small><progress aria-label="'+esc(t)+' completion" value="'+n+'" max="'+list.length+'"></progress></div>'}).join('')+'</article>';
}
function sameJSON(a,b){
 if(typeof a!==typeof b)return false;
 if(typeof a==='number'){
   if(Number.isInteger(a)&&Number.isInteger(b))return a===b;
   return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(b));
 }
 if(a===null||b===null||typeof a!=='object')return a===b;
 if(Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameJSON(a[k],b[k]));
}
function matchesPracticeOutput(actual,expected,input){
 try{
   const task=JSON.parse(input),a=JSON.parse(actual),b=JSON.parse(expected);
   if(task.problem===767&&typeof a==='string'){
     if(!a)return b==='';
     return [...a].sort().join('')===[...task.s].sort().join('')&&[...a].every((v,i)=>i===0||v!==a[i-1]);
   }
   return sameJSON(a,b);
 }catch{return actual.trimEnd()===expected.trimEnd()}
}
