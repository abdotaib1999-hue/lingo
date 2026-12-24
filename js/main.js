"use strict";
/* js/main.js - Starts the app: listens for sign-in. Loaded last. */

// After a confirmed sign-in: accept the Terms once, then load the profile and show the chat list (or the profile setup for new users).
async function enterApp(u){
 uid=u.uid;const s=await getDoc(doc(db,"users",uid));
 if(s.exists()){me=s.data();needConsent(me)?showConsent(()=>home(),false):home()}
 else{const setup=()=>openSetup(false,{name:u.displayName||""});pendingConsent?setup():showConsent(setup,true)}
 loginSound();
}
onAuthStateChanged(auth,async u=>{
 try{
 if(!u){uid=null;pendingConsent=null;resetSounds();unC?.();unM?.();$("#pw").value="";show("auth");return}
 uid=u.uid;
 if(!await otpOk(u)){await otpStart(u);return} // email code (only when CFG.otp is true)
 await enterApp(u);
 }finally{window.splashReady&&window.splashReady()}
});
