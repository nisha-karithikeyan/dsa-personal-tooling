// Deterministic radial hierarchy: roadmap > month > topic > scheduled entry.
class RoadmapMap extends HTMLElement {
 connectedCallback(){
  this.innerHTML=`<section class="atlas"><div class="atlas-bar"><strong>Roadmap graph</strong><div><button data-action="out" aria-label="Zoom out">−</button><button data-action="in" aria-label="Zoom in">+</button><button data-action="fit">Overview</button><button data-action="expand">Expand</button></div></div><div class="atlas-breadcrumb" aria-label="Graph path"></div><canvas tabindex="0" aria-label="Interactive roadmap hierarchy. Drag or use arrow keys to pan, plus and minus to zoom, Home for overview. Branch buttons below provide keyboard navigation."></canvas><div class="atlas-hint">Roadmap → Month → Topic → Problem · Drag to pan · Pinch or scroll to zoom · Select to explore</div><div class="atlas-index"><div class="atlas-bar"><strong class="atlas-title" aria-live="polite"></strong><button data-action="back">Parent branch</button></div><div class="atlas-links"></div></div></section>`;
  this.canvas=this.querySelector('canvas');this.ctx=this.canvas.getContext('2d');this.nodes=[];this.dots=[];this.pointers=new Map();
  const add=(name,parent,entry=null)=>{const n={name,parent,entry,children:[],level:parent?parent.level+1:0};this.nodes.push(n);parent?.children.push(n);return n};
  this.rootNode=add('Python DSA',null);
  for(const m of months()){
   const month=add('Month '+m,this.rootNode),rows=db.road.filter(r=>r.month===m);
   for(const t of topics(rows)){const group=add(t==='ARRAYS AND STRINGS'?'Arrays and strings':t,month);for(const r of rows.filter(r=>r.topic===t))add(r.title,group,r)}
  }
  this.select(this.rootNode);
  this.querySelector('.atlas').onclick=e=>{const a=e.target.closest('[data-action]')?.dataset.action;if(a==='fit')this.select(this.rootNode);if(a==='back')this.select(this.selected.parent||this.rootNode);if(a==='in'||a==='out')this.scaleBy(a==='in'?1.3:1/1.3);if(a==='expand'){this.classList.toggle('expanded');e.target.textContent=this.classList.contains('expanded')?'Close':'Expand';this.fit()}};
  const c=this.canvas;
  c.onwheel=e=>{e.preventDefault();this.scaleBy(Math.exp(-Math.sign(e.deltaY)*.15))};
  c.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){this.select(this.rootNode);return}if(e.key==='+'||e.key==='=')this.scaleBy(1.25);if(e.key==='-')this.scaleBy(.8);this.panX+=({ArrowLeft:40,ArrowRight:-40}[e.key]||0);this.panY+=({ArrowUp:40,ArrowDown:-40}[e.key]||0);this.paint()};
  const pos=e=>({x:e.clientX,y:e.clientY}),distance=()=>{const [a,b]=this.pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,pos(e));this.start=pos(e);this.drag=this.pointers.size>1};
  c.onpointermove=e=>{const old=this.pointers.get(e.pointerId);if(!old){this.hover=this.hit(e);c.title=this.hover?.name||'';this.paint();return}const d=this.pointers.size===2?distance():0;this.pointers.set(e.pointerId,pos(e));if(d){this.drag=true;this.scaleBy(distance()/d);return}if(Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>4)this.drag=true;if(this.drag){this.panX+=e.clientX-old.x;this.panY+=e.clientY-old.y;this.paint()}};
  c.onpointerup=e=>{this.pointers.delete(e.pointerId);if(!this.drag){const n=this.hit(e);if(n)this.select(n)}};
  c.onpointercancel=e=>{this.pointers.delete(e.pointerId);this.drag=true};c.onpointerleave=()=>{this.hover=null;this.paint()};
  this.themeHandler=()=>this.paint();window.addEventListener('themechange',this.themeHandler);this.observer=new ResizeObserver(()=>this.fit());this.observer.observe(c);
 }
 disconnectedCallback(){this.observer?.disconnect();window.removeEventListener('themechange',this.themeHandler)}
 hit(e){const r=this.canvas.getBoundingClientRect();return this.dots.map(p=>({p,d:Math.hypot(e.clientX-r.left-p.x,e.clientY-r.top-p.y)})).filter(h=>h.d<Math.max(12,h.p.r+4)).sort((a,b)=>a.d-b.d)[0]?.p.n}
 select(n){
  this.selected=n;this.hover=null;this.visible=[];
  // Each focused branch gets its own evenly spaced radial layout.
  const count=node=>node.children.length?node.children.reduce((s,c)=>s+count(c),0):1;
  const layout=(node,start,end,depth)=>{node.x=Math.cos((start+end)/2)*depth*150;node.y=Math.sin((start+end)/2)*depth*150;this.visible.push(node);let angle=start;const total=node===this.rootNode?node.children.length:count(node);for(const child of node.children){const span=(end-start)*(node===this.rootNode?1:count(child))/total;layout(child,angle+.012,angle+span-.012,depth+1);angle+=span}};
  layout(n,-Math.PI/2,Math.PI*1.5,0);
  const path=[];for(let p=n;p;p=p.parent)path.unshift(p);
  const crumbs=this.querySelector('.atlas-breadcrumb');crumbs.replaceChildren();for(const [i,p] of path.entries()){if(i)crumbs.append(document.createTextNode(' / '));const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>this.select(p);b.disabled=p===n;crumbs.append(b)}
  this.querySelector('.atlas-title').textContent=n.entry?n.name:`${n.name} · ${count(n)} practice entries`;
  this.querySelector('[data-action=back]').hidden=!n.parent;
  const list=this.querySelector('.atlas-links');list.replaceChildren();
  if(n.entry){const b=document.createElement('button');b.className='primary';b.textContent='Open problem';b.dataset.entry=n.entry.key;list.append(b);
   const related=this.nodes.filter(x=>x.entry&&x!==n&&x.entry.ids.some(id=>n.entry.ids.includes(id)));for(const x of related){const b=document.createElement('button');b.textContent='Revisit · Month '+x.entry.month+' · '+x.entry.topic;b.onclick=()=>this.select(x);list.append(b)}
  }else for(const child of n.children){const b=document.createElement('button');b.textContent=(child.entry&&state(child.entry.key).done?'✓ ':'')+child.name;b.onclick=()=>this.select(child);list.append(b)}
  this.fit();
 }
 fit(){const radius=Math.max(150,...this.visible.map(n=>Math.hypot(n.x,n.y)));this.zoom=Math.max(.2,Math.min(this.canvas.clientWidth-100,this.canvas.clientHeight-90)/(radius*2));this.panX=0;this.panY=0;this.paint()}
 scaleBy(f){this.zoom=Math.max(.12,Math.min(8,this.zoom*f));this.paint()}
 paint(){
  const c=this.canvas,ctx=this.ctx,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio,2);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const style=getComputedStyle(document.documentElement),value=k=>style.getPropertyValue(k).trim(),accent=value('--accent'),text=value('--text'),muted=value('--muted'),heading=value('--heading');
  const coords=new Map(this.visible.map(n=>[n,{n,x:w/2+this.panX+n.x*this.zoom,y:h/2+this.panY+n.y*this.zoom,r:n===this.selected?9:n.entry?(this.selected.level===0?1.5:3):5}]));
  const focus=new Set();for(let n=this.hover;n;n=n.parent)focus.add(n);
  for(const [n,p] of coords){const parent=coords.get(n.parent);if(!parent)continue;ctx.globalAlpha=this.hover?(focus.has(n)?.95:.10):n.entry?.20:.38;ctx.strokeStyle=focus.has(n)?accent:muted;ctx.lineWidth=focus.has(n)?1.7:.8;ctx.beginPath();ctx.moveTo(parent.x,parent.y);ctx.lineTo(p.x,p.y);ctx.stroke()}
  for(const [n,p] of coords){ctx.globalAlpha=this.hover&&!focus.has(n)?.35:1;ctx.fillStyle=n===this.selected?heading:focus.has(n)||n.entry&&state(n.entry.key).done?accent:muted;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();if(n===this.selected||n===this.hover){ctx.globalAlpha=.4;ctx.strokeStyle=accent;ctx.beginPath();ctx.arc(p.x,p.y,p.r+5,0,Math.PI*2);ctx.stroke()}}
  ctx.globalAlpha=1;const occupied=[];
  const candidates=[this.hover,this.selected,...this.visible.filter(n=>(!n.entry||this.selected.level>=2||this.zoom>1.1)&&(w>=600||this.selected.level>0||n.level<=1)).sort((a,b)=>a.level-b.level)].filter((n,i,a)=>n&&a.indexOf(n)===i);
  for(const n of candidates){const p=coords.get(n);if(!p)continue;ctx.font=(n===this.selected?'600 ':'400 ')+'12px Inter, sans-serif';let label=n.name;const max=Math.min(220,w-24);while(ctx.measureText(label).width>max&&label.length>4)label=label.slice(0,-2);if(label!==n.name)label+='…';const tw=ctx.measureText(label).width,x=Math.max(8,Math.min(w-tw-8,p.x-tw/2)),y=p.y+p.r+18;
   if(p.x<0||p.x>w||y<16||y>h-8||occupied.some(b=>x<b.x+b.w+8&&x+tw+8>b.x&&Math.abs(y-b.y)<19))continue;occupied.push({x,y,w:tw});ctx.globalAlpha=this.hover&&!focus.has(n)?.4:1;ctx.fillStyle=value('--code');ctx.fillRect(x-3,y-12,tw+6,16);ctx.fillStyle=n===this.selected?heading:text;ctx.fillText(label,x,y)
  }ctx.globalAlpha=1;this.dots=[...coords.values()];
 }
}
customElements.define('roadmap-map',RoadmapMap);
