const pref=()=>JSON.parse(localStorage.dayprefs||'{}'),option=(k,v)=>localStorage.dayprefs=JSON.stringify({...pref(),[k]:v})
const config=()=>({name:'Bhavya',goal:3,target:0,niche:'Jewellery rentals',city:'Vijayawada',length:45,...d.config})
const money=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2})
const profile=c=>d.profiles?.find(x=>x.client===c)||{}
const sum=arr=>arr.reduce((a,b)=>a+Number(b.amount),0)
const paid=c=>sum((d.entries||[]).filter(x=>x.client===c&&x.type==='Received'))
const owed=c=>Math.max(0,Number(profile(c).fee||0)-paid(c))
function stats(arr){return '<div class=stats>'+arr.map(([label,v])=>'<div><small>'+esc(label)+'</small><b class=metric>'+esc(v)+'</b></div>').join('')+'</div>'}
function preferences(){
 let a=config()
 pop('Personalise',field('Name','name',a.name)+select('Appearance','theme',['Light','Dark','System'],pref().theme)+select('Today layout','layout',['All cards','Focus only','Outreach first'],pref().layout)+select('When I leave Daymark during focus','guardian',['Stay quiet','Check in when I return'],pref().guardian)+select('Voice input language','lang',['English','Telugu'],pref().lang)+'<p>Return checks use tab visibility after 30 seconds away. Other apps are never inspected.</p>','Save preferences',x=>{d.config={...a,name:x.name};localStorage.dayprefs=JSON.stringify({...pref(),...x});theme()})
}
function theme(){document.body.classList.toggle('dark',pref().theme==='Dark'||pref().theme==='System'&&matchMedia('(prefers-color-scheme: dark)').matches)}
function voice(){
 const S=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!S)return alert('Use keyboard dictation in this browser.')
 if(!confirm('Your browser may process speech online. Dictate a task only, without any client secrets.'))return
 const input=modal.querySelector('[name=task]'),r=new S()
 r.lang=pref().lang==='Telugu'?'te-IN':'en-IN'
 r.onresult=e=>input.value=e.results[0][0].transcript.slice(0,160)
 r.onerror=()=>alert('Microphone unavailable. Type your idea instead.')
 r.start()
}
function pauseNow(){if(d.until){track();d.left=Math.max(1,d.until-Date.now());delete d.until}}
let away=0
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){away=Date.now();return}
 if(away&&Date.now()-away>30000&&pref().guardian==='Check in when I return'&&d.until>Date.now()&&!modal.open)guardian()
 away=0
})
function guardian(i=0){
 pop('Stay with this task?', '<p>'+esc(d.tasks[0])+'</p>'+button('Continue working','modal.close()','solid')+button('Save an idea for later','modal.close();editTask(-1)','choice line')+button('Take a break','pauseNow();log("Break");modal.close();render()','choice line')+button('Change priority','modal.close();'+(i?'chooseTask('+i+')':'recover()'),'choice line'))
}
function chooseTask(i){reset();d.tasks.unshift(...d.tasks.splice(i,1));save();go(0)}
function startAction(task,min){
 if(d.until&&task!==d.tasks[0]&&!confirm('Switch focus? Your previous task will stay in Later.'))return false
 reset();d.tasks=[task,...d.tasks.filter(t=>t!==task)]
 d.left=min*60000;page=7;toggle()
}
function due(){
 const list=[]
 d.clients.forEach(c=>{let p=profile(c)
 for(let [date,txt,min] of [[p.deadline,p.pending,20],[p.renew,'Check domain renewal',10],[p.due,owed(c)?'Follow up on '+money(owed(c)):null,5]])if(date&&date<=today()&&txt)list.push({date,txt:c+' · '+txt,min})})
 d.leads.forEach(a=>{if(a.next&&a.next<=today()&&!['Won','Closed'].includes(a.stage)&&a.sent!==today())list.push({date:a.next,txt:'Follow up with '+a.name,min:5})})
 return list.sort((a,b)=>a.date.localeCompare(b.date))
}
function rescue(){
 let choice
 function update(){
 const n=+modal.querySelector('select').value, biz=d.leads.find(x=>!x.sent&&!['Closed','Won'].includes(x.stage))
 choice=due().find(x=>x.min<=n)||due()[0]||(d.leads.filter(l=>l.sent===today()).length<config().goal?{txt:biz?'Contact '+biz.name:'Find one '+config().niche+' business in '+config().city+' on '+(d.channel||'Google Maps')+' and offer a demo',min:10}:{txt:d.tasks[0]||'Choose tomorrow’s first action',min:n})
 modal.querySelector('article').innerHTML='<p>'+esc(choice.date?'Due '+choice.date:'Suggested next step')+'</p><h2>'+esc(choice.txt)+'</h2><p>'+Math.min(n,choice.min)+' minute focus block</p>'
 }
 pop('Rescue mode',select('Minutes available','mins',['5','10','20','45'],'20')+'<article></article>','Start now',x=>startAction(choice.txt,Math.min(+x.mins,choice.min)))
 modal.querySelector('select').onchange=update;update()
}
function profileEdit(){
 let a=profile(client)
 pop('Project · '+esc(client),['Website','GitHub','Vercel','Supabase','Assets'].map(k=>field(k+' link',k,a[k],'url','placeholder="https://" pattern="https://.+"')).join('')+field('Next change','pending',a.pending,'text','')+field('Deadline','deadline',a.deadline,'date','')+field('Domain renewal','renew',a.renew,'date','')+field('Project fee ₹','fee',a.fee||0,'number','required min=0 step=0.01')+field('Payment due','due',a.due,'date','')+'<label>Conversation notes<textarea rows=4 name=notes>'+esc(a.notes)+'</textarea></label><p>Use public or dashboard links only. No access tokens or secrets.</p>','Save project',x=>{d.profiles=[{...x,client},...(d.profiles||[]).filter(v=>v.client!==client)]})
}
function workspace(){
 let p=profile(client)
 $('#records').insertAdjacentHTML('beforeend','<div class=item><h2>Project details</h2><p class=row>'+['Website','GitHub','Vercel','Supabase','Assets'].map(k=>/^https:\/\//i.test(p[k])?'<a rel="noreferrer" target="_blank" href="'+esc(p[k])+'">'+k+'</a>':'').join(' ')+'</p>'+button('Edit project','profileEdit()','solid')+(p.pending?row(p.pending,p.deadline||'No deadline',button('Finish','completeChange()')):'')+(p.renew?row('Domain renewal',p.renew):'')+'<p style="white-space:pre-wrap">'+esc(p.notes)+'</p></div>')
 $('#side').insertAdjacentHTML('afterbegin','<h2>Project balance</h2>'+stats([['Received',money(paid(client))],['Pending',money(owed(client))]])+'<p>'+esc(p.due?'Payment due '+p.due:'')+'</p>'+button('Record payment','entry()','solid')+'<div class=item></div>')
}
function completeChange(){let p=profile(client);log('Completed · '+client+' · '+p.pending);p.pending=p.deadline='';save();render()}
function entry(i=-1){
 let a=d.entries?.[i]||{}
 pop('Money record',select('Type','type',['Received','Expense','Subscription'],a.type)+select('Project','client',[...d.clients,'General'],a.client||client)+field('Amount ₹','amount',a.amount,'number','min=0.01 step=0.01 required')+field('Paid on','date',a.date||today(),'date','required max="'+today()+'"')+field('Description','note',a.note,'text','')+field('Next renewal if applicable','renew',a.renew,'date','')+(i>=0?button('Remove','removeEntry('+i+')','line'):''),'Save record',x=>{x.id=a.id||uid();d.entries??=[];if(i<0)d.entries.unshift(x);else d.entries[i]=x})
}
function removeEntry(i){if(confirm('Remove this transaction?')){d.entries.splice(i,1);save();modal.close();render()}}
function finance(){
 let month=today().slice(0,7),e=d.entries||[],m=e.filter(x=>x.date.startsWith(month)),income=sum(m.filter(x=>x.type==='Received')),cost=sum(m)-income,target=config().target
 main.innerHTML+='<section class=card><div class=row><h2 class=fill>'+new Date().toLocaleDateString('en-IN',{month:'long',year:'numeric'})+'</h2>'+button('Set monthly goal','goal()')+'</div>'+stats([['Received',money(income)],['Spent',money(cost)],['Net',money(income-cost)],['Goal',money(target)],['All outstanding',money(d.clients.reduce((a,c)=>a+owed(c),0))],['Open leads',money(d.leads.reduce((s,l)=>s+(!['Won','Closed'].includes(l.stage)?Number(l.value||0):0),0))]])+(target>0?'<progress max="'+Number(target)+'" value="'+income+'"></progress>':'')+'</section><div class=grid><section class=card><h2>All transactions</h2>'+(e.map((x,i)=>row(x.type+' · '+money(x.amount),x.client+' · '+x.date+' '+x.note,button('Edit','entry('+i+')'))).join('')||'<p>Record your first payment or expense.</p>')+'</section><section class=card><h2>Balances & renewals</h2>'+d.clients.map((c,i)=>row(c,money(owed(c))+' pending · '+(profile(c).due||'No due date')+(profile(c).renew?' · Domain '+profile(c).renew:''),button('Open','client=d.clients['+i+'];go(1)'))).join('')+e.map((x,i)=>x.renew?row(x.note||x.type,'Renewal · '+x.renew,button('Review','entry('+i+')')):'').join('')+'</section></div>'
}
function goal(){pop('Monthly income',field('Goal ₹','target',config().target,'number','required min=0'),'Save',x=>d.config={...config(),target:+x.target})}
function mission(){
 let a=config()
 pop('Daily mission',field('Business type','niche',a.niche)+field('City','city',a.city)+field('One channel','channel',d.channel||'Google Maps')+field('Daily contacts','goal',a.goal,'number','required min=1 max=100')+field('Minutes','length',a.length,'number','required min=1 max=180'),'Save mission',x=>{d.channel=x.channel;d.config={...a,...x,goal:+x.goal,length:+x.length}})
}
function missionText(){let a=config();return a.niche+' · '+a.city+' · '+(d.channel||'Google Maps')}
function outreach(){
 const a=config(),sent=d.leads.filter(l=>l.sent===today()).length
 return '<section class=card><div class=row><h2 class=fill>'+esc(missionText())+'</h2>'+button('Edit mission','mission()')+button('Start '+a.length+' min','launchMission()','solid')+'</div>'+stats([['Identified today',d.leads.filter(x=>x.added===today()).length],['Sent today',sent+' / '+a.goal],...['Replied','Demo shared','Won'].map(k=>[k+' · current',d.leads.filter(l=>l.stage===k).length])])+'<progress value="'+sent+'" max="'+a.goal+'"></progress><p>Only confirmed contacts count. Stages show your entire pipeline.</p></section>'
}
function launchMission(){startAction('Offer a website demo · '+missionText(),config().length)}
function promptNow(h=new Date().getHours(),generic=false){
 if(!biz())return h<12?'What is your first small step?':h<17?'What is getting in the way?':'What did you finish today?'
 if(!generic&&due().length)return 'Review your overdue work'
 if(h<10)return 'What will you finish first?'
 if(h<13)return 'Have you contacted a business today?'
 if(h<15)return 'What did you finish this morning?'
 if(h<17)return 'Is a client waiting for a follow-up?'
 if(h<19)return 'What moved a project forward?'
 return 'Review your day and choose tomorrow’s first task'
}
function report(){
 let rows=d.log.filter(l=>l.date===today()),t=d.focus?.[today()]||0
 if(d.since)t+=Math.max(0,Math.min(Date.now(),d.until)-Math.max(new Date().setHours(0,0,0,0),d.since))
 return '<section class=card><h2>Today’s review</h2>'+stats([['Confirmed focus',duration(verified(today()))],['Timer minutes',Math.floor(t/60000)],['Tasks done',rows.filter(r=>r.text.startsWith('Completed ·')).length],['Distractions logged',rows.filter(r=>r.text.startsWith('Got distracted')).length],...(biz()?[['Contacts',d.leads.filter(x=>x.sent===today()).length],['Received',money(sum((d.entries||[]).filter(x=>x.type==='Received'&&x.date===today())))]]:[])] )+'<p>Next up · '+esc((biz()&&due()[0]?.txt)||d.tasks[0]||'Add a task for tomorrow')+'</p>'+button('Choose a task','recover()')+'</section>'
}
function dashboard(){
 let a=config(),n=due(),b=$('.hero')
 b.insertAdjacentHTML('afterend','<div class="strip row">'+button('✧ Rescue mode','rescue()','solid')+button('+ Quick task','editTask(-1)','line')+button('Daily review','go(4)','line')+button('Start outreach','go(3)','line')+'</div>')
 if(n.length)b.insertAdjacentHTML('afterend',row(n[0].txt,'Due '+n[0].date,button('Review','rescue()')))
 let g=$('.grid')
 if(pref().layout==='Focus only')g.remove()
 if(pref().layout==='Outreach first')g.prepend(g.lastElementChild)
}
function clean(s){return s.toLowerCase().replace(/[^a-z0-9]/g,'')}
function suggest(f){
 let name=clean(f.name)
 return [...d.clients].sort((a,b)=>b.length-a.length).find(c=>clean(c).length>=3&&name.includes(clean(c)))||client
}
function version(name){return Number(name.match(/(?:^|[ _.-])v(?:ersion)?[ _.-]?(\d+)/i)?.[1]||0)}
function category(f){return /frames?|assets?|images?|photos?|logos?/i.test(f.name)?'Assets':'Website'}
function labelFile(x){
 let cat=x.cat||category(x.file),v=version(x.file.name),group=files.filter(y=>y.client===x.client&&(y.cat||category(y.file))===cat)
 group.sort((a,b)=>version(b.file.name)-version(a.file.name)||b.file.lastModified-a.file.lastModified)
 return cat+' · '+(group[0]===x?'Latest by version/date':'Previous')+' · '
}
async function organize(e){
 let list=Array.from(e.target.files).filter(f=>/\.zip$/i.test(f.name));e.target.value=''
 if(!list.length)return notice('No ZIPs found')
 const data=list.map(f=>({file:f,client:suggest(f),cat:category(f)}))
 pop('Review ZIP copies','<p>Check suggestions before saving. Matching content within a client is skipped. Originals stay in place.</p>'+data.map((x,i)=>'<div class=item><b class=wrap>'+esc(x.file.name)+'</b>'+select('Client','c'+i,d.clients,x.client)+select('Group','g'+i,['Website','Assets','Other'],x.cat)+'<label><input style="width:auto" type=checkbox checked name=k'+i+'> Copy this ZIP</label></div>').join('')+button('Save selected copies','copyZips()','solid'))
 windowProgress(data)
}
function windowProgress(data){
 window.copyZips=async()=>{
 const f=new FormData(modal.querySelector('form'));modal.close()
 let count=0,skip=0
 try{
 for(let [i,x] of data.entries()){
 if(!f.get('k'+i))continue
 x.client=f.get('c'+i);x.cat=f.get('g'+i);x.id=uid();x.at=Date.now();x.name=x.file.name
 let dup=false
 for(let old of files.filter(y=>y.client===x.client&&y.file.size===x.file.size)){
 let same=true
 for(let j=0;j<x.file.size&&same;j+=1048576){
 let [a,b]=await Promise.all([old.file,x.file].map(async f=>new Uint8Array(await f.slice(j,j+1048576).arrayBuffer())))
 same=a.every((v,i)=>v===b[i])
 }
 if(same){dup=true;break}
 }
 if(dup){skip++;continue}
 await request('put',x);files.unshift(x);count++
 }
 notice(count+' saved · '+skip+' duplicate copies skipped')
 }catch{notice('Saved '+count+' before a file or storage error.')}await reloadFiles()
 }
}
const localFields=['on','last','ignoredUntil','interval','quiet','days','start','end','due','sessionTask','until','since','left']
let busy=false,conflict=false,delayed,statusText=''
function portable(){let x={...d};for(let k of localFields)delete x[k];return x}
function persist(){
 if(window.stale4)return
 try{localStorage.setItem(key,JSON.stringify(d))}catch{notice("Not saved. Download a backup before closing Daymark.");return}
 if(localStorage.sync9&&!equal4(readBase(),portable())){localStorage.dirty9='1';clearTimeout(delayed);delayed=setTimeout(sync,750)}
}
function state9(t){statusText=t;if($('#sync'))$('#sync').textContent=t}
function syncOptions(){
 if(!cloudAvailable())return pop('Local edition','<p>Device sync requires the private hosted edition. Move records and ZIP copies using a backup.</p>'+button('Backup & restore','modal.close();backup()','line'))
 pop('Device sync','<p>Enable on both devices with the same ChatGPT account. Tasks, clients, login references, payments, leads and activity are saved in your private cloud workspace. ZIPs, timers and reminders stay on each device.</p><p>Keep only one focus timer running. Use a backup before replacing records.</p>'+button('Backup & restore','modal.close();backup()','line')+(localStorage.sync9?button('Disconnect device','disconnect()','line'):'')+button(localStorage.sync9?'Check for updates':'Enable sync','enableSync()','solid'))
}
function disconnect(){for(let k of ['sync9','dirty9','rev9','dayBase4'])localStorage.removeItem(k);conflict=false;modal.close();state9('Enable device sync')}
function enableSync(){modal.close();localStorage.sync9='1';sync()}
async function sync(){
 if(!cloudAvailable()||window.stale4||!localStorage.sync9||busy||modal.open||conflict||document.hidden)return
 busy=true
 try{
 let r=await fetch('/records',{cache:'no-store'})
 if(!r.ok)throw Error()
 let {rev,data}=await r.json()
 if(!localStorage.sync9||modal.open)return
 if(!data&&localStorage.rev9){disconnect();state9('Cloud copy missing · reconnect');return}
 if(rev!==(localStorage.rev9||'')&&data){
 if(!usable({...data,start:d.start,end:d.end}))throw Error()
 const combined=localStorage.dirty9&&!d.until?mergeRecords(readBase(),portable(),data):null
 if(combined&&usable({...combined,start:d.start,end:d.end})&&files.every(f=>combined.clients.includes(f.client))){
   if(!apply9(combined,rev,data))throw Error()
   localStorage.dirty9='1'
   notice('Changes from both devices combined')
 }else if(localStorage.dirty9||!localStorage.rev9||d.until||files.some(f=>!data.clients.includes(f.client))){
 conflict=true;state9('Review sync conflict')
 pop('Choose which copy to keep','<p>These versions differ. Replacing this device resets its timer. ZIP copies stay local. Download your local backup first.</p>'+button('Download local backup','exportData()','line')+button('Use cloud · '+data.tasks.length+' tasks, '+data.leads.length+' leads','resolve9(true)','solid')+button('Replace cloud with this device','resolve9(false)','line')+button('Disconnect','disconnect()','line'))
 modal.onclose=()=>{modal.onclose=null;conflict=false;if(!window.resolved9)disconnect();window.resolved9=false}
 window.resolve9=cloud=>{if(!confirm(cloud?'Replace local records with the cloud version?':'Replace cloud records with these local records?'))return;try{localStorage.previous4=JSON.stringify(d)}catch{return alert('Download a backup and free storage before replacing records.')}window.resolved9=true;if(cloud)apply9(data,rev);else{rememberBase(rev,data);localStorage.dirty9='1'}modal.close();setTimeout(sync,500)}
 return
 }else if(!apply9(data,rev))throw Error()
 }
 if(localStorage.dirty9||!data){
 let body=JSON.stringify(portable())
 let res=await fetch('/records',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rev,data:JSON.parse(body)})})
 if(!res.ok)throw Error()
 let next=await res.json()
 if(!localStorage.sync9)return
 rememberBase(next.rev,JSON.parse(body));if(body===JSON.stringify(portable()))delete localStorage.dirty9
 }
 state9('Sync on · '+clock())
 }catch{state9('Sync pending · retry')}finally{busy=false}
}
function apply9(data,rev,baseline=data){
 let old=d;d={...data};for(let k of localFields.slice(0,-4))d[k]=old[k]
 d.clients=Array.from(new Set([...d.clients,...files.map(f=>f.client)]))
 if(!d.clients.includes(client))client=d.clients[0]
 try{localStorage.setItem(key,JSON.stringify(d))}catch{d=old;notice("Storage full. Download a backup.");return false};rememberBase(rev,baseline);delete localStorage.dirty9;render();return true
}
