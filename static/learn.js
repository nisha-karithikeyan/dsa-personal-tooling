class LearnLesson extends HTMLElement {
 async connectedCallback(){
  this.innerHTML='<p>Loading walkthrough…</p>';
  try {
   const data=await (await fetch('/static/lessons.json')).json();
   if(!this.isConnected)return;
   this.lessons=data[this.getAttribute('entry')];this.lesson=0;this.step=0;
   this.render();
  }catch{this.textContent='Walkthrough could not load. Refresh to retry.'}
 }
 disconnectedCallback(){clearInterval(this.timer)}
 render(){
  const l=this.lessons[this.lesson],s=l.steps[this.step];
  this.innerHTML='<div class="learn-meta"><p><strong>Question type</strong> '+esc(l.type)+'</p><p><strong>Core DSA</strong> '+esc(l.concept)+'</p><p><strong>Example input</strong> '+esc(l.input)+'</p></div><div class="learn-stage">'+(s.visual||s.state).split(' / ').map(row=>'<div class="learn-row">'+row.split(' ').map(v=>'<span class="'+(v.startsWith('*')?'lit':'')+'">'+esc(v.replace(/^\*/,''))+'</span>').join('')+'</div>').join('')+'</div><h3>'+esc(s.state)+'</h3><p aria-live="polite">'+esc(s.why)+'</p><div class="row"><button data-act="prev">Previous</button><button data-act="play">'+(this.timer?'Pause':'Play')+'</button><button data-act="next">Next</button><span>Step '+(this.step+1)+' of '+l.steps.length+'</span></div><details><summary>Complete workflow</summary><ol>'+l.steps.map(x=>'<li><strong>'+esc(x.state)+'</strong><p>'+esc(x.why)+'</p></li>').join('')+'</ol></details>';
  this.querySelector('[data-act=prev]').disabled=this.step===0;
  this.querySelector('[data-act=next]').disabled=this.step===l.steps.length-1;
  if(this.lessons.length>1){const b=document.createElement('button');b.textContent='Switch problem';b.onclick=()=>{this.stop();this.lesson=(this.lesson+1)%this.lessons.length;this.step=0;this.render()};this.append(b)}
  this.onclick=e=>{const a=e.target.dataset.act;if(!a)return;if(a==='play'){if(this.timer)this.stop();else{if(this.step===l.steps.length-1)this.step=0;this.timer=setInterval(()=>{this.step++;if(this.step>=l.steps.length-1){this.step=l.steps.length-1;this.stop()}this.render()},3000)}}else{this.stop();this.step+=a==='next'?1:-1}this.render()};
 }
 stop(){clearInterval(this.timer);this.timer=null}
}
customElements.define('learn-lesson',LearnLesson);
