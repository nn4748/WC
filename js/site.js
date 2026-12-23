(function () {
  "use strict";
  const S = window.SITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ———— الوضع الفاتح والداكن ———— */
  const stored = (() => { try { return localStorage.getItem("theme"); } catch (e) { return null; } })();
  if (stored) root.dataset.theme = stored;
  const isDark = () => root.dataset.theme === "dark" || (root.dataset.theme !== "light" && !matchMedia("(prefers-color-scheme: light)").matches);
  $$("[data-theme-btn]").forEach(b => b.addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  }));

  /* ———— الترويسة وشريط التقدم ———— */
  const top = $(".top"), prog = $(".prog");
  const onScroll = () => {
    const y = scrollY, max = root.scrollHeight - innerHeight;
    top.classList.toggle("stuck", y > 10);
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ———— قائمة الجوال ———— */
  const sheet = $("#sheet");
  const setSheet = open => {
    sheet.classList.toggle("open", open);
    document.body.style.overflow = open ? "hidden" : "";
    $("#menuBtn").setAttribute("aria-expanded", open);
  };
  $("#menuBtn").addEventListener("click", () => setSheet(true));
  $("#sheetClose").addEventListener("click", () => setSheet(false));
  $$("#sheet a").forEach(a => a.addEventListener("click", () => setSheet(false)));
  addEventListener("keydown", e => { if (e.key === "Escape") setSheet(false); });

  /* ———— تتبع القسم الحالي ———— */
  const links = $$(".nav a[href^='#']");
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach(a => { const s = $(a.getAttribute("href")); if (s) spy.observe(s); });
  const heroEl = $("#top");
  if (heroEl) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.remove("on")); }), { rootMargin: "-45% 0px -50% 0px" }).observe(heroEl);

  /* ———— الظهور عند التمرير ———— */
  const rv = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  const watch = () => $$("[data-rv]:not(.in)").forEach(n => rv.observe(n));

  /* ———— العدادات ———— */
  const cnt = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cnt.unobserve(e.target);
    const to = +e.target.dataset.count, t0 = performance.now(), dur = 0;
    const tick = t => {
      const k = dur ? Math.min(1, (t - t0) / dur) : 1;
      e.target.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$("[data-count]").forEach(n => cnt.observe(n));

  /* ════════════ التقويم الأكاديمي ════════════ */
  const MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const DAYS = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  const ORD = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر","الثالث عشر","الرابع عشر","الخامس عشر","السادس عشر","السابع عشر","الثامن عشر","التاسع عشر"];
  const D = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const diffDays = (a, b) => Math.round((b - a) / 864e5);
  let hijriDay, hijriFull;
  try {
    hijriDay = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric" });
    hijriFull = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" });
  } catch (e) { hijriDay = hijriFull = null; }
  const hDay = d => hijriDay ? hijriDay.format(d).replace(/\D/g, "") : "";
  const hFull = d => hijriFull ? hijriFull.format(d).replace(/\s*هـ$/, "") + "هـ" : "";
  const gFull = d => DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();

  // اليوم (يمكن تجربته بإضافة ?today=2026-09-20 للرابط)
  const qToday = new URLSearchParams(location.search).get("today");
  const now0 = qToday && /^\d{4}-\d{2}-\d{2}$/.test(qToday) ? D(qToday) : new Date();
  const today = new Date(now0.getFullYear(), now0.getMonth(), now0.getDate());

  const T = S.term, tStart = D(T.start), tEnd = D(T.end), brk = D(T.breakWeek);
  const brkIdx = diffDays(tStart, brk) / 7;
  function weekOf(d) {
    if (d < tStart || d > tEnd) return null;
    const i = Math.floor(diffDays(tStart, d) / 7);
    if (i === brkIdx) return { brk: true };
    return { n: i < brkIdx ? i + 1 : i };
  }
  const inBreak = d => { const w = weekOf(d); return !!(w && w.brk); };

  // توسيع المواعيد لكل يوم
  const evs = S.calendar.map((e, i) => ({ ...e, i, s: D(e.d), e2: D(e.to || e.d) })).sort((a, b) => a.s - b.s);
  const byDay = {};
  evs.forEach(e => { for (let d = e.s; d <= e.e2; d = addDays(d, 1)) (byDay[key(d)] = byDay[key(d)] || []).push(e); });

  const months = [];
  for (let d = new Date(tStart.getFullYear(), tStart.getMonth(), 1); d <= tEnd; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(d);

  let curMonth = today < tStart ? 0 : today > tEnd ? months.length - 1 : months.findIndex(m => m.getMonth() === today.getMonth() && m.getFullYear() === today.getFullYear());
  if (curMonth < 0) curMonth = 0;
  let filter = "all", selected = null;

  // تبويبات الأشهر
  const mBox = $("#months");
  months.forEach((m, i) => {
    const b = el("button", "month");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.append(el("b", "", MONTHS[m.getMonth()]), el("small", "", m.getFullYear()));
    const dots = el("span", "dots");
    const types = new Set(evs.filter(e => e.s.getMonth() === m.getMonth() && e.s.getFullYear() === m.getFullYear()).map(e => e.type));
    types.forEach(t => { const i2 = el("i"); i2.style.setProperty("--c", S.types[t].c); dots.append(i2); });
    b.append(dots);
    b.addEventListener("click", () => { curMonth = i; selected = null; renderCal(); });
    mBox.append(b);
  });

  // دليل الألوان
  const lg = $("#legend");
  Object.values(S.types).forEach(v => { const sp = el("span"); const i = el("i"); i.style.setProperty("--c", v.c); sp.append(i, document.createTextNode(v.label)); lg.append(sp); });

  const grid = $("#days"), agList = $("#agList");
  function renderCal() {
    const m = months[curMonth];
    $$(".month", mBox).forEach((b, i) => { b.classList.toggle("on", i === curMonth); b.setAttribute("aria-selected", i === curMonth); });
    const on = $$(".month", mBox)[curMonth];
    if (on) mBox.scrollTo({ left: on.offsetLeft - mBox.clientWidth / 2 + on.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
    $("#calTitle").textContent = "مواعيد " + MONTHS[m.getMonth()];

    grid.textContent = "";
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const last = new Date(m.getFullYear(), m.getMonth() + 1, 0);
    for (let ws = addDays(first, -first.getDay()); ws <= last; ws = addDays(ws, 7)) {

      for (let k = 0; k < 7; k++) {
        const d = addDays(ws, k), kk = key(d), list = byDay[kk] || [];
        const b = el("button", "day");
        b.type = "button";
        if (d.getMonth() !== m.getMonth()) { b.classList.add("out"); b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); grid.append(b); continue; }
        if (d < tStart || d > tEnd) b.classList.add("off");
        if (k >= 5) b.classList.add("wkend");
        if (inBreak(d)) b.classList.add("brk");
        if (+d === +today) b.classList.add("today");
        if (selected && +d === +selected) b.classList.add("sel");
        const shown = list.filter(e => filter === "all" || e.type === filter);
        if (filter !== "all" && list.length && !shown.length) b.classList.add("dim");
        b.append(el("span", "g", d.getDate()), el("span", "h", hDay(d)));
        const pills = el("span", "pills");
        shown.forEach(e => { const p = el("span", "pill", e.t); p.style.setProperty("--c", S.types[e.type].c); pills.append(p); });
        b.append(pills);
        b.setAttribute("aria-label", gFull(d) + (list.length ? "، " + list.map(e => e.t).join("، ") : ""));
        b.addEventListener("click", () => { selected = d; renderCal(); });
        grid.append(b);
      }
    }
    renderAgenda();
  }

  function renderAgenda() {
    const m = months[curMonth];
    const list = evs.filter(e => (e.s.getMonth() === m.getMonth() && e.s.getFullYear() === m.getFullYear()) && (filter === "all" || e.type === filter));
    agList.textContent = "";
    const info = $("#dayInfo");
    if (selected) {
      const w = weekOf(selected), l = (byDay[key(selected)] || []);
      info.textContent = gFull(selected) + " · " + hFull(selected) + (w ? " · " + (w.brk ? "إجازة الخريف" : "الأسبوع " + ORD[w.n - 1]) : "") + (l.length ? "" : (selected >= tStart && selected <= tEnd ? " · ما فيه مواعيد" : ""));
      info.hidden = false;
    } else info.hidden = true;
    $("#agCount").textContent = list.length ? list.length + " مواعيد" : "";
    if (!list.length) { agList.append(el("p", "ag-empty", "ما فيه مواعيد في هذا الشهر" + (filter !== "all" ? " ضمن هذا التصنيف" : "") + ".")); return; }
    list.forEach(e => {
      const r = el("div", "ag" + (e.e2 < today ? " past" : "") + (selected && selected >= e.s && selected <= e.e2 ? " hit" : ""));
      r.style.setProperty("--c", S.types[e.type].c);
      const dd = el("div", "ag-d");
      dd.append(el("b", "", e.s.getDate() + (e.to ? "–" + e.e2.getDate() : "")), el("small", "", MONTHS[e.s.getMonth()]));
      const tt = el("div", "ag-t");
      tt.append(el("b", "", e.t), el("span", "", DAYS[e.s.getDay()] + " · " + hFull(e.s) + (e.n ? " · " + e.n : "")));
      const ib = el("button", "ics");
      ib.type = "button";
      ib.title = "أضف لتقويمي";
      ib.setAttribute("aria-label", "أضف «" + e.t + "» لتقويمي");
      ib.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>';
      ib.addEventListener("click", () => downloadICS([e], "academic-advising-" + e.d + ".ics"));
      r.append(dd, tt, ib);
      agList.append(r);
      if (r.classList.contains("hit")) r.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    });
  }

  // ملف ics
  function downloadICS(list, name) {
    const f = d => key(d).replace(/-/g, "");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Academic Advising Club//AR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:التقويم الأكاديمي - نادي الإرشاد الأكاديمي"];
    list.forEach(e => lines.push("BEGIN:VEVENT", "UID:" + e.d + "-" + e.i + "@advisingclubimamu", "DTSTAMP:" + f(today) + "T000000Z",
      "DTSTART;VALUE=DATE:" + f(e.s), "DTEND;VALUE=DATE:" + f(addDays(e.e2, 1)), "SUMMARY:" + e.t, "DESCRIPTION:" + (e.n || S.types[e.type].label) + " — نادي الإرشاد الأكاديمي", "END:VEVENT"));
    lines.push("END:VCALENDAR");
    const a = el("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
    a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const icsAll = $("#icsAll"); if (icsAll) icsAll.addEventListener("click", () => downloadICS(evs, "academic-calendar-1448.ics"));

  // تقدم الفصل
  (function term() {
    const total = diffDays(tStart, tEnd) + 1;
    const done = Math.max(0, Math.min(total, diffDays(tStart, today) + 1));
    const w = weekOf(today);
    $("#termWeek").textContent = today < tStart ? "قبل بداية الفصل" : today > tEnd ? "انتهى الفصل" : w.brk ? "إجازة الخريف" : "الأسبوع " + ORD[w.n - 1];
    $("#termPct").textContent = Math.round(done / total * 100) + "%";
    requestAnimationFrame(() => setTimeout(() => { $("#termBar").style.width = (done / total * 100) + "%"; }, 300));
  })();

  // الموعد القادم والعد التنازلي
  const next = evs.find(e => e.e2 >= today && e.s >= today) || evs.find(e => e.e2 >= today);
  if (next) {
    const c = S.types[next.type].c;
    const days = diffDays(today, next.s);
    // بطاقة البطل
    const nc = $("#nextCard");
    nc.style.setProperty("--ev", c);
    $("#nextNum").textContent = days <= 0 ? "اليوم" : days;
    $("#nextUnit").textContent = days <= 0 ? "" : days === 1 ? "يوم" : days === 2 ? "يومين" : days <= 10 ? "أيام" : "يوم";
    $("#nextTitle").textContent = next.t;
    $("#nextDate").textContent = gFull(next.s);
    nc.hidden = false;
    nc.addEventListener("click", () => { $("#calendar").scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); curMonth = months.findIndex(m => m.getMonth() === next.s.getMonth() && m.getFullYear() === next.s.getFullYear()); selected = next.s; renderCal(); });
    // العد التنازلي
    const box = $("#count");
    box.style.setProperty("--ev", c);
    $("#cdTitle").textContent = next.t;
    $("#cdDate").textContent = gFull(next.s) + " · " + hFull(next.s);
    const target = next.s.getTime();
    const tick = () => {
      let ms = Math.max(0, target - (qToday ? today.getTime() : Date.now()));
      if (ms === 0 && days <= 0) { $("#cdClock").hidden = true; $("#cdToday").hidden = false; return; }
      const dd = Math.floor(ms / 864e5); ms -= dd * 864e5;
      const hh = Math.floor(ms / 36e5); ms -= hh * 36e5;
      const mm = Math.floor(ms / 6e4); ms -= mm * 6e4;
      $("#cdD").textContent = dd; $("#cdH").textContent = hh; $("#cdM").textContent = mm; $("#cdS").textContent = Math.floor(ms / 1e3);
    };
    tick(); setInterval(tick, 1000);
  } else {
    $("#count").hidden = true;
  }

  // المواعيد القادمة (مختصرة)
  (function upnext() {
    const ul = $("#upnext");
    const list = evs.filter(e => e.e2 >= today).slice(0, 4);
    if (!list.length) { ul.append(el("li", "ag-empty", "انتهت مواعيد الفصل.")); return; }
    list.forEach(e => {
      const li = el("li");
      li.style.setProperty("--c", S.types[e.type].c);
      const d = diffDays(today, e.s);
      const rel = e.s <= today ? (e.to ? "جارية الحين" : "اليوم") : d === 1 ? "بكرة" : d === 2 ? "بعد يومين" : "بعد " + d + (d <= 10 ? " أيام" : " يوم");
      const dd = el("span", "up-d");
      dd.append(el("b", "", e.s.getDate()), el("small", "", MONTHS[e.s.getMonth()]));
      const tt = el("span", "up-t");
      tt.append(el("b", "", e.t), el("small", "", DAYS[e.s.getDay()] + " · " + hFull(e.s)));
      li.append(dd, tt, el("span", "up-rel", rel));
      ul.append(li);
    });
  })();
  const calToggle = $("#calToggle"), calFull = $("#calFull");
  calToggle.addEventListener("click", () => {
    const open = calFull.hidden;
    calFull.hidden = !open;
    calToggle.setAttribute("aria-expanded", open);
    calToggle.querySelector("span").textContent = open ? "إخفاء التقويم" : "عرض التقويم كامل";
    calToggle.classList.toggle("open", open);
    if (open) renderCal();
  });
  renderCal();

  /* ════════════ الفعاليات ════════════ */
  const bento = $("#bento"), lb = $("#lb");
  let lbi = 0;
  S.events.forEach((e, i) => {
    const b = el("button", "ev");
    b.type = "button";
    b.setAttribute("data-rv", "");
    b.style.transitionDelay = (i % 4) * 70 + "ms";
    const img = el("img"); img.src = e.img; img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.width = 960; img.height = 720;
    const bd = el("span", "ev-bd");
    bd.append(el("small", "", e.date), el("b", "", e.t), el("span", "", e.p));
    const z = el("span", "zoom");
    z.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/></svg>';
    b.append(img, z, bd);
    b.setAttribute("aria-label", e.t + "، " + e.date);
    b.addEventListener("click", () => openLb(i));
    bento.append(b);
  });
  function openLb(i) {
    lbi = (i + S.events.length) % S.events.length;
    const e = S.events[lbi];
    $("#lbImg").src = e.img; $("#lbImg").alt = e.t;
    $("#lbT").textContent = e.t; $("#lbP").textContent = e.p; $("#lbD").textContent = e.date;
    if (!lb.open) lb.showModal();
  }
  $("#lbPrev").addEventListener("click", () => openLb(lbi + 1));
  $("#lbNext").addEventListener("click", () => openLb(lbi - 1));
  $("#lbClose").addEventListener("click", () => lb.close());
  lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });
  lb.addEventListener("keydown", e => { if (e.key === "ArrowLeft") openLb(lbi + 1); if (e.key === "ArrowRight") openLb(lbi - 1); });


  /* ———— توهج يتبع الماوس ———— */
  if (matchMedia("(hover: hover)").matches) {
    document.addEventListener("pointermove", e => {
      const c = e.target.closest && e.target.closest(".card,.lead-card");
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left) + "px");
      c.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ———— أحرف أولى لأسماء الفريق ———— */
  $$(".lead-card b, .dept .ld b").forEach(b => {
    const n = b.textContent.replace(/^أ\.\s*/, "").trim();
    const av = el("span", "av", n.charAt(0));
    av.setAttribute("aria-hidden", "true");
    const host = b.closest(".ld") || b.closest(".lead-card");
    host.prepend(av);
  });

  /* ———— شريط الجوال السفلي ———— */
  const tabbar = $(".tabbar");
  if (tabbar) {
    const tabs = $$("a[href^='#']", tabbar);
    const tspy = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) tabs.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    tabs.forEach(a => { const s2 = $(a.getAttribute("href")); if (s2) tspy.observe(s2); });
    let lastY = scrollY;
    addEventListener("scroll", () => {
      const y = scrollY;
      if (y > lastY + 4 && y > 400) tabbar.classList.add("hide");
      else if (y < lastY - 4) tabbar.classList.remove("hide");
      lastY = y;
    }, { passive: true });
  }


  /* ———— تبويبات (عن النادي / أدوات الطالب) ———— */
  $$(".seg").forEach(seg => {
    const btns = $$("button", seg);
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
      if (b.dataset.seg != null) $$("[data-panel]", seg.nextElementSibling).forEach(p => p.hidden = p.dataset.panel !== b.dataset.seg);
      if (b.dataset.tool) $$(".tool").forEach(t => t.hidden = t.id !== b.dataset.tool);
    }));
  });
  // روابط مباشرة لأداة معينة (من البوت مثلاً)
  const openTool = id => { const b = $(`[data-tool="${id}"]`); if (b) b.click(); };
  const TOOLS = ["absence", "services", "road", "train"];
  if (TOOLS.includes(location.hash.slice(1))) { openTool(location.hash.slice(1)); }
  addEventListener("hashchange", () => { if (TOOLS.includes(location.hash.slice(1))) openTool(location.hash.slice(1)); });
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && TOOLS.includes(a.getAttribute("href").slice(1))) openTool(a.getAttribute("href").slice(1)); }, true);

  /* ════════════ حاسبة الغياب والحرمان ════════════ */
  (function () {
    const list = $("#absList"); if (!list) return;
    const help = $("#absHelp");
    const KEY = "abs-v1";
    let rows;
    try { rows = JSON.parse(localStorage.getItem(KEY)); } catch (e) { rows = null; }
    if (!Array.isArray(rows)) rows = [];
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) {} };
    const LENS = [[1, "ساعة"], [1.5, "ساعة ونص"], [2, "ساعتين"], [3, "3 ساعات"]];
    const fmtH = h => { h = Math.round(h * 10) / 10; return h === 1 ? "ساعة" : h === 2 ? "ساعتين" : h === 1.5 ? "ساعة ونص" : (h <= 10 ? h + " ساعات" : h + " ساعة"); };
    const fmtL = n => n === 1 ? "محاضرة وحدة" : n === 2 ? "محاضرتين" : n <= 10 ? n + " محاضرات" : n + " محاضرة";
    function state(r) {
      const allowed = 3 * r.h, used = r.a * r.len, left = allowed - used;
      const lec = Math.floor(left / r.len + 1e-9);
      let lvl = "ok";
      if (left < 0) lvl = "out"; else if (lec <= 0) lvl = "edge"; else if (used / allowed >= 0.5) lvl = "warn";
      return { allowed, used, left, lec, lvl, pct: Math.min(100, used / allowed * 100) };
    }
    function render() {
      list.textContent = "";
      if (!rows.length) {
        const e = el("div", "abs-empty");
        e.innerHTML = "<b>ما أضفت مواد للحين</b><span>اضغط «+ أضف مادة» وحط اسمها وكم ساعة في الأسبوع.</span>";
        list.append(e);
      }
      let worst = null;
      rows.forEach((r, i) => {
        const s = state(r);
        if (!worst || ["ok", "warn", "edge", "out"].indexOf(s.lvl) > ["ok", "warn", "edge", "out"].indexOf(worst.lvl)) worst = { ...s, r };
        const c = el("div", "abs-c " + s.lvl);
        const top = el("div", "abs-ct");
        const name = el("input", "abs-n"); name.value = r.n; name.placeholder = "اسم المادة"; name.setAttribute("aria-label", "اسم المادة");
        name.addEventListener("input", () => { r.n = name.value; save(); });
        const del = el("button", "abs-x", "×"); del.type = "button"; del.setAttribute("aria-label", "احذف المادة");
        del.addEventListener("click", () => { if (r.a && !confirm("تحذف " + (r.n || "المادة") + "؟")) return; rows.splice(i, 1); save(); render(); });
        top.append(name, del);
        const cfg = el("div", "abs-cfg");
        const h = el("select"); h.setAttribute("aria-label", "ساعات المادة في الأسبوع");
        [1, 2, 3, 4, 5].forEach(v => { const o = el("option", "", v + (v === 1 ? " ساعة" : v === 2 ? " ساعتين" : " ساعات") + " بالأسبوع"); o.value = v; if (r.h === v) o.selected = true; h.append(o); });
        if (r.h === 2) h.options[1].textContent = "ساعتين بالأسبوع";
        h.addEventListener("change", () => { r.h = +h.value; save(); render(); });
        const l = el("select"); l.setAttribute("aria-label", "طول المحاضرة");
        LENS.forEach(([v, t]) => { const o = el("option", "", "المحاضرة " + t); o.value = v; if (r.len === v) o.selected = true; l.append(o); });
        l.addEventListener("change", () => { r.len = +l.value; save(); render(); });
        cfg.append(h, l);
        const mid = el("div", "abs-m");
        const big = el("div", "abs-big");
        if (s.lvl === "out") big.innerHTML = "<b>محروم</b><span>تجاوزت الحد بـ " + fmtH(-s.left) + "</span>";
        else if (s.lvl === "edge") big.innerHTML = "<b>0</b><span>وصلت الحد، أي غياب زيادة = حرمان</span>";
        else big.innerHTML = "<b>" + s.lec + "</b><span>باقي لك " + fmtL(s.lec) + " (" + fmtH(s.left) + ")</span>";
        const ctr = el("div", "abs-ctr");
        const minus = el("button", "abs-b", "−"); minus.type = "button"; minus.setAttribute("aria-label", "شيل غياب"); minus.disabled = !r.a;
        const cnt = el("span", "abs-cnt"); cnt.innerHTML = "<b>" + r.a + "</b><small>غياب</small>";
        const plus = el("button", "abs-b plus", "+ غياب"); plus.type = "button"; plus.setAttribute("aria-label", "أضف غياب");
        minus.addEventListener("click", () => { if (r.a > 0) { r.a--; save(); render(); } });
        plus.addEventListener("click", () => {
          const before = state(r).lvl; r.a++; save(); render();
          const after = state(r).lvl;
          if (after !== before && (after === "edge" || after === "out") && navigator.vibrate) navigator.vibrate(120);
        });
        ctr.append(minus, cnt, plus);
        mid.append(big, ctr);
        const bar = el("div", "abs-bar"); const fill = el("i"); fill.style.width = s.pct + "%"; bar.append(fill);
        const foot = el("div", "abs-f"); foot.textContent = "غبت " + fmtH(s.used) + " من " + fmtH(s.allowed) + " مسموحة";
        c.append(top, cfg, mid, bar, foot);
        list.append(c);
      });
      // وش أسوي؟ يظهر إذا فيه مادة قربت أو تجاوزت
      if (worst && worst.lvl !== "ok") {
        const n = worst.r.n || "إحدى موادك";
        const head = worst.lvl === "out" ? "⛔ تجاوزت حد الغياب في «" + n + "»" : worst.lvl === "edge" ? "🔴 وصلت حد الغياب في «" + n + "»" : "🟡 انتبه، استهلكت نص غيابك أو أكثر في «" + n + "»";
        help.innerHTML = "<b>" + head + "</b><ul>" +
          (worst.lvl === "out"
            ? "<li>الطالب اللي يتجاوز الحد ينحرم من دخول الاختبار النهائي، ويُرصد له في المادة تقدير «محروم» ويُعامل كرسوب.</li><li>إذا عندك أعذار لغياب سابق ما قدّمتها، كلّم أستاذ المادة ووكالة الكلية <b>الحين</b> قبل رفع الحرمان.</li><li>اقعد مع مرشدك الأكاديمي يشوف خياراتك.</li>"
            : "<li><b>لا تغيب بدون عذر</b> في هالمادة بعد الحين" + (worst.lvl === "edge" ? "، أي غياب زيادة يحرمك." : ".") + "</li><li>إذا غبت لظرف (مرض، وفاة قريب، موعد رسمي…) خذ مستند رسمي (تقرير طبي معتمد مثلاً) وقدّمه <b>بأسرع وقت</b> لأستاذ المادة أو للكلية حسب نظامها، ولا تنتظر لآخر الفصل.</li><li>تأكد إن عدد غيابك عندك يطابق المرصود في النظام، وإذا فيه فرق راجع أستاذ المادة.</li><li>محتار؟ مرشدك الأكاديمي أو نادي الإرشاد يساعدونك.</li>") +
          "</ul>";
        help.className = "abs-help " + worst.lvl; help.hidden = false;
      } else help.hidden = true;
    }
    $("#absAdd").addEventListener("click", () => {
      rows.push({ n: "", h: 3, len: 1, a: 0 }); save(); render();
      const ins = list.querySelectorAll(".abs-n"); if (ins.length) ins[ins.length - 1].focus();
    });
    render();
    window.__absSummary = () => rows.map(r => ({ n: r.n, ...state(r) }));
  })();

  /* ———— رابط الاشتراك في التقويم على نفس دومين الموقع ———— */
  if (!/localhost|127\.0\.0\.1/.test(location.hostname)) {
    const ics = "webcal://" + location.host + "/calendar.ics";
    const sc = $("#subCal"), sg = $("#subG");
    if (sc) sc.href = ics;
    if (sg) sg.href = "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(ics);
  }

  /* ———— أرقام حية من شيت الساعات ———— */
  const setCount = (n, v) => { n.dataset.count = v; n.textContent = "0"; cnt.observe(n); };
  const ST = S.stats || {};
  setCount($("#stEvents"), ST.events || S.events.length);
  if (ST.members) { setCount($("#stVolN"), ST.members); $("#stVol").hidden = false; }
  fetch("/api/hours?stats=1").then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.hours) return;
    setCount($("#stHoursN"), d.hours); $("#stHours").hidden = false;
    if (!ST.members) { setCount($("#stVolN"), d.volunteers); $("#stVol").hidden = false; }
  }).catch(() => {});

  /* ———— رموز الشعار ———— */
  $$(".sym").forEach(b => b.addEventListener("click", () => {
    $$(".sym").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-expanded", x === b); });
  }));

  /* ———— دليل الخدمات ———— */
  let svcType = "الكل", showAll = false;
  const chips = $("#svcChips"), svcList = $("#svcList"), q = $("#q"), empty = $("#svcEmpty");
  ["الكل", ...new Set(S.services.map(s => s[1]))].forEach(t => {
    const b = el("button", "chip" + (t === "الكل" ? " on" : ""), t);
    b.type = "button";
    b.setAttribute("aria-pressed", t === "الكل");
    b.addEventListener("click", () => {
      svcType = t;
      $$(".chip", chips).forEach(c => { c.classList.toggle("on", c === b); c.setAttribute("aria-pressed", c === b); });
      renderSvc();
    });
    chips.append(b);
  });
  function renderSvc() {
    const s = q.value.trim();
    const r = S.services.filter(o => (svcType === "الكل" || o[1] === svcType) && (!s || o.join(" ").includes(s)));
    svcList.textContent = "";
    r.forEach(o => {
      const d = el("details", "svc2");
      const sm = el("summary");
      sm.append(el("span", "tag", o[1]), el("b", "", o[0]), el("small", "", o[2]));
      const body = el("div", "svc-bd");
      body.append(el("p", "", o[3]), el("p", "tip", "💡 " + o[4]));
      d.append(sm, body);
      svcList.append(d);
    });
    const LIMIT = 6;
    if (!s && svcType === "الكل" && !showAll && r.length > LIMIT) {
      $$(".svc2", svcList).slice(LIMIT).forEach(d => d.hidden = true);
      const more = el("button", "btn btn-line btn-sm svc-more", "عرض كل الخدمات (" + r.length + ")");
      more.type = "button";
      more.addEventListener("click", () => { showAll = true; renderSvc(); });
      svcList.append(more);
    }
    empty.hidden = r.length > 0;
  }
  q.addEventListener("input", renderSvc);
  renderSvc();

  /* ———— تدريب الحالات ———— */
  const C = S.cases, box = $("#sim");
  let ci = 0, pts = 0;
  function simStart() {
    ci = 0; pts = 0; box.textContent = "";
    const b = el("button", "btn btn-gold", "ابدأ الجلسة"); b.type = "button"; b.addEventListener("click", simShow);
    box.append(el("p", "meta", "جلسة تدريبية"), el("h3", "", "أنت الحين في دور المرشد"), el("p", "say", "بتواجه " + C.length + " حالات من واقع الطلاب. اختر في كل حالة الاستجابة اللي تشوفها أنسب، وبيطلع لك تعليق على اختيارك."), b);
  }
  function simShow() {
    if (ci >= C.length) return simEnd();
    const c = C[ci]; box.textContent = "";
    const p = el("div", "sim-prog"), f = el("i"); f.style.width = (ci / C.length * 100) + "%"; p.append(f);
    const os = el("div");
    c.o.forEach(o => {
      const b = el("button", "opt", o[0]); b.type = "button";
      b.addEventListener("click", () => {
        pts += o[1]; os.textContent = "";
        const fb = el("p", "fb", o[2]);
        fb.style.setProperty("--c", o[1] === 2 ? "var(--c-holiday)" : o[1] === 1 ? "var(--c-reward)" : "var(--c-exam)");
        const nb = el("button", "btn btn-gold btn-sm", ci + 1 < C.length ? "الحالة التالية" : "شوف النتيجة"); nb.type = "button";
        nb.addEventListener("click", () => { ci++; simShow(); });
        os.append(fb, nb); nb.focus();
      });
      os.append(b);
    });
    box.append(p, el("p", "meta", "الحالة " + (ci + 1) + " من " + C.length + " · " + c.c), el("p", "say", c.m), el("b", "", "كيف تستجيب؟"), os);
  }
  function simEnd() {
    const mx = C.length * 2, l = pts >= mx * .8 ? "مرشد متمكن" : pts >= mx * .5 ? "مرشد واعد" : "تحتاج تدريب أكثر";
    box.textContent = "";
    const sc = el("div", "score");
    for (let i = 0; i < C.length; i++) sc.append(el("i", i < Math.round(pts / 2) ? "on" : ""));
    const b = el("button", "btn btn-line", "أعد الجلسة"); b.type = "button"; b.addEventListener("click", simStart);
    box.append(el("p", "meta", "نتيجتك"), el("h3", "res", l), sc, el("p", "", pts + " من " + mx + " نقطة. ركّز دائماً على الإنصات وفهم السبب، ثم عرض الخيارات والإحالة عند الحاجة."), el("br"), b);
  }
  simStart();

  /* ———— الأسئلة الشائعة ———— */
  const faq = $("#faq");
  S.faq.forEach(x => { const d = el("details"); d.setAttribute("data-rv", ""); d.append(el("summary", "", x[0]), el("p", "", x[1])); faq.append(d); });

  /* ———— نموذج الانضمام (Google Forms) ———— */
  const GF = "https://docs.google.com/forms/d/e/1FAIpQLSc7sFrMWBearOUoxTfnMxqpp7bNcQHto_s6wR1m6NcpnRqsyA/";
  const ENTRIES = { name: "entry.706794571", id: "entry.1603345680", major: "entry.94461356", level: "entry.274467710", interest: "entry.575178414", why: "entry.1476900092" };
  const JF = $("#joinForm"), GB = $("#gform"), OK = $("#ok"), ERR = $("#err");
  JF.addEventListener("submit", async e => {
    e.preventDefault();
    OK.hidden = ERR.hidden = true;
    if (!JF.checkValidity()) { ERR.hidden = false; return; }
    const data = new URLSearchParams();
    for (const k in ENTRIES) { const v = (JF.elements[k] && JF.elements[k].value || "").trim(); if (v) data.set(ENTRIES[k], v); }
    const label = GB.textContent; GB.disabled = true; GB.textContent = "جارٍ الإرسال…";
    try {
      await fetch(GF + "formResponse", { method: "POST", mode: "no-cors", body: data });
      JF.reset(); OK.hidden = false;
    } catch (err) {
      window.open(GF + "viewform?usp=pp_url&" + data.toString(), "_blank", "noopener");
    } finally { GB.disabled = false; GB.textContent = label; }
  });


  /* ════════════ سند: البوت العائم ════════════ */
  const botEl = $("#bot"), botBtn = $("#botBtn"), botPanel = $("#botPanel"), botTip = $("#botTip");
  if (botEl) {
    const nextEv = evs.find(e => e.e2 >= today);
    if (nextEv) {
      const dd = diffDays(today, nextEv.s);
      $("#botMsg").textContent = "هلا! أنا سند 👋 " + (dd <= 0 ? "اليوم: " + nextEv.t + "." : "باقي " + (dd === 1 ? "يوم واحد" : dd === 2 ? "يومين" : dd + (dd <= 10 ? " أيام" : " يوم")) + " على " + nextEv.t + ".") + " وش تبي تسوي؟";
    }
    let tipT;
    const setOpen = open => {
      botPanel.hidden = !open;
      botEl.classList.toggle("open", open);
      botBtn.setAttribute("aria-expanded", open);
      if (open) { botTip.hidden = true; botEl.classList.add("seen"); }
    };

    /* ———— حاسبة المعدل (نظام 5) ———— */
    const GRADES = [["A+", 5], ["A", 4.75], ["B+", 4.5], ["B", 4], ["C+", 3.5], ["C", 3], ["D+", 2.5], ["D", 2], ["F", 1]];
    const home = $("#botHome"), gpaV = $("#botGpa"), rowsBox = $("#gpaRows");
    const KEY = "gpa-v1";
    let st;
    try { st = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { st = null; }
    if (!st || !Array.isArray(st.rows)) st = { prev: "", prevH: "", rows: [{ n: "", h: 3, g: "" }, { n: "", h: 3, g: "" }, { n: "", h: 3, g: "" }] };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
    const num = v => parseFloat(String(v).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace("٫", "."));
    const label = g => g >= 4.5 ? "ممتاز 🌟" : g >= 3.75 ? "جيد جداً 👏" : g >= 2.75 ? "جيد 👍" : g >= 2 ? "مقبول" : "تحت الحد الأدنى، تواصل مع مرشدك 🤝";

    function calc() {
      let pts = 0, hrs = 0;
      st.rows.forEach(r => { const g = GRADES.find(x => x[0] === r.g); if (g && r.h > 0) { pts += g[1] * r.h; hrs += +r.h; } });
      const term = hrs ? pts / hrs : null;
      const pg = num(st.prev), ph = num(st.prevH);
      let cum = null;
      if (term != null && pg > 0 && pg <= 5 && ph > 0) cum = (pg * ph + pts) / (ph + hrs);
      else if (term != null) cum = term;
      $("#gpaTerm").textContent = term == null ? "—" : term.toFixed(2);
      $("#gpaCum").textContent = cum == null ? "—" : cum.toFixed(2);
      $("#gpaLabel").textContent = cum == null ? "اختر تقدير مادة وحدة على الأقل." : "التقدير: " + label(cum) + " · " + (hrs === 1 ? "ساعة وحدة" : hrs === 2 ? "ساعتين" : hrs <= 10 ? hrs + " ساعات" : hrs + " ساعة") + " هذا الفصل";
      save();
    }
    function renderRows() {
      rowsBox.textContent = "";
      st.rows.forEach((r, i) => {
        const row = el("div", "gpa-row");
        const n = el("input"); n.value = r.n; n.placeholder = "مادة " + (i + 1); n.setAttribute("aria-label", "اسم المادة " + (i + 1));
        n.addEventListener("input", () => { r.n = n.value; save(); });
        const h = el("select"); h.setAttribute("aria-label", "عدد الساعات");
        [1, 2, 3, 4, 5, 6].forEach(v => { const o = el("option", "", v); o.value = v; if (+r.h === v) o.selected = true; h.append(o); });
        h.addEventListener("change", () => { r.h = +h.value; calc(); });
        const g = el("select"); g.dir = "ltr"; g.setAttribute("aria-label", "التقدير");
        const o0 = el("option", "", "—"); o0.value = ""; g.append(o0);
        GRADES.forEach(([k]) => { const o = el("option", "", k); o.value = k; if (r.g === k) o.selected = true; g.append(o); });
        g.addEventListener("change", () => { r.g = g.value; calc(); });
        const x = el("button", "gpa-x", "×"); x.type = "button"; x.setAttribute("aria-label", "احذف المادة");
        x.addEventListener("click", () => { st.rows.splice(i, 1); if (!st.rows.length) st.rows.push({ n: "", h: 3, g: "" }); renderRows(); calc(); });
        row.append(n, h, g, x);
        rowsBox.append(row);
      });
    }
    $("#gpaPrev").value = st.prev; $("#gpaPrevH").value = st.prevH;
    $("#gpaPrev").addEventListener("input", e => { st.prev = e.target.value; calc(); });
    $("#gpaPrevH").addEventListener("input", e => { st.prevH = e.target.value; calc(); });
    $("#gpaAdd").addEventListener("click", () => { st.rows.push({ n: "", h: 3, g: "" }); renderRows(); calc(); rowsBox.lastElementChild.querySelector("input").focus(); });
    $("#gpaClear").addEventListener("click", () => { st = { target: st.target, goalH: st.goalH, prev: "", prevH: "", rows: [{ n: "", h: 3, g: "" }, { n: "", h: 3, g: "" }, { n: "", h: 3, g: "" }] }; $("#gpaPrev").value = ""; $("#gpaPrevH").value = ""; renderRows(); calc(); });
    renderRows(); calc();

    /* ———— المعدل المستهدف ———— */
    const goalOut = $("#gpaGoalOut");
    const hrsTxt = h => h === 1 ? "ساعة وحدة" : h === 2 ? "ساعتين" : h <= 10 ? h + " ساعات" : h + " ساعة";
    const termHrs = () => st.rows.reduce((a, r) => a + (+r.h || 0), 0);
    function goal() {
      const pg = num(st.prev), ph = num(st.prevH), tg = num(st.target);
      let h = num(st.goalH); if (!(h > 0)) h = 0;
      $("#gpaGoalH").placeholder = "مثال: " + (termHrs() || 15);
      if (!(h > 0)) h = termHrs() || 15;
      goalOut.textContent = "";
      const msg = (cls, html) => { const d = el("div", "gg " + cls); d.innerHTML = html; goalOut.append(d); return d; };
      if (!(pg > 0 && pg <= 5) || !(ph > 0)) return msg("hint", "اكتب <b>معدلك التراكمي</b> و<b>ساعاتك المجتازة</b> فوق، وبعدها المعدل اللي تبيه.");
      if (!(tg > 0 && tg <= 5)) return msg("hint", "اكتب المعدل اللي تبي توصله (من 5)، مثال: 4.50");
      const need = (tg * (ph + h) - pg * ph) / h;
      const best = (pg * ph + 5 * h) / (ph + h), worst = (pg * ph + 1 * h) / (ph + h);
      if (tg <= pg && need <= 1) {
        msg("ok", "<small>أنت فوقه أصلاً</small><b>" + pg.toFixed(2) + "</b><p>معدلك الحالي أعلى من " + tg.toFixed(2) + "، حافظ عليه 🌟</p>");
      } else if (need <= 5) {
        const g = [...GRADES].reverse().find(x => x[1] >= need - 1e-9) || GRADES[0];
        const easy = need < 3.5 ? "ok" : need < 4.5 ? "mid" : "hard";
        msg(easy, "<small>تحتاج معدل فصلي</small><b>" + Math.max(need, 1).toFixed(2) + "</b><p>يعني تقريباً <span dir=\"ltr\">" + g[0] + "</span>" + (g[0] === "A+" ? "" : " أو أعلى") + " في كل موادك، على " + hrsTxt(h) + ". " + (easy === "ok" ? "في المتناول 💪" : easy === "mid" ? "يبي لها شغل، بس تقدر 👏" : "صعبة بس ممكنة، كل درجة تفرق 🔥") + "</p>");
      } else {
        // كم فصل (بنفس الساعات وبمعدل 5) يحتاج
        let n = 1, P = pg * ph, H = ph;
        while (n < 20) { P += 5 * h; H += h; if (P / H >= tg - 1e-9) break; n++; }
        msg("hard", "<small>هذا الفصل لحاله ما يكفي</small><b>" + best.toFixed(2) + "</b><p>هذا أعلى تراكمي توصله لو جبت <span dir=\"ltr\">A+</span> في كل شيء. " + (n <= 8 ? "بهالمستوى توصل " + tg.toFixed(2) + " خلال " + (n === 2 ? "فصلين" : n + " فصول") + " تقريباً (مع هذا الفصل)، خطوة خطوة 🤍" : "الهدف بعيد حالياً، اقعد مع مرشدك ونخطط سوا 🤝") + "</p>");
      }
      const r = el("div", "gg-range");
      r.innerHTML = "<span>مدى تراكمك هذا الفصل</span><b dir=\"ltr\">" + worst.toFixed(2) + " – " + best.toFixed(2) + "</b>";
      goalOut.append(r);
    }
    $("#gpaTarget").value = st.target || ""; $("#gpaGoalH").value = st.goalH || "";
    $("#gpaTarget").addEventListener("input", e => { st.target = e.target.value; save(); goal(); });
    $("#gpaGoalH").addEventListener("input", e => { st.goalH = e.target.value; save(); goal(); });
    ["#gpaPrev", "#gpaPrevH"].forEach(q => $(q).addEventListener("input", goal));
    rowsBox.addEventListener("change", goal);
    $$("[data-gtab]").forEach(b => b.addEventListener("click", () => {
      const g = b.dataset.gtab === "goal";
      $$("[data-gtab]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
      $("#gpaCalc").hidden = g; $("#gpaGoal").hidden = !g;
      if (g) { goal(); if (!num(st.prev)) $("#gpaPrev").focus(); else $("#gpaTarget").focus(); }
    }));
    goal();

    const showView = v => { home.hidden = v === "gpa"; gpaV.hidden = v !== "gpa"; botPanel.classList.toggle("wide", v === "gpa"); };
    $$("[data-view]", botPanel).forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
    $("#gpaBack").addEventListener("click", () => showView("home"));
    $$("[data-open-gpa]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); if (typeof setSheet === "function") setSheet(false); setOpen(true); showView("gpa"); }));
    /* ———— سند يفهم الأسئلة المكتوبة ———— */
    const norm = t => String(t).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\u0621-\u064Aa-z0-9\s]/g, " ");
    const STOP = new Set("متي كيف وش ايش شنو هل في من علي عن الي او و ابي ابغي ابغا ودي عندي انا اذا لو كم يا لي ما مو هو هي هذا هذي اللي فيه بعد قبل ممكن طيب يعني الحين".split(" "));
    const toks = t => norm(t).split(/\s+/).map(w => w.replace(/^(وال|بال|فال|لل|ال)/, "")).filter(w => w.length > 1 && !STOP.has(w));
    const overlap = (a, b) => { const B = new Set(b); let n = 0; a.forEach(w => { if (B.has(w) || [...B].some(x => x.length > 3 && w.length > 3 && (x.startsWith(w.slice(0, 4)) || w.startsWith(x.slice(0, 4))))) n++; }); return n; };
    const chat = $("#botChat");
    const say = (who, nodes) => {
      const m = el("div", "bc " + who);
      [].concat(nodes).forEach(n => m.append(typeof n === "string" ? document.createTextNode(n) : n));
      chat.append(m);
      while (chat.children.length > 6) chat.firstChild.remove();
      chat.scrollTop = chat.scrollHeight;
      m.scrollIntoView({ block: "nearest" });
    };
    const link = (txt, href, fn) => { const a = el("a", "bc-link", txt); a.href = href; if (fn) a.addEventListener("click", e => { e.preventDefault(); fn(); }); else if (href.startsWith("#")) a.addEventListener("click", () => setOpen(false)); return a; };
    const dateAr = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long" });
    const relDays = d => { const n = diffDays(today, d); return n < 0 ? "مضى" : n === 0 ? "اليوم" : n === 1 ? "بكرة" : n === 2 ? "بعد يومين" : "بعد " + n + (n <= 10 ? " أيام" : " يوم"); };

    function answer(q) {
      const n = norm(q), T = toks(q);
      if (/غياب|غيابي|حرمان|محروم|انحرم|غبت/.test(n)) {
        const sm = (window.__absSummary && window.__absSummary()) || [];
        const go = link("افتح حاسبة الغياب", "#absence", () => { setOpen(false); location.hash = "absence"; const a = document.getElementById("absence"); if (a) a.scrollIntoView({ block: "start" }); });
        if (!sm.length) return [["الحد المسموح: 3 ساعات غياب بدون عذر لكل ساعة أسبوعية (مادة 3 ساعات = 9 ساعات غياب في الفصل). إذا زدت عليها تنحرم من الاختبار. سجّل موادك في حاسبة الغياب وأحسب لك الباقي 📋 "], go];
        const t = sm.map(x => "• " + (x.n || "مادة") + ": " + (x.lvl === "out" ? "تجاوزت الحد ⛔" : x.lec <= 0 ? "وصلت الحد 🔴" : "باقي " + x.lec + (x.lvl === "warn" ? " 🟡" : " 🟢"))).join("\n");
        return [["غيابك حسب اللي سجّلته:\n" + t + "\n"], go];
      }
      if (/معدل|gpa/.test(n) && /مستهدف|ابي اوصل|ابغى اوصل|احتاج|كم لازم|ارفع|رفع/.test(n)) return [["أحسبها لك 🎯 اكتب معدلك وساعاتك والمعدل اللي تبيه، وأقولك وش تحتاج هذا الفصل."], link("احسب المعدل المستهدف", "#gpa", () => { showView("gpa"); const b = document.querySelector('[data-gtab="goal"]'); if (b) b.click(); })];
      if (/معدل|gpa|تراكمي|فصلي/.test(n) && !/رفع|ارفع|نصيح/.test(n)) return [["أكيد! افتح لك حاسبة المعدل 🧮 "], link("افتح الحاسبة", "#gpa", () => showView("gpa"))];
      if (/ساعات|ساعاتي|تطوع/.test(n)) return [["تقدر تشوف مجموع ساعاتك برقمك الجامعي، وملخّص فصلك كامل كقصة ✨ "], link("ساعاتي", "volunteer-hours.html"), " · ", link("ملخّص فصلي", "wrapped.html")];
      if (/لجن|انضم|انضمام|اسجل في النادي|عضويه/.test(n)) return [["عندنا 12 لجنة! جرّب اختبار «وش لجنتك؟» ويقترح لك الأنسب 🧩 "], link("ابدأ الاختبار", "#join", () => { setOpen(false); $("#quizOpen").click(); })];
      if (/^(مرحبا|هلا|اهلا|السلام|سلام|هاي|hi|hello)/.test(n.trim())) return [["هلا والله 👋 اسألني عن مواعيد التقويم، الاعتذار والحذف والإضافة، المعدل، الساعات، أو لجان النادي."]];
      if (/شكرا|يعطيك العافيه|مشكور/.test(n)) return [["العفو، بالتوفيق 🤍"]];
      if (/مذاكر|بومودورو|مؤقت|كم احتاج/.test(n) && !$("#exams").hidden) return [["جهزنا لك عُدّة الاختبارات: مؤقت مذاكرة وحاسبة «كم أحتاج في النهائي» 📚 "], link("افتح العُدّة", "#exams")];
      // الأدلة المصورة: نعرف محتوى كل صفحة
      let guideAns = null;
      if (S.guides) {
        const open = (g, pg) => link(pg ? "افتح الصفحة " + pg + " من الدليل" : "افتح دليل " + g.t, "#guides", () => { setOpen(false); window.__openGuide(g.id, pg); });
        const gb = S.guides.map(g => ({ g, s: overlap(T, toks(g.t + " " + g.k)) })).sort((a, b) => b.s - a.s)[0];
        // خطوة محددة: كلمات في السؤال تخص صفحة بعينها مو اسم الدليل العام
        const cand = [];
        S.guides.forEach(g => {
          const generic = toks(g.t + " " + g.k);
          const specT = T.filter(w => !overlap([w], generic));
          (g.steps || []).forEach(st => {
            const words = toks(st[1] + " " + st[2] + " " + (st[3] || ""));
            const spec = overlap(specT, words), all = overlap(T, words);
            if (spec) cand.push({ g, st, sc: spec * 2 + all + overlap(T, toks(st[1])) * 1.5 + (gb && gb.g === g ? gb.s : 0) * .5 });
          });
        });
        cand.sort((a, b) => b.sc - a.sc);
        const top = cand[0];
        if (top && top.sc >= 3 && (!cand[1] || cand[1].sc < top.sc)) {
          guideAns = [["📘 من دليل «" + top.g.t + "» — " + top.st[1] + ": " + top.st[2] + " "], open(top.g, top.st[0])];
        } else if (gb && gb.s >= 1 && (/كيف|طريقه|خطوات|شرح|دليل|وين|ابي|ابغي/.test(n) || gb.s >= 2)) {
          const g = gb.g, list = (g.steps || []).slice(0, 6).map((st, i) => (i + 1) + ") " + st[1]).join("  ");
          guideAns = [["📘 عندنا دليل مصور لـ«" + g.t + "». الخطوات باختصار: " + list + " "], open(g)];
        }
      }
      // مواعيد التقويم
      const when = /متي|موعد|كم باقي|تاريخ|يبدا|تبدا|ينزل|تنزل|اجازه|اختبار|مكافا/.test(n);
      let bestEv = null, bestS = 0;
      evs.forEach(e => { const s = overlap(T, toks(e.t + " " + (S.types[e.type] ? S.types[e.type].label : ""))); const up = e.e2 >= today ? .5 : 0; if (s && s + up > bestS) { bestS = s + up; bestEv = e; } });
      const evAns = () => {
        const same = evs.filter(e => e.t === bestEv.t && e.e2 >= today);
        const e = same[0] || bestEv;
        const out = [[e.t + ": " + dateAr.format(e.s) + (e.e2 > e.s ? " إلى " + dateAr.format(e.e2) : "") + " (" + relDays(e.s) + ") 📅 "], link("شوف التقويم", "#calendar")];
        if (e.type === "exam" && !$("#exams").hidden) out.push(" · ", link("عُدّة الاختبارات", "#exams"));
        return out;
      };
      // الأسئلة الشائعة ودليل الخدمات
      const pool = [];
      (S.faq || []).forEach(([fq, fa]) => pool.push({ s: overlap(T, toks(fq)) * 2 + overlap(T, toks(fa)) * .5, a: fa, l: ["الأسئلة الشائعة", "#faq-sec"] }));
      (S.services || []).forEach(sv => pool.push({ s: overlap(T, toks(sv[0])) * 2 + overlap(T, toks(sv[3])) * .6, a: sv[0] + ": " + sv[3] + " الجهة: " + sv[2] + ". 💡 " + sv[4], l: ["دليل الخدمات", "#tools"] }));
      pool.sort((a, b) => b.s - a.s);
      if (bestEv && when && !(guideAns && /كيف|وين|اعرف/.test(n))) return evAns();
      if (guideAns) return guideAns;
      if (pool[0] && pool[0].s >= 2) return [[pool[0].a + " "], link(pool[0].l[0], pool[0].l[1])];
      if (bestEv && bestS >= 1.5) return evAns();
      if (bestEv) return [[bestEv.t + ": " + dateAr.format(bestEv.s) + " (" + relDays(bestEv.s) + ") 📅"]];
      return [["ما لقيت جواب أكيد 🤔 جرّب تكتبها بطريقة ثانية، أو راسل النادي: "], link("advisingclub.imamu@gmail.com", "mailto:advisingclub.imamu@gmail.com")];
    }
    $("#botAsk").addEventListener("submit", e => {
      e.preventDefault();
      const q = $("#botQ").value.trim();
      if (!q) return;
      say("me", q);
      $("#botQ").value = "";
      const a = answer(q);
      say("sanad", a.flat());
    });

    /* ———— تثبيت الموقع كتطبيق ———— */
    let deferred = null;
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const instBtn = el("button", "bot-act2", "📲 ثبّت الموقع كتطبيق"); instBtn.type = "button"; instBtn.hidden = true;
    $(".bot-acts", botPanel).append(instBtn);
    if (!standalone && ios) instBtn.hidden = false;
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; instBtn.hidden = false; });
    instBtn.addEventListener("click", async () => {
      if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; instBtn.hidden = true; }
      else say("sanad", "في الآيفون: اضغط زر المشاركة ⬆️ تحت في سفاري، بعدين «إضافة إلى الشاشة الرئيسية» ✅");
    });
    if (location.hash === "#gpa") { setOpen(true); showView("gpa"); }
    botBtn.addEventListener("click", () => setOpen(botPanel.hidden));
    $("#botX").addEventListener("click", () => setOpen(false));
    $$("[data-bot]", botPanel).forEach(a => a.addEventListener("click", () => setOpen(false)));
    addEventListener("keydown", e => { if (e.key === "Escape") setOpen(false); });
    document.addEventListener("click", e => { if (!e.target.isConnected || botEl.contains(e.target) || e.target.closest("[data-open-gpa]")) return; setOpen(false); });

  }

  /* ———— وضع الاختبارات: يظهر تلقائياً قبل النهائيات بأسبوعين لين نهايتها ———— */
  const FN = S.term.finals;
  const exSec = $("#exams");
  if (FN && exSec) {
    const fS = D(FN.start), fE = D(FN.end);
    const on = diffDays(today, fS) <= 14 && today <= fE;
    if (on) {
      exSec.hidden = false;
      document.body.classList.add("exam-mode");
      const left = diffDays(today, fS);
      const ar = n => n === 1 ? "يوم واحد" : n === 2 ? "يومين" : n + (n <= 10 ? " أيام" : " يوم");
      $("#h-exams").textContent = left > 0 ? "باقي " + ar(left) + " على النهائيات" : "اليوم " + (diffDays(fS, today) + 1) + " من أيام الاختبارات";
      $("#exSub").textContent = left > 0 ? "خطط مذاكرتك من الحين، وجهزنا لك العُدّة كاملة هنا. بالتوفيق 🤍" : "شد حيلك، باقي القليل 💪 كل اللي تحتاجه للمذاكرة هنا.";
    }

    /* مؤقت المذاكرة: من 5 إلى 180 دقيقة، مع رسالة تحفيزية كل 5 دقايق */
    const tKey = "pomo-" + today.toISOString().slice(0, 10);
    let lens; try { lens = JSON.parse(localStorage.getItem("pomo-len")) || {}; } catch (e) { lens = {}; }
    lens = { focus: lens.focus || 25, break: lens.break || 5 };
    let mode = "focus", done = +(localStorage.getItem(tKey) || 0), total = lens.focus * 60, rem = total, timer = null, endAt = 0, lastCheer = 0;
    const arc = $("#pomoArc"), C = 2 * Math.PI * 98, baseTitle = document.title;
    arc.style.strokeDasharray = C;
    const sess = n => n === 1 ? "جلسة وحدة" : n === 2 ? "جلستين" : n + (n >= 3 && n <= 10 ? " جلسات" : " جلسة");
    const minTxt = m => m === 1 ? "دقيقة" : m === 2 ? "دقيقتين" : m + (m >= 3 && m <= 10 ? " دقايق" : " دقيقة");
    const fmt = r => { const h = Math.floor(r / 3600), m = Math.floor(r % 3600 / 60), s2 = r % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(s2).padStart(2, "0"); };
    const paint = () => {
      const t = fmt(rem);
      $("#pomoTime").textContent = t;
      $("#pomoTime").classList.toggle("long", rem >= 3600);
      arc.style.strokeDashoffset = C * (1 - rem / total);
      document.title = timer ? "⏳ " + t + (mode === "focus" ? " · مذاكرة" : " · استراحة") : baseTitle;
      $("#pomoDone").textContent = (done ? sess(done) : "0 جلسات") + " اليوم";
      $("#pomoMin").textContent = lens[mode];
      const busy = !!timer || rem < total;
      $("#pomoMinus").disabled = busy || lens[mode] <= 5;
      $("#pomoPlus").disabled = busy || lens[mode] >= 180;
      $("#pomoLen").classList.toggle("locked", busy);
    };
    const setLen = d => {
      lens[mode] = Math.min(180, Math.max(5, lens[mode] + d));
      try { localStorage.setItem("pomo-len", JSON.stringify(lens)); } catch (e) {}
      total = rem = lens[mode] * 60; paint();
    };
    // ضغطة تزيد/تنقص 5، والضغط المطوّل يكمّل
    [["#pomoMinus", -5], ["#pomoPlus", 5]].forEach(([sel, d]) => {
      const b = $(sel); let hold = null, rep = null;
      const end = () => { clearTimeout(hold); clearInterval(rep); };
      b.addEventListener("pointerdown", () => { if (b.disabled) return; setLen(d); hold = setTimeout(() => { rep = setInterval(() => { if (b.disabled) return end(); setLen(d); }, 120); }, 450); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, end));
      b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setLen(d); } });
    });

    /* رسائل التحفيز */
    const cheer = $("#cheer");
    let cheerT = null;
    const CHEERS = [
      "مرت {e} 💪 كمّل، أنت قدها!", "{e} تركيز كامل 👏 باقي {r} بس.", "ممتاز! {e} من الإنجاز ✨ لا توقف الحين.",
      "كل دقيقة تقربك من هدفك 🎯 مرت {e}.", "أداء عظيم 🔥 {e} وأنت ماسك نفسك.", "شد حيلك 📚 باقي {r} وتخلص الجلسة.",
      "{e} من العطاء لنفسك 🤍 كمّل.", "مخك يشكرك 🧠 مرت {e} تركيز.", "ولا شيء يوقفك 🚀 باقي {r}.", "استمر! اللي يزرع يحصد 🌱 مرت {e}."
    ];
    const showCheer = txt => {
      cheer.textContent = txt; cheer.hidden = false;
      requestAnimationFrame(() => cheer.classList.add("on"));
      clearTimeout(cheerT); cheerT = setTimeout(() => { cheer.classList.remove("on"); setTimeout(() => { cheer.hidden = true; }, 400); }, 6000);
    };
    cheer.addEventListener("click", () => { cheer.classList.remove("on"); cheer.hidden = true; });

    const beep = () => {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        [0, .25, .5].forEach(d => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.0001, ac.currentTime + d); g.gain.exponentialRampToValueAtTime(.25, ac.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d + .2); o.connect(g).connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + .22); });
      } catch (e) {}
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    };
    const stop = () => { clearInterval(timer); timer = null; $("#pomoGo").textContent = rem < total ? "كمّل" : "ابدأ"; paint(); };
    const tick = () => {
      rem = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      const elapsedMin = Math.floor((total - rem) / 60);
      if (mode === "focus" && rem > 0 && elapsedMin >= 5 && elapsedMin % 5 === 0 && elapsedMin !== lastCheer) {
        lastCheer = elapsedMin;
        const remMin = Math.ceil(rem / 60);
        const msg = remMin <= 5 ? "باقي " + minTxt(remMin) + " بس! 🔥 خلّصها بقوة." : CHEERS[(elapsedMin / 5 - 1) % CHEERS.length].replace("{e}", minTxt(elapsedMin)).replace("{r}", minTxt(remMin));
        showCheer(msg);
      }
      if (rem === 0) {
        stop(); beep();
        if (mode === "focus") { done++; try { localStorage.setItem(tKey, done); } catch (e) {} }
        $("#pomoLbl").textContent = mode === "focus" ? "أحسنت! خذ استراحة ☕" : "يلا نرجع نركز 📚";
        showCheer(mode === "focus" ? "🎉 خلّصت " + minTxt(lens.focus) + " تركيز! تستاهل استراحة." : "☕ خلصت الاستراحة، يلا نرجع؟");
        rem = total; lastCheer = 0; $("#pomoGo").textContent = "ابدأ";
      }
      paint();
    };
    $("#pomoGo").addEventListener("click", () => {
      if (timer) return stop();
      endAt = Date.now() + rem * 1000; timer = setInterval(tick, 250);
      $("#pomoGo").textContent = "إيقاف مؤقت"; $("#pomoLbl").textContent = mode === "focus" ? "جلسة تركيز" : "استراحة";
      paint();
    });
    $("#pomoReset").addEventListener("click", () => { clearInterval(timer); timer = null; rem = total; lastCheer = 0; $("#pomoGo").textContent = "ابدأ"; $("#pomoLbl").textContent = mode === "focus" ? "جلسة تركيز" : "استراحة"; paint(); });
    $$(".pomo-modes button").forEach(b => b.addEventListener("click", () => {
      $$(".pomo-modes button").forEach(x => x.classList.toggle("on", x === b));
      clearInterval(timer); timer = null; mode = b.dataset.mode; total = rem = lens[mode] * 60; lastCheer = 0;
      $("#pomoLbl").textContent = mode === "focus" ? "جلسة تركيز" : "استراحة";
      $("#pomoGo").textContent = "ابدأ"; paint();
    }));
    paint();

    /* كم أحتاج في النهائي؟ */
    const nNum = v => parseFloat(String(v).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace("٫", "."));
    const need = () => {
      const have = nNum($("#nHave").value), of = nNum($("#nOf").value) || 60, want = +$("#nWant").value, fin = 100 - of;
      const out = $("#nOut"); out.className = "need-out";
      if (!(have >= 0) || have > of || fin <= 0) { out.innerHTML = "<b>—</b><span>اكتب درجتك قبل النهائي</span>"; return; }
      const req = Math.max(0, want - have);
      const b = el("b"), sp = el("span");
      if (req === 0) { out.classList.add("ok"); b.textContent = "مضمونة ✓"; sp.textContent = "وصلت للتقدير قبل النهائي، النهائي بس يرفعك أكثر."; }
      else if (req > fin) { out.classList.add("no"); b.textContent = "صعبة هالمرة"; const best = [95, 90, 85, 80, 75, 70, 65, 60].find(g => g - have <= fin); const names = { 95: "A+", 90: "A", 85: "B+", 80: "B", 75: "C+", 70: "C", 65: "D+", 60: "D" }; sp.textContent = best ? "تقدر توصل لـ " + names[best] + " إذا جبت " + (best - have).toFixed(1).replace(/\.0$/, "") + " من " + fin + "." : "تواصل مع مرشدك الأكاديمي يساعدك تخطط 🤝"; }
      else { b.textContent = req.toFixed(1).replace(/\.0$/, "") + " من " + fin; sp.textContent = "تحتاجها في النهائي (" + Math.round(req / fin * 100) + "٪ من درجته)" + (req / fin > .85 ? "، شد حيلك 💪" : req / fin < .5 ? "، في المتناول 👌" : "."); }
      out.textContent = ""; out.append(b, sp);
    };
    ["#nHave", "#nOf", "#nWant"].forEach(s2 => $(s2).addEventListener("input", need));
    need();

  }

  /* ———— دليلك: الأدلة المصورة ———— */
  const gList = $("#guideList"), gv = $("#gv");
  window.__openGuide = (id, page) => openGuide(id, page);
  const jump = n => { const b = $("#gvBody"), im = b.querySelector('img[data-n="' + n + '"]'); if (im) { im.loading = "eager"; b.scrollTop = im.offsetTop - 8; } };
  const openGuide = (id, page, push) => {
    const g = (S.guides || []).find(x => x.id === id);
    if (!g || !gv) return;
    $("#gvT").textContent = g.t;
    $("#gvTag").textContent = "دليلك · " + g.pages + " صفحات";
    const ln = $("#gvLink"); ln.textContent = g.link[0] + " ↗"; ln.href = g.link[1];
    $("#gvPdf").href = "guides/" + g.id + ".pdf"; $("#gvPdf").setAttribute("download", g.t + ".pdf");
    const body = $("#gvBody"); body.textContent = ""; body.scrollTop = 0;
    for (let i = 1; i <= g.pages; i++) {
      const im = el("img"); im.src = "guides/" + g.id + "/" + i + ".webp"; im.alt = g.t + " — صفحة " + i; im.loading = i <= 2 ? "eager" : "lazy";
      im.width = 910; im.height = 1287; im.dataset.n = i;
      body.append(im);
    }
    $("#gvPos").textContent = "1 / " + g.pages;
    gv.dataset.id = id;
    // خطوات الدليل للتنقل السريع
    const chips = $("#gvSteps"); chips.textContent = "";
    (g.steps || []).forEach(st => { const c = el("button", "gv-chip", st[1]); c.type = "button"; c.addEventListener("click", () => jump(st[0])); chips.append(c); });
    chips.hidden = !(g.steps || []).length;
    if (!gv.open) gv.showModal();
    if (page) requestAnimationFrame(() => jump(page));
    if (push !== false) history.replaceState(null, "", "#guide-" + id);
  };
  if (gList && S.guides) {
    S.guides.forEach(g => {
      const c = el("button", "guide"); c.type = "button";
      const cov = el("span", "g-cov"); const im = el("img"); im.src = "guides/" + g.id + "/1.webp"; im.alt = ""; im.loading = "lazy"; im.width = 910; im.height = 1287; cov.append(im);
      const bd = el("span", "g-bd");
      bd.append(el("span", "tag", g.tag), el("b", "", g.t), el("small", "", g.d));
      const meta = el("span", "g-meta"); meta.append(el("span", "", g.pages + " صفحات"), el("span", "g-open", "اقرأ الدليل ←"));
      bd.append(meta);
      c.append(cov, bd);
      c.addEventListener("click", () => openGuide(g.id));
      gList.append(c);
    });
  }
  if (gv) {
    const closeGv = () => { gv.close(); };
    gv.addEventListener("close", () => { if (location.hash.startsWith("#guide-")) history.replaceState(null, "", location.pathname + location.search); });
    $("#gvClose").addEventListener("click", closeGv);
    gv.addEventListener("click", e => { if (e.target === gv) closeGv(); });
    $("#gvBody").addEventListener("scroll", () => {
      const b = $("#gvBody"), imgs = [...b.querySelectorAll("img")], mid = b.scrollTop + b.clientHeight / 2;
      let n = 1; imgs.forEach(im => { if (im.offsetTop <= mid) n = +im.dataset.n; });
      $("#gvPos").textContent = n + " / " + imgs.length;
    }, { passive: true });
    $("#gvShare").addEventListener("click", async () => {
      const url = location.origin + location.pathname + "#guide-" + gv.dataset.id, t = $("#gvT").textContent;
      if (navigator.share) { try { await navigator.share({ title: t, url }); } catch (e) {} }
      else { try { await navigator.clipboard.writeText(url); $("#gvTag").textContent = "✓ انسخ الرابط"; } catch (e) {} }
    });
    const m = location.hash.match(/^#guide-([\w-]+)/);
    if (m) setTimeout(() => openGuide(m[1], 0, false), 300);
  }

  /* ———— اختبار «وش لجنتك؟» ———— */
  const qz = $("#quiz");
  if (qz && S.quiz) {
    const body = $("#qzBody"), bar = $("#qzBar");
    let step = 0, score = {};
    const toAr = n => String(n);
    const show = () => {
      body.textContent = "";
      bar.style.width = (step / S.quiz.length * 100) + "%";
      if (step >= S.quiz.length) return result();
      const [q, opts] = S.quiz[step];
      body.append(el("p", "qz-k", "سؤال " + toAr(step + 1) + " من " + toAr(S.quiz.length)));
      const h = el("h3", "", q); h.id = "qzTitle"; body.append(h);
      const list = el("div", "qz-opts");
      opts.forEach(([t, keys]) => {
        const b = el("button", "qz-opt", t); b.type = "button";
        b.addEventListener("click", () => { keys.split(" ").forEach((k, i) => { score[k] = (score[k] || 0) + (i === 0 ? 2 : 1); }); step++; show(); });
        list.append(b);
      });
      body.append(list);
      if (step > 0) { const back = el("button", "qz-back", "→ السؤال السابق"); back.type = "button"; back.addEventListener("click", () => { step = 0; score = {}; show(); }); back.textContent = "↺ ابدأ من جديد"; body.append(back); }
      list.firstChild.focus({ preventScroll: true });
    };
    const result = () => {
      bar.style.width = "100%";
      const rank = Object.entries(score).sort((a, b) => b[1] - a[1]);
      const c = S.committees[rank[0][0]], c2 = rank[1] && S.committees[rank[1][0]];
      const r = el("div", "qz-res");
      r.append(el("p", "qz-k", "اللجنة اللي تشبهك"));
      const h = el("h3", "", "لجنة " + c.n); h.id = "qzTitle"; r.append(h);
      r.append(el("p", "qz-dept", c.d));
      r.append(el("p", "qz-desc", c.t));
      const lead = el("p", "qz-lead"); lead.append("بتشتغل مع قائد/ة اللجنة "); lead.append(el("b", "", c.l)); r.append(lead);
      if (c2) r.append(el("p", "qz-alt", "وتناسبك بعد: لجنة " + c2.n));
      const acts = el("div", "qz-acts");
      const join = el("button", "btn btn-gold", "أبغى أنضم لها"); join.type = "button";
      join.addEventListener("click", () => {
        qz.close();
        const f = $("#joinForm");
        f.interest.value = "التطوع في فعاليات النادي";
        const note = "اللجنة اللي تناسبني (من اختبار وش لجنتك): لجنة " + c.n;
        if (!f.why.value.includes("وش لجنتك")) f.why.value = note + (f.why.value ? "\n" + f.why.value : "");
        $("#join").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        setTimeout(() => f.name.focus({ preventScroll: true }), 500);
      });
      const again = el("button", "btn btn-line", "أعد الاختبار"); again.type = "button";
      again.addEventListener("click", () => { step = 0; score = {}; show(); });
      acts.append(join, again); r.append(acts);
      body.append(r);
    };
    const open = () => { step = 0; score = {}; show(); qz.showModal(); };
    $("#quizOpen").addEventListener("click", open);
    $$("[data-quiz]").forEach(b => b.addEventListener("click", () => { if (botEl) { botPanel.hidden = true; botEl.classList.remove("open"); } open(); }));
    $("#qzClose").addEventListener("click", () => qz.close());
    qz.addEventListener("click", e => { if (e.target === qz) qz.close(); });
  }

  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  $("#yr").textContent = new Date().getFullYear();
  watch();
})();

