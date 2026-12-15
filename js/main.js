"use strict";
/* js/main.js - Starts the app: listens for sign-in. Loaded last. */

onAuthStateChanged(auth,async u=>{
 try{
 window.dlog&&dlog(u?"auth state: signed in as "+(u.email||"no email")+" via "+(u.providerData||[]).map(p=>p.providerId).join(","):"auth state: signed out");
 if(!u){uid=null;unC?.();unM?.();$("#pw").value="";show("auth");return}
 uid=u.uid;const s=await getDoc(doc(db,"users",uid));
 if(s.exists()){me=s.data();home()}else openSetup(false,{name:u.displayName||""});
 }finally{window.splashReady&&window.splashReady()}
});
