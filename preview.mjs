import http from 'node:http'
import server from './dist/server/index.js'
http.createServer(async(req,res)=>{
const out=await server.fetch(new Request('http://localhost'+req.url),{})
res.writeHead(out.status,Object.fromEntries(out.headers))
res.end(Buffer.from(await out.arrayBuffer()))
}).listen(Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||4173,'127.0.0.1')
