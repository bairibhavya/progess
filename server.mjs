export default {async fetch(req,env){
 const url=new URL(req.url),p=url.pathname==='/'?'/index.html':url.pathname
 const reply=(body,status=200,type='application/json')=>new Response(body,{status,headers:{'content-type':type+';charset=utf-8','cache-control':'private,no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}})
 if(Object.hasOwn(content,p))return reply(content[p],200,p.endsWith('js')?'text/javascript':p.endsWith('css')?'text/css':p.endsWith('svg')?'image/svg+xml':p.endsWith('webmanifest')?'application/manifest+json':'text/html')
 if(p!='/records')return reply(null,404)
 const user=req.headers.get('oai-authenticated-user-id')
 if(!user)return reply(null,401)
 const k='desk/'+encodeURIComponent(user)+'.json'
 if(req.method==='GET'){
 const obj=await env.BUCKET.get(k)
 return reply(JSON.stringify(obj?{rev:obj.etag,data:await obj.json()}:{rev:''}))
 }
 if(req.method==="DELETE"&&req.headers.get("origin")===url.origin&&req.headers.get("content-type")==="application/json"){await env.BUCKET.delete(k);return reply(null,204)}
 if(req.method!=='PUT'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply(null,403)
 if(+req.headers.get('content-length')>3000000)return reply(null,413)
 const {rev,data}=await req.json()
 if(typeof rev!=='string'||!data||!['clients','accounts','log','tasks','leads'].every(x=>Array.isArray(data[x])))return reply(null,400)
 const body=JSON.stringify(data)
 if(body.length>2000000)return reply(null,413)
 const result=await env.BUCKET.put(k,body,{onlyIf:rev?{etagMatches:rev}:{etagDoesNotMatch:'*'}})
 return result?reply(JSON.stringify({rev:result.etag})):reply(null,412)
}}
