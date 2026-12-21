'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'..','hosted-login.js'),'utf8').replace(/^import .*;$/gm,'').replaceAll('export async function','async function')+'; globalThis.flow={startHostedLogin,completeHostedLogin};';
function setup() {
 const map=new Map(), requests=[], tokens=[], nav=[];
 const location={href:'https://jp1556352.github.io/Venturely/game.html#sign-in',hash:'#sign-in',pathname:'/Venturely/game.html',assign:u=>nav.push(u),replace:u=>nav.push(u)};
 const context=vm.createContext({location,URL,URLSearchParams,TextEncoder,crypto:webcrypto,btoa:s=>Buffer.from(s,'binary').toString('base64'),WIX_CLIENT_ID:'test-client',sessionStorage:{setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)||null,removeItem:k=>map.delete(k)},history:{replaceState(){}},wixRequest:async(path,opts)=>{requests.push({path,opts});return {redirectSession:{fullUrl:'https://wix.example/login'}};},mintTokens:async(body,role)=>{tokens.push({body,role});return {role};},setTokens:t=>tokens.push(t)});
 vm.runInContext(code,context);
 return {flow:context.flow,map,requests,tokens,nav,location};
}
test('hosted sign-in uses PKCE and the exact GitHub callback',async()=>{
 const s=setup();await s.flow.startHostedLogin();
 const auth=s.requests[0].opts.body.auth.authRequest;
 assert.equal(auth.redirectUri,'https://jp1556352.github.io/Venturely/auth-callback.html');
 assert.equal(auth.codeChallengeMethod,'S256');assert.equal(auth.responseMode,'fragment');
 assert.equal(auth.codeChallenge.length,43);assert.equal(auth.state.length,43);
 assert.equal(s.nav[0],'https://wix.example/login');
});
test('callback rejects unmatched state and never exchanges a token',async()=>{
 const s=setup();await s.flow.startHostedLogin();
 s.location.href='https://jp1556352.github.io/Venturely/auth-callback.html#code=test&state=wrong';s.location.hash='#code=test&state=wrong';s.location.pathname='/Venturely/auth-callback.html';
 await assert.rejects(()=>s.flow.completeHostedLogin(),/did not match/);
 assert.equal(s.tokens.length,0);assert.equal(s.map.size,0);
});
test('matching authorization result installs member tokens and returns to game',async()=>{
 const s=setup();await s.flow.startHostedLogin();
 const state=s.requests[0].opts.body.auth.authRequest.state;
 s.location.href='https://jp1556352.github.io/Venturely/auth-callback.html#code=test&state='+state;s.location.hash='#code=test&state='+state;s.location.pathname='/Venturely/auth-callback.html';
 await s.flow.completeHostedLogin();
 assert.equal(s.tokens[0].role,'member');assert.equal(s.tokens[0].body.grantType,'authorization_code');assert.equal(s.tokens[0].body.codeVerifier.length,43);
 assert.equal(s.nav.at(-1),'./game.html#sign-in');assert.equal(s.map.size,0);
});
