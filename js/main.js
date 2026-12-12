"use strict";
/* js/main.js - Starts the app: listens for sign-in. Loaded last. */

// Everything after a confirmed sign-in: load the profile, then show the chat list (or the profile setup for new users).
async function enterApp(u){
 uid=u.uid;const s=await getDoc(doc(db,"users",uid));
 if(s.exists()){me=s.data();home()}else openSetup(false,{name:u.displayName||""});
}
onAuthStateChanged(auth,async u=>{
 try{
 if(!u){uid=null;unC?.();unM?.();$("#pw").value="";show("auth");return}
 uid=u.uid;
 if(!await otpOk(u)){await otpStart(u);return}
 await enterApp(u);
 }finally{window.splashReady&&window.splashReady()}
});
