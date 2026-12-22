
const project='https://vclrpbebqwdogtkhhxzi.supabase.co';
const client='7a91fed0-08bf-4a27-be69-041817c0d435';
const site='a1eaf766-b665-44fb-9c74-2267b7de8dea';
const origin='https://jp1556352.github.io';
const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type, apikey, x-wix-token','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const uuid=(s)=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 const token=req.headers.get('x-wix-token');
 if(!token||token.length>15000)return reply({error:'Sign in to VentureEmpire first'},401);
 try {
  const infoResponse=await fetch('https://www.wixapis.com/oauth2/token-info',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),signal:AbortSignal.timeout(10000)});
  if(!infoResponse.ok)return reply({error:'Wix session could not be verified'},401);
  const info=await infoResponse.json();
  if(!(info.active===true||info.active==='true')||info.clientId!==client||info.siteId!==site||info.subjectType==='VISITOR'||info.subjectType==='APP'||Number(info.exp)<=Date.now()/1000) return reply({error:'Sign in to VentureEmpire first'},401);
  const profileResponse=await fetch('https://www.wixapis.com/members/v1/members/my',{headers:{Authorization:token},signal:AbortSignal.timeout(10000)});
  if(!profileResponse.ok)return reply({error:'Sign in to VentureEmpire first'},401);
  const member=(await profileResponse.json()).member;
  if(!uuid(member?.id))return reply({error:'Sign in to VentureEmpire first'},401);
  const raw=await req.text();
  if(raw.length>4000)return reply({error:'Request too large'},413);
  let b;try{b=JSON.parse(raw)}catch{return reply({error:'Invalid request'},400)}
  if(!b||!uuid(b.room)||!['list','history','create','invite','accept','leave','rejoin','send','read','mute','block','unblock','report','stream'].includes(b.action))return reply({error:'Invalid request'},400);
  if(b.channel!=null&&!uuid(b.channel)||b.target!=null&&!uuid(b.target)||b.text!=null&&(typeof b.text!=='string'||b.text.length>500)||b.id!=null&&(!Number.isSafeInteger(b.id)||b.id<1))return reply({error:'Invalid request'},400);
  const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!service)return reply({error:'Chat unavailable'},503);
  const res=await fetch(project+'/rest/v1/rpc/ve_chat',{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify({p_member:member.id,p_room:b.room,p_action:b.action==='stream'?'authorize':b.action,p_channel:b.channel??null,p_target:b.target??null,p_text:b.text??null,p_id:b.id??null,p_flag:b.flag===true}),signal:AbortSignal.timeout(12000)});
  if(!res.ok)return reply({error:'Chat service could not complete this action'},503);
  const data=await res.json();
  if(data?.error)return reply(data,403);
  if(b.action!=='stream')return reply(data);
  // Private server-side subscription: clients never receive the service token or message contents.
  return stream(req,b.room,service,Number(info.exp));
 }catch{return reply({error:'Chat connection unavailable. Try again.'},503)}
});
function stream(req,room,service,expiry){
 const topic='realtime:ve-chat:'+room;
 const api=Deno.env.get('SUPABASE_ANON_KEY');
 if(!api)return reply({error:'Realtime unavailable'},503);
 let socket,heartbeat,timeout,controller,closed=false,joined=false,ref=1;
 const encoder=new TextEncoder();
 const close=()=>{
  if(closed)return;closed=true;clearInterval(heartbeat);clearTimeout(timeout);
  req.signal.removeEventListener('abort',close);
  try{socket?.close()}catch{};try{controller?.close()}catch{}
 };
 const emit=event=>{if(!closed){try{controller.enqueue(encoder.encode('event: '+event+'\ndata: {}\n\n'))}catch{close()}}};
 const body=new ReadableStream({
  start(c){
   controller=c;
   req.signal.addEventListener('abort',close,{once:true});
   if(req.signal.aborted){close();return;}
   socket=new WebSocket(project.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(api)+'&vsn=1.0.0');
   socket.onopen=()=>socket.send(JSON.stringify({topic,event:'phx_join',ref:'1',join_ref:'1',payload:{config:{private:true,broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[]},access_token:service}}));
   socket.onmessage=e=>{
    try{
     const m=JSON.parse(e.data);
     if(m.event==='phx_reply'&&m.ref==='1'){
      if(m.payload?.status!=='ok'){emit('unavailable');close();return}
      joined=true;emit('ready');
     }else if(joined&&m.topic===topic&&m.event==='broadcast'&&m.payload?.event==='changed')emit('changed');
     else if(m.event==='phx_error'||m.event==='phx_close'){emit('unavailable');close()}
    }catch{close()}
   };
   socket.onerror=close;socket.onclose=close;
   heartbeat=setInterval(()=>{
    if(socket.readyState!==1||!joined){close();return}
    socket.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++ref)}));
    emit('heartbeat');
   },20000);
   // Re-authenticate frequently and reconnect before the free Edge runtime limit.
   timeout=setTimeout(close,Math.max(1000,Math.min(55000,expiry*1000-Date.now()-1000)));
  },cancel:close
 });
 return new Response(body,{headers:{...headers,'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'}});
}