/* ════════════ تبويبات الجوال (زي التطبيقات) ════════════ */
(function () {
  const bar = document.getElementById("tabbar");
  if (!bar) return;
  const mq = matchMedia("(max-width:860px)");
  const secs = [...document.querySelectorAll("[data-tab]")];
  const tabs = [...bar.querySelectorAll("a[data-go]")];
  let cur = "home";
  const tabOf = el => { const s = el && el.closest && el.closest("[data-tab]"); return s ? s.dataset.tab : null; };
  function show(t, keepScroll) {
    cur = t;
    secs.forEach(s => s.classList.toggle("tab-on", s.dataset.tab === t));
    tabs.forEach(a => { const on = a.dataset.go === t; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
    if (!keepScroll) scrollTo(0, 0);
    // العناصر اللي تنتظر الظهور (الحركة عند التمرير والعدادات) تنحسب من جديد
    dispatchEvent(new Event("scroll"));
  }
  function apply() {
    document.body.classList.toggle("tabbed", mq.matches);
    if (mq.matches) show(cur, true);
  }
  // أي انتقال لعنصر في تبويب ثاني يفتح تبويبه أول
  const orig = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (o) {
    const t = mq.matches && tabOf(this);
    if (t && t !== cur) show(t, true);
    return orig.call(this, o);
  };
  tabs.forEach(a => a.addEventListener("click", e => {
    if (!mq.matches) return;
    e.preventDefault();
    if (a.dataset.go === cur) { scrollTo({ top: 0, behavior: "smooth" }); return; }
    show(a.dataset.go);
    history.replaceState(null, "", a.dataset.go === "home" ? location.pathname + location.search : a.getAttribute("href"));
  }));
  // روابط داخلية (#events, #join …) من أي مكان في الصفحة أو القائمة
  document.addEventListener("click", e => {
    if (!mq.matches) return;
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.closest("#tabbar") || a.hasAttribute("data-open-gpa")) return;
    const id = a.getAttribute("href").slice(1);
    const el = id && document.getElementById(id);
    const t = tabOf(el);
    if (!t) return;
    e.preventDefault();
    show(t, true);
    history.replaceState(null, "", "#" + id);
    if (id === "top") scrollTo(0, 0); else requestAnimationFrame(() => orig.call(el, { block: "start" }));
  });
  const fromHash = () => { const id = location.hash.slice(1); const el = id && document.getElementById(id); const t = tabOf(el); if (t) { cur = t; } };
  fromHash();
  addEventListener("hashchange", () => { if (!mq.matches) return; const el = document.getElementById(location.hash.slice(1)); const t = tabOf(el); if (t) { show(t, true); orig.call(el, { block: "start" }); } });
  mq.addEventListener("change", apply);
  apply();
  if (mq.matches && location.hash.length > 1) { const el = document.getElementById(location.hash.slice(1)); if (el && tabOf(el) && tabOf(el) !== "home") requestAnimationFrame(() => orig.call(el, { block: "start" })); }
})();
