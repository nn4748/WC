// يولّد calendar.ics (رابط الاشتراك في التقويم) من js/data.js
// شغّله بعد أي تعديل على التقويم:  node tools/build-ics.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const window = {};
new Function("window", fs.readFileSync(path.join(root, "js/data.js"), "utf8"))(window);
const S = window.SITE;
const f = d => d.replace(/-/g, "");
const next = d => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
const esc = s => String(s).replace(/[\\;,]/g, m => "\\" + m);
const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Academic Advising Club//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
  "X-WR-CALNAME:نادي الإرشاد الأكاديمي", "X-WR-CALDESC:التقويم الأكاديمي — نادي الإرشاد الأكاديمي بجامعة الإمام", "X-WR-TIMEZONE:Asia/Riyadh",
  "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D"];
S.calendar.forEach((e, i) => {
  L.push("BEGIN:VEVENT", `UID:${e.d}-${i}@advisingclubimamu`, "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + f(e.d), "DTEND;VALUE=DATE:" + f(next(e.to || e.d)),
    "SUMMARY:" + esc(e.t), "DESCRIPTION:" + esc((e.n || S.types[e.type].label) + " — نادي الإرشاد الأكاديمي"),
    "BEGIN:VALARM", "TRIGGER:-PT15H", "ACTION:DISPLAY", "DESCRIPTION:" + esc("بكرة: " + e.t), "END:VALARM", "END:VEVENT");
});
L.push("END:VCALENDAR");
fs.writeFileSync(path.join(root, "calendar.ics"), L.join("\r\n") + "\r\n");
console.log("calendar.ics:", S.calendar.length, "events");
