// Gmail relay for Lingo's email codes - a Google Apps Script. It sends the email from YOUR Gmail account.
// 1) Go to script.google.com > New project, delete the sample code and paste all of this.
// 2) Change KEY below to a long random text (the same text goes into the Worker secret MAIL_KEY).
// 3) Deploy > New deployment > gear icon > Web app. Execute as: Me. Who has access: Anyone. Deploy.
//    Google asks you to allow it: Advanced > Go to (project name) > Allow. (It is your own script.)
// 4) Copy the Web app URL (ends with /exec). It goes into the Worker secret MAIL_URL.
// If you edit this later: Deploy > Manage deployments > pencil > Version: New version > Deploy.
const KEY = "CHANGE-ME-TO-A-LONG-RANDOM-TEXT";

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== KEY) return out({ ok: false, error: "key" });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.to))) return out({ ok: false, error: "to" });
    MailApp.sendEmail({ to: String(d.to), subject: String(d.subject).slice(0, 200), body: String(d.text || ""), htmlBody: d.html ? String(d.html) : undefined, name: "Lingo" });
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
