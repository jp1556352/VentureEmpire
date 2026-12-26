const project='https://vclrpbebqwdogtkhhxzi.supabase.co';
const client='7a91fed0-08bf-4a27-be69-041817c0d435';
const site='a1eaf766-b665-44fb-9c74-2267b7de8dea';
const origin='https://jp1556352.github.io';
const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type, apikey, x-wix-token','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const uuid=(s)=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const forbiddenCompanyKeys=new Set([
 'developertest','developer_test','developer','developertools','developer_tools',
 'developerpacks','developer_packs','developeraccess','developer_access',
 'developerprivileges','developer_privileges','developertoken','developer_token',
 'masteraccess','master_access','testfunds','test_funds','testcash','test_cash',
 'testaccess','test_access','testcompany','test_company','testmode','test_mode',
 'istest','is_test','isdeveloper','is_developer','ownedpacks','owned_packs',
 'entitlements','expansionaccess','expansion_access','expansionentitlements',
 'expansion_entitlements','privileged','privileges','admin','__proto__','constructor','prototype',
 'developermode','developer_mode','testgrant','test_grant','testgrants','test_grants'
]);
function hasPrivilegedField(value){
 if(value===null||typeof value!=='object')return false;
 if(Array.isArray(value))return value.some(hasPrivilegedField);
 for(const key of Object.keys(value)){
  if(forbiddenCompanyKeys.has(key.toLowerCase())||hasPrivilegedField(value[key]))return true;
 }
 return false;
}
function validCompany(company){
 if(!company||typeof company!=='object'||Array.isArray(company))return false;
 if(typeof company.name!=='string'||typeof company.week!=='number'||!Number.isFinite(company.week)||!Array.isArray(company.products))return false;
 if(hasPrivilegedField(company))return false;
 try{return new TextEncoder().encode(JSON.stringify(company)).length<=1500000;}catch{return false;}
}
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
  if(raw.length>1600000)return reply({error:'Company save too large'},413);
  let b;try{b=JSON.parse(raw)}catch{return reply({error:'Invalid request'},400)}
  if(!b||!['list','create','join','fetch','save','approve','reject','delete_start','delete_yes','delete_no'].includes(b.action))return reply({error:'Invalid request'},400);
  if(['create','save'].includes(b.action)&&!validCompany(b.company))return reply({error:'Invalid company'},400);
  if(['fetch','save','approve','reject','delete_start','delete_yes','delete_no'].includes(b.action)&&!uuid(b.room))return reply({error:'Invalid team'},400);
  if(['approve','reject','delete_yes','delete_no'].includes(b.action)&&!uuid(b.candidate))return reply({error:'Invalid request'},400);
  const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!service)return reply({error:'Team service unavailable'},503);
  const name=typeof member.profile?.nickname==='string'?member.profile.nickname:'Player '+member.id.slice(0,8);
  const res=await fetch(project+'/rest/v1/rpc/ve_team_member',{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify({p_member:member.id,p_name:name,p_action:b.action,p_room:b.room??null,p_code:b.code??null,p_expected:b.expected??null,p_company:b.company??null,p_candidate:b.candidate??null}),signal:AbortSignal.timeout(12000)});
  if(!res.ok)return reply({error:'Team service could not complete this action'},503);
  const data=await res.json();
  return reply(data,data?.error?403:200);
 }catch{return reply({error:'Team connection unavailable. Try again.'},503)}
});
