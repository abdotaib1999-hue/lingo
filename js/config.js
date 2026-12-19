"use strict";
/* js/config.js - Your settings: Firebase config, web push key, Worker address. The only file you normally edit. */

// otp: set to true once the Worker has RESEND_KEY, MAIL_FROM and OTP_PEPPER (email code after sign-in)
const CFG = {
  otp: true,
  turnstile: "0x4AAAAAAGsyyrimjdq8-_Z8", // public site key of your Cloudflare Turnstile widget (the human check before a code is emailed)
  firebase:{apiKey:"AIzaSyBsdUVcHyZVkilQjcfFs4j8w5f_NFwRMGA",authDomain:"lingo-cfe8c.firebaseapp.com",projectId:"lingo-cfe8c",messagingSenderId:"973614721002",appId:"1:973614721002:web:4b82332c43c4cd18adb493"},vapid:"BN8HlTXMkg1eDtkO6cvRHPF6Iz5X_zMtHE1EMtEnAlEcOpAYEtZdDGrL-F32-x0FtqV0GAGovOu6WH9Ho7I8Ps8",worker:"https://lingo-worker.abdotaib-1999.workers.dev"};
