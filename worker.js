import {html,installer} from './assets.js'
const reply=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}})
function check(ok,msg='Нет доступа'){if(!ok)throw new Error(msg)}
const roles=['Donor','Group','Creator','Moderator']
const validID=id=>Number.isSafeInteger(id)&&id>0
const schema=[
'CREATE TABLE IF NOT EXISTS staff (id TEXT PRIMARY KEY, role TEXT, name TEXT)',
"CREATE UNIQUE INDEX IF NOT EXISTS one_owner ON staff(role) WHERE role='owner'",
'CREATE TABLE IF NOT EXISTS servers (num INTEGER PRIMARY KEY,job TEXT,ts INTEGER,body TEXT)',
'CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY,ts INTEGER,actor TEXT,job TEXT,body TEXT,status TEXT)',
'CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY,val TEXT)']
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==='/')return new Response(html,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'"}})
 if(path==='/install.lua')return new Response(installer,{headers:{'content-type':'text/plain;charset=utf-8'}})
 if(path!='/api'&&path!='/sync')return reply({},404)
 const db=env.DB,uid=req.headers.get('oai-authenticated-user-id'),now=Date.now(),cut=now-55000
 const sql=(q,...args)=>args.length?db.prepare(q).bind(...args):db.prepare(q)
 const list=async(...args)=>(await sql(...args).all()).results
 try{
 check(req.method==='POST'&&req.headers.get('content-type')?.startsWith('application/json'))
 const b=await req.json()
 check(b&&JSON.stringify(b).length<50000)
 if(path==='/api')check(uid&&req.headers.get('x-spb')==='1'&&(!req.headers.get('origin')||new URL(req.headers.get('origin')).host===new URL(req.url).host))
 await db.batch(schema.map(q=>sql(q)))
 if(path==='/sync'){
  const key=await sql("SELECT val FROM settings WHERE id='bridge'").first()
  check(!uid&&key&&req.headers.get('x-spb-key')===key.val)
  const {num,job,players,cars,results}=b
  check(Number.isInteger(num)&&num>=1&&num<=50&&typeof job==='string'&&job.length>10)
  check(Array.isArray(players)&&players.length<=45&&players.every(p=>validID(p.id)&&typeof p.name==='string')&&Array.isArray(cars)&&Array.isArray(results))
  const batch=[sql('INSERT OR REPLACE INTO servers VALUES (?,?,?,?)',num,job,now,JSON.stringify({players,cars}))]
  for(const a of results.slice(0,10))batch.push(sql("UPDATE events SET status=? WHERE id=? AND job=? AND status IN ('wait','expired')",a.ok?'ok':'fail',a.id,job))
  await db.batch(batch)
  const todo=await list("SELECT * FROM events WHERE job=? AND status='wait' AND ts>? ORDER BY ts LIMIT 8",job,now-90000)
  return reply({items:todo.map(e=>({...JSON.parse(e.body),token:e.id}))})
 }
 const op=b.op
 const owner=await sql("SELECT id FROM staff WHERE role='owner'").first()
 if(!owner){
  if(op!=='claim')return reply({setup:true,uid})
  await sql("INSERT INTO staff VALUES (?,'owner','Владелец')",uid).run()
 }
 const me=await sql('SELECT * FROM staff WHERE id=?',uid).first()
 if(!me)return reply({uid,locked:true})
 const admin=me.role==='owner'
 const events=(payload,status,job='',token=crypto.randomUUID())=>sql('INSERT INTO events VALUES(?,?,?,?,?,?)',token,now,me.name,job,JSON.stringify(payload),status)
 if(op==='staff'){
  check(admin&&typeof b.user==='string'&&b.user.trim().length>4&&b.user.length<180&&b.user.trim()!==uid&&['admin','mod','none'].includes(b.role)&&typeof b.name==='string'&&b.name.trim()&&b.name.length<40)
  await db.batch([b.role==='none'?sql('DELETE FROM staff WHERE id=?',b.user.trim()):sql('INSERT OR REPLACE INTO staff VALUES(?,?,?)',b.user.trim(),b.role,b.name.trim()),events({op:'staff',name:b.name,user:b.user,role:b.role},'ok')])
 }
 if(op==='key'){
  check(admin)
  const key=crypto.randomUUID()+crypto.randomUUID()
  await db.batch([sql("INSERT OR REPLACE INTO settings VALUES('bridge',?)",key),events({op:'key'},'ok')])
  return reply({key})
 }
 const servers=(await list('SELECT * FROM servers WHERE ts>? ORDER BY num',cut)).map(s=>({num:s.num,age:Math.round((now-s.ts)/1000),...JSON.parse(s.body),job:s.job}))
 if(op==='grant'){
  const server=servers.find(s=>s.num===b.num&&s.job===b.job)
  const p=server?.players.find(p=>p.id===b.target)
  check(p,'Игрок вышел или сменил сервер')
  const {action,id,value,reason,token}=b
  check(typeof reason==='string'&&reason.trim().length>=3&&reason.length<=160&&typeof token==='string'&&/^[a-f0-9-]{36}$/.test(token))
  const elevated=admin||me.role==='admin'
  check(action==='Warn'&&id==='Warn'&&value===true||elevated&&(action==='Cash'&&id==='RUB'&&validID(value)&&value<=1000000||typeof value==='boolean'&&(action==='Role'&&roles.includes(id)&&(id!=='Moderator'||admin)||action==='Car'&&server.cars.some(c=>c.id===id))),'Недостаточно прав или неверное значение')
  await events({op:action,id,value,reason,target:p.id,name:p.name,num:server.num},'wait',server.job,token).run()
 }
 const history=(await list("SELECT * FROM events ORDER BY ts DESC LIMIT 100")).map(e=>({...JSON.parse(e.body),actor:e.actor,time:e.ts,status:e.status==='wait'&&e.ts<now-90000?'expired':e.status}))
 return reply({me,servers,history,staff:admin?await list('SELECT * FROM staff'):[],paired:!!await sql('SELECT id FROM settings').first()})
 }catch(e){return reply({error:['Нет доступа','Игрок вышел или сменил сервер','Недостаточно прав или неверное значение'].includes(e.message)?e.message:'Запрос не выполнен. Проверь журнал перед повтором.'},400)}
}}
