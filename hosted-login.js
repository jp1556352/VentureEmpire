// Wix hosted member login, using the installed Wix client's token storage and
// documented OAuth redirect session flow. Credentials are entered only on Wix.
import { WIX_CLIENT_ID } from './js/wix/config.js';
import { wixRequest, mintTokens, setTokens } from './js/wix/client.js';

const PENDING = 'venturelyWixHostedLogin';
const redirectUri = () => new URL('./auth-callback.html', location.href).href;
const base64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

export async function startHostedLogin() {
    const verifier = random();
    const state = random();
    const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
    const callback = redirectUri();
    sessionStorage.setItem(PENDING, JSON.stringify({verifier,state,callback,created:Date.now()}));
    try {
        const response = await wixRequest('/_api/redirects-api/v1/redirect-session',{body:{
            auth:{authRequest:{redirectUri:callback,clientId:WIX_CLIENT_ID,codeChallenge:challenge,codeChallengeMethod:'S256',responseMode:'fragment',responseType:'code',scope:'offline_access',state}}
        }});
        if(!response?.redirectSession?.fullUrl) throw new Error('Wix did not return a sign-in page.');
        const url=new URL(response.redirectSession.fullUrl);
        if(url.protocol!=='https:') throw new Error('Wix returned an insecure sign-in address.');
        location.assign(url.href);
    } catch(error) {
        sessionStorage.removeItem(PENDING);
        throw error;
    }
}

export async function completeHostedLogin() {
    const params=new URLSearchParams(location.hash.slice(1));
    // Do not leave authorization codes in navigation history.
    history.replaceState(null,'',location.pathname);
    const saved=sessionStorage.getItem(PENDING);
    sessionStorage.removeItem(PENDING);
    const pending=saved?JSON.parse(saved):null;
    if(!pending || pending.callback!==redirectUri() || Date.now()-pending.created>30*60*1000 ||
        !params.get('state') || params.get('state')!==pending.state) {
        throw new Error('This sign-in session expired or did not match. Return to VentureEmpire and start again.');
    }
    if(params.get('error') || !params.get('code')) throw new Error('Sign-in was cancelled or could not be completed. Please try again.');
    const tokens=await mintTokens({grantType:'authorization_code',redirectUri:pending.callback,code:params.get('code'),codeVerifier:pending.verifier},'member');
    setTokens(tokens);
    let invite=null;try{invite=JSON.parse(sessionStorage.getItem('vePendingTeamInvite')||'null');}catch{}
    const join=invite&&/^[0-9a-f]{32}$/.test(invite.code)&&Date.now()-invite.created<30*60*1000;
    location.replace(join?'./#multiplayer':'./#sign-in');
}
