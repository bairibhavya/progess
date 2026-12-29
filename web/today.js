const areas=['Study','Work','Personal','Health','Creative','Business']
const sayings=[
'Let one small promise shape your day.',
'Give the next ten minutes one clear purpose.',
'Start with the part you can see.',
'A quiet beginning is still a beginning.',
'Leave yourself a clear place to start tomorrow.',
'One honest attempt teaches more than a perfect plan.',
'When the task feels heavy, make the first step lighter.',
'Make room for a little progress today.',
'Write the first line. Let it be a draft.',
'Return to the work as gently as you left it.',
'Choose one thing worth finishing.',
'Give yourself permission to learn slowly.',
'Your next small decision can change the afternoon.',
'Put the first piece in place.',
'The day can begin again right here.',
'Close one open loop before you open another.',
'Practice begins where guessing ends.',
'Take a breath between effort and the next idea.',
'Make something small enough to finish today.',
'Let curiosity carry you past the first mistake.',
'Finish the sentence before you judge the page.',
'One thoughtful question can clear a busy hour.',
'Give your best attention to a single thing.',
'A shorter list leaves space for deeper work.',
'Save the idea. Stay with the task.',
'Choose the pace you can come back to.',
'When you pause, leave a note for your return.',
'Begin with five minutes you can protect.',
'Take the next step while it is still small.',
'Today’s practice is tomorrow’s starting point.',
'Rest is part of a rhythm you can keep.'
]
const icons=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M3 7H21V20H3ZM8 7V4H16V7M3 12H21','M2 5H10L12 8H22V20H2Z','M3 19V14M9 19V10M15 19V6M21 19V3','M3 3V21H22M6 15L11 10L14 13L21 6','M3 5H20V19H3ZM21 10H15V14H21Z','M4 5H20V21H4ZM4 10H20M8 3V7M16 3V7','M12 3A9 9 0 1 1 11.99 3M10 9L15 12L10 15Z','M4 6H20M4 12H20M4 18H20M8 4V8M16 10V14M10 16V20','M4 17H20L18 14V9A6 6 0 0 0 6 9V14ZM10 21H14']
function ico(i){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'}
const biz=()=>!d.fresh&&d.role!=='Personal'&&d.role!=='Student'
function menu(){
 let names=['Today','Clients','ZIP files','Leads','Performance','Money','Plan','Focus']
 $('nav').innerHTML=[0,6,7,4,...(biz()?[1,2,3,5]:[])].map(i=>(i===1?'<small>Workspace</small>':'')+button(ico(i)+names[i],'go('+i+')',page===i?'on':'')).join('')
}
const meta=(name=d.tasks[0])=>(d.details||[]).find(x=>x.title===name)||{}
function keep(title,info){d.details=[{...info,title},...(d.details||[]).filter(x=>x.title!==title)]}
function editTask(i){
 let t=d.tasks[i],a=meta(t)
 pop(i===-1?'Add a task':'Edit task',field('One concrete action','task',t)+button('Dictate task','voice()','line')+select('Space','area',areas,a.area||d.area||'Work')+field('Minutes','mins',a.mins||d.minutes,'number','required min=1 max=180')+field('Due date','date',a.date,'date','')+select('Repeat after completion','repeat',['Once','Daily','Weekdays','Weekly'],a.repeat)+field('First step or restart note','step',a.step,'text','')+(t?button('Remove','delTask('+i+')','line'):''),'Save task',x=>{
 let name=x.task.trim();if(!name||d.repeats?.some(r=>r.title===name)||d.tasks.some((s,j)=>j!==i&&s===name)){alert('Choose a unique task.');return false}
 if(i<0)d.tasks.push(name);else d.tasks[i]=name
 if(!i&&t!==name)reset()
 keep(name,{...a,...x,mins:+x.mins})
 })
}
function setup(){
 pop('Make Daymark yours',field('Your name','name',d.config?.name||'')+select('Workspace','role',['Freelancer','Team member','Student','Personal'],d.role)+select('Default space','area',areas,d.area||'Work')+field('What do you want to achieve?','aim',d.aim,'text','')+(!d.tasks.length?field('One first action','first','','text','placeholder="Optional"'):'')+field('Weekly goal in finished tasks','weekly',d.weekly||5,'number','min=1 max=500 required')+select('Best time for focus','best',['Morning','Afternoon','Evening'],d.best)+'<p>Student and Personal hide business tools. You can switch back anytime.</p>','Save profile',x=>{
 if(x.first?.trim()&&!d.tasks.length){d.tasks.push(x.first.trim());keep(d.tasks[0],{area:x.area})}d.fresh=false;d.config={...config(),name:x.name};Object.assign(d,x);filterArea='All';page=0
 })
}
let span=7,measure=0,detail='',filterArea='All'
function dateKey(offset=0){let n=new Date();n.setDate(n.getDate()+offset);return n.toLocaleDateString('sv-SE')}
function activity(n){
 let days=Array.from({length:n},(_,i)=>dateKey(i-n+1)),counts=new Map()
 for(let x of d.log)if(x.text.startsWith('Completed ·'))counts.set(x.date,(counts.get(x.date)||0)+1)
 return days.map(k=>{
 let ms=Number(d.focus?.[k]||0)
 if(d.since&&d.until){let start=new Date(k+'T00:00:00'),end=new Date(start);end.setDate(end.getDate()+1);ms+=Math.max(0,Math.min(Date.now(),d.until,+end)-Math.max(d.since,+start))}
 return [k,verified(k)/60000,counts.get(k)||0,Math.floor(ms/60000)]
 })
}
function graph(){
 let days=activity(span),val=measure+1,values=days.map(x=>x[val]),peak=Math.max(1,...values),total=values.reduce((s,x)=>s+x,0),sel=days.find(x=>x[0]===detail)||days.at(-1)
 return '<section class="card chart"><div class=row><h2 class=fill>Performance</h2>'+button(span+' days ▾','changeSpan()','line')+'</div><div class="row options">'+['Confirmed focus','Tasks done','Timer'].map((m,i)=>button(m,'measure='+i+';render()',measure===i?'soft':'mini')).join('')+'</div><b class=summary>'+(measure===0?duration(Math.round(total*60000)):total+(measure===1?' completed':' min'))+'</b>'+comparePeriod(span,val,total)+'<div class="bars '+(span===30?'dense':'')+'">'+days.map(([k,m,t,timer],i)=>{
 let v=values[i],label=new Date(k+'T12:00:00').toLocaleDateString('en',{weekday:'short'})
 return '<button class="'+(sel[0]===k?'chosen':'')+'" onclick="detail=\''+k+'\';render()" title="'+k+' · '+duration(Math.round(m*60000))+' focused · '+timer+' timed min · '+t+' tasks" aria-label="'+k+' '+(measure===0?duration(Math.round(v*60000)):v)+'"><i style="height:'+v/peak*100+'%"></i><small>'+(span===7?label:i%5?'':k.slice(-2))+'</small></button>'
 }).join('')+'</div><small aria-live=polite>'+new Date(sel[0]+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})+' · '+duration(verified(sel[0]))+' focused · '+sel[3]+' timed min · '+sel[2]+' tasks done</small>'+(total?'':'<p>'+(measure===1?'Mark a task done to see progress.':measure===2?'Timer totals include earlier Daymark sessions.':'Review a session to log focus.')+'</p>')+'</section>'
}
function changeSpan(){span=span===7?30:7;detail='';render()}
function weekly(){
 let week=activity(7),finished=week.reduce((s,x)=>s+x[2],0),goal=Number(d.weekly||5),balance={},rows=d.log.filter(x=>x.date>=dateKey(-6)&&x.text.startsWith('Completed ·'))
 for(let x of rows){let k=x.area||'Other';balance[k]=(balance[k]||0)+1}
 let days=week.filter(x=>x[2]>0).length
 return '<section class=card><div class=tag>Last seven days</div><h2>'+finished+' of '+goal+' tasks finished</h2><progress max="'+goal+'" value="'+finished+'"></progress><p>'+esc(Object.entries(balance).map(([a,n])=>a+' · '+n).join('   /   ')||'Finish a task to see your balance across spaces.')+'</p><p>'+(finished>=goal?'Goal reached. Review what helped before raising the target.':days>=3?'At this week’s average pace, roughly '+Math.ceil((goal-finished)*7/finished)+' more days to finish this many tasks.':'Log completions on three different days for a pace estimate.')+'</p>'+button('Copy progress summary','shareReview()','line')+'</section>'
}
function shareReview(){
 let w=activity(7)
 pop('Accountability update','<p>Only these totals will be copied. You choose who receives them.</p><textarea rows=4 readonly>My last 7 days in Daymark — '+w.reduce((s,x)=>s+x[2],0)+' tasks completed and '+duration(Math.round(w.reduce((s,x)=>s+x[1],0)*60000))+' confirmed focus.</textarea>'+button('Copy text','copyDraft()','solid'))
}
function queue(full=false){
 let list=d.tasks.map((t,i)=>[t,i]).filter(([t,i])=>full?filterArea==='All'||(meta(t).area||'Work')===filterArea:i>0)
 return '<section class=card><div class=row><h2 class=fill>'+(full?'Task list':'Up next')+'</h2>'+button('+ Add task','editTask(-1)','soft')+'</div>'+(full?'<label>Space<select onchange="filterArea=this.value;render()">'+['All',...areas].map(x=>'<option '+(x===filterArea?'selected':'')+'>'+x+'</option>').join('')+'</select></label>':'')+(list.slice(0,full?undefined:3).map(([t,i])=>{
 let a=meta(t)
 return row(t,(a.area||'Work')+' · '+(a.mins||d.minutes)+' min'+(a.date?' · '+a.date:'')+(a.skip?' · Deferred '+a.skip+'×':''),(i?button('Focus','swap('+i+')'):button('Done','finish()'))+button('Edit','editTask('+i+')','line'))
 }).join('')||'<p>Your next task can wait here while you focus.</p>')+(!full&&list.length>3?button('All tasks','go(6)','mini'):'')+'</section>'
}
function brain(){
 pop('Clear your mind','<label>One thought per line<textarea name=ideas rows=7 required></textarea></label>'+select('Space','area',areas,d.area||'Personal'),'Add to plan',x=>{for(let line of x.ideas.split('\n')){let t=line.trim().slice(0,160);if(t&&!d.tasks.includes(t)&&!d.repeats?.some(r=>r.title===t)){d.tasks.push(t);keep(t,{area:x.area})}}})
}
function plan(){
 return '<div class=grid>'+queue(true)+'<div><section class=card><h2>Reset the day</h2><p>Pick one realistic task for the time and energy you have left. Other tasks stay in your plan.</p>'+button('Replan','recover()','solid')+button('Brain dump','brain()','line')+'</section>'+scheduled()+weekly()+'</div></div>'
}
function recover(){
 if(!d.tasks.length)return editTask(-1)
 let selected
 function update(){
 const form=modal.querySelector('form'),time=+form.elements.time.value,low=form.elements.energy.value==='Low',limit=low?Math.min(time,5):time
 let ranked=d.tasks.map((t,i)=>({t,i,len:+(meta(t).mins||d.minutes),date:meta(t).date||'9999'})).sort((a,b)=>Number(b.date<=today())-Number(a.date<=today())||Number(b.len<=limit)-Number(a.len<=limit)||a.date.localeCompare(b.date)||(form.elements.energy.value==='High'?b.len-a.len:a.len-b.len))
 selected=ranked[0];selected.block=Math.min(limit,selected.len)
 modal.querySelector('article').innerHTML='<h2>'+esc(selected.t)+'</h2><p>'+(selected.date<=today()?'Due now. ':selected.len<=limit?'Fits your time. ':'Start with a small part. ')+selected.block+' min · '+esc(hint(selected.t))+'</p>'
 }
 pop('Rescue mode',select('Energy','energy',['Low','Steady','High'],'Steady')+select('Minutes available','time',['5','10','15','25','45','60'],'15')+'<article></article>','Start this step',()=>startAction(selected.t,selected.block));modal.querySelector('form').onchange=update;update()
}
function hint(t){
 if(!t)return 'What small step would make today easier?'
 if(meta(t).step)return meta(t).step
 if(/contact|lead|prospect|outreach|business|demo/i.test(t))return 'Choose one business and write one sentence about how you could help.'
 if(/study|learn|read|exam|practice|math|revision/i.test(t)||meta(t).area==='Study')return 'Try one question without notes. Mark the first step that feels unclear.'
 if(/write|draft|update|proposal/i.test(t))return 'Write one rough sentence about the outcome you want.'
 return 'Name the smallest visible result you can finish in this session.'
}
const obstacles=[
 ['Too little time','Try the first two minutes only. Keep the rest for later.'],
 ['Not sure how','Write down one question. Find one example and copy its first step.'],
 ['Afraid of a mistake','Create a private draft. Leave corrections for the second pass.'],
 ['Distracted','Save the distracting idea in Plan, then return to just one screen.'],
 ['Too tired','Take a break or make today a five-minute day.'],
 ['Too much planning','Close your research tabs and produce one rough attempt.'],
 ['Lost interest','Name who benefits from this task. If it no longer matters, edit your plan.'],
 ['Too many choices','Work on this one step. Revisit the queue after five minutes.']
]
function stuck(){
 const task=d.tasks[0];if(!task)return editTask(-1)
 pop('What got in the way?',select('Choose a reason','why',obstacles.map(x=>x[0]))+'<article></article>'+field('Where should you resume?','step',meta().step,'text','placeholder="Optional restart note"')+button('Take a break','deferTask(false)','line')+button('Do later','deferTask(true)','line'),'Try a smaller step',x=>record(x,0))
 function update(){let i=modal.querySelector('select').selectedIndex;modal.querySelector('article').innerHTML='<p>'+obstacles[i][1]+'</p><b>'+esc(hint(task))+'</b>'}
 function record(x,mode){
 let a=meta();keep(task,{...a,step:x.step,skip:(a.skip||0)+(mode===2?1:0),reason:x.why});pauseNow()
 log('Obstacle · '+x.why+' · '+task)
 if(mode===2){reset();d.tasks.push(d.tasks.shift());page=0}
 else if(mode===1)page=0
 else {reset();d.left=(x.why==='Too little time'?2:5)*60000;page=7;toggle()}
 }
 window.deferTask=move=>{record(Object.fromEntries(new FormData(modal.querySelector('form'))),move?2:1);modal.close();save();render()}
 modal.querySelector('select').onchange=update;update()
}
function nudge(){
 let a=meta(),n=d.log.filter(x=>x.date===today()&&x.text.startsWith('Obstacle')).length
 if(a.skip>=2)return 'You deferred this task '+a.skip+' times. Try a smaller step or change the goal.'
 if(n)return 'You logged a blocker today. Try one short session and check what changed.'
 let suggestion=learnFromSessions();if(suggestion)return suggestion
 if(d.aim)return 'Your goal is “'+d.aim+'”. Which small action today would move it forward?'
 if(d.best)return 'You prefer '+d.best.toLowerCase()+' sessions. Save a demanding task for that window.'
 return 'If a task feels too big, use “I’m stuck” to try a smaller step.'
}
function taskButtons(){
 return d.tasks.length?button(d.until?'Ⅱ Pause':'▶ '+(d.left?'Resume':'Start '+(Number(meta().mins)||d.minutes)+' min'),'focusNow()','solid')+button('✓ Done','finish()','line')+button('I’m stuck','stuck()','soft'):button('+ Set my first task','editTask(-1)','solid')
}
function focusNow(){if(!d.until)page=7;toggle()}
function face(){
 return '<section class="immersive morning"><div class=tag>Focus session</div><h1>'+esc(d.tasks[0]||'Choose one action')+'</h1><p>'+esc(hint(d.tasks[0]))+'</p><div class=dial><b id=time></b></div><div class=row>'+taskButtons()+'</div>'+button('Back to Today','go(0)','ghost')+'</section>'
}
function home(){
 let t=d.tasks[0],a=meta(),q=sayings[Math.floor(Date.parse(today())/86400000)%sayings.length],jobs=due(),urgent=jobs[0]
 let top='<section class="morning quote"><div class=tag>Thought for today</div><blockquote>“'+q+'”</blockquote></section>'
 let next='<section class="card next"><div class=row><span class="tag fill">Your next step</span>'+(t?button('Edit','editTask(0)','mini'):'')+'<b id=time></b></div><h2>'+esc(t||'Choose one thing to finish')+'</h2><p>'+esc(hint(t))+'</p><div class=row>'+taskButtons()+'</div></section>'
 let tips='<section class="card tips"><h2>Coach’s note</h2><p>'+esc(nudge())+'</p>'+button('Rescue mode','recover()')+button('5-minute day','tiny()','line')+'</section>'
 let work=biz()?'<section class=card><div class=row><h2 class=fill>Daily outreach</h2><b>'+d.leads.filter(x=>x.sent===today()).length+' / '+Number(config().goal)+'</b></div><p>'+esc(missionText())+'</p>'+button('Open leads','go(3)')+'</section>':''
 let notices=urgent&&biz()?row(urgent.txt,'Due '+urgent.date,button('Review','rescue()')):''
 return top+notices+'<div class=grid><div>'+next+(pref().layout==='Focus only'?'':pref().layout==='Outreach first'?work+queue():queue()+work)+'</div><div>'+(pref().layout==='Focus only'?'':graph())+tips+'</div></div>'
}
function tiny(){if(!d.tasks.length)return editTask(-1);if(d.until&&!confirm('Start a fresh five-minute block?'))return;reset();d.left=300000;focusNow()}
function extra(){
 return '<div class="row tools">'+button('My profile','setup()','mini')+button('Preferences','preferences()','mini')+button('Reminders','settings()','mini')+button('Privacy','privacy()','mini')+'</div>'
}
function privacy(){
 if(!cloudAvailable())return pop('Local edition','<p>Records and files stay in this browser. Clearing site data removes local copies. Keep a private backup. Dictation may use an online browser service.</p>'+button('Backup & restore','modal.close();backup()','solid'))
 pop('Your records','<p>Tasks and financial records stay in this browser unless you enable private sync. ZIP copies stay here. Dictation may use a browser speech service. Never enter account passwords or keys.</p><p>Backups contain readable private data. Download them only to a trusted device.</p>'+button('Backup & restore','modal.close();backup()','line')+button('Device sync','modal.close();syncOptions()','line')+'<p>Remove saved Daymark records for this signed-in account. Other devices keep their local copies. Disconnect those devices first.</p>'+button('Remove cloud records','eraseCloud()','line'))
}
async function eraseCloud(){
 if(busy)return alert('Wait until sync finishes.')
 if(!confirm('Permanently delete your synced Daymark data? Local records remain.'))return
 disconnect()
 try{const r=await fetch('/records',{method:'DELETE',headers:{'Content-Type':'application/json'}});if(!r.ok)throw Error();notice('Cloud copy removed')}catch{notice('Cloud deletion could not be confirmed.')}
}
