import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('worker',{recursive:true})
await import('./build.mjs')
for(const folder of ['server','.openai'])fs.mkdirSync('dist/'+folder,{recursive:true})
fs.copyFileSync('worker/index.js','dist/server/index.js')
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.cpSync('web','Vercel-local-only',{recursive:true})
const file='Vercel-local-only/index.html'
fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('<meta charset=utf-8>','<meta charset=utf-8><meta name="local-only">'))
