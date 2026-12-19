// Gmail relay for Lingo's email codes - a Google Apps Script that sends the email from YOUR Gmail account.
//
// 1) Go to script.google.com > New project. Delete the sample code and paste ALL of this file.
// 2) Change KEY below to a long random text (letters and numbers only). Keep a copy: the same text goes into the Worker secret MAIL_KEY.
// 3) TEST THE SENDING FIRST: in the toolbar pick the function  testSend  and click Run. Google asks for permission:
//    Review permissions > choose your account > Advanced > Go to (project name) (unsafe) > Allow.
//    You should receive an email "Lingo test" in your own inbox. If you do not, stop here and fix this first.
// 4) Deploy > New deployment > gear icon > Web app.   Execute as: Me.   Who has access: Anyone   (not "Anyone with a Google account").  Deploy.
// 5) Copy the Web app URL (it ends with /exec). Open it in a browser: you must see {"ok":true,"msg":"Lingo mail relay is running"}.
//    This URL goes into the Worker secret MAIL_URL.
// If you change anything in this file later: Deploy > Manage deployments > pencil > Version: New version > Deploy. (The old version keeps running until you do.)
const KEY = "CHANGE-ME-TO-A-LONG-RANDOM-TEXT";

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== KEY) return out({ ok: false, error: "wrong key" });
    const to = String(d.to || "");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return out({ ok: false, error: "bad address" });
    const opt = { name: "Lingo" };
    if (d.html) opt.htmlBody = String(d.html);
    MailApp.sendEmail(to, String(d.subject || "Lingo").slice(0, 200), String(d.text || ""), opt);
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}
function doGet() { return out({ ok: true, msg: "Lingo mail relay is running" }); }
function testSend() {
  const me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(me, "Lingo test", "If you can read this, your Gmail relay can send email.");
  Logger.log("Test email sent to " + me);
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
