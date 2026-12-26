/* Aula B2 First, edición para celular: todo funciona sin cuenta y sin conexión.
   El avance se guarda en este dispositivo (localStorage, claves "aula:…"). */
(function () {
  "use strict";
  var D = window.AULA_DATA;
  var NW = D.WEEKS.length;
  var ANDROID = window.AulaAndroid || null; // solo existe en la aplicación instalada con el APK (ver android/)
  var NEWS = ANDROID ? "Las semanas nuevas llegan con una versión nueva de la aplicación: se instala encima de esta y tu avance se conserva." : "Las semanas nuevas aparecen solas cuando se publican. Abre la aplicación con internet de vez en cuando para recibirlas; lo demás funciona sin conexión.";
  var STEPS = [["vocab", "Vocabulario"], ["lesson", "Lección"], ["practice", "Práctica"], ["listen", "Escucha"], ["write", "Escritura"], ["speak", "Habla"]];
  var BOX_DAYS = [0, 1, 2, 4, 8, 16, 30];
  var S = { state: null, vocab: {}, lessons: {}, loaded: false };
  var ui = { session: null, busy: null, missing: 0, review: false, prompt: null };

  // ---------- utilidades
  function noop() {}
  function append(e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { append(e, x); });
    else e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k === "style") e.style.cssText = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else if (k === "hidden" || k === "disabled" || k === "open") e[k] = !!v;
      else e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) append(e, arguments[i]);
    return e;
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(s, n) { var p = s.split("-").map(Number); return ymd(new Date(p[0], p[1] - 1, p[2] + n)); }
  function sid(w, d) { return "w" + pad(w) + "d" + d; }
  function parseId(id) { return { w: Number(id.slice(1, 3)), d: Number(id.slice(4)) }; }
  function phaseOf(w) { return D.PHASES.filter(function (p) { return w >= p.from && w <= p.to; })[0] || D.PHASES[0]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pct(x) { return Math.round(x * 100) + " %"; }
  function num(x) { return typeof x === "number" && isFinite(x) ? x : null; }
  function str(x) { return typeof x === "string" ? x.trim() : ""; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 6000);
  }
  function field(ph, id) {
    return h("input", { class: "field", type: "text", id: id, placeholder: ph, autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", lang: "en" });
  }
  function onEnter(input, fn) { input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); fn(); } }); }

  // ---------- comparación de textos
  function light(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[‘’´`]/g, "'"); }
  function norm(s) {
    s = light(s);
    s = s.replace(/\bwon't\b/g, "will not").replace(/\bcan't\b/g, "can not").replace(/\bcannot\b/g, "can not");
    s = s.replace(/n't\b/g, " not").replace(/'m\b/g, " am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have").replace(/'ll\b/g, " will");
    s = s.replace(/\b(he|she|it|that|there|what|who|where|here|how|when)'s\b/g, "$1 is").replace(/\blet's\b/g, "let us");
    return s.replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function lev(a, b) {
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function lcs(A, B) {
    var n = A.length, m = B.length, L = [], i, j;
    for (i = 0; i <= n; i++) { L.push([]); for (j = 0; j <= m; j++) L[i].push(0); }
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) L[i][j] = A[i - 1] === B[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1]);
    var hit = A.map(function () { return false; }); i = n; j = m;
    while (i > 0 && j > 0) { if (A[i - 1] === B[j - 1]) { hit[i - 1] = true; i--; j--; } else if (L[i - 1][j] >= L[i][j - 1]) i--; else j--; }
    return { len: L[n][m], hit: hit };
  }
  function wordAcc(target, typed) {
    var A = norm(target).split(" ").filter(Boolean), B = norm(typed).split(" ").filter(Boolean);
    return A.length ? lcs(A, B).len / Math.max(A.length, B.length) : 0;
  }
  function markWords(target, typed) {
    var words = target.split(/\s+/).filter(Boolean);
    var key = function (w) { return light(w).replace(/[^a-z0-9']+/g, ""); };
    var hit = lcs(words.map(key), typed.split(/\s+/).filter(Boolean).map(key)).hit;
    return words.map(function (w, i) { return { w: w, hit: hit[i] }; });
  }
  // "ok" exacto, "near" casi (ortografía), "no"
  function matchAny(typed, list) {
    var t = norm(typed), near = false;
    for (var i = 0; i < list.length; i++) {
      var a = norm(list[i]);
      if (a === t) return "ok";
      if (lev(a, t) <= (a.length <= 5 ? 1 : 2)) near = true;
    }
    return near ? "near" : "no";
  }
  function bare(s) { return norm(s).replace(/^(to|a|an|the) /, ""); }

  // ---------- almacenamiento
  var PRE = "aula:";
  var Store = {
    get: function (path) {
      try { var raw = localStorage.getItem(PRE + path); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    },
    set: function (path, data) {
      try { localStorage.setItem(PRE + path, JSON.stringify(data)); }
      catch (e) { toast("Este navegador no deja guardar tu avance. Abre la aplicación fuera del modo privado."); }
    },
    list: function (col) {
      var out = [], pre = PRE + col + "/";
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(pre) === 0) out.push({ id: k.slice(pre.length), data: JSON.parse(localStorage.getItem(k)) || {} }); } } catch (e) {}
      return out;
    },
    dump: function () {
      var out = {};
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(PRE) === 0) out[k.slice(PRE.length)] = JSON.parse(localStorage.getItem(k)); }
      return out;
    },
    restore: function (docs) {
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PRE) === 0) localStorage.removeItem(k); });
      Object.keys(docs).forEach(function (k) { if (/^(app|vocab|writing)\//.test(k)) localStorage.setItem(PRE + k, JSON.stringify(docs[k])); });
    }
  };

  // ---------- voz del propio equipo y micrófono
  function unlabel(t) { return t.replace(/(^|\s)[AB]: /g, "$1"); }
  var Voice = {
    btn: null, run: 0, voice: undefined,
    ok: function () { return typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance === "function"; },
    mark: function (btn) {
      if (this.btn) { this.btn.classList.remove("is-playing"); this.btn.textContent = this.btn.getAttribute("data-label"); }
      this.btn = btn;
      if (btn) { btn.classList.add("is-playing"); btn.textContent = "Detener"; }
    },
    stop: function () { this.run++; if (this.ok()) window.speechSynthesis.cancel(); this.mark(null); },
    pick: function () {
      if (this.voice) return this.voice;
      var en = (window.speechSynthesis.getVoices() || []).filter(function (v) { return /^en([-_]|$)/i.test(v.lang); });
      this.voice = en.filter(function (v) { return /en[-_]US/i.test(v.lang) && v.localService; })[0] || en.filter(function (v) { return /en[-_](US|GB)/i.test(v.lang); })[0] || en[0] || null;
      return this.voice;
    },
    // Se lee frase por frase: Chrome corta las lecturas largas. En los diálogos, B suena más grave que A.
    play: function (text, btn, slow) {
      if (this.btn === btn) return this.stop();
      this.stop();
      var self = this, run = this.run, v = this.pick(), who = "", parts = [];
      text.split(/(?=\b[AB]: )/).forEach(function (turn) {
        var m = turn.match(/^([AB]): /); if (m) { who = m[1]; turn = turn.slice(3); }
        (turn.match(/[^.!?]+[.!?]*\s*/g) || [turn]).forEach(function (f) { if (f.trim()) parts.push({ t: f.trim(), who: who }); });
      });
      this.mark(btn);
      parts.forEach(function (part, i) {
        var u = new window.SpeechSynthesisUtterance(part.t);
        u.lang = v ? v.lang.replace("_", "-") : "en-US"; if (v) u.voice = v;
        u.rate = slow ? 0.65 : 0.92; u.pitch = part.who === "B" ? 0.75 : 1;
        u.onerror = function (e) { if (run === self.run && e.error !== "canceled" && e.error !== "interrupted") { self.stop(); toast("No se pudo reproducir el audio. Revisa que tu celular tenga una voz en inglés instalada."); } };
        if (i === parts.length - 1) u.onend = function () { if (run === self.run) self.mark(null); };
        window.speechSynthesis.speak(u);
      });
    }
  };
  function audioBtn(text, label, opts) {
    if (!Voice.ok() || !text) return null;
    opts = opts || {};
    var b = h("button", { type: "button", class: "btn btn-audio btn-small", lang: "es", "data-label": label, text: label });
    b.addEventListener("click", function () { Voice.play(text, b, opts.slow); });
    return b;
  }

  var Mic = {
    off: false, rec: null,
    ok: function () { return !this.off && !!(window.SpeechRecognition || window.webkitSpeechRecognition); },
    stop: function () { if (this.rec) this.rec.stop(); },
    // cb.text(t) mientras habla; cb.end(texto, error) al terminar
    start: function (cb) {
      var R = window.SpeechRecognition || window.webkitSpeechRecognition, r = new R(), said = "", err = "", self = this;
      r.lang = "en-US"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      r.onresult = function (e) { said = ""; for (var i = 0; i < e.results.length; i++) said += e.results[i][0].transcript + " "; cb.text(said.trim()); };
      r.onerror = function (e) { err = e.error; };
      r.onend = function () { self.rec = null; if (err === "not-allowed" || err === "service-not-allowed" || err === "language-not-supported") self.off = true; cb.end(said.trim(), err); };
      this.rec = r;
      try { r.start(); } catch (e) { this.rec = null; this.off = true; cb.end("", "not-allowed"); }
    }
  };

  // ---------- estado y repaso espaciado
  function fixState(o) {
    var s = { v: 1, done: {}, tries: {}, streak: { n: 0, last: "" }, mistakes: [], session: null, name: "", web: false };
    if (!o || typeof o !== "object") return s;
    if (o.done && typeof o.done === "object") s.done = o.done;
    if (o.tries && typeof o.tries === "object") s.tries = o.tries;
    if (o.streak && typeof o.streak.n === "number") s.streak = { n: o.streak.n, last: str(o.streak.last) };
    s.mistakes = arr(o.mistakes).map(str).filter(Boolean).slice(-30);
    s.name = str(o.name).slice(0, 30); s.web = o.web === true;
    if (o.session && typeof o.session.id === "string" && typeof o.session.step === "number") s.session = o.session;
    return s;
  }
  function saveState() { Store.set("app/state", S.state); }
  function currentId() {
    for (var w = 1; w <= NW; w++) for (var d = 1; d <= 7; d++) { var id = sid(w, d); if (!S.state.done[id]) return id; }
    return null;
  }
  function doneCount() { return Object.keys(S.state.done).length; }
  function allCards() {
    var out = [];
    Object.keys(S.vocab).sort().forEach(function (wk) { S.vocab[wk].cards.forEach(function (c) { out.push({ c: c, wk: wk }); }); });
    return out;
  }
  function dueCards() {
    var t = today();
    return allCards().filter(function (x) { return x.c.due <= t; }).sort(function (a, b) { return a.c.due < b.c.due ? -1 : a.c.due > b.c.due ? 1 : 0; });
  }
  function saveVocab(wk) { Store.set("vocab/" + wk, S.vocab[wk]); }
  function addCards(wk, list) {
    var have = {}; allCards().forEach(function (x) { have[light(x.c.en)] = 1; });
    if (!S.vocab[wk]) S.vocab[wk] = { cards: [] };
    var added = 0;
    list.forEach(function (v) {
      if (have[light(v.en)]) return;
      S.vocab[wk].cards.push({ en: v.en, es: v.es, ex: v.ex || "", box: 1, due: addDays(today(), 1) }); added++;
    });
    if (added) saveVocab(wk);
  }
  function grade(card, ok) {
    card.box = ok ? Math.min(6, (card.box || 1) + 1) : 1;
    card.due = addDays(today(), BOX_DAYS[card.box]);
  }
  function load() {
    S.state = fixState(Store.get("app/state")); S.vocab = {};
    Store.list("vocab").forEach(function (d) {
      S.vocab[d.id] = { cards: arr(d.data.cards).filter(function (c) { return c && str(c.en) && str(c.es); }).map(function (c) {
        return { en: str(c.en), es: str(c.es), ex: str(c.ex), box: Math.max(1, Math.min(6, Number(c.box) || 1)), due: /^\d{4}-\d\d-\d\d$/.test(c.due) ? c.due : today() };
      }) };
    });
    S.loaded = true;
  }

  // ---------- sesiones: validar y obtener
  function validExercise(x) {
    if (!x || typeof x !== "object") return null;
    var why = str(x.why), acc;
    if (x.type === "choice") {
      var opts = arr(x.options).map(function (o) { return str(String(o == null ? "" : o)); }).filter(Boolean), a = Number(x.a);
      if (str(x.q) && opts.length >= 2 && Number.isInteger(a) && a >= 0 && a < opts.length) return { type: "choice", q: str(x.q), options: opts, a: a, why: why };
    } else if (x.type === "fill" || x.type === "translate") {
      acc = (typeof x.a === "string" ? [x.a] : arr(x.a)).map(str).filter(Boolean);
      if (x.type === "fill" && str(x.q) && str(x.q).indexOf("___") >= 0 && acc.length) return { type: "fill", q: str(x.q), a: acc, why: why };
      if (x.type === "translate" && str(x.es) && acc.length) return { type: "translate", es: str(x.es), a: acc, why: why };
    } else if (x.type === "order") {
      var ans = str(Array.isArray(x.a) ? x.a[0] : x.a);
      if (ans.split(/\s+/).length >= 3) return { type: "order", a: ans, why: why };
    }
    return null;
  }
  function validText(t) {
    if (!t || typeof t !== "object" || !str(t.text)) return null;
    var qs = arr(t.questions).map(function (q) { return q ? validExercise({ type: "choice", q: q.q, options: q.options, a: q.a, why: q.why }) : null; }).filter(Boolean);
    return { title: str(t.title), text: str(t.text), questions: qs };
  }
  function validLesson(o) {
    if (!o || typeof o !== "object") return null;
    var L = { title: str(o.title), objective: str(o.objective), explain: [], vocab: [], exercises: [], dictation: [], passage: validText(o.passage), reading: validText(o.reading), writing: null, speaking: [] };
    arr(o.explain).forEach(function (b) {
      if (b && str(b.p)) L.explain.push({ h: str(b.h), p: str(b.p), ex: arr(b.ex).map(function (x) { return { en: str(x && x.en), es: str(x && x.es) }; }).filter(function (x) { return x.en; }) });
    });
    arr(o.vocab).forEach(function (v) { if (v && str(v.en) && str(v.es)) L.vocab.push({ en: str(v.en), es: str(v.es), ex: str(v.ex) }); });
    arr(o.exercises).forEach(function (x) { var e = validExercise(x); if (e) L.exercises.push(e); });
    L.dictation = arr(o.dictation).map(str).filter(Boolean).slice(0, 6);
    L.speaking = arr(o.speaking).map(str).filter(Boolean).slice(0, 4);
    if (o.writing && str(o.writing.prompt)) L.writing = { prompt: str(o.writing.prompt), minWords: Math.max(10, Math.min(220, Number(o.writing.minWords) || 30)), model: str(o.writing.model) };
    if (!L.title || L.exercises.length < 4 || !L.writing) return null;
    return L;
  }
  /* Formato de semanas/NN.txt, una línea por elemento:
     @ id · # título · > objetivo · ## subtítulo | explicación · - inglés = español · V inglés = español = ejemplo
     C pregunta ___ [a|b|c]N motivo · F oración ___ [respuestas] motivo · O oración :: motivo · T español [traducciones] motivo
     D dictado · P audio · Q pregunta del audio [a|b|c]N · R título :: lectura · K pregunta de la lectura [a|b|c]N
     W mínimo :: consigna :: modelo · S oración para leer en voz alta */
  function parseWeek(txt) {
    var out = {}, L = null;
    function choice(m) { return { type: "choice", q: m[1], options: m[2].split("|"), a: Number(m[3]) - 1, why: m[4] }; }
    txt.split(/\r?\n/).forEach(function (line) {
      var m = line.match(/^(@|##|#|>|-|[A-Z]) (.*)$/); if (!m) return;
      var k = m[1], v = m[2].trim(), br = v.match(/^(.*?)\s*\[([^\]]+)\](\d*)\s*(.*)$/), eq = v.split(" = "), cc = v.split(" :: ");
      if (k === "@") { L = out[v] = { explain: [], vocab: [], exercises: [], dictation: [], speaking: [] }; }
      else if (k === "#") L.title = v;
      else if (k === ">") L.objective = v;
      else if (k === "##") { var i = v.indexOf(" | "); L.explain.push({ h: v.slice(0, i), p: v.slice(i + 3), ex: [] }); }
      else if (k === "-") L.explain[L.explain.length - 1].ex.push({ en: eq[0], es: eq[1] });
      else if (k === "V") L.vocab.push({ en: eq[0], es: eq[1], ex: eq[2] });
      else if (k === "C") L.exercises.push(choice(br));
      else if (k === "F") L.exercises.push({ type: "fill", q: br[1], a: br[2].split("|"), why: br[4] });
      else if (k === "T") L.exercises.push({ type: "translate", es: br[1], a: br[2].split("|"), why: br[4] });
      else if (k === "O") L.exercises.push({ type: "order", a: cc[0], why: cc[1] });
      else if (k === "D") L.dictation.push(v);
      else if (k === "S") L.speaking.push(v);
      else if (k === "P") L.passage = { text: v, questions: [] };
      else if (k === "R") L.reading = { title: cc[0], text: cc[1], questions: [] };
      else if (k === "Q") L.passage.questions.push(choice(br));
      else if (k === "K") L.reading.questions.push(choice(br));
      else if (k === "W") L.writing = { minWords: Number(cc[0]), prompt: cc[1], model: cc[2] };
    });
    return out;
  }
  function getWeek(w) {
    if (w === 1 || w > D.READY || S.lessons[sid(w, 1)]) return Promise.resolve();
    return fetch("semanas/" + pad(w) + ".txt").then(function (r) { if (!r.ok) throw r; return r.text(); }).then(function (t) {
      var all = parseWeek(t);
      Object.keys(all).forEach(function (id) { var L = validLesson(all[id]); if (L) S.lessons[id] = L; });
    });
  }
  function getLesson(id) {
    return getWeek(parseId(id).w).then(function () { return D.LESSONS[id] || S.lessons[id] || null; });
  }

  // ---------- revisión automática de la escritura (reglas fijas, no entiende el sentido)
  var VERBS = "live work study speak like want have go get eat drink play start finish cook learn need walk watch read help call clean stay visit travel buy sleep".split(" ");
  var TYPOS = { becouse: "because", becuase: "because", becaus: "because", beatiful: "beautiful", beutiful: "beautiful", wich: "which", coffe: "coffee", cofee: "coffee", enginer: "engineer", acountant: "accountant", yeards: "years", yers: "years", profesional: "professional", diferent: "different", confortable: "comfortable", tomorow: "tomorrow", freind: "friend", frend: "friend", inglish: "English", spanich: "Spanish", brekfast: "breakfast", breackfast: "breakfast", dinning: "dining", restorant: "restaurant", restaurante: "restaurant", apartament: "apartment", departament: "apartment", necesary: "necessary", studing: "studying", writting: "writing", familly: "family", sunday: "Sunday", monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday", saturday: "Saturday", january: "January", february: "February", april: "April", june: "June", july: "July", august: "August", september: "September", october: "October", november: "November", december: "December", english: "English", spanish: "Spanish", peruvian: "Peruvian", peru: "Peru", lima: "Lima", childs: "children", peoples: "people" };
  function third(v) { return v === "have" ? "has" : v === "go" ? "goes" : v === "study" ? "studies" : v === "watch" ? "watches" : v + "s"; }
  function reviewText(text) {
    var out = [], seen = {}, vs = VERBS.join("|"), t = text.replace(/[\u2018\u2019\u00B4`]/g, "'");
    function add(type, original, correction, why) { var k = original.trim().toLowerCase() + why; if (!seen[k] && out.length < 12) { seen[k] = 1; out.push({ type: type, original: original.trim(), correction: correction.replace(/^i\b/, "I"), why: why }); } }
    function scan(re, fn) { t.replace(re, function () { fn.apply(null, arguments); return ""; }); }
    scan(/\b(I am|I'm|you are|we are|they are|you're|we're|they're) (\w+)\b/gi, function (m, a, v) { v = v.toLowerCase(); if (VERBS.indexOf(v) >= 0 && v !== "like") add("gramática", m, a.replace(/( am|'m| are|'re)$/i, "") + " " + v, "No se combina to be con otro verbo en su forma base."); });
    scan(/\b(he|she|it) is (\w+)\b/gi, function (m, a, v) { v = v.toLowerCase(); if (VERBS.indexOf(v) >= 0 && v !== "like") add("gramática", m, a + " " + third(v), "No se combina to be con otro verbo en su forma base."); });
    scan(new RegExp("(\\w+ )?\\b(he|she) (?:(always|usually|often|sometimes|never) )?(" + vs + ")\\b", "gi"), function (m, pre, a, adv, v) {
      if (pre && /^(does|did|can|will|would|should|must|could|is|was) $/i.test(pre)) return;
      add("gramática", (a + " " + (adv ? adv + " " : "") + v), a + " " + (adv ? adv + " " : "") + third(v.toLowerCase()), "En presente, con he y she el verbo lleva -s.");
    });
    scan(/\b(he|she|it) (don't|do not)\b/gi, function (m, a) { add("gramática", m, a + " doesn't", "Con he, she, it se usa doesn't."); });
    scan(/\b(I|you|we|they) (doesn't|does not)\b/gi, function (m, a) { add("gramática", m, a + " don't", "Con I, you, we, they se usa don't."); });
    scan(/\b(doesn't|don't|does not|do not|didn't) (\w+)\b/gi, function (m, a, v) { VERBS.forEach(function (b) { if (third(b) === v.toLowerCase()) add("gramática", m, a + " " + b, "Después de don't o doesn't el verbo va sin -s."); }); });
    scan(/\b(I|you|we|they) (has)\b/gi, function (m, a) { add("gramática", m, a + " have", "Has solo va con he, she, it."); });
    scan(/\b(I|he|she|we|they|you) (have|has) ([\w-]+) years\b/gi, function (m, a, v, n) { add("gramática", m, a + (/^i$/i.test(a) ? " am " : /^(he|she)$/i.test(a) ? " is " : " are ") + n + " years", "La edad se dice con to be."); });
    scan(/\bpeople is\b/gi, function (m) { add("gramática", m, "people are", "People es plural."); });
    scan(/\bthere (is|was) (two|three|four|five|six|seven|eight|nine|ten|\d\d*|many|a lot of \w+s)\b/gi, function (m, v, n) { if (n !== "1") add("gramática", m, "there " + (/is/i.test(v) ? "are " : "were ") + n, "Con más de uno se usa there are o there were."); });
    scan(/\ba ([aeio]\w+)/gi, function (m, w) { if (!/^(one|once|eu)/i.test(w)) add("gramática", m, "an " + w, "Antes de sonido de vocal se usa an."); });
    scan(/\ban ([b-df-gj-np-tv-z]\w+)/gi, function (m, w) { add("gramática", m, "a " + w, "Antes de sonido de consonante se usa a."); });
    scan(/\bin (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(s?)\b/gi, function (m, d, p) { add("gramática", m, "on " + d.charAt(0).toUpperCase() + d.slice(1) + p, "Con los días se usa on."); });
    scan(/\bin the night\b/gi, function (m) { add("gramática", m, "at night", "La frase fija es at night."); });
    scan(/[A-Za-z']+/g, function (m) { var k = m.replace(/s$/, ""), low = m.toLowerCase(); if (TYPOS[low] && TYPOS[low] !== m && !(TYPOS[low].toLowerCase() === low && /^[A-Z]/.test(m))) add("ortografía", m, TYPOS[low], TYPOS[low].toLowerCase() === low ? "Se escribe con mayúscula inicial." : "Revisa cómo se escribe."); else if (/^[a-z]+s$/.test(m) && /day$/.test(k) && TYPOS[k]) add("ortografía", m, TYPOS[k] + "s", "Se escribe con mayúscula inicial."); });
    scan(/(^|[\s,.!?"])i(?=['\s,.!?]|$)/g, function () { add("ortografía", "i", "I", "I siempre se escribe con mayúscula."); });
    scan(/(^|[.!?]\s+)([a-z][\w']*)/g, function (m, p, w) { if (w !== "i") add("puntuación", w, w.charAt(0).toUpperCase() + w.slice(1), "Cada oración empieza con mayúscula."); });
    if (text.trim() && !/[.!?]["')]?$/.test(text.trim())) { var last = text.trim().split(/\s+/).pop(); add("puntuación", last, last + ".", "Falta el punto final."); }
    return out;
  }

  // ---------- piezas de ejercicio
  function fullSentence(ex) {
    if (ex.type === "order") return ex.a;
    if (ex.type === "translate") return ex.a[0];
    var q = ex.q.replace(/\s*\([^)]*\)/g, ""), ans = ex.type === "choice" ? ex.options[ex.a] : ex.a[0];
    var blanks = q.split("___").length - 1, parts = ans.split(" / ");
    if (blanks > 1 && parts.length === blanks) { parts.forEach(function (p) { q = q.replace("___", p); }); return q; }
    return q.replace("___", ans);
  }
  function feedback(ok, slip, answer, why) {
    return h("div", { class: "fb " + (ok ? "fb-ok" : "fb-bad") },
      h("b", { text: ok ? "Correcto." : slip ? "Casi. Revisa la ortografía." : "No es correcto." }),
      ok || !answer ? null : h("span", null, "Respuesta: ", h("span", { class: "en", text: answer })),
      why ? h("span", { text: why }) : null);
  }
  function exerciseCard(ex, next) {
    var box = h("div", { class: "stack" }), fbHost = h("div", { class: "stack" });
    function finish(ok, slip, answer) {
      var go = h("button", { type: "button", class: "btn", text: "Siguiente", onclick: function () { next(ok, slip); } });
      append(fbHost, [feedback(ok, slip, answer, ex.why), h("div", { class: "row" }, go, audioBtn(fullSentence(ex), "Escuchar la oración"))]);
      go.focus();
    }
    if (ex.type === "choice") {
      var btns = ex.options.map(function (o, i) {
        return h("button", { type: "button", class: "opt", text: o, onclick: function () {
          btns.forEach(function (b, j) { b.disabled = true; if (j === ex.a) b.classList.add("is-right"); });
          if (i !== ex.a) btns[i].classList.add("is-wrong");
          finish(i === ex.a, false, ex.options[ex.a]);
        } });
      });
      append(box, [h("p", { class: "prompt en", text: ex.q }), h("div", { class: "opts" }, btns), fbHost]);
    } else if (ex.type === "order") {
      var words = ex.a.replace(/[.?!]+$/, "").split(/\s+/), end = (ex.a.match(/[.?!]+$/) || [""])[0];
      var pool = shuffle(words.map(function (w, i) { return { w: w, i: i }; })), picked = [];
      var line = h("div", { class: "tokens answerline" }), poolEl = h("div", { class: "tokens" });
      var check = h("button", { type: "button", class: "btn", text: "Comprobar", disabled: true });
      var locked = false;
      var draw = function () {
        line.textContent = ""; poolEl.textContent = "";
        picked.forEach(function (t, k) { line.appendChild(h("button", { type: "button", class: "token", text: t.w, disabled: locked, onclick: function () { picked.splice(k, 1); pool.push(t); draw(); } })); });
        if (end && picked.length) line.appendChild(h("span", { class: "prompt", text: end }));
        pool.forEach(function (t, k) { poolEl.appendChild(h("button", { type: "button", class: "token", text: t.w, disabled: locked, onclick: function () { pool.splice(k, 1); picked.push(t); draw(); } })); });
        check.disabled = locked || pool.length > 0;
      };
      check.addEventListener("click", function () {
        locked = true; draw();
        var built = picked.map(function (t) { return t.w; }).join(" ");
        finish(norm(built) === norm(ex.a), false, ex.a);
      });
      draw();
      append(box, [h("p", { class: "muted", text: "Ordena las palabras para formar la oración." }), line, poolEl, h("div", { class: "row" }, check), fbHost]);
    } else {
      var input = field(ex.type === "fill" ? "Escribe la palabra que falta" : "Escribe la oración en inglés", "ex-input");
      var chk = h("button", { type: "button", class: "btn", text: "Comprobar" });
      var run = function () {
        if (input.disabled || !input.value.trim()) return;
        input.disabled = true; chk.disabled = true;
        var r = matchAny(input.value, ex.a);
        finish(r === "ok", r === "near", ex.a[0]);
      };
      chk.addEventListener("click", run); onEnter(input, run);
      append(box, [
        ex.type === "fill" ? h("p", { class: "prompt en", text: ex.q }) : [h("p", { class: "muted", text: "Traduce al inglés:" }), h("p", { class: "prompt", text: ex.es })],
        input, h("div", { class: "row" }, chk), fbHost
      ]);
      setTimeout(function () { input.focus(); }, 0);
    }
    return box;
  }
  function runExercises(host, list, label, cb) {
    var i = 0, right = 0, wrong = [], slips = 0;
    (function show() {
      host.textContent = "";
      if (i >= list.length) return cb({ right: right, total: list.length, wrong: wrong, slips: slips });
      host.appendChild(h("div", { class: "card" },
        h("span", { class: "counter", text: label + " " + (i + 1) + " de " + list.length }),
        exerciseCard(list[i], function (ok, slip) { if (ok) right++; else { wrong.push(list[i]); if (slip) slips++; } i++; show(); })));
    })();
  }
  function questionGroup(host, questions, cb) {
    var picks = questions.map(function () { return -1; }), groups = [];
    var check = h("button", { type: "button", class: "btn", text: "Comprobar respuestas", disabled: true });
    questions.forEach(function (q, qi) {
      var btns = q.options.map(function (o, oi) {
        return h("button", { type: "button", class: "opt", text: o, onclick: function () {
          picks[qi] = oi; btns.forEach(function (b, j) { b.classList.toggle("is-picked", j === oi); });
          check.disabled = picks.indexOf(-1) >= 0;
        } });
      });
      groups.push(btns);
      host.appendChild(h("div", { class: "stack-s" }, h("p", { class: "en", text: (qi + 1) + ". " + q.q }), h("div", { class: "opts" }, btns)));
    });
    check.addEventListener("click", function () {
      var right = 0; check.hidden = true;
      questions.forEach(function (q, qi) {
        groups[qi].forEach(function (b, j) { b.disabled = true; b.classList.remove("is-picked"); if (j === q.a) b.classList.add("is-right"); else if (j === picks[qi]) b.classList.add("is-wrong"); });
        if (picks[qi] === q.a) right++;
      });
      cb(right);
    });
    host.appendChild(h("div", { class: "row" }, check));
  }
  function runReview(host, items, cb) {
    var queue = items.slice(), first = items.length, i = 0, right = 0, changed = {};
    (function show() {
      host.textContent = "";
      if (i >= queue.length) { Object.keys(changed).forEach(saveVocab); return cb({ right: right, total: first }); }
      var it = queue[i], card = it.c, isFirst = i < first;
      var input = field("Escribe la palabra en inglés", "review-input"), fbHost = h("div", { class: "stack" });
      var chk = h("button", { type: "button", class: "btn", text: "Comprobar" });
      var run = function () {
        if (input.disabled || !input.value.trim()) return;
        input.disabled = true; chk.disabled = true;
        var a = bare(card.en), t = bare(input.value), ok = a === t, slip = !ok && lev(a, t) <= (a.length <= 5 ? 1 : 2);
        if (isFirst) { grade(card, ok); changed[it.wk] = 1; if (ok) right++; else queue.push(it); }
        var go = h("button", { type: "button", class: "btn", text: "Siguiente", onclick: function () { i++; show(); } });
        append(fbHost, [feedback(ok, slip, card.en, card.ex ? "Ejemplo: " + card.ex : ""), h("div", { class: "row" }, go, audioBtn(card.ex || card.en, "Escuchar"))]);
        go.focus();
      };
      chk.addEventListener("click", run); onEnter(input, run);
      host.appendChild(h("div", { class: "card" },
        h("span", { class: "counter", text: (isFirst ? "Repaso " + (i + 1) + " de " + first : "Otra vez") }),
        h("p", { class: "muted", text: "¿Cómo se dice en inglés?" }), h("p", { class: "prompt", text: card.es }),
        input, h("div", { class: "row" }, chk), fbHost));
      setTimeout(function () { input.focus(); }, 0);
    })();
  }

  // ---------- pasos de la sesión
  function wordList(list) {
    return h("ul", { class: "words" }, list.map(function (v, i) {
      return h("li", null, audioBtn(v.en + ". " + (v.ex || ""), "Oír", { voice: i }) || h("span"),
        h("div", null, h("span", { class: "en", text: v.en }), " · ", v.es, v.ex ? h("span", { class: "ex", text: v.ex }) : null));
    }));
  }
  function stepVocab(host, L, done) {
    var ss = ui.session, wk = "w" + pad(parseId(ss.id).w), due = dueCards().slice(0, 15), score = null;
    function fresh() {
      host.textContent = "";
      if (!L.vocab.length) return done({ v: score });
      host.appendChild(h("div", { class: "card" },
        h("h3", { text: "Palabras nuevas de hoy" }),
        h("p", { class: "muted", text: "Lee cada palabra, escúchala y repítela en voz alta. Mañana te las preguntaré." }),
        wordList(L.vocab),
        h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Ya las estudié", onclick: function () { addCards(wk, L.vocab); done({ v: score }); } }))));
    }
    if (!due.length) return fresh();
    var area = h("div", { class: "stack" });
    append(host, [h("p", { class: "muted", text: "Primero, las palabras que toca repasar hoy." }), area]);
    runReview(area, due, function (r) { score = r.total ? r.right / r.total : null; fresh(); });
  }
  function stepLesson(host, L, done) {
    var rd = null;
    var card = h("div", { class: "card" }, L.objective ? h("p", null, h("b", { text: "Objetivo: " }), L.objective) : null);
    L.explain.forEach(function (b, bi) {
      card.appendChild(h("div", { class: "explain" }, b.h ? h("h3", { text: b.h }) : null, h("p", { text: b.p }),
        b.ex.length ? h("ul", { class: "examples" }, b.ex.map(function (x, i) {
          return h("li", null, audioBtn(x.en, "Oír", { voice: bi + i }) || h("span"), h("div", null, h("span", { class: "en", text: x.en }), x.es ? h("span", { class: "es", text: x.es }) : null));
        })) : null));
    });
    host.appendChild(card);
    var go = h("button", { type: "button", class: "btn", text: "Entendido, vamos a la práctica", onclick: function () { done(rd ? { rd: rd } : {}); } });
    if (L.reading && L.reading.questions.length) {
      go.disabled = true;
      var rc = h("div", { class: "card" }, h("h3", { text: L.reading.title || "Lectura" }), h("p", { class: "reading en", lang: "en", text: L.reading.text }));
      questionGroup(rc, L.reading.questions, function (right) {
        rd = { right: right, total: L.reading.questions.length }; go.disabled = false;
        rc.appendChild(h("div", { class: "fb " + (right === rd.total ? "fb-ok" : "fb-bad") }, h("b", { text: right + " de " + rd.total + " correctas." })));
      });
      host.appendChild(rc);
    }
    host.appendChild(h("div", { class: "row" }, go));
  }
  function mistakeText(ex) { return ex.type === "translate" ? ex.es + " → " + ex.a[0] : fullSentence(ex); }
  function stepPractice(host, L, done) {
    var prev = ui.session.res.rd, area = h("div", { class: "stack" });
    host.appendChild(area);
    runExercises(area, L.exercises, "Ejercicio", function (r) {
      var right = r.right + (prev ? prev.right : 0), total = r.total + (prev ? prev.total : 0);
      var out = { g: total ? right / total : null, slips: r.slips, wrong: r.wrong.map(mistakeText) };
      if (!r.wrong.length) return done(out);
      area.textContent = "";
      area.appendChild(h("div", { class: "card" },
        h("h3", { text: "Acertaste " + r.right + " de " + r.total }),
        h("p", { text: "Antes de seguir, repite " + (r.wrong.length === 1 ? "el ejercicio que fallaste." : "los " + r.wrong.length + " ejercicios que fallaste.") + " Esta vuelta no cambia tu nota." }),
        h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Repetirlos", onclick: function () { runExercises(area, r.wrong, "Repetición", function () { done(out); }); } }))));
    });
  }
  function stepListen(host, L, done) {
    var hear = Voice.ok(), accs = [], i = 0, area = h("div", { class: "stack" });
    if (!hear) host.appendChild(h("div", { class: "note note-warn", text: "Este celular no puede leer en voz alta desde aquí. Harás el dictado de memoria: lee la oración, ocúltala y escríbela." }));
    host.appendChild(area);
    function passage() {
      area.textContent = "";
      var P = L.passage, dict = accs.length ? accs.reduce(function (a, b) { return a + b; }, 0) / accs.length : null;
      if (!P || !P.questions.length) return done({ l: dict });
      var text = h("p", { class: "reading en", lang: "en", text: P.text.replace(/ (?=[AB]: )/g, "\n"), hidden: hear });
      var card = h("div", { class: "card" }, h("h3", { text: hear ? "Escucha el texto y responde" : "Lee el texto y responde" }),
        hear ? h("div", { class: "row" }, audioBtn(P.text, "Escuchar el texto", { voice: 1 }), audioBtn(P.text, "Escuchar lento", { slow: true, voice: 1 })) : null, text);
      questionGroup(card, P.questions, function (right) {
        var pr = right / P.questions.length, l = dict == null ? pr : (dict + pr) / 2;
        text.hidden = false;
        append(card, [h("div", { class: "fb " + (pr === 1 ? "fb-ok" : "fb-bad") }, h("b", { text: right + " de " + P.questions.length + " correctas." }), hear ? h("span", { text: "Arriba tienes el texto para comprobar lo que oíste." }) : null),
          h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Continuar", onclick: function () { Voice.stop(); done({ l: l }); } }))]);
      });
      area.appendChild(card);
    }
    (function dictation() {
      area.textContent = "";
      if (i >= L.dictation.length) return passage();
      var s = L.dictation[i], input = field("Escribe lo que escuchas", "dict-input"), fbHost = h("div", { class: "stack" });
      var chk = h("button", { type: "button", class: "btn", text: "Comprobar" });
      var shown = hear ? null : h("p", { class: "prompt en", lang: "en", text: s });
      var hide = hear ? null : h("button", { type: "button", class: "btn btn-ghost", text: "Ocultar y escribir de memoria", onclick: function () { shown.hidden = true; hide.hidden = true; input.hidden = false; chk.hidden = false; input.focus(); } });
      if (!hear) { input.hidden = true; chk.hidden = true; }
      var run = function () {
        if (input.disabled || !input.value.trim()) return;
        input.disabled = true; chk.disabled = true;
        var acc = wordAcc(s, input.value), perfect = acc > 0.999; accs.push(acc);
        var diff = h("span", { class: "diff en" }, markWords(s, input.value).map(function (m) { return [h("span", { class: perfect || m.hit ? "" : "miss", text: m.w }), " "]; }));
        var go = h("button", { type: "button", class: "btn", text: "Siguiente", onclick: function () { i++; dictation(); } });
        append(fbHost, [h("div", { class: "fb " + (perfect ? "fb-ok" : "fb-bad") }, h("b", { text: perfect ? "Perfecto." : "Precisión: " + pct(acc) }), perfect ? null : h("span", null, "Oración: ", diff), perfect ? null : h("span", { class: "small", text: "Las palabras subrayadas son las que faltaron o estaban mal escritas." })),
          h("div", { class: "row" }, go, audioBtn(s, "Escuchar otra vez", { voice: i }))]);
        go.focus();
      };
      chk.addEventListener("click", run); onEnter(input, run);
      area.appendChild(h("div", { class: "card" },
        h("span", { class: "counter", text: "Dictado " + (i + 1) + " de " + L.dictation.length }),
        hear ? h("div", { class: "row" }, audioBtn(s, "Escuchar", { voice: i }), audioBtn(s, "Escuchar lento", { slow: true, voice: i })) : null,
        shown, hide, input, h("div", { class: "row" }, chk), fbHost));
    })();
  }
  function stepWrite(host, L, done) {
    var ss = ui.session, W = L.writing, first = null;
    var ta = h("textarea", { class: "field", id: "writing-text", lang: "en", spellcheck: "false", autocomplete: "off", autocorrect: "off", autocapitalize: "off", placeholder: "Write your text in English…" });
    var count = h("span", { class: "counter" }), out = h("div", { class: "stack" });
    var send = h("button", { type: "button", class: "btn", text: "Revisar mi texto" });
    function words() { var t = ta.value.trim(); return t ? t.split(/\s+/).length : 0; }
    function upd() { count.textContent = words() + " palabras · mínimo " + W.minWords; }
    function proceed() { done({ words: words(), wrong: (ss.res.wrong || []).concat(first.slice(0, 3).map(function (e) { return e.original + " → " + e.correction; })) }); }
    send.addEventListener("click", function () {
      var text = ta.value.trim();
      if (words() < W.minWords) return toast("Te faltan " + (W.minWords - words()) + " palabras para llegar al mínimo.");
      var found = reviewText(text); if (!first) first = found;
      ss.res.text = text; ta.disabled = true; send.hidden = true; out.textContent = "";
      Store.set("writing/" + ss.id, { text: text, found: found, date: today() });
      append(out, [
        found.length ? h("div", { class: "stack-s" }, h("b", { text: found.length === 1 ? "Hay 1 punto por corregir" : "Hay " + found.length + " puntos por corregir" }),
          h("ul", { class: "errors" }, found.map(function (e) {
            return h("li", null, h("div", null, h("span", { class: "pill", text: e.type })), h("span", { class: "en" }, h("s", { text: e.original }), " → ", h("ins", { text: e.correction })), h("span", { class: "muted small", text: e.why }));
          }))) : h("div", { class: "fb fb-ok" }, h("b", { text: "La revisión automática no encontró errores comunes." })),
        h("p", { class: "muted small", text: "Esta revisión detecta errores frecuentes, pero no todos. Compara tu texto con el modelo, oración por oración." }),
        h("div", { class: "stack-s" }, h("b", { text: "Respuesta modelo" }), h("p", { class: "reading en", lang: "en", text: W.model }), h("div", { class: "row" }, audioBtn(W.model, "Escuchar el modelo"))),
        h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Continuar", onclick: proceed }),
          h("button", { type: "button", class: "btn btn-ghost", text: "Corregir mi texto", onclick: function () { out.textContent = ""; ta.disabled = false; send.hidden = false; ta.focus(); } }))
      ]);
    });
    ta.addEventListener("input", function () { upd(); ss.res.text = ta.value; });
    if (ss.res.text) ta.value = ss.res.text;
    upd();
    host.appendChild(h("div", { class: "card" }, h("h3", { text: "Tu texto de hoy" }), h("p", { text: W.prompt }),
      h("p", { class: "muted small", text: "Escribe sin traductor y sin aceptar las sugerencias del teclado: así practicas la ortografía." }),
      ta, h("div", { class: "row" }, send, count), out));
  }
  function stepSpeak(host, L, done) {
    var mic = Mic.ok(), scores = [], rows = [];
    var card = h("div", { class: "card" }, h("h3", { text: "Lee en voz alta" }),
      h("p", { class: "muted", text: mic ? "Escucha cada oración, pulsa Hablar y léela en voz alta. La aplicación te dice cuánto se entendió." : "Escucha cada oración y repítela en voz alta tres veces, imitando el ritmo. Marca cada una cuando lo hayas hecho." }));
    L.speaking.forEach(function (s, i) {
      var res = h("span", { class: "small muted" });
      var row = h("div", { class: "stack-s explain" }, h("p", { class: "prompt en", lang: "en", text: s }));
      var ctrls = h("div", { class: "row" }, audioBtn(s, "Escuchar", { voice: i }), audioBtn(s, "Lento", { slow: true, voice: i }));
      if (mic) {
        var b = h("button", { type: "button", class: "btn btn-small", text: "Hablar" }), live = false;
        b.addEventListener("click", function () {
          if (live) return Mic.stop();
          if (Mic.rec) return;
          Voice.stop(); live = true; b.textContent = "Detener"; res.textContent = "Escuchando…";
          Mic.start({
            text: function (t) { res.textContent = "Se oye: " + t; },
            end: function (said, err) {
              live = false; b.textContent = "Hablar otra vez";
              if (Mic.off) { rows.forEach(function (x) { x.hidden = true; }); res.textContent = "El micrófono no está disponible. Repite cada oración en voz alta tres veces."; return; }
              if (!said) { res.textContent = err === "network" ? "Para comprobar tu pronunciación necesitas conexión a internet." : "No se oyó nada. Inténtalo de nuevo."; return; }
              var acc = wordAcc(s, said); scores[i] = acc;
              res.textContent = "Se entendió: «" + said + "» · " + pct(acc) + (acc >= 0.8 ? " · Bien." : " · Repítela más despacio.");
            }
          });
        });
        rows.push(b); ctrls.appendChild(b);
      } else {
        ctrls.appendChild(h("label", { class: "row small" }, h("input", { type: "checkbox", id: "speak-" + i }), "La repetí tres veces"));
      }
      append(row, [ctrls, res]); card.appendChild(row);
    });
    card.appendChild(h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Terminar la sesión", onclick: function () {
      Voice.stop();
      var got = scores.filter(function (x) { return typeof x === "number"; });
      done({ sp: got.length ? got.reduce(function (a, b) { return a + b; }, 0) / got.length : null });
    } })));
    host.appendChild(card);
  }
  function finalize(ss) {
    if (ss.final) return ss.final;
    var r = ss.res, p = parseId(ss.id), sum = 0, wsum = 0, st = S.state, t = today();
    [["g", 0.5], ["l", 0.35], ["v", 0.15]].forEach(function (x) { if (typeof r[x[0]] === "number") { sum += r[x[0]] * x[1]; wsum += x[1]; } });
    var total = wsum ? sum / wsum : 1, passed = p.d !== 7 || total >= 0.7;
    if (st.streak.last !== t) { st.streak.n = st.streak.last === addDays(t, -1) ? st.streak.n + 1 : 1; st.streak.last = t; }
    var prev = st.done[ss.id];
    if (passed && (!prev || total >= (prev.total || 0))) st.done[ss.id] = { date: prev ? prev.date : t, t: ss.lesson.title, g: num(r.g), l: num(r.l), v: num(r.v), words: num(r.words), total: total };
    if (!passed) st.tries[ss.id] = (st.tries[ss.id] || 0) + 1;
    st.mistakes = st.mistakes.concat(arr(r.wrong).map(str).filter(Boolean)).slice(-30);
    st.session = null; saveState();
    ss.final = { total: total, passed: passed };
    return ss.final;
  }
  function stepSummary(host, ss) {
    var f = finalize(ss), r = ss.res, p = parseId(ss.id), exam = p.d === 7, next = currentId();
    var line = function (label, v) { return h("div", { class: "bar-row" }, h("span", { text: label }), h("div", { class: "bar" }, h("i", { style: "width:" + (typeof v === "number" ? Math.round(v * 100) : 0) + "%" })), h("span", { text: typeof v === "number" ? pct(v) : "—" })); };
    var msg = exam
      ? (f.passed ? "Aprobaste el mini examen. La semana " + Math.min(NW, p.w + 1) + " ya está abierta." : "Aún no alcanzas el 70 % que se necesita para pasar de semana. Repasa la lección y vuelve a intentarlo.")
      : (f.total >= 0.7 ? "Buen trabajo. Mañana sigue con la siguiente." : "Tu resultado quedó por debajo de 70 %. Te conviene repetir esta sesión antes de avanzar.");
    host.appendChild(h("div", { class: "card hero" },
      h("span", { class: "eyebrow", text: exam ? "Resultado del mini examen" : "Sesión completada" }),
      h("div", { class: "row" }, h("span", { class: "score", text: String(Math.round(f.total * 100)) }), h("span", { class: "muted", text: "de 100" })),
      h("p", { text: msg }),
      h("div", { class: "bars" }, line("Gramática", r.g), line("Escucha", r.l), typeof r.v === "number" ? line("Vocabulario", r.v) : null, typeof r.sp === "number" ? line("Habla", r.sp) : null),
      r.words ? h("p", { class: "muted small", text: "Escribiste " + r.words + " palabras en inglés." }) : null,
      r.slips ? h("p", { class: "muted small", text: "Deslices de ortografía en la práctica: " + r.slips + "." }) : null,
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", text: "Volver al inicio", onclick: function () { ui.session = null; render(); } }),
        !f.passed || f.total < 0.7 ? h("button", { type: "button", class: "btn btn-ghost", text: exam ? "Repetir el mini examen" : "Repetir esta sesión", onclick: function () { ui.session = null; openSession(ss.id); } }) : null),
      next && f.passed ? h("p", { class: "muted small", text: "Tu próxima sesión: semana " + parseId(next).w + ", día " + parseId(next).d + "." }) : null));
  }
  function hasContent(k, L) {
    if (k === "vocab") return dueCards().length > 0 || L.vocab.length > 0;
    if (k === "practice") return L.exercises.length > 0;
    if (k === "listen") return L.dictation.length > 0 || !!(L.passage && L.passage.questions.length);
    if (k === "speak") return L.speaking.length > 0;
    return true;
  }
  function skipEmpty() { var ss = ui.session; while (ss.step < STEPS.length && !hasContent(STEPS[ss.step][0], ss.lesson)) ss.step++; }
  function renderSession(root) {
    var ss = ui.session, L = ss.lesson, p = parseId(ss.id), over = ss.step >= STEPS.length;
    root.appendChild(h("div", { class: "session-head" },
      h("div", { class: "row" }, h("span", { class: "eyebrow grow", text: "Semana " + p.w + " · Día " + p.d }),
        over ? null : h("button", { type: "button", class: "btn btn-ghost btn-small", text: "Salir de la sesión", onclick: function () { Voice.stop(); ui.session = null; render(); } })),
      h("h2", { text: L.title }),
      h("div", { class: "steps", "aria-hidden": "true" }, STEPS.map(function (s, i) { return h("i", { class: i < ss.step ? "is-done" : i === ss.step ? "is-now" : "" }); })),
      over ? null : h("span", { class: "counter", text: "Paso " + (ss.step + 1) + " de " + STEPS.length + " · " + STEPS[ss.step][1] })));
    var body = h("div", { class: "stack" }); root.appendChild(body);
    if (over) return stepSummary(body, ss);
    var fns = { vocab: stepVocab, lesson: stepLesson, practice: stepPractice, listen: stepListen, write: stepWrite, speak: stepSpeak };
    fns[STEPS[ss.step][0]](body, L, function (res) {
      Object.keys(res || {}).forEach(function (k) { ss.res[k] = res[k]; });
      ss.step++; skipEmpty();
      if (ss.step < STEPS.length) { S.state.session = { id: ss.id, step: ss.step, res: ss.res }; saveState(); }
      render(); window.scrollTo(0, 0);
    });
  }
  function startSession(id, L) {
    var saved = S.state.session && S.state.session.id === id ? S.state.session : null;
    ui.session = { id: id, lesson: L, step: saved ? saved.step : 0, res: saved && saved.res ? clone(saved.res) : {} };
    skipEmpty(); ui.busy = null; ui.missing = 0;
    if (location.hash !== "#hoy" && location.hash !== "") location.hash = "#hoy";
    render(); window.scrollTo(0, 0);
  }
  function openSession(id) {
    var w = parseId(id).w;
    ui.missing = 0; ui.review = false;
    if (w > D.READY) { ui.missing = w; if (location.hash !== "#hoy") location.hash = "#hoy"; return render(); }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(noop);
    ui.busy = "Abriendo la sesión…"; render();
    getLesson(id).then(function (L) { ui.busy = null; if (!L) throw 0; startSession(id, L); }).catch(function () {
      ui.busy = null; toast("No se pudo abrir la sesión. Conéctate a internet una vez para descargarla."); render();
    });
  }

  // ---------- vistas
  function scalePercent(weeks) {
    if (weeks <= 14) return weeks / 14 * 25;
    if (weeks <= 42) return 25 + (weeks - 14) / 28 * 25;
    return 50 + (Math.min(weeks, 70) - 42) / 28 * 25;
  }
  function daysGrid(w) {
    var cur = currentId();
    var grid = h("div", { class: "days" });
    for (var d = 1; d <= 7; d++) (function (d) {
      var id = sid(w, d), e = S.state.done[id], now = id === cur;
      grid.appendChild(h("button", { type: "button", class: "day" + (e ? " is-done" : "") + (now ? " is-now" : ""), disabled: !e && !now, title: D.FOCUS[d].name,
        "aria-label": "Semana " + w + ", día " + d + (e ? ", completada con " + pct(e.total) : now ? ", sesión de hoy" : ", bloqueada"),
        onclick: function () { openSession(id); } }, h("b", { text: "Día " + d }), h("small", { text: e ? pct(e.total) : now ? "Sigue" : d === 7 ? "Examen" : "—" })));
    })(d);
    return grid;
  }
  function missingCard(w) {
    return h("div", { class: "card hero" }, h("h2", { text: "La semana " + w + " todavía no está lista" }),
      h("p", { text: "Por ahora la aplicación tiene las semanas 1 a " + D.READY + ". " + NEWS }),
      h("p", { class: "muted", text: "Mientras tanto, repasa tu vocabulario todos los días y repite desde el Plan las sesiones con menos de 80 %." }),
      h("div", { class: "row" }, h("a", { class: "btn", href: "#vocabulario", text: "Repasar vocabulario" }), h("a", { class: "btn btn-ghost", href: "#plan", text: "Ver el plan" })));
  }
  function installed() { return !!ANDROID || window.navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches); }
  function installCard() {
    var st = S.state; if (installed() || st.web) return null;
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var skip = h("button", { type: "button", class: "btn btn-ghost", text: "Usarla en el navegador", onclick: function () { st.web = true; saveState(); render(); } });
    return h("div", { class: "card hero" }, h("h2", { text: "Ponla en tu celular" }),
      h("p", { text: "Así tendrás su ícono junto a tus otras aplicaciones y podrás estudiar sin internet. Hazlo antes de empezar y ábrela siempre desde ese ícono: ahí se guarda tu avance." }),
      ios ? h("p", { class: "muted small", text: "Sin el ícono, Safari puede borrar tu avance si pasas 7 días sin entrar." }) : null,
      ios ? h("ol", { class: "bullets" }, h("li", { text: "Abre esta página en Safari." }), h("li", { text: "Toca el botón Compartir (el cuadrado con una flecha hacia arriba)." }), h("li", { text: "Elige «Agregar a inicio» y luego «Agregar»." }))
        : ui.prompt ? null : h("ol", { class: "bullets" }, h("li", { text: "Abre esta página en Chrome." }), h("li", { text: "Toca el menú de los tres puntos, arriba a la derecha." }), h("li", { text: "Elige «Agregar a la pantalla principal» o «Instalar aplicación»." })),
      h("div", { class: "row" }, ui.prompt ? h("button", { type: "button", class: "btn", text: "Instalar", onclick: function () { var p = ui.prompt; ui.prompt = null; p.prompt(); p.userChoice.then(render, render); } }) : null, skip));
  }
  function nameCard() {
    var st = S.state; if (st.name || doneCount()) return null;
    var input = h("input", { class: "field", id: "name", type: "text", maxlength: "30", placeholder: "Tu nombre", autocomplete: "given-name" });
    var save = function () { if (input.value.trim()) { st.name = input.value.trim(); saveState(); render(); } };
    onEnter(input, save);
    return h("div", { class: "card" }, h("label", { for: "name" }, h("b", { text: "¿Cómo te llamas?" })), input, h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Guardar", onclick: save })));
  }
  function backupCard() {
    var file = h("input", { type: "file", id: "restore", accept: ".txt,text/plain", hidden: true }), ask = h("div", { class: "stack-s" });
    function save() {
      var name = "respaldo-aula-b2-" + today() + ".txt", text = JSON.stringify({ aula: 1, docs: Store.dump() });
      if (ANDROID) return ANDROID.save(name, text);
      var blob = new File([text], name, { type: "text/plain" });
      if (navigator.canShare && navigator.canShare({ files: [blob] })) return navigator.share({ files: [blob], title: name }).catch(noop);
      var a = h("a", { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); toast("Respaldo guardado en tus descargas.");
    }
    file.addEventListener("change", function () {
      var f = file.files[0]; if (!f) return;
      new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsText(f); }).then(function (t) {
        var o = JSON.parse(t); if (!o || o.aula !== 1 || !o.docs || !o.docs["app/state"]) throw 0;
        var n = Object.keys(fixState(o.docs["app/state"]).done).length; ask.textContent = "";
        append(ask, [h("p", { text: "El respaldo tiene " + n + (n === 1 ? " sesión completada" : " sesiones completadas") + ". Reemplazará el avance de este celular, que tiene " + doneCount() + "." }),
          h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Reemplazar mi avance", onclick: function () { Store.restore(o.docs); ui.session = null; load(); toast("Avance recuperado."); location.hash = "#hoy"; render(); } }),
            h("button", { type: "button", class: "btn btn-ghost", text: "Cancelar", onclick: function () { ask.textContent = ""; file.value = ""; } }))]);
      }).catch(function () { file.value = ""; toast("Ese archivo no es un respaldo de esta aplicación."); });
    });
    return h("div", { class: "card" }, h("h2", { text: "Tu avance" }),
      h("p", { text: "Tu avance se guarda en este celular y nadie más lo ve. Si cambias de celular o borras los datos de la aplicación, lo recuperas con un respaldo. Conviene guardar uno cada semana, por ejemplo en tu correo o en tu chat contigo." }),
      h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Guardar un respaldo", onclick: save }), h("button", { type: "button", class: "btn btn-ghost", text: "Recuperar un respaldo", onclick: function () { file.click(); } })), file, ask);
  }
  function renderHome(root) {
    var st = S.state, cur = currentId(), n = doneCount(), cards = allCards(), t = today(), inst = installCard();
    if (inst) root.appendChild(inst);
    append(root, nameCard());
    if (st.name) root.appendChild(h("p", { class: "muted", text: "Hola, " + st.name + "." }));
    if (cur && parseId(cur).w > D.READY) {
      root.appendChild(missingCard(parseId(cur).w));
    } else if (cur) {
      var p = parseId(cur), wk = D.WEEKS[p.w - 1], L = D.LESSONS[cur] || S.lessons[cur], resume = st.session && st.session.id === cur;
      root.appendChild(h("div", { class: "card hero" },
        h("span", { class: "eyebrow", text: "Sesión de hoy · Semana " + p.w + " de " + NW + " · Día " + p.d + " de 7" }),
        h("h2", { text: L ? L.title : wk.g }),
        h("p", { text: L ? L.objective : D.FOCUS[p.d].name + "." }),
        st.tries[cur] ? h("p", { class: "muted small", text: "Intentos del mini examen: " + st.tries[cur] + ". Necesitas 70 % para avanzar." }) : null,
        h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: resume ? "Continuar la sesión" : "Empezar la sesión", onclick: function () { openSession(cur); } }),
          h("span", { class: "muted small", text: "Unos 60 minutos · 6 partes" }))));
      root.appendChild(h("div", { class: "stack-s" }, h("span", { class: "eyebrow", text: "Semana " + p.w + " · " + wk.g }), daysGrid(p.w)));
    } else {
      root.appendChild(h("div", { class: "card hero" }, h("h2", { text: "Completaste las 70 semanas" }), h("p", { text: "Ya puedes rendir el B2 First. Sigue repasando tu vocabulario hasta el día del examen." })));
    }
    var streak = st.streak.last === t || st.streak.last === addDays(t, -1) ? st.streak.n : 0;
    var learned = cards.filter(function (x) { return x.c.box >= 4; }).length, due = cards.filter(function (x) { return x.c.due <= t; }).length;
    var stat = function (label, value, sub) { return h("div", { class: "stat" }, h("span", { class: "eyebrow", text: label }), h("b", { text: String(value) }), h("span", { class: "muted small", text: sub })); };
    root.appendChild(h("div", { class: "stats" },
      stat("Racha", streak, streak === 1 ? "día seguido" : "días seguidos"), stat("Sesiones", n, "de " + NW * 7),
      stat("Palabras", cards.length, learned + " ya dominadas"), stat("Por repasar", due, "palabras hoy")));
    var last = Object.keys(st.done).sort().slice(-7).map(function (k) { return st.done[k]; });
    var avg = function (k) { var xs = last.map(function (e) { return e[k]; }).filter(function (x) { return typeof x === "number"; }); return xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : null; };
    var bar = function (label, v) { return h("div", { class: "bar-row" }, h("span", { text: label }), h("div", { class: "bar" }, h("i", { style: "width:" + (v == null ? 0 : Math.round(v * 100)) + "%" })), h("span", { text: v == null ? "—" : pct(v) })); };
    root.appendChild(h("div", { class: "card" }, h("h3", { text: "Tus habilidades" }),
      h("p", { class: "muted small", text: last.length ? "Promedio de tus últimas " + last.length + " sesiones." : "Aquí verás tus notas cuando completes la primera sesión." }),
      h("div", { class: "bars" }, bar("Gramática", avg("g")), bar("Escucha", avg("l")), bar("Vocabulario", avg("v")))));
    root.appendChild(h("div", { class: "card" }, h("h3", { text: "Tu camino en la escala Cambridge" }),
      h("div", { class: "ruler" },
        h("div", { class: "ruler-track", role: "img", "aria-label": "Escala Cambridge de 100 a 180 puntos. Fase 1 hasta 120, fase 2 hasta 140, fase 3 hasta 160, donde se aprueba el B2 First." },
          h("div", { class: "seg seg-1", text: "Fase 1 · A2" }), h("div", { class: "seg seg-2", text: "Fase 2 · B1" }), h("div", { class: "seg seg-3", text: "Fase 3 · B2" }), h("div", { class: "seg seg-4", text: "Aprobado" })),
        h("div", { class: "ruler-bar", "aria-hidden": "true" }, h("i", { style: "width:" + scalePercent(n / 7).toFixed(2) + "%" })),
        h("div", { class: "ruler-ticks", "aria-hidden": "true" }, ["100", "120", "140", "160", "180"].map(function (x) { return h("span", { text: x }); }))),
      h("p", { class: "muted small", text: "La barra avanza con cada sesión. Semana 14: nivel A2 Key. Semana 42: nivel B1 Preliminary. Semana 70: examen B2 First." })));
  }
  function renderPlan(root) {
    var cur = currentId(), cw = cur ? parseId(cur).w : NW + 1;
    root.appendChild(h("div", { class: "stack-s" }, h("h2", { text: "El plan, semana por semana" }),
      h("p", { class: "muted", text: "Cada semana tiene siete sesiones. Las completadas se pueden repetir; las siguientes se abren en orden y cada semana termina con un mini examen. Por ahora están listas las semanas 1 a " + D.READY + "." })));
    D.PHASES.forEach(function (ph) {
      var det = h("details", { class: "phase phase-" + ph.n, open: cw >= ph.from && cw <= ph.to || (cw > NW && ph.n === 3) },
        h("summary", null, h("h3", { text: ph.title }),
          h("div", { class: "phase-meta" }, h("b", { text: "Semanas " + ph.from + "–" + ph.to }), h("span", { text: ph.dates }), h("span", { text: "Toca para ver u ocultar" })),
          h("p", { class: "small", text: ph.goal })));
      for (var w = ph.from; w <= ph.to; w++) {
        var wk = D.WEEKS[w - 1], done = w < cw, now = w === cw;
        det.appendChild(h("div", { class: "week" + (now ? " is-now" : "") },
          h("div", { class: "week-num" }, h("span", { text: "Sem " + w }),
            done ? h("span", { class: "pill pill-ok", text: "Hecha" }) : now ? h("span", { class: "pill pill-ink", text: "Ahora" }) : wk.t === "m" ? h("span", { class: "pill pill-warn", text: "Simulacro" }) : wk.t === "r" ? h("span", { class: "pill", text: "Repaso" }) : null),
          h("div", { class: "week-body" }, h("span", { class: "g", text: wk.g }), h("span", { class: "v", text: (wk.v ? wk.v + " · " : "") + wk.s }), done || now ? daysGrid(w) : null)));
      }
      root.appendChild(det);
    });
  }
  function renderVocab(root) {
    var cards = allCards(), due = dueCards(), t = today();
    if (ui.review) {
      var area = h("div", { class: "stack" });
      append(root, [h("div", { class: "row" }, h("h2", { class: "grow", text: "Repaso de vocabulario" }), h("button", { type: "button", class: "btn btn-ghost btn-small", text: "Salir", onclick: function () { ui.review = false; render(); } })), area]);
      return runReview(area, due.slice(0, 20), function (r) {
        ui.review = false; toast("Repaso terminado: " + r.right + " de " + r.total + " a la primera."); render();
      });
    }
    root.appendChild(h("div", { class: "card hero" }, h("h2", { text: "Tu vocabulario" }),
      h("p", { text: cards.length ? "Tienes " + cards.length + " palabras. Hoy toca repasar " + due.length + "." : "Aquí se guardan las palabras de cada sesión. Aparecerán cuando completes la primera." }),
      h("p", { class: "muted small", text: "Cada palabra vuelve justo antes de que la olvides: al día siguiente, y luego a los 2, 4, 8, 16 y 30 días. Si fallas, empieza de nuevo." }),
      h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: due.length ? "Repasar " + Math.min(20, due.length) + " palabras" : "Nada por repasar hoy", disabled: !due.length, onclick: function () { ui.review = true; render(); } }))));
    Object.keys(S.vocab).sort().reverse().forEach(function (wk) {
      var list = S.vocab[wk].cards; if (!list.length) return;
      root.appendChild(h("div", { class: "card" }, h("h3", { text: "Semana " + Number(wk.slice(1)) }),
        h("ul", { class: "words" }, list.map(function (c, i) {
          return h("li", null, audioBtn(c.en, "Oír", { voice: i }) || h("span"),
            h("div", null, h("span", { class: "en", text: c.en }), " · ", c.es,
              h("span", { class: "ex", text: (c.box >= 4 ? "Dominada" : "Nivel " + c.box + " de 6") + " · " + (c.due <= t ? "toca hoy" : "próximo repaso: " + c.due.split("-").reverse().join("/")) })));
        }))));
    });
  }

  // ---------- render y arranque
  function route() { var r = location.hash.replace("#", ""); return ["hoy", "plan", "vocabulario", "guia"].indexOf(r) >= 0 ? r : "hoy"; }
  function render() {
    var r = route(), view = document.getElementById("view"), guia = document.getElementById("guia");
    document.querySelectorAll(".tabs a").forEach(function (a) { if (a.getAttribute("data-tab") === r) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    guia.hidden = r !== "guia"; view.hidden = r === "guia"; view.textContent = "";
    if (r === "guia") { var bk = document.getElementById("backup"); bk.textContent = ""; bk.appendChild(backupCard()); return; }
    if (r === "plan") return renderPlan(view);
    if (r === "vocabulario") return renderVocab(view);
    if (ui.busy) return void view.appendChild(h("div", { class: "card" }, h("div", { class: "row" }, h("span", { class: "spin" }), h("span", { text: ui.busy }))));
    if (ui.missing) return void view.appendChild(missingCard(ui.missing));
    if (ui.session) return renderSession(view);
    renderHome(view);
  }
  window.addEventListener("hashchange", function () { Voice.stop(); ui.missing = route() === "hoy" ? ui.missing : 0; render(); });
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); ui.prompt = e; if (!ui.session) render(); });
  window.addEventListener("appinstalled", function () { ui.prompt = null; toast("Lista. Ábrela desde su ícono para empezar."); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) Voice.stop(); });
  if (Voice.ok()) window.speechSynthesis.getVoices();
  if (!ANDROID && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(noop);
  document.getElementById("nuevas").textContent = NEWS;
  load(); render();
  var cur = currentId();
  if (cur) getWeek(parseId(cur).w).then(function () { if (!ui.session && !ui.busy && route() === "hoy") render(); }, noop);
})();
