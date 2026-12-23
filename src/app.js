import BASE, { BLOCKS, IDEAS } from "./content-data.js";
var CONTENT = BASE.map(function (it) { return Object.assign({}, it); });

(function () {
  "use strict";

  /* ---------- helpers ---------- */
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var fmt = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var parse = function (s) { var p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2] || 1); };
  var addDays = function (s, n) { var d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
  var todayStr = function () { return fmt(new Date()); };
  var weekStart = function (s) { return addDays(s, -((parse(s).getDay() + 6) % 7)); };
  var addMonths = function (m, n) { var d = parse(m + "-01"); d.setMonth(d.getMonth() + n); return fmt(d).slice(0, 7); };
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var inr = function (n) { return "\u20B9" + Math.round(n).toLocaleString("en-IN"); };
  var num = function (v) { var n = parseFloat(v); return isFinite(n) && n >= 0 ? n : 0; };
  var CATS = ["Food", "Rent", "Family", "Travel", "Gym", "Shopping", "Bills", "Other"];
  var MEALS = ["Breakfast", "Lunch", "Snack", "Dinner"];
  var GOAL_IDEAS = [["Get fit", 1], ["Save money every month", 1], ["Read 12 books", 12], ["Learn a new skill", 1], ["Travel somewhere new", 1], ["Spend more time with family", 1]];

  function h(tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v == null) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) put(el, arguments[i]);
    return el;
  }
  function put(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { put(el, x); }); return; }
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  var NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") el.textContent = attrs[k]; else el.setAttribute(k, attrs[k]); });
    for (var i = 2; i < arguments.length; i++) put(el, arguments[i]);
    return el;
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 3200);
  }
  var longDate = function (ds) { return parse(ds).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" }); };
  var monthName = function (m) { return parse(m + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" }); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var popKey = null;
  function pk(k) { return popKey === k ? " pop" : ""; }
  function countUp(root) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.querySelectorAll("[data-count]").forEach(function (el) {
      var to = parseFloat(el.dataset.count) || 0, kind = el.dataset.kind, t0 = performance.now(), dur = 850;
      function f(now) {
        var p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3), v = to * e;
        el.textContent = kind === "inr" ? inr(v) : String(Math.round(v));
        if (p < 1) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    });
  }

  /* ---------- state ---------- */
  var S = {
    ready: false, loaded: false, fresh: true, db: null, view: "home", dir: "r", fromHome: false,
    goals: [], days: {}, spends: {}, diet: {}, prefs: { kcal: 0, protein: 0, budget: 0, pref: "any", remindOn: false, remindTime: "18:30" }, content: null, ahead: false, showAll: false, profile: undefined, myName: "",
    date: todayStr(), ddate: todayStr(), month: todayStr().slice(0, 7)
  };
  var refs = {}, timers = {}, inflight = {}, dirty = false, seeded = false;
  var got = {}, need = 7;
  function mark(n) { if (S.loaded || got[n]) return; got[n] = 1; need--; if (need <= 0) { S.loaded = true; S.fresh = true; } }

  var tasksOf = function (ds) { return (S.days[ds] && S.days[ds].tasks) || []; };
  var doneOf = function (ds) { return tasksOf(ds).filter(function (t) { return t.done; }).length; };
  var goalById = function (id) { return S.goals.filter(function (g) { return g.id === id; })[0]; };
  var mealsOf = function (ds) { return (S.diet[ds] && S.diet[ds].meals) || []; };
  var waterOf = function (ds) { return (S.diet[ds] && S.diet[ds].water) || 0; };
  var spendsOf = function (m) { return (S.spends[m] && S.spends[m].items) || []; };
  var sum = function (arr, k) { return arr.reduce(function (a, x) { return a + (x[k] || 0); }, 0); };

  /* ---------- saving ---------- */
  function persist(key, refFn, bodyFn) {
    clearTimeout(timers[key]);
    timers[key] = setTimeout(function () {
      delete timers[key];
      var ref = refFn(), body = bodyFn();
      if (!ref || !body) return;
      body.saved = Date.now();
      inflight[key] = (inflight[key] || Promise.resolve()).then(function () { return ref.set(body); })
        .catch(function (e) { toast(e && e.code === "quota_exceeded" ? "Storage is full." : "Couldn't save. Check your connection."); })
        .then(function () { if (!timers[key]) delete inflight[key]; });
    }, 450);
  }
  var busy = function (k) { return !!(timers[k] || inflight[k]); };

  function editDay(ds, fn) {
    var day = { tasks: clone(tasksOf(ds)), gym: !!(S.days[ds] && S.days[ds].gym) }; fn(day); S.days[ds] = day;
    persist("d:" + ds, function () { return refs.days && refs.days.doc(ds); }, function () { return { date: ds, tasks: S.days[ds].tasks, gym: !!S.days[ds].gym }; });
  }
  function editMonth(m, fn) {
    var o = { items: clone(spendsOf(m)) }; fn(o); S.spends[m] = o;
    persist("s:" + m, function () { return refs.spends && refs.spends.doc(m); }, function () { return { month: m, items: S.spends[m].items }; });
  }
  function editDiet(ds, fn) {
    var o = { meals: clone(mealsOf(ds)), water: waterOf(ds) }; fn(o); S.diet[ds] = o;
    persist("f:" + ds, function () { return refs.diet && refs.diet.doc(ds); }, function () { return { date: ds, meals: S.diet[ds].meals, water: S.diet[ds].water }; });
  }
  function saveGoals() { persist("goals", function () { return refs.goals; }, function () { return { items: S.goals }; }); }
  function savePrefs() { persist("prefs", function () { return refs.prefs; }, function () { return clone(S.prefs); }); }

  /* ---------- stats ---------- */
  function streaks() {
    var ds = Object.keys(S.days).sort(), first = ds[0], today = todayStr();
    if (!first) return { cur: 0, best: 0 };
    var best = 0, run = 0, d = first;
    while (d <= today) {
      if (doneOf(d) > 0) { run++; if (run > best) best = run; } else if (d !== today) run = 0;
      d = addDays(d, 1);
    }
    var cur = 0, c = today;
    if (doneOf(c) === 0) c = addDays(c, -1);
    while (c >= first && doneOf(c) > 0) { cur++; c = addDays(c, -1); }
    return { cur: cur, best: best };
  }
  function weekTotals(startDs) {
    var done = 0, planned = 0;
    for (var i = 0; i < 7; i++) { var d = addDays(startDs, i); done += doneOf(d); planned += tasksOf(d).length; }
    return { done: done, planned: planned };
  }
  function linkedStats(g) {
    var total = 0, done = 0;
    Object.keys(S.days).forEach(function (d) { tasksOf(d).forEach(function (t) { if (t.goal === g.id) { total++; if (t.done) done++; } }); });
    return { total: total, done: done };
  }
  function goalPct(g) { var t = g.target || 1; return Math.min((g.count || 0) / t, 1); }

  /* ---------- components ---------- */
  function ring(pct, size, big, text) {
    var r = size / 2 - 8, c = 2 * Math.PI * r;
    var svg = s("svg", { viewBox: "0 0 " + size + " " + size, width: size, height: size, class: "ring", role: "img", "aria-label": text });
    svg.append(s("defs", {}, s("linearGradient", { id: "rg", x1: "0", y1: "0", x2: "1", y2: "1" }, s("stop", { offset: "0", "stop-color": "#ff7a1a" }), s("stop", { offset: "1", "stop-color": "#ff2e7e" }))));
    svg.append(s("circle", { cx: size / 2, cy: size / 2, r: r, fill: "none", "stroke-width": 9, class: "trk" }));
    svg.append(s("circle", { cx: size / 2, cy: size / 2, r: r, fill: "none", "stroke-width": 9, "stroke-linecap": "round", class: "val", style: "--full:" + c, "stroke-dasharray": c, "stroke-dashoffset": c * (1 - Math.min(pct, 1)), transform: "rotate(-90 " + size / 2 + " " + size / 2 + ")" }));
    svg.append(s("text", { x: size / 2, y: size / 2 + 9, "text-anchor": "middle", "font-size": size > 100 ? 30 : 26, text: big }));
    return svg;
  }
  var P = {
    tasks: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l3 3 5-6",
    diet: "M12 8c-2.5-3.5-8-2-8 3 0 5 3.5 10 8 10s8-5 8-10c0-5-5.5-6.5-8-3zM12 8c0-2.5 1.2-4 3.5-5",
    spends: "M3 8h18v12H3zM3 8l2.5-4h13L21 8M16 14h2",
    goals: "M5 21V4M5 4h12l-2.5 4.5L17 13H5",
    progress: "M4 20V11M10 20V5M16 20v-7M22 20H2",
    content: "M3 7.5h12v9H3zM15 10.5l6-3v9l-6-3",
    home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"
  };
  function icon(name) {
    return s("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, s("path", { d: P[name] }));
  }
  function weekStrip(ds, onPick, dotFn) {
    var today = todayStr(), ws = weekStart(ds), days = h("div", { class: "days" });
    for (var i = 0; i < 7; i++) {
      (function (d) {
        days.append(h("button", { class: "day" + (d === today ? " today" : ""), "aria-pressed": d === ds ? "true" : "false", "aria-label": longDate(d), onclick: function () { onPick(d); render(); } },
          h("span", { class: "w", text: WD[parse(d).getDay()] }),
          h("span", { class: "d", text: String(parse(d).getDate()) }),
          h("span", { class: "dot " + dotFn(d) })));
      })(addDays(ws, i));
    }
    return h("div", { class: "strip" },
      h("button", { class: "nav", "aria-label": "Previous week", onclick: function () { onPick(addDays(ds, -7)); render(); }, text: "\u2039" }),
      days,
      h("button", { class: "nav", "aria-label": "Next week", onclick: function () { onPick(addDays(ds, 7)); render(); }, text: "\u203A" }));
  }
  function bind(inp, fn) { inp.addEventListener("keydown", function (e) { if (e.key === "Enter") fn(); }); }

  /* ---------- views ---------- */
  var app = document.getElementById("app");
  var TABS = [["tasks", "Tasks"], ["content", "Content"], ["diet", "Diet"], ["spends", "Spends"], ["goals", "Goals"], ["progress", "Progress"]];

  /* ---------- per-person setup ---------- */
  var W = null;
  function mod(k) { var m = S.profile && S.profile.modules; return !m || m[k] !== false; }
  function tabs() { return TABS.filter(function (t) { return t[0] === "tasks" || t[0] === "progress" || mod(t[0]); }); }
  function hasHistory() { return S.goals.length > 0 || Object.keys(S.days).length > 0 || Object.keys(S.spends).length > 0 || Object.keys(S.diet).length > 0; }
  function saveProfile() { persist("profile", function () { return refs.profile; }, function () { return S.profile ? clone(S.profile) : null; }); }
  function startSetup() {
    var p = S.profile || {}, m = p.modules || {};
    W = { step: 0, d: {
      name: p.name || S.myName || "", aim: p.aim || "",
      modules: { goals: m.goals !== false, diet: m.diet !== false, spends: m.spends !== false, content: p.modules ? m.content !== false : false, gym: p.modules ? m.gym !== false : false },
      goals: clone(S.goals), bodyGoal: p.bodyGoal || "maintain", weight: p.weight || "",
      kcal: S.prefs.kcal || "", protein: S.prefs.protein || "", pref: pref(), budget: S.prefs.budget || ""
    } };
  }
  function steps() {
    var d = W.d, list = ["hello", "aim", "modules"];
    if (d.modules.goals) list.push("goals");
    if (d.modules.diet) list.push("diet");
    if (d.modules.spends) list.push("spends");
    list.push("done");
    return list;
  }
  function upd(fn) { var a = document.activeElement; if (a && a.blur) a.blur(); fn(); render(); }
  function go(fn) { S.fresh = true; upd(fn); }
  function finishSetup(skip) {
    var d = W.d, mods = skip ? { goals: true, diet: true, spends: true, content: true, gym: true } : d.modules;
    if (!skip) {
      if (mods.goals) {
        S.goals = d.goals.filter(function (g) { return String(g.title || "").trim(); }).map(function (g) {
          var t = Math.max(1, Math.round(num(g.target)) || 1);
          return { id: g.id || uid(), title: String(g.title).trim().slice(0, 80), target: t, count: Math.min(g.count || 0, t), due: g.due || null };
        });
        saveGoals();
      }
      if (mods.diet) { S.prefs.kcal = num(d.kcal); S.prefs.protein = num(d.protein); S.prefs.pref = d.pref; }
      if (mods.spends) S.prefs.budget = num(d.budget);
      savePrefs();
    } else if (!S.prefs.kcal && !S.prefs.protein) { S.prefs.kcal = 2200; S.prefs.protein = 120; savePrefs(); }
    S.profile = { name: String(d.name || S.myName || "").trim().slice(0, 40), aim: skip ? (S.profile && S.profile.aim) || "" : String(d.aim || "").trim().slice(0, 120), modules: mods, weight: skip ? 0 : num(d.weight), bodyGoal: skip ? "" : d.bodyGoal, done: true };
    saveProfile();
    W = null; S.view = "home"; S.fresh = true;
    if (location.hash !== "#home") location.hash = "home";
    render();
  }
  function viewSetup() {
    if (!W) startSetup();
    var list = steps(), d = W.d;
    if (W.step > list.length - 1) W.step = list.length - 1;
    var key = list[W.step], editing = !!S.profile;
    var card = h("section", { class: "card setup" }, h("div", { class: "steps" }, list.map(function (k, i) { return h("i", { class: i <= W.step ? "on" : "" }); })));
    var next = function () { go(function () { W.step = Math.min(W.step + 1, steps().length - 1); }); };
    var back = function () { go(function () { W.step = Math.max(0, W.step - 1); }); };
    var navRow = function (label) {
      return h("div", { class: "wnav" }, W.step > 0 ? h("button", { class: "btn ghost", onclick: back, text: "Back" }) : null, h("button", { class: "btn", onclick: next, text: label || "Next" }));
    };

    if (key === "hello") {
      var nm = h("input", { type: "text", id: "su-name", value: d.name, maxlength: "40", placeholder: "Your name", autocomplete: "given-name" });
      nm.addEventListener("input", function () { d.name = nm.value; });
      var tryNext = function () { if (!d.name.trim()) { toast("Add your name to continue."); return; } next(); };
      nm.addEventListener("keydown", function (e) { if (e.key === "Enter") tryNext(); });
      card.append(h("div", { class: "q", text: "Hey! What should we call you?" }), h("div", { class: "sub", text: "A few quick questions and your dashboard will be set up just for you." }), nm,
        h("div", { class: "wnav" }, h("button", { class: "btn", onclick: tryNext, text: "Let's go" })));
      if (!editing && hasHistory()) card.append(h("button", { class: "linkbtn", onclick: function () { go(function () { finishSetup(true); }); }, text: "I'm already set up. Skip" }));
      if (editing) card.append(h("button", { class: "linkbtn", onclick: function () { go(function () { W = null; }); }, text: "Cancel" }));
    } else if (key === "aim") {
      var ai = h("input", { type: "text", id: "su-aim", value: d.aim, maxlength: "120", placeholder: "e.g. Get fit, save more, be happier" });
      ai.addEventListener("input", function () { d.aim = ai.value; });
      ai.addEventListener("keydown", function (e) { if (e.key === "Enter") next(); });
      card.append(h("div", { class: "q", text: "What do you want most from this year?" }), h("div", { class: "sub", text: "One line. It sits at the top of your goals. You can leave it blank." }), ai, navRow());
    } else if (key === "modules") {
      card.append(h("div", { class: "q", text: "What do you want to track?" }), h("div", { class: "sub", text: "Tasks and progress are always on. Pick what else you need." }));
      [["goals", "Goals", "What you want to achieve, with progress counters"], ["diet", "Diet", "Meals, calories and protein, with AI help"], ["spends", "Spends", "Money you spend each month, by category"], ["content", "Content calendar", "A day-by-day Instagram posting plan with a daily reminder"], ["gym", "Gym plan", "Your workout for the day from a chest, back, arms and legs split"]].forEach(function (o) {
        var on = d.modules[o[0]];
        card.append(h("button", { class: "opt", "aria-pressed": on ? "true" : "false", onclick: function () { upd(function () { d.modules[o[0]] = !on; }); } },
          h("span", { class: "box", text: "\u2713" }), h("span", {}, h("b", { text: o[1] }), h("span", { class: "s", text: o[2] }))));
      });
      card.append(navRow());
    } else if (key === "goals") {
      card.append(h("div", { class: "q", text: "What are your goals for 2027?" }), h("div", { class: "sub", text: "Add as many as you like. For something you repeat, set how many times, like 12 books." }));
      if (!d.goals.length) d.goals.push({ title: "", target: 1 });
      d.goals.forEach(function (g, i) {
        var ti = h("input", { type: "text", value: g.title || "", placeholder: "e.g. Run a 10K", maxlength: "80", "aria-label": "Goal " + (i + 1) });
        var tg = h("input", { type: "number", value: String(g.target || 1), min: "1", max: "999", inputmode: "numeric", "aria-label": "How many times" });
        ti.addEventListener("input", function () { g.title = ti.value; });
        tg.addEventListener("input", function () { g.target = tg.value; });
        card.append(h("div", { class: "grow-row" }, ti, tg, h("button", { class: "x", "aria-label": "Remove goal", onclick: function () { upd(function () { d.goals.splice(i, 1); }); }, text: "\u00D7" })));
      });
      var chips = h("div", { class: "chips2" });
      GOAL_IDEAS.forEach(function (x) {
        if (d.goals.some(function (g) { return g.title === x[0]; })) return;
        chips.append(h("button", { onclick: function () { upd(function () { var blank = d.goals.filter(function (g) { return !String(g.title || "").trim(); })[0]; if (blank) { blank.title = x[0]; blank.target = x[1]; } else d.goals.push({ title: x[0], target: x[1] }); }); }, text: "+ " + x[0] }));
      });
      card.append(chips, h("button", { class: "btn ghost", onclick: function () { upd(function () { d.goals.push({ title: "", target: 1 }); }); setTimeout(function () { var els = document.querySelectorAll(".grow-row input[type=text]"); if (els.length) els[els.length - 1].focus(); }, 0); }, text: "Add another" }), navRow());
    } else if (key === "diet") {
      var bg = h("select", { id: "su-body", "aria-label": "Your goal" }, [["lose", "Lose fat"], ["build", "Build muscle"], ["maintain", "Stay healthy"]].map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
      bg.value = d.bodyGoal; bg.addEventListener("change", function () { d.bodyGoal = bg.value; });
      var wt = h("input", { type: "number", id: "su-weight", value: String(d.weight || ""), min: "0", inputmode: "decimal", placeholder: "kg" });
      wt.addEventListener("input", function () { d.weight = wt.value; });
      var kc = h("input", { type: "number", id: "su-kcal", value: String(d.kcal || ""), min: "0", inputmode: "numeric", placeholder: "kcal" });
      var pr = h("input", { type: "number", id: "su-protein", value: String(d.protein || ""), min: "0", inputmode: "numeric", placeholder: "grams" });
      kc.addEventListener("input", function () { d.kcal = kc.value; }); pr.addEventListener("input", function () { d.protein = pr.value; });
      var ps = h("select", { id: "su-pref", "aria-label": "Food preference" }, [["any", "Anything"], ["veg", "Vegetarian"], ["egg", "Veg + eggs"], ["nonveg", "Non-veg"]].map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
      ps.value = d.pref; ps.addEventListener("change", function () { d.pref = ps.value; });
      card.append(h("div", { class: "q", text: "Let's set your food targets" }), h("div", { class: "sub", text: "Tell us your goal and weight and we'll suggest a starting point. You can change any number." }),
        h("div", { class: "fieldgrid" }, h("label", { class: "f" }, "Your goal", bg), h("label", { class: "f" }, "Weight (kg)", wt)),
        h("button", { class: "btn ghost", onclick: function () {
          upd(function () {
            var kg = num(d.weight);
            if (!kg) { toast("Enter your weight first."); return; }
            d.protein = Math.round(kg * ({ lose: 1.7, build: 1.8, maintain: 1.4 }[d.bodyGoal] || 1.4));
            d.kcal = Math.round(kg * ({ lose: 26, build: 36, maintain: 31 }[d.bodyGoal] || 31) / 10) * 10;
          });
        }, text: "Suggest my targets" }),
        h("div", { class: "fieldgrid", style: "margin-top:14px" }, h("label", { class: "f" }, "Calories a day", kc), h("label", { class: "f" }, "Protein a day (g)", pr)),
        h("label", { class: "f" }, "Food preference", ps),
        h("div", { class: "sub", style: "margin-top:10px", text: "These are rough starting estimates, not medical advice." }), navRow());
    } else if (key === "spends") {
      var bd = h("input", { type: "number", id: "su-budget", value: String(d.budget || ""), min: "0", inputmode: "numeric", placeholder: "\u20B9 a month" });
      bd.addEventListener("input", function () { d.budget = bd.value; });
      bd.addEventListener("keydown", function (e) { if (e.key === "Enter") next(); });
      card.append(h("div", { class: "q", text: "Do you have a monthly budget?" }), h("div", { class: "sub", text: "Optional. Leave it blank to just track what you spend." }), bd, navRow());
    } else {
      var rows = [];
      if (d.aim.trim()) rows.push(["Aim", d.aim.trim()]);
      if (d.modules.goals) rows.push(["Goals", d.goals.filter(function (g) { return String(g.title || "").trim(); }).length + " added"]);
      if (d.modules.diet) rows.push(["Food targets", (num(d.kcal) ? num(d.kcal) + " kcal" : "no calorie target") + " \u00B7 " + (num(d.protein) ? num(d.protein) + " g protein" : "no protein target")]);
      if (d.modules.spends) rows.push(["Monthly budget", num(d.budget) ? inr(num(d.budget)) : "none"]);
      card.append(h("div", { class: "q", text: "You're all set, " + (d.name.trim() || "friend") + "." }), h("div", { class: "sub", text: "Your data is saved to your own account. Only you can see it." }),
        rows.map(function (r) { return h("div", { class: "sumline" }, h("span", { text: r[0] }), h("span", { text: r[1] })); }),
        h("div", { class: "wnav" }, h("button", { class: "btn ghost", onclick: back, text: "Back" }), h("button", { class: "btn", onclick: function () { finishSetup(false); }, text: editing ? "Save changes" : "Open my dashboard" })));
    }
    return h("div", { class: "stack" }, [card]);
  }

  function render() {
    var ae = document.activeElement;
    if (ae && app.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)) { dirty = true; return; }
    dirty = false;
    var setupOn = !!(S.loaded && S.db && (W || !S.profile));
    document.body.classList.toggle("setup-on", setupOn);
    var backEl = document.getElementById("back"), labEl = document.getElementById("today-label");
    var showBack = !setupOn && S.view !== "home";
    backEl.hidden = !showBack; labEl.hidden = showBack;
    document.getElementById("today-label").textContent = (S.profile && S.profile.name ? S.profile.name + " \u00B7 " : "") + parse(todayStr()).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    var kids = [];
    if (S.ready && !S.db) kids.push(h("div", { class: "notice", text: "You're signed out or offline, so changes may not be saved. Reconnect and sign in again." }));
    var animate = S.fresh && S.loaded;
    var v = setupOn ? viewSetup : { home: viewHome, tasks: viewTasks, content: viewContent, diet: viewDiet, spends: viewSpends, goals: viewGoals, progress: viewProgress }[S.view];
    if (S.loaded) { if (!setupOn && S.view !== "home") kids.push(h("h2", { class: "ptitle", text: (TABS.filter(function (t) { return t[0] === S.view; })[0] || ["", ""])[1] })); kids.push(v()); } else kids.push(h("div", { class: "skel" }), h("div", { class: "skel tall" }), h("div", { class: "skel" }));
    app.className = "stack" + (animate ? " enter " + (S.dir === "l" ? "from-l" : "from-r") : "");
    if (animate) S.fresh = false;
    app.replaceChildren.apply(app, kids);
    if (animate) countUp(app);
    popKey = null;
    syncReminders();
  }

  /* ----- the day's plan, built from the content calendar, gym split and food targets ----- */
  var GYM_LIFTS = {
    "Chest + Shoulders": "Bench press, incline dumbbell press, lateral raise, overhead press",
    "Back": "Pull-ups, barbell row, lat pulldown, face pull",
    "Arms": "Barbell curl, triceps pushdown, hammer curl, skull crushers",
    "Legs": "Squat, leg press, Romanian deadlift, calf raise"
  };
  var GYM_WEEK = { 1: "Rest", 2: "Chest + Shoulders", 3: "Back", 4: "Arms", 5: "Legs", 6: "Chest + Shoulders", 0: "Back" };
  function planItems() {
    var today = todayStr(), out = [], day = S.days[today] || {};
    if (mod("content")) {
      if (!cStart()) out.push({ g: "Content", id: "cs", title: "Start your content calendar", detail: "Pick your first day and the daily posts appear here.", done: false, go: "content" });
      else {
        var idx = cursor();
        if (idx >= 0) {
          if (doneToday() && !S.ahead) out.push({ g: "Content", id: "cd", title: "Content task done for today", detail: "Next: " + itemTitle(CONTENT[idx]), done: true, go: "content" });
          else {
            var it = CONTENT[idx], dn = CD()[it.id] || {}, late = Math.max(0, dayIdx(today) - idx);
            out.push({ g: "Content", id: "c-s", pk: "t" + it.id + "s", title: (it.rest ? "Plan and edit: " : "Shoot and prep: ") + itemTitle(it), detail: it.prep + (late ? " (carried over)" : ""), done: !!dn.s, toggle: function () { toggleRow(it, "s"); } });
            if (!it.rest) out.push({ g: "Content", id: "c-p", pk: "t" + it.id + "p", title: "Post: " + it.post, detail: "Upload at 7:30 PM", done: !!dn.p, toggle: function () { toggleRow(it, "p"); } });
          }
        }
      }
    }
    if (mod("gym")) {
      var gn = GYM_WEEK[parse(today).getDay()];
      out.push({ g: "Gym", id: "gym", pk: "plgym", title: gn === "Rest" ? "Rest day: stretch and recover" : "Workout: " + gn, detail: gn === "Rest" ? "Eat well and sleep early." : GYM_LIFTS[gn], done: !!day.gym, toggle: function () { popKey = "plgym"; editDay(today, function (x) { x.gym = !x.gym; }); render(); } });
    }
    if (mod("diet")) {
      var meals = mealsOf(today), tot = dietDay(today);
      ["Breakfast", "Lunch", "Dinner"].forEach(function (m) {
        out.push({ g: "Food", id: "m" + m, title: "Log " + m.toLowerCase(), detail: "Tap the arrow to open your food log", done: meals.some(function (x) { return x.meal === m; }), go: "diet" });
      });
      if (S.prefs.protein) out.push({ g: "Food", id: "prot", title: "Hit " + S.prefs.protein + " g protein", detail: Math.round(tot.protein) + " g so far", done: tot.protein >= S.prefs.protein, go: "diet" });
      out.push({ g: "Food", id: "water", title: "Drink 8 glasses of water", detail: waterOf(today) + " of 8 so far", done: waterOf(today) >= 8, go: "diet" });
    }
    return out;
  }

  /* ----- home ----- */
  function viewHome() {
    var today = todayStr(), plan = planItems(), pd = plan.filter(function (r) { return r.done; }).length, tk = tasksOf(today), nodes = [];
    var total = plan.length + tk.length, dn = pd + doneOf(today), pct = total ? dn / total : 0, hr = new Date().getHours();
    var hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    var nm = (S.profile && S.profile.name) || S.myName || "";
    var nextUp = plan.filter(function (r) { return !r.done; });
    nodes.push(h("section", { class: "card herocard" }, h("div", { class: "hero" },
      ring(pct, 96, Math.round(pct * 100) + "%", dn + " of " + total + " things done today"),
      h("div", { class: "t" }, h("div", { class: "label", text: hello }), h("div", { class: "bigdate", text: nm || "Today" }),
        h("div", { class: "sub", text: total ? dn + " of " + total + " done today" : "Nothing planned yet" })))));
    if (nextUp.length) {
      var up = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Up next" }), h("a", { class: "linkbtn", href: "#tasks", text: "Open plan" })));
      nextUp.slice(0, 3).forEach(function (r) {
        up.append(h("a", { class: "up", href: "#" + (r.go || "tasks") }, h("span", { class: "k", text: r.g.charAt(0) }), h("span", { class: "tt" }, h("b", { text: r.title }), h("span", { class: "s", text: r.g })), h("span", { class: "dt", text: "\u203A" })));
      });
      nodes.push(up);
    } else if (plan.length) nodes.push(h("section", { class: "card donecard" }, h("div", { class: "mcheck small" }, "\u2713"), h("h2", { text: "Plan complete" }), h("div", { class: "sub", style: "margin-top:6px", text: "Everything planned for today is done." })));

    var month = today.slice(0, 7), tot = dietDay(today), sk = streaks(), idx = cursor();
    var gPct = S.goals.length ? S.goals.reduce(function (a, g) { return a + goalPct(g); }, 0) / S.goals.length : 0;
    var spent = sum(spendsOf(month), "amount");
    var late = idx >= 0 && cStart() ? Math.max(0, dayIdx(today) - idx) : 0;
    var info = {
      tasks: [total ? dn + " of " + total + " done" : "Plan your day", pct],
      content: [!cStart() ? "Start your calendar" : idx < 0 ? "Calendar complete" : "Day " + CONTENT[idx].n + " of " + CONTENT.length + (late ? " \u00B7 " + late + " behind" : ""), cStart() ? doneCount() / CONTENT.length : 0],
      diet: [Math.round(tot.protein) + (S.prefs.protein ? " / " + S.prefs.protein : "") + " g protein", S.prefs.protein ? tot.protein / S.prefs.protein : 0],
      spends: [inr(spent) + " this month", S.prefs.budget ? spent / S.prefs.budget : 0],
      goals: [S.goals.length ? Math.round(gPct * 100) + "% of " + S.goals.length + (S.goals.length === 1 ? " goal" : " goals") : "Add your goals", gPct],
      progress: [sk.cur + (sk.cur === 1 ? " day streak" : " day streak"), Math.min(sk.cur / 7, 1)]
    };
    var grid = h("div", { class: "tiles" });
    tabs().forEach(function (t, i) {
      var x = info[t[0]]; if (!x) return;
      grid.append(h("a", { class: "tile", href: "#" + t[0], style: "--i:" + i },
        h("span", { class: "ti" }, icon(t[0])), h("b", { text: t[1] }), h("span", { class: "ts", text: x[0] }),
        h("span", { class: "bar" }, h("i", { style: "width:" + Math.round(Math.min(Math.max(x[1], 0), 1) * 100) + "%" }))));
    });
    nodes.push(grid);
    return h("div", { class: "stack" }, nodes);
  }

  /* ----- tasks ----- */
  function viewTasks() {
    var ds = S.date, today = todayStr(), tasks = tasksOf(ds), done = doneOf(ds), nodes = [];
    nodes.push(weekStrip(ds, function (d) { S.date = d; }, function (d) { var n = tasksOf(d).length, dn = doneOf(d); return n && dn === n ? "all" : dn ? "some" : ""; }));
    var plan = ds === today ? planItems() : [], pdone = plan.filter(function (r) { return r.done; }).length;
    var allN = tasks.length + plan.length, allD = done + pdone;
    var pct = allN ? allD / allN : 0;
    nodes.push(h("section", { class: "card herocard" }, h("div", { class: "hero" },
      ring(pct, 96, Math.round(pct * 100) + "%", allD + " of " + allN + " tasks done"),
      h("div", { class: "t" },
        h("div", { class: "label", text: ds === today ? "Today" : "Selected day" }),
        h("div", { class: "bigdate", text: longDate(ds) }),
        h("div", { class: "sub", text: allN ? allD + " of " + allN + " done" : "Nothing planned yet" })))));
    if (plan.length) {
      var pc = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Today's plan" }), h("span", { class: "label", text: pdone + " of " + plan.length })));
      var lastG = "";
      plan.forEach(function (r) {
        if (r.g !== lastG) { lastG = r.g; pc.append(h("div", { class: "mealhead", text: r.g })); }
        pc.append(h("div", { class: "task" },
          r.toggle ? h("button", { class: "tick" + pk(r.pk || ("pl" + r.id)), "aria-pressed": r.done ? "true" : "false", "aria-label": r.title, onclick: function () { r.toggle(); }, text: "\u2713" })
            : h("span", { class: "tick auto", "aria-pressed": r.done ? "true" : "false", text: "\u2713" }),
          h("div", { class: "body" }, h("div", { class: "txt" + (r.done ? " done" : ""), text: r.title }), h("div", { class: "sub", text: r.detail })),
          r.go ? h("a", { class: "x go", href: "#" + r.go, "aria-label": "Open " + r.go, text: "\u203A" }) : null));
      });
      nodes.push(pc);
    }

    var card = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: plan.length ? "Your own tasks" : "Tasks" })));
    if (!tasks.length) card.append(h("div", { class: "empty", text: plan.length ? "Anything extra for today goes here." : "Plan the day. Add the tasks that move your goals forward." }));
    tasks.forEach(function (t, i) {
      var g = t.goal ? goalById(t.goal) : null;
      card.append(h("div", { class: "task" + pk("n" + t.id) },
        h("button", { class: "tick" + pk("t" + t.id), "aria-pressed": t.done ? "true" : "false", "aria-label": t.text, onclick: function () { popKey = "t" + t.id; editDay(ds, function (d) { d.tasks[i].done = !d.tasks[i].done; }); render(); }, text: "\u2713" }),
        h("div", { class: "body" }, h("div", { class: "txt" + (t.done ? " done" : ""), text: t.text }), g ? h("div", { class: "tag", text: g.title }) : null),
        h("button", { class: "x", "aria-label": "Delete task", onclick: function () { editDay(ds, function (d) { d.tasks.splice(i, 1); }); render(); }, text: "\u00D7" })));
    });
    var inp = h("input", { type: "text", id: "task-input", placeholder: "Add a task", maxlength: "200", autocomplete: "off" });
    var sel = h("select", { id: "task-goal", "aria-label": "Link to a goal" }, h("option", { value: "", text: "No goal" }), S.goals.map(function (g) { return h("option", { value: g.id, text: g.title }); }));
    var add = function () {
      var v = inp.value.trim(); if (!v) return;
      var gv = sel.value;
      var nid = uid(); popKey = "n" + nid;
      editDay(ds, function (d) { d.tasks.push({ id: nid, text: v, done: false, goal: gv || null }); });
      render();
      var again = document.getElementById("task-input"); if (again) again.focus();
    };
    bind(inp, add);
    card.append(h("div", { class: "form" }, inp, S.goals.length ? sel : null, h("button", { class: "btn", onclick: add, text: "Add" })));
    var open = tasksOf(addDays(ds, -1)).filter(function (t) { return !t.done; });
    if (open.length) card.append(h("button", { class: "linkbtn", onclick: function () {
      editDay(ds, function (d) {
        var have = d.tasks.map(function (t) { return t.text; });
        open.forEach(function (t) { if (have.indexOf(t.text) < 0) d.tasks.push({ id: uid(), text: t.text, done: false, goal: t.goal || null }); });
      });
      render();
    }, text: "Carry over " + open.length + " unfinished from yesterday" }));
    nodes.push(card);
    return h("div", { class: "stack" }, nodes);
  }

  /* ----- diet ----- */
  function dietDay(ds) {
    var meals = mealsOf(ds);
    return { kcal: sum(meals, "kcal"), protein: sum(meals, "protein"), n: meals.length };
  }
  var sampleFn = null, sampleCaps = null;
  var AI = { photo: { busy: false, url: null, res: null, err: "", ctl: null, hint: "", reveal: false }, sug: { busy: false, items: null, err: "", hint: "", slot: "", ctl: null, reveal: false } };
  var PREF_TXT = { any: "no restriction", veg: "strictly vegetarian (no egg, no meat, no fish)", egg: "vegetarian plus eggs (no meat or fish)", nonveg: "eats chicken, fish and eggs as well as vegetarian food" };
  function slotNow() { var hr = new Date().getHours(); return hr < 11 ? "Breakfast" : hr < 16 ? "Lunch" : hr < 19 ? "Snack" : "Dinner"; }
  function pref() { return PREF_TXT[S.prefs.pref] ? S.prefs.pref : "any"; }
  function clampN(v, max) { var n = parseFloat(v); return isFinite(n) && n >= 0 ? Math.min(Math.round(n), max) : 0; }
  function aiErr(e) {
    var c = e && e.code;
    if (c === "not_granted") return "Allow Claude in the permission prompt to use this.";
    if (c === "images_unavailable") return "Photo scanning isn't available in this view. Try the Claude app or browser.";
    if (c === "image_rejected") return "That photo couldn't be read. Try a clearer or smaller one.";
    if (c === "rate_limited") return "You've reached your Claude usage limit for now. Try again later.";
    if (c === "session_expired") return "Please sign in again.";
    if (c === "sampling_disabled") return "Claude isn't available for this account.";
    if (c === "invalid_json" || c === "empty_completion") return "Couldn't read the answer. Try once more.";
    return "Something went wrong. Try again.";
  }
  function prefSel() {
    var sel = h("select", { id: "pref-diet", "aria-label": "Food preference" }, [["any", "Anything"], ["veg", "Vegetarian"], ["egg", "Veg + eggs"], ["nonveg", "Non-veg"]].map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
    sel.value = pref();
    sel.addEventListener("change", function () { S.prefs.pref = sel.value; savePrefs(); });
    return sel;
  }
  function clearPhoto() {
    var P = AI.photo;
    if (P.url) URL.revokeObjectURL(P.url);
    P.url = null; P.res = null; P.err = ""; P.hint = "";
  }
  function scanPhoto(file) {
    var P = AI.photo;
    if (!sampleFn || P.busy) return;
    if (P.url) URL.revokeObjectURL(P.url);
    P.url = URL.createObjectURL(file); P.res = null; P.err = ""; P.busy = true;
    var ctl = new AbortController(); P.ctl = ctl;
    var hint = (P.hint || "").trim();
    var prompt = "You are a nutritionist who knows Indian food very well. The attached photo shows one meal. Identify each food item (for example roti, paratha, rice, dal, sambar, rasam, sabzi, curry, dosa, idli, upma, poha, curd, raita, egg, chicken, paneer, sweets, snacks). Estimate each portion from what is visible using common Indian serving sizes (a medium roti, a katori of dal or sabzi, a cup of cooked rice, one idli, one dosa). Estimate calories (kcal) and protein (grams) for each item, allowing for the oil and ghee typical of home and restaurant Indian cooking." + (hint ? " The user says: " + hint.slice(0, 160) + "." : "") + " Reply with only JSON in this shape: {\"items\":[{\"name\":string,\"portion\":string,\"kcal\":number,\"protein\":number}],\"confidence\":\"low\"|\"medium\"|\"high\",\"note\":string}. The note is one short sentence about the biggest uncertainty. If the photo shows no food, reply {\"items\":[],\"confidence\":\"low\",\"note\":\"No food found in the photo.\"}.";
    render();
    sampleFn.json(prompt, { images: file, signal: ctl.signal, cache: false }).then(function (r) {
      var items = (r && Array.isArray(r.items) ? r.items : []).slice(0, 12).map(function (x) {
        return { name: String(x && x.name || "Item").slice(0, 60), portion: String(x && x.portion || "").slice(0, 60), kcal: clampN(x && x.kcal, 3000), protein: clampN(x && x.protein, 300) };
      });
      if (!items.length) { P.err = String(r && r.note || "No food found in the photo.").slice(0, 160); return; }
      P.res = { items: items, confidence: ["low", "medium", "high"].indexOf(r.confidence) >= 0 ? r.confidence : "medium", note: String(r.note || "").slice(0, 200), name: items.map(function (x) { return x.name; }).join(", ").slice(0, 80), kcal: sum(items, "kcal"), protein: sum(items, "protein"), meal: slotNow() };
      P.reveal = true;
    }).catch(function (e) { if (!e || e.code !== "cancelled") P.err = aiErr(e); })
      .then(function () { P.busy = false; P.ctl = null; render(); });
  }
  function suggestMeals() {
    var G = AI.sug;
    if (!sampleFn || G.busy) return;
    var today = todayStr(), tot = dietDay(today), meals = mealsOf(today), slot = G.slot || slotNow();
    var kT = S.prefs.kcal, pT = S.prefs.protein;
    var now = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    var eaten = meals.length ? meals.map(function (m) { return m.meal + ": " + String(m.name).slice(0, 60) + " (" + (m.kcal || 0) + " kcal, " + (m.protein || 0) + " g protein)"; }).join("; ") : "nothing logged yet";
    var left = (kT ? Math.max(0, kT - tot.kcal) + " kcal" : "no calorie target set") + " and " + (pT ? Math.max(0, pT - tot.protein) + " g protein" : "no protein target set");
    var hint = (G.hint || "").trim().slice(0, 160);
    var prompt = "You are a practical Indian nutrition coach. Suggest 3 different ideas for the user's next meal.\nLocal time: " + now + ". Meal slot: " + slot + ".\nDaily targets: " + (kT || "not set") + " kcal and " + (pT || "not set") + " g protein. Eaten so far today: " + Math.round(tot.kcal) + " kcal and " + Math.round(tot.protein) + " g protein (" + eaten + "). Still to go: " + left + ".\nFood preference: " + PREF_TXT[pref()] + ". The user is Indian and usually cooks at home and wants affordable everyday food made from easy ingredients (dal, roti, rice, curd, sprouts, paneer, eggs, chicken or fish only if the preference allows)." + (hint ? "\nThe user adds: " + hint + "\n" : "\n") + "Fit the remaining protein and calories sensibly for this slot, and go lighter if little is left. Reply with only a JSON array of 3 objects like {\"name\":string,\"why\":string (one short sentence),\"kcal\":number,\"protein\":number,\"prep\":string such as \"15 min\"}.";
    G.busy = true; G.err = ""; G.items = null; G.slotUsed = slot;
    var ctl = new AbortController(); G.ctl = ctl;
    render();
    sampleFn.json(prompt, { signal: ctl.signal, cache: false }).then(function (r) {
      var arr = Array.isArray(r) ? r : (r && Array.isArray(r.ideas) ? r.ideas : []);
      G.items = arr.slice(0, 4).map(function (x) {
        return { name: String(x && x.name || "Meal").slice(0, 80), why: String(x && x.why || "").slice(0, 160), kcal: clampN(x && x.kcal, 3000), protein: clampN(x && x.protein, 300), prep: String(x && x.prep || "").slice(0, 20) };
      });
      if (!G.items.length) G.err = "No ideas came back. Try again."; else G.reveal = true;
    }).catch(function (e) { if (!e || e.code !== "cancelled") G.err = aiErr(e); })
      .then(function () { G.busy = false; G.ctl = null; render(); });
  }
  function aiPhotoCard(ds) {
    var P = AI.photo, rv = P.reveal ? " reveal" : "";
    P.reveal = false;
    var card = h("section", { class: "card ai-card" }, h("div", { class: "head" }, h("h2", { text: "Snap your meal" }), h("span", { class: "ai-badge", text: "AI" })));
    if (!sampleFn) { card.append(h("div", { class: "empty", text: "Meal photo scanning needs Claude, which isn't available in this view." })); return card; }
    if (sampleCaps && !sampleCaps.images) { card.append(h("div", { class: "empty", text: "Photo scanning isn't available in this view. Meal ideas below still work." })); return card; }
    var cam = h("input", { type: "file", accept: "image/*", capture: "environment", hidden: true, id: "meal-cam" });
    var lib = h("input", { type: "file", accept: "image/*", hidden: true, id: "meal-lib" });
    [cam, lib].forEach(function (inp) { inp.addEventListener("change", function () { var f = inp.files && inp.files[0]; inp.value = ""; if (f) scanPhoto(f); }); });
    card.append(cam, lib);
    if (P.url) card.append(h("div", { class: "scanwrap" + (P.busy ? " scanning" : "") }, h("img", { class: "photo", src: P.url, alt: "Your meal" })));
    if (P.busy) {
      card.append(h("div", { class: "think" }, h("span", { class: "dots" }, h("i"), h("i"), h("i")), "Reading your plate..."),
        h("button", { class: "btn ghost", onclick: function () { if (P.ctl) P.ctl.abort(); }, text: "Stop" }));
      return card;
    }
    var R = P.res;
    if (R) {
      card.append(h("div", { class: "chipline" + rv }, h("span", { class: "pill", text: R.confidence + " confidence" }), h("span", { class: "pill muted", text: "Estimate, about \u00B120%" })));
      R.items.forEach(function (x, i) {
        card.append(h("div", { class: "task" + rv, style: "animation-delay:" + (i * 70) + "ms" },
          h("div", { class: "body" }, h("div", { class: "txt", text: x.name }), h("div", { class: "sub", text: (x.portion ? x.portion + " \u00B7 " : "") + x.protein + " g protein" })),
          h("div", { class: "amt", text: x.kcal + " kcal" })));
      });
      card.append(h("div", { class: "total" + rv }, h("div", { class: "num accent", text: Math.round(sum(R.items, "kcal")) + " kcal" }), h("div", { class: "sub", text: Math.round(sum(R.items, "protein")) + " g protein in total" })));
      if (R.note) card.append(h("div", { class: "sub", text: R.note }));
      var nm = h("input", { type: "text", id: "ai-name", value: R.name, maxlength: "80", "aria-label": "Meal name" });
      var kc = h("input", { type: "number", id: "ai-kcal", value: String(R.kcal), min: "0", inputmode: "numeric", "aria-label": "Calories" });
      var pr = h("input", { type: "number", id: "ai-protein", value: String(R.protein), min: "0", inputmode: "decimal", "aria-label": "Protein in grams" });
      var ms = h("select", { id: "ai-meal", "aria-label": "Meal" }, MEALS.map(function (m) { return h("option", { value: m, text: m }); }));
      ms.value = R.meal;
      nm.addEventListener("input", function () { R.name = nm.value; });
      kc.addEventListener("input", function () { R.kcal = num(kc.value); });
      pr.addEventListener("input", function () { R.protein = num(pr.value); });
      ms.addEventListener("change", function () { R.meal = ms.value; });
      [nm, kc, pr].forEach(function (i) { i.addEventListener("blur", function () { if (dirty) render(); }); });
      var add = function () {
        var rec = { id: uid(), meal: R.meal, name: String(R.name || "").trim().slice(0, 80) || "Meal", protein: num(R.protein), kcal: num(R.kcal) };
        editDiet(ds, function (o) { o.meals.push(rec); });
        clearPhoto(); toast("Added to " + rec.meal + "."); render();
      };
      card.append(h("div", { class: "sub", style: "margin-top:12px", text: "Adjust the numbers if you know better, then add it to your log." }),
        h("div", { class: "form", style: "margin-top:8px" }, nm, ms, kc, pr, h("button", { class: "btn", onclick: add, text: "Add" })),
        h("button", { class: "linkbtn", onclick: function () { clearPhoto(); render(); }, text: "Discard" }));
      return card;
    }
    if (P.err) card.append(h("div", { class: "errtxt", text: P.err }));
    else card.append(h("div", { class: "sub", text: "Take a photo of your plate to get an estimate of calories and protein for Indian food." }));
    var hint = h("input", { type: "text", id: "photo-hint", placeholder: "Optional: what's on the plate, e.g. 2 rotis, 1 katori dal", maxlength: "120", value: P.hint || "", autocomplete: "off" });
    hint.addEventListener("input", function () { P.hint = hint.value; });
    hint.addEventListener("blur", function () { if (dirty) render(); });
    card.append(h("div", { class: "ai-row" }, hint),
      h("div", { class: "ai-row" }, h("button", { class: "btn", onclick: function () { cam.click(); }, text: "Take photo" }), h("button", { class: "btn ghost", onclick: function () { lib.click(); }, text: "Upload photo" })));
    return card;
  }
  function aiSuggestCard() {
    var G = AI.sug, rv = G.reveal ? " reveal" : "";
    G.reveal = false;
    var today = todayStr(), tot = dietDay(today), slot = G.slot || slotNow();
    var card = h("section", { class: "card ai-card" }, h("div", { class: "head" }, h("h2", { text: "Meal ideas" }), h("span", { class: "ai-badge", text: "AI" })));
    if (!sampleFn) { card.append(h("div", { class: "empty", text: "Meal ideas need Claude, which isn't available in this view." })); return card; }
    var kLeft = S.prefs.kcal ? Math.max(0, Math.round(S.prefs.kcal - tot.kcal)) : null, pLeft = S.prefs.protein ? Math.max(0, Math.round(S.prefs.protein - tot.protein)) : null;
    card.append(h("div", { class: "sub", text: "Right now: " + slot + (kLeft != null ? " \u00B7 " + kLeft + " kcal left" : "") + (pLeft != null ? " \u00B7 " + pLeft + " g protein to go" : "") }));
    if (G.busy) {
      card.append(h("div", { class: "think", style: "margin-top:10px" }, h("span", { class: "dots" }, h("i"), h("i"), h("i")), "Planning your " + (G.slotUsed || slot).toLowerCase() + "..."),
        h("button", { class: "btn ghost", onclick: function () { if (G.ctl) G.ctl.abort(); }, text: "Stop" }));
      return card;
    }
    var ss = h("select", { id: "sug-slot", "aria-label": "Meal" }, MEALS.map(function (m) { return h("option", { value: m, text: m }); }));
    ss.value = slot;
    ss.addEventListener("change", function () { G.slot = ss.value; render(); });
    var hint = h("input", { type: "text", id: "sug-hint", placeholder: "Optional: what you have at home, how much time", maxlength: "120", value: G.hint || "", autocomplete: "off" });
    hint.addEventListener("input", function () { G.hint = hint.value; });
    hint.addEventListener("blur", function () { if (dirty) render(); });
    card.append(h("div", { class: "ai-row" }, ss, hint), h("div", { class: "ai-row" }, h("button", { class: "btn", onclick: suggestMeals, text: G.items ? "Try other ideas" : "Suggest meals" })));
    if (G.err) card.append(h("div", { class: "errtxt", text: G.err }));
    (G.items || []).forEach(function (x, i) {
      card.append(h("div", { class: "idea" + rv, style: "animation-delay:" + (i * 90) + "ms" },
        h("div", { class: "body" }, h("div", { class: "nm", text: x.name }), h("div", { class: "sub", text: x.why }),
          h("div", { class: "chipline" }, h("span", { class: "pill", text: x.kcal + " kcal" }), h("span", { class: "pill", text: x.protein + " g protein" }), x.prep ? h("span", { class: "pill muted", text: x.prep }) : null)),
        h("button", { class: "btn", onclick: function () {
          var rec = { id: uid(), meal: G.slotUsed || slot, name: x.name, protein: x.protein, kcal: x.kcal };
          editDiet(todayStr(), function (o) { o.meals.push(rec); });
          toast("Logged for " + rec.meal + "."); render();
        }, text: "Log" })));
    });
    return card;
  }
  function viewDiet() {
    var ds = S.ddate, today = todayStr(), meals = mealsOf(ds), tot = dietDay(ds), water = waterOf(ds), nodes = [];
    nodes.push(weekStrip(ds, function (d) { S.ddate = d; }, function (d) { var t = dietDay(d); return t.protein >= S.prefs.protein && S.prefs.protein ? "all" : t.n ? "some" : ""; }));
    var kp = S.prefs.kcal ? tot.kcal / S.prefs.kcal : 0, pp = S.prefs.protein ? tot.protein / S.prefs.protein : 0;
    nodes.push(h("section", { class: "card herocard" },
      h("div", { class: "head" }, h("h2", { text: ds === today ? "Today" : longDate(ds) }), h("span", { class: "label", text: ds === today ? longDate(ds) : "" })),
      h("div", { class: "rings" },
        h("div", {}, ring(pp, 104, Math.round(tot.protein) + "g", "Protein " + Math.round(tot.protein) + " of " + S.prefs.protein + " grams"), h("div", { class: "label", text: S.prefs.protein ? "Protein / " + S.prefs.protein + "g" : "Protein" })),
        h("div", {}, ring(kp, 104, String(Math.round(tot.kcal)), "Calories " + Math.round(tot.kcal) + " of " + S.prefs.kcal), h("div", { class: "label", text: S.prefs.kcal ? "Kcal / " + S.prefs.kcal : "Kcal" })))));


    nodes.push(h("section", { class: "card" }, h("div", { class: "task", style: "border:0;padding:0" },
      h("div", { class: "body" }, h("h2", { text: "Water" }), h("div", { class: "sub", text: "Glasses today, goal 8" })),
      h("div", { class: "stepper" },
        h("button", { "aria-label": "One less glass", onclick: function () { editDiet(ds, function (o) { o.water = Math.max(0, water - 1); }); render(); }, text: "\u2212" }),
        h("b", { text: water + "/8" }),
        h("button", { "aria-label": "One more glass", onclick: function () { editDiet(ds, function (o) { o.water = water + 1; }); render(); }, text: "+" })))));

    var card = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Meals" })));
    if (!meals.length) card.append(h("div", { class: "empty", text: "Log what you eat. Calories are optional; protein is what the ring tracks." }));
    MEALS.forEach(function (m) {
      var rows = meals.map(function (x, i) { return { x: x, i: i }; }).filter(function (r) { return r.x.meal === m; });
      if (!rows.length) return;
      card.append(h("div", { class: "mealhead", text: m }));
      rows.forEach(function (r) {
        card.append(h("div", { class: "task" },
          h("div", { class: "body" }, h("div", { class: "txt", text: r.x.name }), h("div", { class: "sub", text: (r.x.protein || 0) + " g protein" + (r.x.kcal ? " \u00B7 " + r.x.kcal + " kcal" : "") })),
          h("button", { class: "x", "aria-label": "Delete " + r.x.name, onclick: function () { editDiet(ds, function (o) { o.meals.splice(r.i, 1); }); render(); }, text: "\u00D7" })));
      });
    });
    var nm = h("input", { type: "text", id: "meal-name", placeholder: "Food, e.g. 3 eggs and oats", maxlength: "80", autocomplete: "off" });
    var ms = h("select", { id: "meal-type", "aria-label": "Meal" }, MEALS.map(function (m) { return h("option", { value: m, text: m }); }));
    ms.value = (function () { var hr = new Date().getHours(); return hr < 11 ? "Breakfast" : hr < 16 ? "Lunch" : hr < 19 ? "Snack" : "Dinner"; })();
    var pr = h("input", { type: "number", id: "meal-protein", placeholder: "Protein g", inputmode: "decimal", min: "0" });
    var kc = h("input", { type: "number", id: "meal-kcal", placeholder: "Kcal", inputmode: "numeric", min: "0" });
    var addMeal = function () {
      var v = nm.value.trim(); if (!v) return;
      var rec = { id: uid(), meal: ms.value, name: v, protein: num(pr.value), kcal: num(kc.value) };
      editDiet(ds, function (o) { o.meals.push(rec); }); render();
      var again = document.getElementById("meal-name"); if (again) again.focus();
    };
    bind(nm, addMeal); bind(pr, addMeal); bind(kc, addMeal);
    card.append(h("div", { class: "form" }, nm, ms, pr, kc, h("button", { class: "btn", onclick: addMeal, text: "Add" })));
    nodes.push(card);

    var kin = h("input", { type: "number", id: "pref-kcal", min: "0", inputmode: "numeric", value: String(S.prefs.kcal || "") });
    var pin = h("input", { type: "number", id: "pref-protein", min: "0", inputmode: "numeric", value: String(S.prefs.protein || "") });
    kin.addEventListener("input", function () { S.prefs.kcal = num(kin.value); savePrefs(); });
    pin.addEventListener("input", function () { S.prefs.protein = num(pin.value); savePrefs(); });
    kin.addEventListener("blur", function () { if (dirty) render(); }); pin.addEventListener("blur", function () { if (dirty) render(); });
    nodes.push(h("section", { class: "card" }, h("h2", { text: "Daily targets" }), h("div", { class: "sub", style: "margin-top:4px", text: "Starting values you can change to match your plan." }),
      h("div", { class: "prefs" }, h("label", {}, "Calories", kin), h("label", {}, "Protein (g)", pin), h("label", {}, "Food preference", prefSel()))));
    return h("div", { class: "stack" }, nodes);
  }

  /* ----- spends ----- */
  function viewSpends() {
    var m = S.month, items = spendsOf(m), total = sum(items, "amount"), nodes = [], today = todayStr();
    nodes.push(h("div", { class: "bar-nav" },
      h("button", { class: "iconbtn", "aria-label": "Previous month", onclick: function () { S.month = addMonths(m, -1); render(); }, text: "\u2039" }),
      h("div", { class: "mid", text: monthName(m) }),
      h("button", { class: "iconbtn", "aria-label": "Next month", onclick: function () { S.month = addMonths(m, 1); render(); }, text: "\u203A" })));

    var bud = S.prefs.budget || 0, bpct = bud ? total / bud : 0;
    nodes.push(h("section", { class: "card" },
      h("div", { class: "label", text: "Spent this month" }),
      h("div", { class: "num", style: "font-size:52px;margin-top:4px", "data-count": String(total), "data-kind": "inr", text: inr(total) }),
      bud ? [h("div", { class: "bar" }, h("i", { style: "width:" + Math.min(100, Math.round(bpct * 100)) + "%" + (bpct > 1 ? ";background:var(--ink)" : "") })),
        h("div", { class: "sub", text: bpct > 1 ? inr(total - bud) + " over your " + inr(bud) + " budget" : inr(bud - total) + " left of your " + inr(bud) + " budget" })]
        : h("div", { class: "sub", text: "Set a monthly budget below to see what is left." })));

    var cats = CATS.map(function (c) { return { c: c, v: sum(items.filter(function (x) { return x.cat === c; }), "amount") }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    var cc = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "By category" })));
    if (!cats.length) cc.append(h("div", { class: "empty", text: "No spends logged for this month." }));
    cats.forEach(function (x, i) {
      cc.append(h("div", { class: "catrow" }, h("div", { class: "n", text: x.c }),
        h("div", { class: "bar" }, h("i", { style: "width:" + Math.round(x.v / cats[0].v * 100) + "%;opacity:" + (i === 0 ? 1 : 0.65) })),
        h("div", { class: "v", text: inr(x.v) })));
    });
    nodes.push(cc);

    var lc = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Log" })));
    var amt = h("input", { type: "number", id: "sp-amt", placeholder: "Amount \u20B9", inputmode: "decimal", min: "0" });
    var cat = h("select", { id: "sp-cat", "aria-label": "Category" }, CATS.map(function (c) { return h("option", { value: c, text: c }); }));
    var note = h("input", { type: "text", id: "sp-note", placeholder: "Note (optional)", maxlength: "80", autocomplete: "off" });
    var dt = h("input", { type: "date", id: "sp-date", "aria-label": "Date", value: today.slice(0, 7) === m ? today : m + "-01" });
    var add = function () {
      var a = num(amt.value); if (!a) { toast("Enter an amount."); return; }
      var d = dt.value || today, mm = d.slice(0, 7);
      var rec = { id: uid(), amount: a, cat: cat.value, note: note.value.trim(), date: d };
      popKey = rec.id;
      editMonth(mm, function (o) { o.items.push(rec); });
      if (mm !== m) toast("Added to " + monthName(mm) + ".");
      render();
      var again = document.getElementById("sp-amt"); if (again) again.focus();
    };
    bind(amt, add); bind(note, add);
    lc.append(h("div", { class: "form", style: "margin:0 0 6px" }, amt, cat, note, dt, h("button", { class: "btn", onclick: add, text: "Add" })));
    var sorted = items.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return a.x.date < b.x.date ? 1 : a.x.date > b.x.date ? -1 : b.i - a.i; });
    sorted.forEach(function (r) {
      lc.append(h("div", { class: "task" + pk(r.x.id) },
        h("div", { class: "body" }, h("div", { class: "txt", text: r.x.note || r.x.cat }), h("div", { class: "tag", text: r.x.cat + " \u00B7 " + parse(r.x.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) })),
        h("div", { class: "amt", text: inr(r.x.amount) }),
        h("button", { class: "x", "aria-label": "Delete spend", onclick: function () { editMonth(m, function (o) { o.items.splice(r.i, 1); }); render(); }, text: "\u00D7" })));
    });
    nodes.push(lc);

    var bi = h("input", { type: "number", id: "pref-budget", min: "0", inputmode: "numeric", placeholder: "e.g. 60000", value: S.prefs.budget ? String(S.prefs.budget) : "" });
    bi.addEventListener("input", function () { S.prefs.budget = num(bi.value); savePrefs(); });
    bi.addEventListener("blur", function () { if (dirty) render(); });
    nodes.push(h("section", { class: "card" }, h("h2", { text: "Monthly budget" }), h("div", { class: "prefs" }, h("label", {}, "Budget (\u20B9)", bi))));
    return h("div", { class: "stack" }, nodes);
  }

  /* ----- goals ----- */
  function viewGoals() {
    var nodes = [], today = todayStr();
    var tot = S.goals.length ? S.goals.reduce(function (a, g) { return a + goalPct(g); }, 0) / S.goals.length : 0;
    var doneN = S.goals.filter(function (g) { return (g.count || 0) >= (g.target || 1); }).length;
    nodes.push(h("section", { class: "card herocard" }, h("div", { class: "hero" },
      ring(tot, 104, Math.round(tot * 100) + "%", "Overall goal progress"),
      h("div", { class: "t" }, h("div", { class: "label", text: "2027 goals" }), h("div", { class: "bigdate", text: doneN + " of " + S.goals.length }), h("div", { class: "sub", text: "goals complete" })))));

    if (S.profile && S.profile.aim) nodes.push(h("section", { class: "card" }, h("div", { class: "label", text: "Your aim" }), h("div", { class: "bigdate", style: "margin-top:6px", text: S.profile.aim })));
    var gc = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Goals" })));
    if (!S.goals.length) gc.append(h("div", { class: "empty", text: "Add a goal. For something countable, set a target such as 12." }));
    S.goals.forEach(function (g, i) {
      var t = g.target || 1, c = g.count || 0, pct = goalPct(g), complete = c >= t, ls = linkedStats(g);
      var due = g.due ? Math.round((parse(g.due) - parse(today)) / 864e5) : null;
      var control = t === 1
        ? h("button", { class: "tick" + pk("g" + g.id), "aria-pressed": complete ? "true" : "false", "aria-label": "Mark " + g.title + " done", onclick: function () { popKey = "g" + g.id; g.count = complete ? 0 : 1; saveGoals(); render(); }, text: "\u2713" })
        : h("div", { class: "stepper" },
            h("button", { "aria-label": "One less", onclick: function () { popKey = "g" + g.id; g.count = Math.max(0, c - 1); saveGoals(); render(); }, text: "\u2212" }),
            h("b", { class: pk("g" + g.id).trim(), text: c + "/" + t }),
            h("button", { "aria-label": "One more", onclick: function () { popKey = "g" + g.id; g.count = Math.min(t, c + 1); saveGoals(); render(); }, text: "+" }));
      var bits = [];
      if (ls.total) bits.push(ls.done + " of " + ls.total + " linked tasks done");
      if (due != null) bits.push(due >= 0 ? due + " days left" : Math.abs(due) + " days past target");
      gc.append(h("div", { class: "goal" + (complete ? " done" : "") },
        h("div", { class: "row" }, control, h("div", { class: "name", text: g.title }),
          h("button", { class: "x", "aria-label": "Delete goal " + g.title, onclick: function () { S.goals.splice(i, 1); saveGoals(); render(); }, text: "\u00D7" })),
        h("div", { class: "bar" }, h("i", { style: "width:" + Math.round(pct * 100) + "%" })),
        bits.length ? h("div", { class: "sub", text: bits.join(" \u00B7 ") }) : null));
    });
    var gi = h("input", { type: "text", id: "goal-input", placeholder: "New goal", maxlength: "80", autocomplete: "off" });
    var gt = h("input", { type: "number", id: "goal-target", min: "1", max: "999", value: "1", "aria-label": "How many times (target)", style: "max-width:84px" });
    var gd = h("input", { type: "date", id: "goal-due", "aria-label": "Target date (optional)" });
    var addGoal = function () {
      var v = gi.value.trim(); if (!v) return;
      S.goals.push({ id: uid(), title: v, target: Math.max(1, Math.round(num(gt.value)) || 1), count: 0, due: gd.value || null });
      saveGoals(); render();
    };
    bind(gi, addGoal);
    gc.append(h("div", { class: "form" }, gi, gt, gd, h("button", { class: "btn ghost", onclick: addGoal, text: "Add goal" })));
    gc.append(h("div", { class: "sub", style: "margin-top:8px", text: "Target is how many times: 12 for twelve tattoos, 1 for a single milestone." }));
    nodes.push(gc);
    return h("div", { class: "stack" }, nodes);
  }

  /* ----- progress ----- */
  function weekChart() {
    var today = todayStr(), W = 320, H = 130, T = 18, B = 18, slot = W / 7, bw = 26, max = 1, items = [];
    for (var i = 6; i >= 0; i--) { var d = addDays(today, -i); items.push({ d: d, planned: tasksOf(d).length, done: doneOf(d) }); max = Math.max(max, tasksOf(d).length); }
    var svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "chart", role: "img", "aria-label": "Tasks planned and done, last 7 days" });
    items.forEach(function (it, i) {
      var x = slot * i + (slot - bw) / 2, ph = (H - T - B) * it.planned / max, dh = (H - T - B) * it.done / max;
      svg.append(s("rect", { x: x, y: H - B - Math.max(ph, 2), width: bw, height: Math.max(ph, 2), rx: 4, fill: "var(--surface-2)" }));
      if (it.done) svg.append(s("rect", { x: x, y: H - B - dh, width: bw, height: dh, rx: 4, fill: "var(--accent)" }));
      svg.append(s("text", { x: x + bw / 2, y: H - 4, "text-anchor": "middle", text: WD[parse(it.d).getDay()] }));
      if (it.planned) svg.append(s("text", { x: x + bw / 2, y: H - B - Math.max(ph, 2) - 4, "text-anchor": "middle", class: "valtxt", text: it.done + "/" + it.planned }));
    });
    return svg;
  }
  function proteinChart() {
    var today = todayStr(), W = 320, H = 120, T = 18, B = 18, slot = W / 7, bw = 26, items = [], max = Math.max(S.prefs.protein || 1, 1);
    for (var i = 6; i >= 0; i--) { var d = addDays(today, -i), p = dietDay(d).protein; items.push({ d: d, p: p }); max = Math.max(max, p); }
    var svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "chart", role: "img", "aria-label": "Protein per day, last 7 days" });
    var ty = H - B - (H - T - B) * (S.prefs.protein || 0) / max;
    items.forEach(function (it, i) {
      var x = slot * i + (slot - bw) / 2, bh = (H - T - B) * it.p / max;
      svg.append(s("rect", { x: x, y: H - B - Math.max(bh, 2), width: bw, height: Math.max(bh, 2), rx: 4, fill: it.p ? "var(--accent)" : "var(--surface-2)", "fill-opacity": it.p && it.p < S.prefs.protein ? 0.55 : 1 }));
      svg.append(s("text", { x: x + bw / 2, y: H - 4, "text-anchor": "middle", text: WD[parse(it.d).getDay()] }));
      if (it.p) svg.append(s("text", { x: x + bw / 2, y: H - B - Math.max(bh, 2) - 4, "text-anchor": "middle", class: "valtxt", text: Math.round(it.p) }));
    });
    if (S.prefs.protein) { svg.append(s("line", { x1: 0, x2: W, y1: ty, y2: ty, stroke: "var(--ink)", "stroke-width": 1, "stroke-dasharray": "4 4", "stroke-opacity": 0.6 })); }
    return svg;
  }
  function heatmap() {
    var today = todayStr(), weeks = 12, cell = 17, gap = 3, left = 24, top = 4, start = addDays(weekStart(today), -7 * (weeks - 1));
    var W = left + weeks * (cell + gap), H = top + 7 * (cell + gap);
    var svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "chart", role: "img", "aria-label": "Tasks completed per day, last 12 weeks" });
    ["Mon", "", "Wed", "", "Fri", "", "Sun"].forEach(function (l, r) { if (l) svg.append(s("text", { x: 0, y: top + r * (cell + gap) + cell - 4, text: l })); });
    for (var w = 0; w < weeks; w++) for (var r = 0; r < 7; r++) {
      var d = addDays(start, w * 7 + r); if (d > today) continue;
      var n = doneOf(d), op = n === 0 ? 1 : n === 1 ? 0.35 : n <= 3 ? 0.68 : 1;
      var rect = s("rect", { x: left + w * (cell + gap), y: top + r * (cell + gap), width: cell, height: cell, rx: 4, fill: n ? "var(--accent)" : "var(--surface-2)", "fill-opacity": op });
      rect.append(s("title", { text: longDate(d) + ": " + n + " done" })); svg.append(rect);
    }
    return svg;
  }
  function viewProgress() {
    var today = todayStr(), ws = weekStart(today), wk = weekTotals(ws), sk = streaks(), prev = weekTotals(addDays(ws, -7)), nodes = [];
    var dates = Object.keys(S.days).sort(), total = 0, bestDay = 0;
    dates.forEach(function (d) { var n = doneOf(d); total += n; if (n > bestDay) bestDay = n; });
    var pct = wk.planned ? wk.done / wk.planned : 0;
    nodes.push(h("section", { class: "card herocard" }, h("div", { class: "hero" },
      ring(pct, 110, Math.round(pct * 100) + "%", wk.done + " of " + wk.planned + " tasks done this week"),
      h("div", { class: "t" }, h("div", { class: "label", text: "This week" }),
        h("div", { class: "num", style: "font-size:48px" }, String(wk.done), h("span", { class: "sub", style: "font-size:20px;font-style:normal;font-weight:600", text: " / " + wk.planned })),
        h("div", { class: "sub", text: wk.planned ? "tasks done" + (prev.done ? " \u00B7 last week " + prev.done : "") : "Plan tasks on the Tasks tab to start your week" })))));
    nodes.push(h("section", { class: "card" }, h("div", { class: "stats" },
      h("div", { class: "stat" }, h("div", { class: "num accent", "data-count": String(sk.cur), text: String(sk.cur) }), h("div", { class: "label", text: "Day streak" })),
      h("div", { class: "stat" }, h("div", { class: "num", text: String(sk.best) }), h("div", { class: "label", text: "Best streak" })),
      h("div", { class: "stat" }, h("div", { class: "num", "data-count": String(total), text: String(total) }), h("div", { class: "label", text: "Tasks done" })))));

    var gPct = S.goals.length ? S.goals.reduce(function (a, g) { return a + goalPct(g); }, 0) / S.goals.length : 0;
    var pAvg = 0, pDays = 0;
    for (var i = 0; i < 7; i++) { var t = dietDay(addDays(today, -i)); if (t.n) { pAvg += t.protein; pDays++; } }
    var mSpend = sum(spendsOf(today.slice(0, 7)), "amount"), lastM = sum(spendsOf(addMonths(today.slice(0, 7), -1)), "amount");
    nodes.push(h("section", { class: "card" }, h("div", { class: "stats" },
      h("div", { class: "stat" }, h("div", { class: "num accent", text: Math.round(gPct * 100) + "%" }), h("div", { class: "label", text: "2027 goals" })),
      h("div", { class: "stat" }, h("div", { class: "num", text: pDays ? Math.round(pAvg / pDays) + "g" : "-" }), h("div", { class: "label", text: "Avg protein, 7d" })),
      h("div", { class: "stat" }, h("div", { class: "num", style: "font-size:28px", text: inr(mSpend) }), h("div", { class: "label", text: lastM ? "Spent \u00B7 last mo " + inr(lastM) : "Spent this month" })))));

    nodes.push(h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Tasks, last 7 days" })), weekChart(),
      h("div", { class: "legend" }, h("span", {}, h("i", { style: "background:var(--accent)" }), "Done"), h("span", {}, h("i", { style: "background:var(--surface-2)" }), "Planned"))));
    if (mod("diet")) nodes.push(h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Protein, last 7 days" }), h("span", { class: "label", text: S.prefs.protein ? "Goal " + S.prefs.protein + "g" : "" })), proteinChart(),
      h("div", { class: "legend" }, h("span", {}, "Dashed line is your daily protein goal"))));
    var hm = h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "12-week activity" }), h("span", { class: "label", text: bestDay ? "Best day: " + bestDay : "" })), heatmap());
    if (!dates.length) hm.append(h("div", { class: "empty", style: "margin-top:8px", text: "Finish a task and your first square lights up." }));
    nodes.push(hm);
    if (mod("content") && cStart()) nodes.push(recordCard());
    nodes.push(h("section", { class: "card" }, h("h2", { text: "Your setup" }), h("div", { class: "sub", style: "margin:4px 0 12px", text: "Change your name, aim, goals and targets any time." }), h("button", { class: "btn ghost", onclick: function () { W = null; startSetup(); S.fresh = true; render(); }, text: "Edit my setup" }), window.GRIND && window.GRIND.signOut ? h("button", { class: "linkbtn", style: "margin-left:14px", onclick: function () { window.GRIND.signOut(); }, text: "Sign out" }) : null));
    return h("div", { class: "stack" }, nodes);
  }

  /* ----- content calendar ----- */
  var CD = function () { return (S.content && S.content.done) || {}; };
  function parts(it) { return it.rest ? ["s"] : ["s", "p"]; }
  function itemDone(it) { var d = CD()[it.id] || {}; return parts(it).every(function (k) { return !!d[k]; }); }
  function itemDate(it) { var d = CD()[it.id] || {}, m = ""; parts(it).forEach(function (k) { if (d[k] && d[k] > m) m = d[k]; }); return m; }
  function cStart() { return (S.content && S.content.start) || null; }
  function cursor() { for (var i = 0; i < CONTENT.length; i++) if (!itemDone(CONTENT[i])) return i; return -1; }
  function dayIdx(ds) { var st = cStart(); return st ? Math.round((parse(ds) - parse(st)) / 864e5) : -1; }
  function shortDate(ds) { return parse(ds).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }
  // The day an item will land on if you keep going one a day from now.
  function projDate(it) { var base = doneToday() && !S.ahead ? addDays(todayStr(), 1) : todayStr(); return addDays(base, CONTENT.indexOf(it) - cursor()); }
  function itemTitle(it) { return it.post || it.restTitle || it.hook; }
  // Your own ideas are saved in S.content.edits and laid over the built-in plan.
  function applyEdits() {
    var ed = (S.content && S.content.edits) || {};
    CONTENT.forEach(function (it, i) {
      var o = BASE[i], e = ed[it.id];
      it.post = e ? e.post : o.post; it.prep = e ? e.prep : o.prep; it.hook = e ? e.hook : o.hook; it.custom = !!e;
    });
  }
  function useIdea(it, post, prep, hook) {
    post = (post || "").trim(); if (!post) { toast("Type your idea first."); return; }
    prep = (prep || "").trim() || "Shoot clips that show: " + post + ". Keep it under 45 seconds and film the hook first.";
    hook = (hook || "").trim() || post;
    editContent(function (c) { c.edits = c.edits || {}; c.edits[it.id] = { post: post, prep: prep, hook: hook }; });
    S.draft = null; S.editId = null; toast("Saved your idea for day " + it.n + "."); render();
  }
  function anotherIdea(it) {
    var c0 = S.content || {}, used = {}, ed = c0.edits || {};
    Object.keys(ed).forEach(function (k) { used[ed[k].post] = 1; });
    CONTENT.forEach(function (x) { if (x !== it && x.post) used[x.post] = 1; });
    var n = c0.swap || 0, pick = null;
    for (var k = 0; k < IDEAS.length; k++) { var cand = IDEAS[(n + k) % IDEAS.length]; if (!used[cand.post]) { pick = cand; n = n + k + 1; break; } }
    if (!pick) { pick = IDEAS[n % IDEAS.length]; n++; }
    editContent(function (c) { c.edits = c.edits || {}; c.edits[it.id] = { post: pick.post, prep: pick.prep, hook: pick.hook }; c.swap = n; });
    render();
  }
  function resetIdea(it) {
    editContent(function (c) { if (c.edits) delete c.edits[it.id]; });
    S.draft = null; toast("Back to the suggested idea."); render();
  }
  function ideaBar(it) {
    var d = S.draft && S.draft.id === it.id ? S.draft : (S.draft = { id: it.id, post: "", prep: "", hook: "" });
    var inp = h("input", { type: "text", id: "idea-post-" + it.id, placeholder: "Type your own idea", maxlength: "120", value: d.post, "aria-label": "Your idea", oninput: function () { d.post = inp.value; } });
    var det = h("div", { class: "ideadet", hidden: !d.open },
      h("textarea", { id: "idea-prep-" + it.id, rows: "3", placeholder: "What to shoot (optional)", "aria-label": "What to shoot", oninput: function (e) { d.prep = e.target.value; } }, d.prep),
      h("input", { type: "text", id: "idea-hook-" + it.id, placeholder: "Caption (optional)", maxlength: "200", value: d.hook, "aria-label": "Caption", oninput: function (e) { d.hook = e.target.value; } }));
    var box = h("div", { class: "ideabar" },
      h("div", { class: "label", text: it.custom ? "Your own idea is on this day" : "Not feeling this idea?" }),
      h("div", { class: "idealine" }, inp, h("button", { class: "btn", onclick: function () { useIdea(it, d.post, d.prep, d.hook); }, text: "Use it" })),
      det,
      h("div", { class: "ideaact" },
        h("button", { class: "linkbtn", onclick: function () { d.open = !d.open; det.hidden = !d.open; }, text: "Add details" }),
        h("button", { class: "linkbtn", onclick: function () { anotherIdea(it); }, text: "Show another idea" }),
        it.custom ? h("button", { class: "linkbtn", onclick: function () { resetIdea(it); }, text: "Reset" }) : null));
    return box;
  }
  function doneCount() { return CONTENT.filter(itemDone).length; }
  function doneToday() { var t = todayStr(); return CONTENT.some(function (it) { return itemDone(it) && itemDate(it) === t; }); }
  function editContent(fn) {
    var c = clone(S.content || { done: {} }); c.done = c.done || {}; fn(c); S.content = c; applyEdits();
    persist("content", function () { return refs.content; }, function () { return clone(S.content); });
  }
  function dayStatus(d) {
    var comp = 0, some = 0;
    CONTENT.forEach(function (it) {
      var dn = CD()[it.id] || {};
      parts(it).forEach(function (k) { if (dn[k] === d) some++; });
      if (itemDone(it) && itemDate(it) === d) comp++;
    });
    if (comp) return "done";
    if (some) return "partial";
    return d < todayStr() ? "skipped" : "today";
  }
  function dayList() {
    var st = cStart(); if (!st) return [];
    var end = todayStr();
    if (cursor() < 0) { var m = st; CONTENT.forEach(function (it) { var d = itemDate(it); if (d > m) m = d; }); if (m < end) end = m; }
    var out = [], d = st;
    while (d <= end && out.length < 400) { out.push([d, dayStatus(d)]); d = addDays(d, 1); }
    return out;
  }
  function contentStats() {
    var l = dayList(), done = 0, skipped = 0, best = 0, run = 0, cur = 0;
    l.forEach(function (x) {
      if (x[1] === "done") { done++; run++; if (run > best) best = run; }
      else if (x[1] === "skipped" || (x[1] === "partial" && x[0] < todayStr())) { skipped++; run = 0; }
    });
    for (var i = l.length - 1; i >= 0; i--) {
      if (l[i][1] === "done") cur++;
      else if (l[i][0] === todayStr()) continue;
      else break;
    }
    return { done: done, skipped: skipped, cur: cur, best: best, days: l.length };
  }
  function toggleRow(it, key) {
    var was = itemDone(it);
    popKey = "t" + it.id + key;
    editContent(function (c) {
      var o = c.done[it.id] || {};
      if (o[key]) delete o[key]; else o[key] = todayStr();
      if (Object.keys(o).length) c.done[it.id] = o; else delete c.done[it.id];
    });
    render();
    if (!was && itemDone(it)) { S.ahead = false; celebrate(it); }
  }
  function undoLast() {
    var last = null;
    CONTENT.forEach(function (it) { if (itemDone(it) && (!last || itemDate(it) >= itemDate(last))) last = it; });
    if (!last) return;
    editContent(function (c) { delete c.done[last.id]; });
    S.ahead = false; render();
    toast("Undid \u201C" + itemTitle(last) + "\u201D");
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast("Caption copied"); }, function () { toast("Couldn't copy. Select the text instead."); });
    else toast("Couldn't copy. Select the text instead.");
  }

  /* pop-up when the day's task is finished */
  function celebrate(it) {
    var m = document.getElementById("modal"); if (!m) return;
    var st = contentStats(), next = [], i = cursor();
    for (; i >= 0 && i < CONTENT.length && next.length < 3; i++) if (!itemDone(CONTENT[i])) next.push(CONTENT[i]);
    var conf = h("div", { class: "confetti", "aria-hidden": "true" });
    var cols = ["#ff7a1a", "#ff2e7e", "#ffd166", "#8b7bff", "#ffffff"];
    for (var c = 0; c < 34; c++) conf.append(h("i", { style: "--x:" + (Math.random() * 100).toFixed(1) + "%;--r:" + Math.round(Math.random() * 720 - 360) + "deg;--d:" + (Math.random() * 0.5).toFixed(2) + "s;--t:" + (1.6 + Math.random() * 1.3).toFixed(2) + "s;--c:" + cols[c % cols.length] }));
    var close = function () { m.hidden = true; m.replaceChildren(); };
    var box = h("div", { class: "mbox", role: "dialog", "aria-modal": "true", "aria-label": "Daily task done" },
      h("div", { class: "mcheck" }, "\u2713"),
      h("h2", { text: next.length ? "Daily task done" : "Calendar complete" }),
      h("div", { class: "sub", text: "\u201C" + itemTitle(it) + "\u201D is wrapped." + (st.cur > 1 ? " " + st.cur + " days in a row." : "") }),
      next.length ? h("div", { class: "nextlist" }, h("div", { class: "label", text: "Next tasks" }),
        next.map(function (n, k) { return h("div", { class: "nx" }, h("span", { class: "k", text: String(k + 1) }), h("span", { class: "tt" }, h("b", { text: itemTitle(n) }), h("span", { class: "s", text: n.rest ? "Rest day: plan and edit" : n.training })), h("span", { class: "dt", text: shortDate(projDate(n)) })); })) : h("div", { class: "sub", text: "You followed the whole plan. Time to plan the next one." }),
      h("button", { class: "btn", onclick: close, text: "Got it" }));
    m.replaceChildren(conf, box); m.hidden = false;
    m.onclick = function (e) { if (e.target === m) close(); };
    var b = box.querySelector(".btn"); if (b) b.focus();
  }

  /* reminders (Android app only) */
  var lastRem = null;
  function syncReminders() {
    var n = window.GRIND && window.GRIND.notify;
    if (!n || !S.loaded || !S.db) return;
    var list = [], idx = cursor(), p = S.prefs, today = todayStr();
    if (p.remindOn && mod("content") && cStart() && idx >= 0) {
      var tm = (p.remindTime || "18:30").split(":"), now = Date.now(), it = CONTENT[idx];
      for (var k = 0; k < 14; k++) {
        var dt = parse(addDays(today, k)), at = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), +tm[0], +tm[1], 0, 0).getTime();
        if (at <= now + 20000) continue;
        if (k === 0 && doneToday()) continue;
        list.push({ id: 100 + k, at: at, title: k === 0 ? "Today's content task" : "Your content task", body: k === 0 ? itemTitle(it) + (it.rest ? " (rest day: plan and edit)" : ": shoot, edit and post") : "Open Grind log to see today's task." });
      }
    }
    var sig = JSON.stringify(list);
    if (sig === lastRem) return;
    lastRem = sig;
    try { n.schedule(list).catch(function () {}); } catch (e) {}
  }

  function reminderCard() {
    var on = !!S.prefs.remindOn, n = window.GRIND && window.GRIND.notify;
    var tm = h("input", { type: "time", id: "remind-time", value: S.prefs.remindTime || "18:30", "aria-label": "Reminder time" });
    tm.addEventListener("change", function () { if (/^\d\d:\d\d$/.test(tm.value)) { S.prefs.remindTime = tm.value; savePrefs(); lastRem = null; render(); } });
    var toggle = h("button", { class: "opt", "aria-pressed": on ? "true" : "false", onclick: function () {
      if (on) { S.prefs.remindOn = false; savePrefs(); lastRem = null; render(); return; }
      if (!n) { toast("Reminders work in the Android app."); return; }
      n.enable().then(function (ok) {
        if (!ok) { toast("Allow notifications for Grind log in your phone settings."); return; }
        S.prefs.remindOn = true; savePrefs(); lastRem = null; render(); toast("Reminder set for " + S.prefs.remindTime);
      }).catch(function () { toast("Couldn't turn on reminders."); });
    } }, h("span", { class: "box", text: "\u2713" }), h("span", {}, h("b", { text: "Remind me every day" }), h("span", { class: "s", text: "A notification with the day's task" })));
    return h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Daily reminder" })), toggle,
      h("label", { class: "f timef" }, "Remind me at", tm),
      !n ? h("div", { class: "sub", style: "margin-top:10px", text: "Reminders work in the Android app, not in a web browser." }) : null,
      h("div", { class: "sub", style: "margin-top:10px", text: "Open the app now and then. It refreshes the next two weeks of reminders each time." }));
  }

  function recordCard() {
    var st = contentStats(), l = dayList(), show = l.slice(-42), nodes = [];
    var lead = show.length ? (parse(show[0][0]).getDay() + 6) % 7 : 0;
    var grid = h("div", { class: "sqgrid" });
    ["M", "T", "W", "T", "F", "S", "S"].forEach(function (w) { grid.append(h("span", { class: "wl", text: w })); });
    for (var i = 0; i < lead; i++) grid.append(h("span", { class: "sq blank" }));
    show.forEach(function (x) {
      var lbl = { done: "all done", partial: "started, not finished", skipped: "skipped", today: "today, still open" }[x[1]];
      grid.append(h("button", { class: "sq " + x[1], "aria-label": longDate(x[0]) + ": " + lbl, onclick: function () { toast(longDate(x[0]) + ": " + lbl); } }, x[1] === "done" ? "\u2713" : x[1] === "skipped" ? "\u00D7" : ""));
    });
    nodes.push(h("div", { class: "head" }, h("h2", { text: "Day record" }), h("span", { class: "label", text: st.days + (st.days === 1 ? " day" : " days") + " in" })),
      h("div", { class: "stats" },
        h("div", { class: "stat" }, h("div", { class: "num accent", text: String(st.done) }), h("div", { class: "label", text: "Days done" })),
        h("div", { class: "stat" }, h("div", { class: "num", text: String(st.skipped) }), h("div", { class: "label", text: "Skipped" })),
        h("div", { class: "stat" }, h("div", { class: "num", text: String(st.cur) }), h("div", { class: "label", text: "Streak" }))),
      grid,
      h("div", { class: "legend" }, h("span", {}, h("i", { class: "k-done" }), "Did the task"), h("span", {}, h("i", { class: "k-part" }), "Started"), h("span", {}, h("i", { class: "k-skip" }), "Skipped")));
    return h("section", { class: "card" }, nodes);
  }

  function viewContent() {
    var nodes = [], today = todayStr(), st = cStart();
    if (!st) {
      var dt = h("input", { type: "date", id: "cal-start", value: today, "aria-label": "Start date" });
      nodes.push(h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Instagram content calendar" })),
        h("div", { class: "sub", style: "margin-bottom:14px", text: CONTENT.length + " days of posts: what to shoot, what to post and the caption. Do one day at a time. Skip a day and the task waits for you." }),
        h("label", { class: "f" }, "First day", dt),
        h("div", { class: "wnav" }, h("button", { class: "btn", onclick: function () { var v = dt.value || today; editContent(function (c) { c.start = v; }); S.fresh = true; render(); }, text: "Start the calendar" }))));
      nodes.push(reminderCard());
      return h("div", { class: "stack" }, nodes);
    }
    var idx = cursor(), ti = dayIdx(today), dn = doneCount(), pct = dn / CONTENT.length;
    var behind = idx < 0 ? 0 : Math.max(0, ti - idx);
    var sub = idx < 0 ? "Every post done" : ti < 0 ? "Starts " + longDate(st) : behind > 0 ? behind + (behind === 1 ? " day" : " days") + " behind. The task you missed is waiting." : doneToday() ? "On track. Today is done." : "On track";
    nodes.push(h("section", { class: "card herocard" }, h("div", { class: "hero" },
      ring(pct, 96, String(dn), dn + " of " + CONTENT.length + " content days done"),
      h("div", { class: "t" }, h("div", { class: "label", text: "Content calendar" }),
        h("div", { class: "bigdate", text: dn + " / " + CONTENT.length }),
        h("div", { class: "sub", text: sub })))));

    if (idx < 0) {
      nodes.push(h("section", { class: "card" }, h("div", { class: "head" }, h("h2", { text: "Calendar complete" })), h("div", { class: "sub", text: "You posted every planned day. Check the record below." })));
    } else if (doneToday() && !S.ahead) {
      var nx = CONTENT[idx];
      nodes.push(h("section", { class: "card donecard" }, h("div", { class: "mcheck small" }, "\u2713"), h("h2", { text: "Today's task is done" }),
        h("div", { class: "sub", style: "margin:6px 0 12px", text: "Next up: " + itemTitle(nx) + (ti >= 0 ? ", planned for " + longDate(addDays(st, idx)) : "") }),
        h("button", { class: "btn ghost", onclick: function () { S.ahead = true; render(); }, text: "I'm ahead, start the next one" })));
    } else {
      nodes.push(itemCard(CONTENT[idx], idx, ti, st));
    }

    nodes.push(yearPlan(idx, ti, st));
    nodes.push(recordCard(), reminderCard());
    if (dn > 0) nodes.push(h("button", { class: "linkbtn", onclick: undoLast, text: "Undo the last finished day" }));
    return h("div", { class: "stack" }, nodes);
  }

  function itemCard(it, idx, ti, st) {
    var d = CD()[it.id] || {}, behind = Math.max(0, ti - idx), card = h("section", { class: "card citem" });
    card.append(h("div", { class: "chipline", style: "margin:0 0 10px" },
      h("span", { class: "pill", text: it.rest ? "Rest day" : "Clips: " + it.training }),
      behind > 0 ? h("span", { class: "pill warn", text: "Carried over \u00B7 " + behind + (behind === 1 ? " day" : " days") + " late" }) : h("span", { class: "pill muted", text: "Day " + it.n + " of " + CONTENT.length })),
      h("div", { class: "label", text: ti === idx ? "Today's task" : "Your next task" }),
      h("div", { class: "ctitle", text: itemTitle(it) }),
      h("div", { class: "sub", text: "Planned for " + longDate(addDays(st, idx)) }));
    var row = function (key, label, detail) {
      var on = !!d[key];
      return h("div", { class: "task" + pk("p" + it.id + key) },
        h("button", { class: "tick" + pk("t" + it.id + key), "aria-pressed": on ? "true" : "false", "aria-label": label, onclick: function () { toggleRow(it, key); }, text: "\u2713" }),
        h("div", { class: "body" }, h("div", { class: "txt" + (on ? " done" : ""), text: label }), h("div", { class: "sub", text: detail })));
    };
    var list = h("div", { class: "plist" }, row("s", it.rest ? "Plan and edit" : "Shoot and prep", it.prep));
    if (!it.rest) list.append(row("p", "Post: " + it.post, "Upload at 7:30 PM"));
    card.append(list);
    if (!it.rest) card.append(h("div", { class: "caption" }, h("div", { class: "label", text: "Caption idea" }), h("div", { class: "ctext", text: it.hook }), h("button", { class: "linkbtn", onclick: function () { copyText(it.hook); }, text: "Copy caption" })));
    else card.append(h("div", { class: "caption" }, h("div", { class: "label", text: "This week" }), h("div", { class: "ctext", text: it.hook })));
    if (!it.rest) card.append(ideaBar(it));
    return card;
  }

  /* ---------- year plan ---------- */
  function yearPlan(idx, ti, st) {
    var bi = S.cblock != null ? S.cblock : (idx >= 0 ? CONTENT[idx].b : 0);
    var blk = BLOCKS[bi], sec = h("section", { class: "card yplan" });
    sec.append(h("div", { class: "head" }, h("h2", { text: "Your year plan" }), h("span", { class: "label", text: CONTENT.length + " days" })));
    var chips = h("div", { class: "mchips", role: "tablist" });
    BLOCKS.forEach(function (b, k) { chips.append(h("button", { class: "mchip" + (k === bi ? " on" : ""), role: "tab", "aria-selected": k === bi ? "true" : "false", onclick: function () { S.cblock = k; S.editId = null; render(); }, text: "M" + (k + 1) })); });
    sec.append(chips, h("div", { class: "ctitle small", text: "Month " + (bi + 1) + ": " + blk.name }), h("div", { class: "sub", style: "margin-bottom:8px", text: blk.angle }));
    CONTENT.filter(function (it) { return it.b === bi; }).forEach(function (it) {
      var done = itemDone(it), isCur = CONTENT.indexOf(it) === idx;
      var when = done ? "Done" : isCur ? "Next" : shortDate(projDate(it));
      var row = h("div", { class: "up" + (done ? " isdone" : "") + (isCur ? " iscur" : "") },
        h("span", { class: "k", text: String(it.n) }),
        h("span", { class: "tt" }, h("b", { text: itemTitle(it) }), h("span", { class: "s", text: (it.rest ? "Rest day: plan and edit" : it.training) + (it.custom ? " \u00B7 your idea" : "") })),
        h("span", { class: "dt", text: when }));
      sec.append(row);
      if (!it.rest && !done && S.editId !== it.id) row.append(h("button", { class: "linkbtn chg", onclick: function () { S.editId = it.id; render(); }, text: "Change" }));
      if (S.editId === it.id) { sec.append(h("div", { class: "ideawrap" }, h("div", { class: "sub", text: it.prep }), ideaBar(it), h("button", { class: "linkbtn", onclick: function () { S.editId = null; render(); }, text: "Close" }))); }
    });
    return sec;
  }

  /* ---------- routing and boot ---------- */
  function route() {
    var v = (location.hash || "").replace("#", ""), prev = S.view;
    S.view = tabs().some(function (t) { return t[0] === v; }) ? v : "home";
    S.dir = S.view === "home" ? "l" : "r";
    S.fromHome = prev === "home" && S.view !== "home";
    S.fresh = true;
    window.scrollTo(0, 0);
    render();
  }
  window.addEventListener("hashchange", route);
  document.getElementById("back").addEventListener("click", function (e) {
    e.preventDefault();
    if (S.fromHome && history.length > 1) history.back(); else location.hash = "home";
  });
  document.addEventListener("focusout", function () { if (dirty) setTimeout(render, 0); });
  route();

  function watchCol(col, store, prefix, limit, err) {
    col.limit(limit).onSnapshot(function (snap) {
      var next = {};
      snap.docs.forEach(function (doc) { next[doc.id] = busy(prefix + doc.id) ? S[store][doc.id] : doc.data(); });
      Object.keys(S[store]).forEach(function (k) { if (busy(prefix + k) && !next[k]) next[k] = S[store][k]; });
      S[store] = next; mark(store); render();
    }, function () { mark(store); toast(err); });
  }

  (async function boot() {
    var user = null, db = null, id = null;
    try { user = await claude.use("user"); db = await claude.use("db"); } catch (e) {}
    sampleFn = null;
    S.ready = true;
    if (user) { id = await user.id(); try { var me = await user.me(); S.myName = me.name || ""; } catch (e) {} }
    if (!db || !id) { S.loaded = true; S.fresh = true; render(); return; }
    S.db = db;
    setTimeout(function () { if (!S.loaded) { S.loaded = true; S.fresh = true; render(); } }, 5000);
    var base = db.doc("data/users/" + id + "/log");
    refs.goals = db.doc("data/users/" + id + "/goals");
    refs.prefs = db.doc("data/users/" + id + "/prefs");
    refs.days = base.collection("days");
    refs.spends = base.collection("spends");
    refs.diet = base.collection("diet");
    refs.profile = db.doc("data/users/" + id + "/profile");
    refs.content = db.doc("data/users/" + id + "/content");
    refs.content.onSnapshot(function (snap) {
      if (!busy("content")) { S.content = snap.exists ? snap.data() : null; applyEdits(); }
      mark("content");
      render();
    }, function () { mark("content"); toast("Lost connection to your content calendar."); });
    refs.profile.onSnapshot(function (snap) {
      if (!busy("profile")) S.profile = snap.exists ? snap.data() : null;
      mark("profile");
      render();
    }, function () { mark("profile"); if (S.profile === undefined) S.profile = null; toast("Lost connection to your profile."); });
    refs.goals.onSnapshot(function (snap) {
      if (snap.exists) { var d = snap.data(); if (Array.isArray(d.items) && !busy("goals")) S.goals = d.items; }
      else if (!seeded) { seeded = true; }
      mark("goals");
      render();
    }, function () { mark("goals"); toast("Lost connection to your goals."); });
    refs.prefs.onSnapshot(function (snap) {
      if (snap.exists && !busy("prefs")) { var d = snap.data(); S.prefs = { kcal: num(d.kcal), protein: num(d.protein), budget: num(d.budget), pref: d.pref || "any", remindOn: !!d.remindOn, remindTime: /^\d\d:\d\d$/.test(d.remindTime || "") ? d.remindTime : "18:30" }; }
      mark("prefs");
      render();
    }, function () { mark("prefs"); toast("Lost connection to your settings."); });
    watchCol(refs.days, "days", "d:", 1000, "Lost connection to your tasks.");
    watchCol(refs.spends, "spends", "s:", 120, "Lost connection to your spends.");
    watchCol(refs.diet, "diet", "f:", 1000, "Lost connection to your diet log.");
  })();
})();
