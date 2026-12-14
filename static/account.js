const accountDialog = document.getElementById('account-dialog');
let accountData;
let editingInterview = null;
const displayDate = value => new Date(value + 'T12:00:00').toLocaleDateString(undefined, {day:'numeric',month:'short',year:'numeric'});
const dailyPace = value => value.toLocaleString(undefined, {maximumFractionDigits:2});

async function refreshAccount() {
  accountData = await api('account');
  renderAccount();
}
function renderAccount() {
  const a = accountData, plan = a.plan;
  document.getElementById('account-name').textContent = a.name;
  document.getElementById('account-content').innerHTML = `
    <div class="account-stats">
      <div><strong>${a.completed}<small> / ${a.total}</small></strong><span>Entries completed</span></div>
      <div><strong>${a.streak}<small> days</small></strong><span>Practice streak</span></div>
      <div><strong>${a.due}</strong><span>Reviews due</span></div>
    </div>
    <section class="account-section"><div class="panel-head"><h3>Last 14 days</h3><span class="meta">${a.recent} completed</span></div>
      <div class="activity-strip" aria-label="Practice activity over the last 14 days">${a.activity.map(day=>'<span class="'+(day.active?'active':'')+'" title="'+esc(displayDate(day.date))+' · '+(day.active?'Practised':'No activity')+'"><span class="sr-only">'+esc(day.date)+' '+(day.active?'Practised':'No activity')+'</span></span>').join('')}</div>
      <p class="meta">Estimated pace · <strong>${dailyPace(a.pace)} entries/day</strong></p>
    </section>
    <section class="account-section"><div class="panel-head"><h3>Preparation plan</h3></div>
      ${plan ? `
        <div class="focus-target"><strong>${esc(plan.company)}</strong><span>${esc(plan.role || 'Interview')} · ${displayDate(plan.date)}</span></div>
        <div class="pace-grid">
          <div><strong>${dailyPace(plan.required)}</strong><span>Required entries/day</span></div>
          <div><strong>${plan.days}</strong><span>Calendar days, including today</span></div>
        </div>
        <progress aria-label="Interview preparation target" max="${plan.target}" value="${Math.min(a.completed,plan.target)}"></progress>
        <p>${plan.remaining ? plan.remaining+' more entries to reach your target of '+plan.target+'.' : 'Your completion target is reached.'}</p>
        <p class="plan-status">${plan.on_track === null ? 'Complete entries to establish a pace estimate.' : plan.on_track ? 'Current pace meets this target.' : 'Current pace falls short of this target.'}</p>
        ${plan.remaining ? '<p class="meta">Daily guide · '+plan.daily_target+' entries. '+(plan.forecast?'Estimated target date · '+displayDate(plan.forecast):'An estimated target date will appear after your first recent completion.')+'</p>' : ''}
      ` : '<p class="meta">Add an upcoming interview to calculate the pace needed for your target.</p>'}
      <details><summary>How estimates work</summary><p class="meta">Estimated pace uses entries currently marked complete in the last 14 calendar days, divided by 14. Required pace divides the remaining target by days through the interview date, including today. Repeated roadmap entries count separately. Streaks include test runs or completed entries. Dates use Asia/Kolkata. These estimates assume your recent pace continues.</p></details>
    </section>
    <section class="account-section"><div class="panel-head"><h3>Interview targets</h3><button id="new-interview">Add interview</button></div>
      <div id="interview-list">${a.interviews.length?a.interviews.map(i=>`
        <article class="interview-item"><div><strong>${esc(i.company)}</strong><p class="meta">${esc(i.role || 'Interview')} · ${displayDate(i.date)}</p><small>Target ${i.target} entries${i.date<a.today?' · Past date':i.pinned?' · Pinned':''}</small></div>
          <div class="row">${i.date>=a.today?'<button data-pin="'+i.id+'" '+(i.pinned?'disabled':'')+'>'+(i.pinned?'Pinned':'Pin')+'</button>':''}<button data-edit="${i.id}">Edit</button><button data-remove="${i.id}">Remove</button></div></article>
      `).join(''):'<p class="meta">Keep company, role and interview dates together here.</p>'}</div>
      <form id="interview-form" hidden>
        <h3 id="interview-form-title">Add interview</h3>
        <label>Company<input name="company" maxlength="80" required autocomplete="organization"></label>
        <label>Role <small>optional</small><input name="role" maxlength="100" autocomplete="organization-title"></label>
        <div class="form-pair"><label>Interview date<input name="date" type="date" min="2000-01-01" max="2100-12-31" required></label><label>Total completion target<input name="target" type="number" min="1" max="${a.total}" required></label></div>
        <p class="meta">Target counts your completed roadmap entries, including previous progress.</p>
        <label class="pin-check"><input name="pinned" type="checkbox"> Pin as my preparation focus</label>
        <div class="row"><button type="submit" class="primary">Save interview</button><button type="button" id="cancel-interview">Cancel</button></div>
      </form>
    </section>`;
  document.getElementById('new-interview').onclick = () => editInterview(null);
  document.getElementById('cancel-interview').onclick = () => document.getElementById('interview-form').hidden = true;
  document.getElementById('interview-form').onsubmit = async event => {
    event.preventDefault();
    const form=event.target, submit=form.querySelector('[type=submit]');
    submit.disabled=true;
    try {
      const payload=Object.fromEntries(new FormData(form));
      payload.target=Number(payload.target);payload.pinned=form.elements.pinned.checked;
      if(editingInterview)payload.id=editingInterview.id;
      await api('account/interviews',payload);await refreshAccount();accountNotice('Interview saved.');
    } catch(error) { accountNotice(error.message); }
    finally { submit.disabled=false; }
  };
  document.getElementById('interview-list').onclick = async event => {
    const button=event.target.closest('button');if(!button)return;
    const id=button.dataset.edit||button.dataset.pin||button.dataset.remove;
    const item=a.interviews.find(i=>i.id===id);if(!item)return;
    if(button.dataset.edit){editInterview(item);return}
    if(button.dataset.remove&&!confirm('Remove this interview target?'))return;
    button.disabled=true;
    try{
      if(button.dataset.pin)await api('account/interviews',{...item,pinned:true});
      else await api('account/interviews/'+id+'/remove',{});
      await refreshAccount();accountNotice(button.dataset.pin?'Preparation focus updated.':'Interview removed.');
    }catch(error){accountNotice(error.message);button.disabled=false}
  };
}
function accountNotice(message) {
  document.getElementById('account-notice').textContent=message;
}
function editInterview(item) {
  editingInterview=item;
  const form=document.getElementById('interview-form');
  form.hidden=false;form.reset();
  form.elements.company.value=item?.company||'';
  form.elements.role.value=item?.role||'';
  form.elements.date.value=item?.date||'';
  form.elements.target.value=item?.target||accountData.total;
  form.elements.pinned.checked=item?Boolean(item.pinned):!accountData.interviews.some(i=>i.pinned&&i.date>=accountData.today);
  document.getElementById('interview-form-title').textContent=item?'Edit interview':'Add interview';
  form.elements.company.focus();form.scrollIntoView({block:'nearest'});
}
if(accountDialog){
  document.getElementById('account-button').onclick=async()=>{
    accountDialog.showModal();
    document.getElementById('account-content').innerHTML='<p>Loading your account…</p>';
    accountNotice('');
    try {await refreshAccount()}catch(error){accountNotice(error.message)}
  };
  document.getElementById('account-close').onclick=()=>accountDialog.close();
  accountDialog.addEventListener('click',event=>{if(event.target===accountDialog){const r=accountDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)accountDialog.close()}});
}
