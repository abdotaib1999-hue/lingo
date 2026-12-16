"use strict";
/* js/main.js - Starts the app: listens for sign-in. Loaded last. */

// After sign-in: accept the Terms once, then load the profile and show the chat list (or the profile setup for new users).
async function enterApp(u){
 uid=u.uid;const s=await getDoc(doc(db,"users",uid));
 if(s.exists()){me=s.data();needConsent(me)?showConsent(()=>home(),false):home()}
 else{const setup=()=>openSetup(false,{name:u.displayName||""});pendingConsent?setup():showConsent(setup,true)}
}
onAuthStateChanged(auth,async u=>{
 try{
 if(!u){uid=null;pendingConsent=null;unC?.();unM?.();$("#pw").value="";show("auth");return}
 await enterApp(u);
 }finally{window.splashReady&&window.splashReady()}
});
