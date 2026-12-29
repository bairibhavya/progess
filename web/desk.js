const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),modal=$('#modal'),main=$('main'),key='daymark-v1',today=()=>new Date().toLocaleDateString('sv-SE'),uid=()=>crypto.randomUUID(),clock=()=>new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})
let d=JSON.parse(localStorage.getItem(key))||{tasks:[],clients:['My projects'],fresh:true,accounts:[],leads:[],log:[],minutes:25,start:9,end:19,on:false},page=0,client=d.clients[0],files=[],alertTimer
const save=()=>persist(),tabs=['Today','Clients','ZIP files','Leads','Review','Money']
function notice(t){let n=$('#toast');clearTimeout(alertTimer);n.textContent=t;n.hidden=false;alertTimer=setTimeout(()=>n.hidden=true,4000)}
function log(t){d.log.unshift({date:today(),time:clock(),text:t});save()}
function button(text,code,c='soft'){return '<button type="button" class="'+c+'" onclick="'+code+'">'+text+'</button>'}
function row(t,detail,actions=''){return '<div class="item row"><div class=fill><b>'+esc(t)+'</b><div class=muted>'+esc(detail)+'</div></div>'+actions+'</div>'}
function pop(title,body,ok,fn){modal.innerHTML='<div class="row top"><h2 class=fill>'+title+'</h2>'+button('×','modal.close()','line')+'</div><form>'+body+(ok?'<button class=solid>'+ok+'</button>':'')+'</form>';modal.showModal();modal.querySelector('form').onsubmit=e=>{e.preventDefault();let data=Object.fromEntries(new FormData(e.target));if(fn&&fn(data)===false)return;modal.close();save();render()}}
function field(label,name,v='',type='text',attrs='required'){return '<label>'+label+'<input '+attrs+' type="'+type+'" name="'+name+'" value="'+esc(v)+'" maxlength="160"></label>'}
function select(label,name,values,current){return '<label>'+label+'<select name="'+name+'">'+values.map(v=>'<option '+(v===current?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'}
function go(i){page=i;render();window.scrollTo(0,0)}
function render(){
 addDueTasks();menu()
 const n=new Date(),day=n.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}),count=d.leads.filter(x=>x.sent===today()).length
 let titles=[d.fresh?'Welcome to Daymark':'Good '+(n.getHours()<12?'morning':n.getHours()<17?'afternoon':'evening')+', '+esc(config().name),'Client accounts','Project ZIP files','Lead outreach','Daily review','Money','Your plan']
 let ctl=[d.fresh?button('Set up profile','setup()','solid'):button('Check in','checkin()'),button('+ Client','addClient()'),button('+ Client','addClient()'),button('+ Lead','lead()'),button('Check in','checkin()'),button('+ Record','entry()'),button('+ Task','editTask(-1)')]
 main.innerHTML=page===7?'':'<div class="row top"><div class=fill><p>'+day+'</p><h1>'+titles[page]+'</h1></div>'+ctl[page]+'</div>'
 if([0,4,7].includes(page))main.innerHTML+=reviewBanner()
 if(d.due)main.innerHTML+='<div class=notice>What are you doing right now? '+button('Check in','checkin()','white')+'</div>'
 if(page===0||page===7){main.innerHTML+=page===7?face():home();tick()
 }else if(page===6){main.innerHTML+=plan()
 }else if(page===1||page===2){
 main.innerHTML+='<section class=card><div class=row>'+d.clients.map((c,i)=>button(esc(c),'pick('+i+')',client===c?'solid':'line')).join('')+'</div></section><div class=grid><section class=card id=records></section><section class=card id=side></section></div>'
 if(page===1){
 $('#records').innerHTML='<div class=row><h2 class=fill>'+esc(client)+'</h2>'+button('+ Account','account(-1)')+'</div><p>Keep track of which login belongs to this client.</p>'+d.accounts.map((a,i)=>a.client===client?row(a.service,a.email+' · '+a.manager+' · '+a.label,button('Edit','account('+i+')')+button('Remove','removeRecord(0,'+i+')','line')):'').join('')
 $('#side').innerHTML='<h2>Where is the password?</h2><p>Save the password in your password manager. Record only the entry name here, like “Sripada / Supabase”. Never enter a password, OTP or API key.</p>'+button('View client ZIPs','go(2)')
 workspace()
 }else{
 $('#records').innerHTML='<h2>'+esc(client)+'</h2><p>Choose ZIPs or a folder. Only ZIP files are copied, and the originals stay where they are.</p><div class=drop><label>Choose ZIP files<input id=pick type=file accept=".zip" multiple></label><label>Scan a folder for ZIPs<input id=folder type=file webkitdirectory multiple></label></div><p id=status></p><input id=search type=search placeholder="Search this client’s files"><div id=matches></div>'
 $('#side').innerHTML='<h2>Local copies</h2><p>Use a different client for each project. Download a copy anytime. Clearing this browser’s site data can erase these copies. Keep your originals.</p><p>Do not import archives containing credentials.</p>'+button('Export client ZIPs separately','detailsFiles()','line')
 $('#pick').onchange=$('#folder').onchange=organize;$('#search').oninput=listFiles;listFiles()
 }
 }else if(page===3){
 main.innerHTML+=outreach()
 main.innerHTML+='<div class=grid><section class=card><h2>Next contact</h2><p>Pick one business. Review the draft, send it yourself, then mark it sent.</p>'+d.leads.map((a,i)=>row(a.name,a.method+' · '+(a.stage||'New')+' · '+(a.sent?'Sent '+a.sent:'Ready to contact')+(a.next?' · Follow up '+a.next:''),button('Open','lead('+i+')'))).join('')+(!d.leads.length?button('+ Add a business','lead()'):'')+'</section><section class=card><h2>One channel for today</h2><p>'+esc(d.channel||'Google Maps')+'</p>'+button('Choose channel','channel()','line')+'<p>'+count+' unique businesses contacted today. Planning and drafting do not change this number.</p></section></div>'
 }else if(page===5)finance();else main.innerHTML+='<div class=grid>'+graph()+weekly()+'</div>'+report()+sessionList()+'<section class=card><h2>Work history</h2>'+d.log.map(x=>row(x.text,x.date+' · '+x.time)).join('')+(!d.log.length?'<p>Use Check in to start your log.</p>':'')+'</section>'
 main.innerHTML+=extra()+'<div class=foot><button id=sync onclick="syncOptions()">'+esc(statusText||(!cloudAvailable()?'Local edition':localStorage.sync9?'Checking sync':'Enable device sync'))+'</button> '+button('Backup & restore','backup()','mini')+'</div>'
}
function reset(){track();delete d.until;delete d.left}
function delTask(i){if(confirm('Remove this task?')){if(!i)reset();d.tasks.splice(i,1);modal.close();save();render()}}
function swap(i){if(d.until)return guardian(i);reset();d.tasks.unshift(...d.tasks.splice(i,1));save();render()}
function finish(){
 if(!d.tasks.length)return
 const a=meta();reset();const task=d.tasks.shift();scheduleRepeat(task,a);d.log.unshift({date:today(),time:clock(),area:a.area||'Work',text:'Completed · '+task});page=0;save();render();notice('Task completed')
}
function toggle(){if(d.until){pauseNow()}else{d.sessionTask=d.tasks[0];d.since=Date.now();d.until=Date.now()+(d.left||(Number(meta().mins)||d.minutes)*60000);log('Focused · '+d.tasks[0])}save();render()}
function tick(){let t=Math.ceil((d.until?d.until-Date.now():d.left||(Number(meta().mins)||d.minutes)*60000)/1000)
 if(t<=0){reset();save();notice('Timer finished. Review your focused time.');render();return}
 if($('#time'))$('#time').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function checkin(){pop('Ippudu em chesthunnav?','<p>'+promptNow()+'</p><p>Current task · '+esc(d.tasks[0]||'None')+'</p>'+select('Where are you?','state',['On task','Got distracted','Taking a break','Blocked'])+field('What are you doing?','note','','text','placeholder="Optional"'),'Save check-in',x=>{d.due=false;delete d.ignoredUntil;d.log.unshift({kind:'check',text:x.state+' · '+(x.note.trim()||d.tasks[0]||'Check-in'),date:today(),time:clock()});if(x.state!=='On task'&&d.until){pauseNow()}if(x.state==='Blocked')setTimeout(stuck,50)})}
function pick(i){client=d.clients[i];render()}
function addClient(){pop('Add client',field('Client or project name','name'),'Save',x=>{let c=x.name.trim();if(!c)return false;client=d.clients.find(v=>v.toLowerCase()===c.toLowerCase())||c;if(!d.clients.includes(client))d.clients.push(client)})}
function removeRecord(k,i){if(confirm('Remove this record?')){(k?d.leads:d.accounts).splice(i,1);modal.close();save();render()}}
function account(i){let a=d.accounts[i]||{};pop('Account · '+esc(client),field('Service','service',a.service||'Supabase')+field('Login email','email',a.email,'email')+select('Password manager','manager',['Google Password Manager','Bitwarden','1Password','Apple Passwords','Other'],a.manager)+field('Entry name only · never the password','label',a.label||client+' / Supabase')+(i>=0?button('Remove','removeRecord(0,'+i+')','line'):''),'Save account',x=>{x.client=client;if(i<0)d.accounts.push(x);else d.accounts[i]=x})}
function channel(){pop('Choose a channel',select('Source','channel',['Google Maps','Instagram','Justdial','Referrals','Local visits'],d.channel),'Save',x=>d.channel=x.channel)}
function lead(i=-1){let a=d.leads[i]||{};pop(i<0?'First action':'Contact business',field('Business name','name',a.name)+field('Contact or profile','contact',a.contact,'text','placeholder="Phone or Instagram handle"')+field('Source','method',a.method||d.channel||'Google Maps')+select('Current stage','stage',['New','Contacted','Replied','Demo shared','Won','Closed'],a.stage)+field('Potential fee ₹','value',a.value||0,'number','min=0 step=0.01')+field('Next follow-up','next',a.next,'date','')+'<label>Personal message<textarea name=draft rows=4>'+esc(a.draft||'Hi! I build mobile-friendly websites that make it easy for customers to enquire on WhatsApp. May I share a quick demo for your business?')+'</textarea></label><div class=row>'+button('Copy draft','copyDraft()','line')+(i<0?'':button('Remove','removeRecord(1,'+i+')','line'))+'</div><label><input type=checkbox name=sent style="width:auto"> I actually sent this today</label>','Save lead',x=>{x.name=x.name.trim();if(!x.name||d.leads.some((l,j)=>i!==j&&l.name.toLowerCase()===x.name.toLowerCase())){alert('Use a unique business name.');return false}x.added=a.added||(i<0?today():'');let sent=x.sent;if(sent&&x.stage==='New')x.stage='Contacted';x.sent=sent?today():a.sent||'';if(i<0)d.leads.push(x);else d.leads[i]=x;if(sent)log('Contacted · '+x.name)})}
async function copyDraft(){let el=modal.querySelector('textarea');el.select();try{await navigator.clipboard.writeText(el.value);el.parentElement.firstChild.textContent='Copied · review before sending'}catch{alert('Use Copy on the selected draft.')}}
function hours(){return d.start+':00 – '+d.end+':00'}
function settings(){pop('Hourly check-ins','<p>Reminders start on the hour using this device’s local clock. Quiet mode affects Daymark only.</p><div class=row><div class=fill>'+field('First hour','start',d.start,'number','required min=0 max=23')+'</div><div class=fill>'+field('Last hour','end',d.end,'number','required min=0 max=23')+'</div></div>'+field('Next focus session (minutes)','minutes',d.minutes,'number','required min=1 max=180')+select('Reminder interval','interval',['Every hour','Every 2 hours','Every 3 hours'],d.interval)+select('Active days','days',['Every day','Weekdays'],d.days)+button('Quiet for two hours','snooze()','line')+'<label><input name=on type=checkbox style="width:auto" '+(d.on?'checked':'')+'> Show check-in while this app is open</label><p>For Android alerts when Daymark is closed, download the calendar below and import it once using Google Calendar on your laptop. Check notifications on your phone. Remove old events before importing again.</p>'+button('↓ Download hourly calendar','calendarFile()','line'),'Save settings',x=>{if(+x.start>+x.end){alert('Last hour must be after the first.');return false}d.start=+x.start;d.end=+x.end;d.minutes=+x.minutes;d.days=x.days;d.interval=x.interval;delete d.ignoredUntil;delete d.quiet;d.on=!!x.on;d.due=false;d.last=hourKey();if(d.on&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{})})}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
function calendar(start,end,date,url,gap=1,days='Every day'){
 const a=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Daymark//Focus//EN','CALSCALE:GREGORIAN']
 const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 for(let i=start;i<=end;i+=gap)a.push('BEGIN:VEVENT','UID:daymark-'+i+'-'+date+'@daymark.local','DTSTAMP:'+stamp,'DTSTART:'+date+'T'+String(i).padStart(2,'0')+'0000','DURATION:PT5M',days==='Weekdays'?'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR':'RRULE:FREQ=DAILY','TRANSP:TRANSPARENT','SUMMARY:'+promptNow(i,true),'DESCRIPTION:On task or distracted? Check in here '+url,'URL:'+url,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Ippudu em chesthunnav?','TRIGGER:PT0S','END:VALARM','END:VEVENT')
 return a.concat('END:VCALENDAR','').map(line=>line.replace(/(.{72})(?=.)/g,'$1\r\n ')).join('\r\n')
}
function calendarFile(){let f=modal.querySelector('form');if(!f.reportValidity())return;let a=+f.elements.start.value,b=+f.elements.end.value;if(a>b)return alert('Check your hours.');let delta=0;if(f.elements.days.value==='Weekdays'){let weekday=new Date().getDay();delta=weekday===6?2:weekday===0?1:0}download(new Blob([calendar(a,b,dateKey(delta).replaceAll('-',''),location.origin+'/#checkin',Number(f.elements.interval.value.match(/\d/)?.[0])||1,f.elements.days.value)],{type:'text/calendar'}),'Daymark.ics')}
function hourKey(){return today()+'-'+new Date().getHours()}
function snooze(){d.quiet=Date.now()+7200000;d.due=false;save();modal.close();render();notice('Quiet for two hours')}
function hourly(){
 if(typeof window!=='undefined'&&window.stale4)return
 if(daySeen!==today()&&!modal.open){daySeen=today();render()}
 tick();let h=new Date().getHours()
 if(d.until&&page!==7&&Date.now()-(window.graphTime||0)>60000&&$('.chart')&&!modal.open){window.graphTime=Date.now();$('.chart').outerHTML=graph()}
 if(!reminderDue(d,new Date()))return
 d.last=hourKey();d.due=true;save();if(!modal.open){render();checkin()}else if(!$('#remind4'))modal.insertAdjacentHTML('afterbegin','<p id=remind4>Hourly check-in due. Finish here first.</p>')
 try{if(Notification.permission==='granted'){let n=new Notification('Ippudu em chesthunnav?',{body:promptNow(),tag:'daymark'});n.onclick=()=>{window.focus();if(!modal.open)checkin()}}}catch{}
}
let db=new Promise((resolve,reject)=>{const r=indexedDB.open('daymark',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
async function request(method,arg){let base=await db;return new Promise((ok,fail)=>{let t=base.transaction('files',method==='getAll'?'readonly':'readwrite'),r=t.objectStore('files')[method](arg);t.oncomplete=()=>ok(r.result);t.onabort=()=>fail(t.error)})}
async function reloadFiles(){try{files=(await request('getAll')).sort((a,b)=>b.at-a.at);listFiles()}catch{notice('File storage unavailable. Check browser settings.')}}
function listFiles(){if(!$('#matches'))return;let q=$('#search').value.toLowerCase();$('#matches').innerHTML=files.map((x,i)=>x.client===client&&x.name.toLowerCase().includes(q)?row(x.name,labelFile(x)+(x.file.size/1048576).toFixed(2)+' MB · '+new Date(x.at).toLocaleDateString(),button('Download','getFile('+i+')')+button('×','deleteFile('+i+')','line')):'').join('')||'<p>No matching ZIPs yet.</p>'}
function getFile(i){download(files[i].file,files[i].file.name)}
async function deleteFile(i){if(confirm('Remove this local copy? Your original stays in place.')){await request('delete',files[i].id);await reloadFiles()}}
function detailsFiles(){pop('Client files','<p>Download the copies individually to keep an external backup.</p>'+files.map((x,i)=>x.client===client?row(x.name,'',button('Download','getFile('+i+')')):'').join(''))}
function exportData(){download(new Blob([JSON.stringify(d)],{type:'application/json'}),'Daymark-'+today()+'.json')}
let daySeen=today();modal.addEventListener('close',()=>{if(d.due&&!modal.open&&!$('.notice'))render()});theme();render();reloadFiles().then(sync);setInterval(sync,18000);setInterval(hourly,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)hourly()})
if(location.hash==='#checkin'){history.replaceState(null,'',location.pathname);checkin()}

if(location.hash==='#lead')lead();if(location.hash==='#rescue')recover()

window.addEventListener('storage',e=>{
 if(e.key!==key||!e.newValue||e.newValue===JSON.stringify(d))return
 if(!modal.open){d=JSON.parse(e.newValue);if(!d.clients.includes(client))client=d.clients[0];render();return}
 window.stale4=true;modal.innerHTML='<h2>Another tab saved changes</h2><p>Reload to use the newest records before editing.</p>'+button('Reload','location.reload()','solid')
 modal.onclose=()=>location.reload()
})
