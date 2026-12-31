-- Roblox Studio, Command Bar, Edit mode. Make a backup first.
local server=game:GetService("ServerScriptService"):FindFirstChild("Admin98")
assert(server and server:IsA("Script"),"Нужна SPB 107 с Admin98")
assert(not game:GetService("RunService"):IsRunning(),"Останови Play")
assert(server.Source:find("local function sync",1,true) and not server.Source:find("SPB_WEB_108",1,true),"Проверь версию Admin98")
server.Source=server.Source..[==[

-- SPB_WEB_108
if not studio then
 local http=game:GetService("HttpService")
 local endpoint="https://spb-rp-staff-107x.fearlesscrown1024.chatgpt.site/sync"
 local processed={}
 local function applyWeb(a)
  local p=players:GetPlayerByUserId(a.target)
  if not p or not profiles[p] or p:GetAttribute("SaveError98") then return false end
  if a.op=="Warn" then
   if owners[p] then return false end
   p:SetAttribute("Warning98",(p:GetAttribute("Warning98") or 0)+1)
   return true
  end
  if (a.op~="Cash" and a.op~="Car" and a.op~="Role") or not policy.permit(true,false,false,a.op,a.id,a.value,cars) then return false end
  if not store or locks[p] then return false end
  locks[p]=true
  local ok,result=pcall(function()
   return store:UpdateAsync("u"..p.UserId,function(old)
    return policy.apply(old,a.op,a.id,a.value,a.token,0)
   end)
  end)
  locks[p]=nil
  if not ok or not result then return false end
  if p.Parent==players then sync(p,result) end
  return true
 end
 local results={}
 local function tickWeb()
  local roster,garage={},{}
  for _,p in players:GetPlayers() do
   local profile=profiles[p]
   table.insert(roster,{id=p.UserId,name=p.Name,cash=profile and profile.cash,flags=profile and profile.flags,ready=profile~=nil})
  end
  for _,v in folder:GetChildren() do
   if cars[v.Name] then table.insert(garage,{id=v.Name,name=v.Value}) end
  end
  local response=http:RequestAsync({Url=endpoint,Method="POST",Headers={
   ["Content-Type"]="application/json",
   ["OAI-Sites-Authorization"]=http:GetSecret("SPB_SITE"):AddPrefix("Bearer "),
   ["X-SPB-Key"]=http:GetSecret("SPB_BRIDGE")
  },Body=http:JSONEncode({num=rs:GetAttribute("City101"),job=game.JobId,players=roster,cars=garage,results=results})})
  if not response.Success then return false end
  local items=http:JSONDecode(response.Body).items
  if type(items)~="table" then return false end
  results={}
  for k,v in processed do if os.time()-v.t>240 then processed[k]=nil end end
  for _,a in items do
   local seen=processed[a.token]
   if not seen then
    local ok,done=pcall(applyWeb,a)
    seen={ok=ok and done==true,t=os.time()}
    processed[a.token]=seen
   end
   table.insert(results,{id=a.token,ok=seen.ok})
  end
  return true
 end
 while true do
  local ok,done=pcall(tickWeb)
  if not ok or not done then warn("SPB • нет связи с панелью") end
  task.wait(ok and done and 12 or 35)
 end
end
]==]
print("SPB 107 • Панель подключена к Admin98. Проверь секреты и опубликуй игру.")
