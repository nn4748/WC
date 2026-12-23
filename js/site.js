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
  $("#icsAll").addEventListener("click", () => downloadICS(evs, "academic-calendar-1448.ics"));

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
  if (["services", "road", "train"].includes(location.hash.slice(1))) { openTool(location.hash.slice(1)); }

  /* ———— أرقام حية من شيت الساعات ———— */
  const setCount = (n, v) => { n.dataset.count = v; n.textContent = "0"; cnt.observe(n); };
  setCount($("#stEvents"), S.events.length);
  fetch("/api/hours?stats=1").then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.hours) return;
    setCount($("#stHoursN"), d.hours); $("#stHours").hidden = false;
    setCount($("#stVolN"), d.volunteers); $("#stVol").hidden = false;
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
    $("#gpaClear").addEventListener("click", () => { st = { prev: "", prevH: "", rows: [{ n: "", h: 3, g: "" }, { n: "", h: 3, g: "" }, { n: "", h: 3, g: "" }] }; $("#gpaPrev").value = ""; $("#gpaPrevH").value = ""; renderRows(); calc(); });
    renderRows(); calc();

    const showView = v => { home.hidden = v === "gpa"; gpaV.hidden = v !== "gpa"; botPanel.classList.toggle("wide", v === "gpa"); };
    $$("[data-view]", botPanel).forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
    $("#gpaBack").addEventListener("click", () => showView("home"));
    $$("[data-open-gpa]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); if (typeof setSheet === "function") setSheet(false); setOpen(true); showView("gpa"); }));
    botBtn.addEventListener("click", () => setOpen(botPanel.hidden));
    $("#botX").addEventListener("click", () => setOpen(false));
    $$("[data-bot]", botPanel).forEach(a => a.addEventListener("click", () => setOpen(false)));
    addEventListener("keydown", e => { if (e.key === "Escape") setOpen(false); });
    document.addEventListener("click", e => { if (!e.target.isConnected || botEl.contains(e.target) || e.target.closest("[data-open-gpa]")) return; setOpen(false); });

  }

  $("#yr").textContent = new Date().getFullYear();
  watch();
})();
