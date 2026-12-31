import http from 'node:http'
import fs from 'node:fs'
http.createServer((req,res)=>{res.setHeader('content-type','text/html;charset=utf-8');res.end(fs.readFileSync('index.html','utf8').replace('let demo=false','let demo=true'))}).listen(Number(process.argv[process.argv.indexOf('--port')+1])||5173,'127.0.0.1')
