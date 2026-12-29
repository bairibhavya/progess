// Keep elapsed timer time distinct from minutes the user confirmed.
function sliceTimer(start,end,task){
 const segments=[]
 while(start<end){
  const day=new Date(start),date=day.toLocaleDateString('sv-SE')
  const stop=Math.min(end,day.setHours(24,0,0,0))
  segments.push({id:uid(),date,task,elapsed:stop-start,at:stop})
  start=stop
 }
 return segments
}
function track(){
 if(d.since&&d.until){
  let parts=sliceTimer(d.since,Math.min(Date.now(),d.until),d.sessionTask||d.tasks[0]||'Focus')
  for(let s of parts){
   d.focus??={};d.focus[s.date]=(d.focus[s.date]||0)+s.elapsed
   if(s.elapsed>=1000)(d.sessions??=[]).unshift(s)
  }
 }
 delete d.since;delete d.sessionTask
}
function verified(date){
 return (d.sessions||[]).filter(s=>s.date===date).reduce((sum,s)=>sum+(s.confirmed||0),0)
}
function awaiting(){return (d.sessions||[]).filter(s=>s.confirmed==null)}
function reviewBanner(){
 let list=awaiting()
 if(!list.length)return ''
 return '<div class="row confirmBar"><div class=fill><b>'+list.length+' session'+(list.length===1?'':'s')+' to review</b><div class=muted>Only confirmed time counts toward focus.</div></div>'+button('Review time','reviewSession()','solid')+'</div>'
}
function duration(ms){return Math.floor(ms/60000)+'m '+Math.floor(ms%60000/1000)+'s'}
function reviewSession(i=-1){
 const s=i<0?awaiting()[0]:d.sessions[i]
 if(!s)return
 const seconds=Math.floor(s.elapsed/1000),current=Math.floor((s.confirmed??0)/1000)
 pop('How much time was focused?','<p class=wrap>'+esc(s.task)+' · '+esc(s.date)+'</p><h2>'+duration(s.elapsed)+' on the timer</h2><p>Include work in other apps. Exclude breaks and interruptions.</p><div class=row>'+button('All of it','fillTime('+seconds+')')+button('Half','fillTime('+Math.floor(seconds/2)+')')+button('None','fillTime(0)')+'</div><div class=row><div class=fill>'+field('Minutes','mins',Math.floor(current/60),'number','required min=0 max='+Math.floor(seconds/60))+'</div><div class=fill>'+field('Seconds','secs',current%60,'number','required min=0 max=59')+'</div></div>','Save focused time',x=>{
  const value=Number(x.mins)*60+Number(x.secs)
  if(!Number.isInteger(value)||value<0||value>seconds){alert('Enter a duration within the timer total.');return false}
  s.confirmed=value*1000
  notice('Saved '+duration(s.confirmed)+' of focus')
 })
}
function fillTime(n){let f=modal.querySelector('form');f.elements.mins.value=Math.floor(n/60);f.elements.secs.value=n%60}
function sessionList(){
 if(!d.sessions?.length)return ''
 return '<section class=card><h2>Session history</h2><p>Confirmed by you. No other apps are monitored.</p>'+d.sessions.slice(0,25).map((s,i)=>row(s.task,s.date+' · '+duration(s.elapsed)+' timed · '+(s.confirmed==null?'Pending':duration(s.confirmed)+' focused'),button(s.confirmed==null?'Review':'Correct','reviewSession('+i+')'))).join('')+'</section>'
}
function reminderDue(x,now){
 let h=now.getHours(),slot=now.toLocaleDateString('sv-SE')+'-'+h
 if(!x.on||x.quiet>+now||x.last===slot||h<x.start||h>x.end)return false
 if(x.days==='Weekdays'&&[0,6].includes(now.getDay()))return false
 return (h-x.start)%(Number(x.interval?.match(/\d/)?.[0])||1)===0
}
// Three-way merge. Only combine unambiguous edits based on the same revision.
const equal4=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const idFor={repeats:x=>x.title,tasks:t=>t,clients:t=>t,details:x=>x.title,profiles:x=>x.client,leads:x=>x.name?.toLowerCase(),accounts:x=>JSON.stringify([x.client,x.service,x.email]),sessions:x=>x.id,entries:x=>x.id,log:x=>x.id||JSON.stringify(x)}
function mergeRecords(base,local,remote){
 if(!base)return null
 const result={}
 for(const k of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])){
  const b=base[k],l=local[k],r=remote[k]
  if(['__proto__','prototype','constructor'].includes(k))return null
  if(equal4(l,b)){if(r!==undefined)result[k]=r;continue}
  if(equal4(r,b)||equal4(l,r)&&k!=='focus'){if(l!==undefined)result[k]=l;continue}
  if(k==='focus'){
   result.focus={}
   for(const day of new Set([...Object.keys(b||{}),...Object.keys(l||{}),...Object.keys(r||{})])){
    const old=b?.[day]||0,a=l?.[day]||0,z=r?.[day]||0
    if(a<old||z<old)return null
    let total=a+z-old
    if(a>old&&z>old){
     const seen=new Set((base.sessions||[]).map(s=>s.id)),ls=(local.sessions||[]).filter(s=>s.date===day&&!seen.has(s.id)),rs=(remote.sessions||[]).filter(s=>s.date===day&&!seen.has(s.id))
     if(!ls.length||!rs.length)return null
     for(const u of ls)for(const v of rs){
      if(u.id===v.id)total-=u.elapsed
      else if(Math.max(u.at-u.elapsed,v.at-v.elapsed)<Math.min(u.at,v.at))return null
     }
    }
    result.focus[day]=total
   }
   continue
  }
  if(!Object.hasOwn(idFor,k)||!Array.isArray(l)||!Array.isArray(r))return null
  const maps=[b||[],l,r].map(list=>new Map(list.map(v=>[idFor[k](v),v])))
  if(maps.some((m,i)=>m.has(undefined)||m.size!==[b||[],l,r][i].length))return null
  let [old,left,right]=maps
  if(k==='tasks'){
   const order=m=>[...m.keys()].filter(t=>old.has(t))
   if(!equal4(order(left),[...old.keys()])||!equal4(order(right),[...old.keys()]))return null
  }
  result[k]=[]
  for(const id of new Set([...left.keys(),...right.keys()])){
   let orig=old.get(id),a=left.get(id),z=right.get(id)
   if(!equal4(a,z)&&!equal4(a,orig)&&!equal4(z,orig))return null
   let keep=equal4(a,orig)?z:a
   if(keep!==undefined)result[k].push(keep)
  }
  if(k==='sessions')result[k].sort((x,y)=>y.at-x.at)
 }
 return result
}
function rememberBase(rev,data){
 try{localStorage.setItem('dayBase4',JSON.stringify({rev,data}))}catch{localStorage.removeItem('dayBase4')}
 localStorage.rev9=rev
}
function readBase(){
 try{let obj=JSON.parse(localStorage.getItem('dayBase4'));return obj?.rev===localStorage.rev9?obj.data:null}catch{return null}
}
function usable(x){
 return !!x&&['tasks','log','leads','clients','accounts'].every(k=>Array.isArray(x[k]))&&x.clients.length>0&&[...x.tasks,...x.clients].every(s=>typeof s==='string')&&
 ['start','end','minutes'].every(k=>Number.isInteger(x[k]))&&x.minutes>0&&x.minutes<=180&&x.start>=0&&x.start<=x.end&&x.end<=23&&
 ['repeats','sessions','entries','profiles','details','log','leads','accounts'].every(k=>x[k]==null||Array.isArray(x[k])&&x[k].every(v=>v&&typeof v==='object'))&&
 (!x.repeats||x.repeats.every(v=>typeof v.title==='string'&&typeof v.date==='string'))&&x.log.every(v=>typeof v.text==='string')&&(!x.sessions||x.sessions.every(v=>typeof v.task==='string'&&Number.isFinite(v.elapsed)&&v.elapsed>=0&&(v.confirmed==null||Number.isFinite(v.confirmed)&&v.confirmed>=0&&v.confirmed<=v.elapsed)))&&
 (!x.config||['goal','length'].every(k=>x.config[k]==null||Number.isFinite(+x.config[k])))&&(!x.details||x.details.every(v=>v.skip==null||Number.isInteger(v.skip)))
}
const magic4='Daymark4\n'
function makeBundle(records,items){
 let meta=items.map(({id,client,cat,at,name,file})=>({id,client,cat,at,name,filename:file.name,size:file.size,modified:file.lastModified}))
 let head=new Blob([JSON.stringify({records,meta})])
 return new Blob([magic4,String(head.size).padStart(12,'0'),head,...items.map(x=>x.file)],{type:'application/octet-stream'})
}
async function unpackBundle(blob){
 const start=magic4.length+12,prefix=await blob.slice(0,start).text()
 if(!prefix.startsWith(magic4)){
  if(blob.size>10000000)throw Error()
  return {records:JSON.parse(await blob.text()),items:[]}
 }
 const length=Number(prefix.slice(magic4.length))
 if(!Number.isSafeInteger(length)||length<1||length>10000000)throw Error()
 let at=start+length
 let {records,meta}=JSON.parse(await blob.slice(start,at).text()),items=[]
 for(let f of meta){
  if(typeof f.id!=='string'||typeof f.client!=='string'||typeof f.name!=='string'||typeof f.filename!=='string'||!f.filename.toLowerCase().endsWith('.zip')||!Number.isSafeInteger(f.size)||f.size<0||f.size>blob.size-at)throw Error()
  items.push({...f,file:new File([blob.slice(at,at+f.size)],f.filename,{type:'application/zip',lastModified:f.modified})});at+=f.size
 }
 if(at!==blob.size)throw Error()
 return {records,items}
}
async function fullBackup(){
 try{
 const items=await request('getAll')
 download(makeBundle(d,items),'Daymark-'+today()+'.daymark')
 modal.close();notice('Backup prepared with '+items.length+' ZIP copies. Check your downloads.')
 }catch{alert('Could not read ZIP storage. Use the records-only download.')}
}
function backup(){
 pop('Backup & restore','<p>Save a copy outside this browser. Both formats contain unencrypted private data. Keep them on a trusted device.</p>'+button('Download records + ZIPs','fullBackup()','solid')+button('Records only (.json)','exportData()','line')+'<label>Choose your own backup<input id=restore type=file accept=".json,.daymark"></label><p>Restore replaces records and adds missing ZIP copies. Existing files stay in place. Device sync and reminders will switch off.</p>'+(localStorage.previous4?button('Restore previous local records','restore4(new Blob([localStorage.previous4]))','line'):''))
 $('#restore').onchange=e=>{if(e.target.files[0])restore4(e.target.files[0])}
}
async function restore4(blob){
 if(busy||d.until)return alert('Pause the timer and wait for sync to finish before restoring.')
 try{
  const {records:b,items}=await unpackBundle(blob)
  if(!usable(b))throw Error()
  let prior=await request('getAll'),ids=new Set(prior.map(f=>f.id)),add=items.filter(f=>!ids.has(f.id))
  if(!confirm('Restore '+b.tasks.length+' tasks and '+b.clients.length+' projects? '+add.length+' new ZIP copies. The last local records will be kept for recovery.'))return
  b.clients=Array.from(new Set([...b.clients,...prior.map(x=>x.client),...add.map(x=>x.client)]))
  for(const k of ['since','until','left','sessionTask','last','ignoredUntil','quiet'])delete b[k]
  b.on=false;b.due=false
  localStorage.previous4=JSON.stringify(d)
  if(add.length){
   const base=await db
   await new Promise((resolve,reject)=>{
    const tx=base.transaction('files','readwrite')
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)
    for(let f of add)tx.objectStore('files').add(f)
   })
  }
  localStorage.setItem(key,JSON.stringify(b))
  disconnect();location.reload()
 }catch{alert('Restore failed. Check the file and available space. Existing ZIPs were not deleted.')}
}
function cloudAvailable(){return !['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&!document.querySelector('meta[name=local-only]')}
function comparePeriod(period,metric,total){
 const previous=activity(period*2).slice(0,period).reduce((n,x)=>n+x[metric],0)
 if(metric===1){
 const diff=Math.round((total-previous)*60000)
 return '<div class=muted>'+(diff>0?'+':diff<0?'−':'')+duration(Math.abs(diff))+' vs previous '+period+' days ('+duration(Math.round(previous*60000))+')</div>'
 }
 const unit=metric===2?'tasks':'min'
 return '<div class=muted>'+ (total>previous?'+':'')+(total-previous)+' '+unit+' vs previous '+period+' days ('+previous+')</div>'
}
function learnFromSessions(){
 const recent=(d.sessions||[]).filter(s=>s.confirmed!=null&&s.date>=dateKey(-13)&&s.elapsed>=60000)
 if(recent.length<3)return ''
 let minutes=recent.reduce((total,x)=>total+x.elapsed,0),confirmed=recent.reduce((total,x)=>total+x.confirmed,0)
 let message=confirmed/minutes<.6?'Try a five-minute block with one specific result.':'Repeat one of your recent blocks before adding a new task.'
 const ratio=Math.round(confirmed/minutes*100)
 return 'Across '+recent.length+' reviewed sessions of at least a minute in the last 14 days, you marked '+ratio+'% of timer time as focused. '+message
}
function scheduleRepeat(task,info){
 if(!['Daily','Weekdays','Weekly'].includes(info.repeat))return
 let base=info.date&&info.date>today()?info.date:today()
 let next=new Date(base+'T12:00:00')
 next.setDate(next.getDate()+(info.repeat==='Weekly'?7:1))
 while(info.repeat==='Weekdays'&&[0,6].includes(next.getDay()))next.setDate(next.getDate()+1)
 d.repeats??=[]
 d.repeats=d.repeats.filter(x=>x.title!==task)
 d.repeats.push({title:task,date:next.toLocaleDateString('sv-SE'),repeat:info.repeat})
}
function addDueTasks(){
 if(!d.repeats?.some(r=>r.date<=today()))return
 for(const r of d.repeats.filter(r=>r.date<=today())){
  if(!d.tasks.includes(r.title)){
   keep(r.title,{...meta(r.title),date:r.date,skip:0,repeat:r.repeat})
   d.tasks.push(r.title)
  }
 }
 d.repeats=d.repeats.filter(r=>r.date>today());save()
}
function scheduled(){
 return d.repeats?.length?'<section class=card><h2>Scheduled repeats</h2>'+d.repeats.map((x,i)=>row(x.title,x.date+' · '+x.repeat,button('Stop repeat','stopRepeat('+i+')','line'))).join('')+'</section>':''
}
function stopRepeat(i){if(confirm('Stop this repeat? Completed work stays in history.')){d.repeats.splice(i,1);save();render()}}
