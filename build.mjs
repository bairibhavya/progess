import fs from 'node:fs'
const content=Object.fromEntries(fs.readdirSync('web').map(name=>['/'+name,fs.readFileSync('web/'+name,'utf8')]))
fs.writeFileSync('worker/index.js','const content='+JSON.stringify(content)+';\n'+fs.readFileSync('server.mjs','utf8'))
