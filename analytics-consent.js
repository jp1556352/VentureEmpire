(() => {
'use strict';
const key='venturely.analyticsConsent.v1', id='G-BD9MJ46EJ0';
const params=new URLSearchParams(location.search), hash=new URLSearchParams(location.hash.slice(1));
if (['code','access_token','refresh_token','error','error_description','error_code'].some(k=>params.has(k)||hash.has(k))) return;
let choice; try { choice=localStorage.getItem(key); } catch {}
function start(){
 if(window.__venturelyAnalytics) return;
 window.__venturelyAnalytics=true;
 window['ga-disable-'+id]=false;
 window.dataLayer=window.dataLayer||[];
 window.gtag=function(){window.dataLayer.push(arguments);};
 gtag('js',new Date());
 gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:'',page_title:document.title});
 gtag('event','page_view',{page_location:location.origin+location.pathname,page_referrer:'',page_title:document.title});
 const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(s);
}
function save(v){choice=v;try{localStorage.setItem(key,v);}catch{} if(v==='yes')start();else{window['ga-disable-'+id]=true; for(const c of document.cookie.split(';')){const n=c.split('=')[0].trim();if(/^_ga($|_)/.test(n)){for(const p of ['/', '/Venturely/'])document.cookie=n+'=; Max-Age=0; path='+p;}} if(window.__venturelyAnalytics){location.reload();return;}} panel.hidden=true;}
const box=document.createElement('div');box.style.cssText='position:fixed;bottom:12px;right:12px;z-index:2147483647;max-width:min(420px,calc(100vw - 24px));font:14px/1.5 system-ui;color:#fff;';
const panel=document.createElement('section');panel.setAttribute('aria-label','Analytics privacy choices');panel.style.cssText='background:#151c25;border:1px solid #64748b;border-radius:12px;padding:16px;box-shadow:0 4px 20px #0006;margin-bottom:8px;';
panel.innerHTML='<strong>Optional analytics</strong><p>With your permission, Venturely uses Google Analytics cookies to understand visits and usage. Google processes device, approximate location and usage information. You can reject analytics and still play, or change your choice at any time. <a style="color:#b9e8ff" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy information</a>.</p>';
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='background:#263548;color:white;border:1px solid #9aa8b8;border-radius:6px;padding:8px 12px;margin:4px;cursor:pointer;font:inherit;';b.addEventListener('click',fn);return b;}
panel.append(button('Reject analytics',()=>save('no')),button('Accept analytics',()=>save('yes')));
box.append(panel,button('Privacy settings',()=>{panel.hidden=!panel.hidden;}));document.body.append(box);
panel.hidden=choice==='yes'||choice==='no';if(choice==='yes')start();
})();