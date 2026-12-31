import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
fs.mkdirSync('dist/server',{recursive:true})
const assets='const html='+JSON.stringify(read('index.html'))+',installer='+JSON.stringify(read('install.lua'))+';'
fs.writeFileSync('dist/server/index.js',read('worker.js').replace(/^import .*$/m,()=>assets))
