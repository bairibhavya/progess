import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import server from './dist/server/index.js'
let doc={addEventListener(){},querySelector(){return {}},body:{classList:{toggle(){}}}}
let c=vm.createContext({document:doc,crypto,Blob,File,window:{addEventListener(){}},location:{hostname:'localhost'},localStorage:{getItem(){return null}},indexedDB:{open:()=>({})},setTimeout,console})
const run=x=>vm.runInContext(x,c)
for(let p of ['v2','today','reliable','desk'])run(fs.readFileSync('web/'+p+'.js','utf8').split('let daySeen=')[0])
assert.equal(run('activity(30).length'),30)
assert.equal(run('new Set(sayings).size'),31)
assert.ok(run('home().includes("Set my first task")'))
assert.equal(run('biz()'),false)
run("d.fresh=false;d.role='Student';d.tasks=['Read chapter'];d.focus={[today()]:301000};d.log=[{date:today(),text:'Completed · First task'}]")
assert.equal(run("activity(7).at(-1)[3]"),5)
assert.equal(run("activity(30).at(-1)[2]"),1)
assert.ok(!run("report().includes('Contacts')"))
assert.equal(run("calendar(9,19,'20261230','example',2,'Weekdays').match(/BEGIN:VEVENT/g).length"),6)
assert.ok(!run('Object.hasOwn(portable(),"start")'))
assert.equal((await server.fetch(new Request('https://example.org/records'),{})).status,401)
for(let n of ['','today.js','desk.js','reliable.js','art.css','day.css','v2.js'])assert.equal((await server.fetch(new Request('https://example.org/'+n),{})).status,200)
console.log('Daymark checks passed')
assert.equal(run('activity(7).at(-1)[1]'),0)
run("d.sessionTask='Read chapter';d.since=new Date(today()+'T08:00:00').getTime();d.until=d.since+300000;d.since-=86400000;d.until-=86400000;track();delete d.until")
assert.equal(run('activity(7).at(-2)[1]'),0)
run('d.sessions[0].confirmed=120000')
assert.equal(run('activity(7).at(-2)[1]'),2)
assert.equal(run('activity(7).at(-2)[3]'),5)
assert.equal(run("sliceTimer(+new Date(2026,11,29,23,59),+new Date(2026,11,30,0,1),'study').length"),2)
assert.equal(run('usable(d)'),true)
assert.equal(run('usable({...d,minutes:0})'),false)
assert.equal(run('usable({...d,log:[{}]})'),false)
assert.equal(run("reminderDue({on:true,start:9,end:19,days:'Weekdays'},new Date(2026,11,27,11))"),false)
assert.equal(run("reminderDue({on:true,start:9,end:19,quiet:+new Date(2026,11,29,12)},new Date(2026,11,29,11))"),false)
assert.equal(run("reminderDue({on:true,start:9,end:19,interval:'Every 2 hours'},new Date(2026,11,29,10))"),false)
let testFile=new File(['example bytes'],'Project.zip',{lastModified:845})
c.items=[{client:'Demo',file:testFile,id:'123',name:testFile.name}]
let bundle=run('makeBundle(d,items)');c.bundle=bundle
let restored=await run('unpackBundle(bundle)')
assert.equal(await restored.items[0].file.text(),'example bytes')
assert.equal(restored.items[0].file.name,testFile.name)
assert.equal(restored.records.tasks[0],'Read chapter')
await assert.rejects(run('unpackBundle(bundle.slice(0,bundle.size-1))'))
assert.equal((await run("unpackBundle(new Blob([JSON.stringify(d)]))")).items.length,0)
const merge=run('mergeRecords')
assert.equal(merge(null,{},{}),null)
assert.equal(merge({tasks:['A']},{tasks:['A','B']},{tasks:['A','C']}).tasks.join(','),'A,B,C')
assert.equal(merge({tasks:['A']},{tasks:['B']},{tasks:['C']}),null)
assert.equal(merge({leads:[{name:'One'}]},{leads:[{name:'One',stage:'Won'}]},{leads:[{name:'One',stage:'Closed'}]}),null)
assert.equal(merge({accounts:[],entries:[]},{accounts:[{client:'A'}],entries:[]},{accounts:[],entries:[{id:'B'}]}).entries.length,1)
assert.equal(merge({focus:{}},{focus:{a:10},sessions:[{id:'a',at:10,date:'a',elapsed:10}]},{focus:{a:20},sessions:[{id:'b',at:35,date:'a',elapsed:20}]}).focus.a,30)
let store=new Map(),env={BUCKET:{get:k=>store.get(k),put:(k,v,{onlyIf})=>{
 if(store.has(k)?store.get(k).etag!==onlyIf.etagMatches:onlyIf.etagDoesNotMatch!=='*')return null
 const obj={etag:crypto.randomUUID(),json:()=>JSON.parse(v)}
 store.set(k,obj);return obj
}}}
const send=(user,rev)=>server.fetch(new Request('https://example.org/records',{headers:{origin:'https://example.org','content-type':'application/json','oai-authenticated-user-id':user},method:rev===undefined?'GET':'PUT',body:rev===undefined?undefined:JSON.stringify({rev,data:run('portable()')})}),env)
let rev=(await (await send('A','')).json()).rev
assert.ok(rev)
assert.equal((await send('A','')).status,412)
assert.equal((await (await send('B')).json()).rev,'')
assert.equal((await send('A',rev)).status,200)
run(`let daySeen=today(),pings=0,alerts=0;tick=()=>{};persist=()=>{};render=()=>{};checkin=()=>{pings++};const Notification=class{static permission='granted';constructor(){alerts++}};d.on=true;d.due=false;d.ignoredUntil=Infinity;modal.open=false`)
let real=Date
for(let hour=8;hour<=20;hour++){
 c.Date=class extends real{constructor(...args){super(...(args.length?args:[2026,11,29,hour]))}}
 run('hourly();hourly()')
}
assert.equal(run('pings'),11)
assert.equal(run('alerts'),11)
console.log('V4 checks passed: reminders, time review, file restore, merge, conflict and private records')
run("scheduleRepeat('Weekly review',{date:'2099-05-01',repeat:'Weekly'})")
assert.equal(run("d.repeats[0].date"),'2099-05-08')
assert.ok(run("plan().includes('Scheduled repeats')"))
assert.ok(run("graph().includes('vs previous 7 days')"))
assert.equal(run("learnFromSessions()"),'')
run("d.sessions=[1,2,3].map(id=>({id,elapsed:600000,confirmed:240000,date:today()}))")
assert.ok(run("learnFromSessions().includes('40%')"))
console.log('Repeat scheduling, comparison and coaching passed')
