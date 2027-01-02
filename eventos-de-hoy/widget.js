const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000, HOUR = 3600000, MIN = 60000, EVERY = 30;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

// Flat yellow day, dark ink, and one warm accent for the sun and the wait that is left.
const ground = { light: "#F3D350", dark: "#2F2601" }, ink = { light: "#261F01", dark: "#F7F2DF" }, gray = { light: "#261F01CC", dark: "#F7F2DFB8" };
const sun = { light: "#B93500", dark: "#F3D350" }, track = { color: ink, opacity: 0.2 };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
const second = (s, font, o = {}) => t(s, font, "regular", { color: gray, ...o });
const base = { containerBackground: { linear: [ground, ground] }, tint: sun, color: ink, lineGap: 3, padding: 4, ...FULL };

const EVENT = /^https:\/\/www\.google\.com\/calendar\/event\?/, safe = u => (EVENT.test(u) && !/[\\\s]/.test(u) ? String(u) : "");
// A to-do of the day: its title starts with "Pendiente:", "Recordatorio:" or "Tarea:", or it has an hour and is marked as free.
const MARK = /^\s*(pendiente|recordatorio|tarea)s?\s*[:\-–]\s*/i, isFree = e => /free$/i.test(e.availability || "") || e.transparency === "transparent";
// Timed events have a and b in ms, all-day events have d0 and d1 (d1 is the first day after).
const rowsOf = ({ data: d }, zone) => {
  if (d && d.timeZone && d.events === undefined && !d.nextPageToken) return [];
  if (!d || !Array.isArray(d.events)) throw new Error("list_events gave another shape");
  return d.events.filter(e => e && e.status !== "cancelled" && /^(default|from_?gmail)$/i.test(e.eventType || "default") && !e.attendees?.some?.(p => p?.self && /^declined$/i.test(p.responseStatus)))
    .map(e => {
      const name = String(e.summary || "Sin título"), title = (name.replace(MARK, "") || name).slice(0, 120), open = safe(e.htmlLink), a = Date.parse(e.start?.dateTime), b = Date.parse(e.end?.dateTime);
      const it = { title, open, ...(MARK.test(name) || (a && isFree(e)) ? { todo: String(e.id || name) } : {}) };
      if (a && b >= a) return { ...it, a, b };
      const d0 = dayOf(e.start?.date, zone), d1 = dayOf(e.end?.date, zone);
      return d0 ? { ...it, all: true, d0, d1: d1 > d0 ? d1 : d0 + 1 } : null;
    }).filter(Boolean);
};

// All that render() needs: what is next today, what is on now, and the rows in order.
const plan = ctx => {
  const { now, timeZone: zone, state: s } = ctx, today = dayOf(now, zone), day = x => dayOf(x, zone), at = e => (e.all ? e.d0 : day(e.a));
  const isDone = e => !!e.todo && !!s.done?.[e.todo], inDay = e => (e.all ? e.d0 <= today && e.d1 > today : day(e.a) === today), byHour = (x, y) => (x.a || Infinity) - (y.a || Infinity) || 0;
  const all = s.events.filter(e => !e.all || e.todo || settingsOf(ctx).showAllDayEvents), timed = all.filter(e => !e.all).sort(byHour);
  const todos = all.filter(e => e.todo && inDay(e)).sort(byHour), open = todos.filter(e => !isDone(e));
  const coming = timed.filter(e => e.a > now && inDay(e) && !isDone(e)), next = coming[0], on = timed.filter(e => !e.todo && e.a <= now && e.b > now);
  const events = [...new Set([...on, ...coming.filter(e => !e.todo), ...all.filter(e => e.all && !e.todo && inDay(e))])];
  const first = next && !next.todo ? [next, ...events.filter(e => e !== next)] : events;
  const ahead = timed.filter(e => e.a > now && inDay(e));
  const rows = [...new Set([...ahead.slice(0, 1), ...on, ...todos.filter(e => e.a <= now), ...ahead, ...events, ...todos])];   // all of today in 1 list, for the small sizes. A tick moves no row
  const later = all.filter(e => at(e) > today).sort((x, y) => at(x) - at(y) || (x.a || 0) - (y.a || 0));
  return { today, day, next, on, events: first, todos, open, rows, later, after: todos.length ? [] : later, at, isDone, mine: timed.filter(e => day(e.a) === today) };
};
const words = (ctx, p) => {
  const lang = /^es/i.test(ctx.locale) ? ctx.locale : "es", f = formatOf(lang, { hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours === 12, timeZone: ctx.timeZone });
  const hm = x => f.format(new Date(x)).replace(/\s*([ap])\.?\s*m\.?/i, (_, c) => " " + c.toLowerCase() + "m"), bare = x => hm(x).replace(/ [ap]m$/, "");
  const when = e => (p.at(e) <= p.today ? "" : p.at(e) === p.today + 1 ? "Mañana" : sayDay(p.at(e), lang, { weekday: "short", day: "numeric" }).replace(",", ""));
  const span = e => { const m = Math.round((e.b - e.a) / MIN), h = Math.floor(m / 60); return m < 60 ? m + " min" : h + " h" + (m % 60 && h < 10 ? " " + (m % 60) : ""); };
  const live = e => !e.all && !e.todo && e.a <= ctx.now;
  return { lang, hm, bare, when, span, live,
    line: e => (live(e) ? "Ahora" : p.isDone(e) ? "Hecho" : e.todo && e.all && !when(e) ? "Pendiente" : [when(e).split(" ")[0], e.all ? (when(e) ? "" : "Todo el día") : hm(e.a)].filter(Boolean).join(" ")) };
};
// What the top says when there is no countdown.
const status = (ctx, p, w) => (!ctx.state.at ? (ctx.loadError ? ["Hoy", "Sin eventos"] : ["Hoy", "Cargando"]) : p.on.length ? ["Termina", w.hm(Math.max(...p.on.map(e => e.b)))] : p.open.length ? ["Pendientes", p.open.length === 1 ? "Queda 1" : "Quedan " + p.open.length] : ["Hoy", p.mine.length || p.todos.length ? "Nada más" : "Día libre"]);

// The path of the sun: the arc is the day, the disc is now, each dot an event, the thick part is the wait.
const sky = (ctx, p, w, h, k) => {
  const start = new Date(ctx.now).setHours(0, 0, 0, 0), hour = x => (x - start) / HOUR, now = hour(ctx.now);
  const lo = Math.floor(Math.min(7, now, ...p.mine.map(e => hour(e.a)))), hi = Math.ceil(Math.max(21, now, ...p.mine.map(e => hour(e.a))));
  const r = k * 0.5, spot = x => { const a = Math.PI * (x - lo) / (hi - lo); return [w / 2 - Math.cos(a) * (w / 2 - r), h - r - Math.sin(a) * (h - 2 * r)]; };
  const arc = (from, to) => Array.from({ length: 41 }, (_, i) => { const [x, y] = spot(from + (to - from) * i / 40); return [i ? "L" : "M", x / w, y / h]; });
  const disc = (x, d, o) => { const [cx, cy] = spot(x); return Circle({ width: d, height: d, offset: { x: cx - d / 2, y: cy - d / 2 }, ...o }); };
  return { lo: start + lo * HOUR, hi: start + hi * HOUR, view: ZStack({ align: "topLeading", width: w, height: h, label: "Recorrido del día" },
    Path({ d: arc(lo, hi), width: w, height: h, stroke: track, lineWidth: k > 12 ? 3 : 2, lineCap: "round" }),
    p.next ? Path({ d: arc(now, hour(p.next.a)), width: w, height: h, stroke: sun, lineWidth: k > 12 ? 5 : 3, lineCap: "round", ...P }) : null,
    p.mine.slice(0, 12).map(e => disc(hour(e.a), e === p.next ? k * 0.7 : k * 0.5, { fill: ink, opacity: (e.todo ? p.isDone(e) : e.b <= ctx.now) ? 0.4 : 1, ...P })),
    disc(now, k, { fill: sun, accentable: true })) };
};
const left = (ctx, p, font, o = {}) => Text({ timerInterval: [ctx.now, p.next.a], countsDown: true }, { font, weight: "bold", color: ink, monospacedDigit: true, lineLimit: 1, minScale: 0.7, accentable: true, ...P, ...o });
const again = align => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Actualizar", font: 17, color: gray, width: 32, height: 32, frameAlign: align }));
const open = (e, node) => (e.open ? Link(e.open, node) : node);
// A row: a column with the time, then the title on up to 2 or 3 lines.
const wide = (w, p, e, h) => {
  const big = h > 84, size = big ? 20 : h < 56 ? 13 : 15, far = w.when(e), [a, b] = e.all ? (far ? [far, "Todo"] : ["Todo", "el día"]) : [w.hm(e.a), w.live(e) ? "Ahora" : far || w.span(e)];
  return open(e, HStack({ align: "top", spacing: 12, height: h, ...LEFT },
    VStack({ align: "leading", spacing: size > 13 ? 6 : 4, width: big ? 96 : 76, frameAlign: "leading" }, t(a, size, "semibold", P), w.live(e) ? t(b, size, "semibold", { color: sun }) : second(b, size, P)),
    t(e.title, size, "semibold", { lineLimit: big ? 3 : 2, textAlign: "leading", ...LEFT, ...P })));
};
// In small and medium the time leads the title, in one text of 2 lines.
const short = (w, e, h, lines = 2, off) => open(e, VStack({ align: "leading", height: h, ...LEFT }, t((w.line(e) === "Pendiente" || off ? "" : w.line(e) + " · ") + e.title, 13, off ? "regular" : "semibold", { ...P, color: off ? gray : ink, lineLimit: lines, lineGap: lines > 2 ? 0 : 3, textAlign: "leading" })));
const headed = (id, title, rows, button) => { const view = List({ id, spacing: 0 }, Header({ height: 32, padding: { trailing: button ? 32 : 0 } }, t(title, 17, "semibold", { minScale: 0.8, ...LEFT })), rows); return button ? ZStack({ align: "topTrailing", ...FULL }, view, again("trailing")) : view; };
// The tick changes only this widget, never the calendar.
const tick = (p, e) => Button({ action: "tick", args: { id: e.todo } }, Icon(p.isDone(e) ? "check-circle" : "circle", { font: 20, style: p.isDone(e) ? "fill" : "regular", color: p.isDone(e) ? gray : sun, width: 32, height: 32, frameAlign: "leading", label: p.isDone(e) ? "Hecho" : "Por hacer" }));
const todoRow = (ctx, p, w, e, h) => { const off = p.isDone(e), size = h > 84 && e.title.length < 35 ? 20 : h < 56 ? 13 : 15, late = !off && e.a <= ctx.now;
  return HStack({ spacing: 8, height: h, ...LEFT }, tick(p, e), open(e, t(e.title, size, off ? "regular" : "semibold", { color: off ? gray : ink, lineLimit: h > 84 ? 3 : 2, lineGap: size > 13 ? 3 : 0, textAlign: "leading", height: Math.max(32, h - 4), ...LEFT, ...P })), e.a ? t(w.hm(e.a), size, late ? "semibold" : "regular", { color: late ? sun : gray, fixedSize: true, ...P }) : null); };
const eventsTitle = p => (p.events.length ? (p.events.length === 1 ? "Queda 1 evento" : "Quedan " + p.events.length + " eventos") : "Próximos"), todosTitle = p => (!p.open.length ? "Todo hecho" : p.open.length + (p.open.length === 1 ? " pendiente" : " pendientes"));
// Events and to-dos, each under its own title. free: the height for the rows of both.
const split = (p, free, most) => { const e = Math.min(most, p.events.length), n = Math.min(p.todos.length, Math.floor((free - e * 48) / 36)), th = n * 36, eh = Math.min(98, Math.floor((free - th) / e)); return { eh, th, rest: free - th - eh * e, e }; };
const both = (ctx, p, w, c) => [VStack({ height: 32 + c.eh * c.e, maxWidth: "infinity" }, headed("events", eventsTitle(p), p.events.map(e => wide(w, p, e, c.eh)), true)),
  VStack({ height: 32 + c.th, maxWidth: "infinity" }, headed("todos", todosTitle(p), p.todos.map(e => todoRow(ctx, p, w, e, 36))))];
// The arc with the time left inside it.
const top = (ctx, p, w, width, h) => {
  if (h < 120) { const [note, big] = status(ctx, p, w), side = 148; return HStack({ align: "top", spacing: 16, width, height: h }, VStack({ align: "leading", spacing: 2, width: side, frameAlign: "leading" }, second(p.next ? "Faltan" : note, 15), p.next ? left(ctx, p, 34, LEFT) : t(big, 28, "bold", { minScale: 0.7, accentable: true, ...LEFT })), sky(ctx, p, width - side - 16, h - 14, 18).view); }
  const s = sky(ctx, p, width, h - 22, 18), [note, big] = status(ctx, p, w);
  return ZStack({ align: "topLeading", width, height: h }, s.view,
    HStack({ align: "bottom", width, height: h }, second(w.hm(s.lo), 13, { width: 60, frameAlign: "leading" }),
      VStack({ spacing: 2, ...FULL, frameAlign: "bottom", padding: { bottom: 22 } }, second(p.next ? "Faltan" : note, 15), p.next ? left(ctx, p, 34, { textAlign: "center", maxWidth: "infinity" }) : t(big, 28, "bold", { minScale: 0.7, accentable: true })),
      second(w.hm(s.hi), 13, { width: 60, frameAlign: "trailing" })));
};
// The next 7 days: how many events each one has.
const week = (ctx, p, w, width) => {
  const all = [...p.mine, ...p.later], n = Array.from({ length: 7 }, (_, i) => all.filter(e => (e.all ? e.d0 <= p.today + i && e.d1 > p.today + i : p.at(e) === p.today + i)).length + (i ? 0 : p.rows.filter(e => e.all).length)), most = Math.max(3, ...n), cell = Math.floor(width / 7);
  return VStack({ align: "leading", spacing: 8, height: 92, ...LEFT }, t("Tu semana", 15, "semibold"),
    HStack({ spacing: 0, align: "bottom" }, n.map((v, i) => VStack({ spacing: 4, width: cell }, v ? t(v, 13, "semibold", P) : null,
      Capsule({ width: 10, height: Math.max(10, Math.round(v / most * 24)), fill: v ? (i ? ink : sun) : track, ...P }), second(sayDay(p.today + i, w.lang, { weekday: "short" }).slice(0, 3), 13)))));
};

widget = {
  layout: 2,
  settings: { showAllDayEvents: { title: "Mostrar todo el día", type: "toggle", default: true } },
  initialState: { events: [], at: 0, done: {} },
  refreshMinutes: EVERY,
  leftOut: { small: ["refresh", "tick"] },
  async load(ctx) {
    const from = new Date(ctx.now).setHours(0, 0, 0, 0);
    const r = await connector.call("list_events", { calendarId: "primary", startTime: new Date(from).toISOString(), endTime: new Date(from + 7 * DAY).toISOString(), timeZone: ctx.timeZone, orderBy: "startTime", pageSize: 50 });
    ctx.state.events = rowsOf(r, ctx.timeZone).filter(e => e.all || e.b > from).slice(0, 36);
    ctx.state.at = ctx.now;
  },
  timeline(ctx) {
    const edges = ctx.state.events.filter(e => !e.all && e.b > ctx.now).slice(0, 8).flatMap(e => [e.a, e.b]), hours = [1, 2, 3, 4, 5, 6].map(i => ctx.now + i * HOUR);
    return [...new Set([...edges, ...hours, new Date(ctx.now).setHours(24, 0, 1, 0)])].filter(x => x > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: {} }));
  },
  relevantNow(ctx) { return ctx.state.events.some(e => !e.all && ctx.now >= e.a - 30 * MIN && ctx.now < e.a + 10 * MIN); },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    tick(ctx, { id }) {
      const done = Object.fromEntries(Object.entries(ctx.state.done ?? {}).filter(([, when]) => ctx.now - when < 30 * DAY));
      if (done[id]) delete done[id]; else done[id] = ctx.now;
      ctx.state.done = done;
    },
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const p = plan(ctx), w = words(ctx, p); return VStack({ spacing: 0 }, Icon("calendar", { font: 15, label: "Próximo evento" }), t(p.next ? w.bare(p.next.a) : p.on.length ? "Ahora" : p.open.length ? p.open.length + " pend." : "Libre", 15, "semibold", { color: "primary", minScale: 0.6, ...P })); },
    rectangular: ctx => {
      const p = plan(ctx), w = words(ctx, p), [note, big] = status(ctx, p, w), left2 = p.rows.filter(e => !p.isDone(e)), two = (left2.length ? left2 : p.later).slice(0, 2);
      const mark = e => (w.live(e) ? "Ahora" : e.all ? w.when(e) || (e.todo ? "•" : "Hoy") : w.when(e) ? w.when(e) + " " + w.bare(e.a) : w.bare(e.a));
      const say = e => mark(e) + " " + e.title, rows = two.every(e => say(e).length < 18) ? two : two.slice(0, 1);   // a long title takes both lines
      return VStack({ align: "leading", spacing: 0, ...LEFT },
        p.next ? HStack({ spacing: 4, ...LEFT }, Text("Faltan", { font: 15, weight: "semibold", fixedSize: true }), left(ctx, p, 15, { color: "primary", weight: "semibold", ...LEFT })) : Text(note + " " + big.toLowerCase(), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.8 }),
        rows.map(e => Text(say(e), { font: 15, lineLimit: rows.length > 1 ? 1 : 2, textAlign: "leading", ...P })));
    },
    inline: ctx => {
      const p = plan(ctx), w = words(ctx, p), [note, big] = status(ctx, p, w);
      if (!p.next) return Text(note + " " + big.toLowerCase());
      const s = p.next.title, cut = s.length > 14 ? s.slice(0, 13).trim() + "…" : s;
      return HStack(Text(cut, P), Text({ date: p.next.a, style: "timer" }, P));
    },
  },
  render(ctx) {
    const f = ctx.family, p = plan(ctx), w = words(ctx, p), [note, big] = status(ctx, p, w), W = ctx.width - 40, H = ctx.height - 40;
    if (f === "small") {
      const rows = [...new Set([...(p.next ? [p.next] : []), ...p.rows.filter(e => !p.isDone(e)), ...p.rows, ...p.after])], paged = rows.length > 1;
      return VStack({ ...base, align: "leading", spacing: 0 },
        HStack({ spacing: 8, height: 20, maxWidth: "infinity" }, second(p.next ? "Faltan" : note, 13, { ...LEFT, minScale: 0.8 }), sky(ctx, p, p.next ? 56 : 32, 20, 9).view),
        rows.length ? List({ id: "events", spacing: 0 }, Header({ height: 32 }, p.next ? left(ctx, p, paged ? 20 : 28, LEFT) : t(big, 15, "bold", { minScale: 0.87, accentable: true, ...LEFT })),
          rows.map(e => VStack({ align: "leading", spacing: 6, lineGap: 0, height: H - 52, ...LEFT }, second(w.line(e), 13, P), open(e, t(e.title, 13, "semibold", { ...P, lineLimit: 3, textAlign: "leading", height: 48, maxWidth: "infinity", frameAlign: "topLeading" })))))
          : VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "bottomLeading" }, t(big, 20, "bold", { minScale: 0.8, accentable: true }), second(ctx.state.at ? "Semana sin eventos" : "Google Calendar", 13, { minScale: 0.8 })));
    }
    const rows = [...p.rows, ...p.after];
    if (f === "medium") {
      const col = 112, n = Math.min(2, rows.length), h = Math.floor((H - 32) / (n || 1));
      return HStack({ ...base, align: "top", spacing: 16 },
        VStack({ align: "leading", spacing: 0, width: col, height: H }, sky(ctx, p, col, 56, 14).view, Spacer({ minLength: 0 }), second(p.next ? "Faltan" : note, 15),
          p.next ? left(ctx, p, 28, LEFT) : t(big, big.length > 9 ? 17 : 20, "bold", { height: 34, accentable: true, ...LEFT })),
        ZStack({ align: "topTrailing", ...FULL }, rows.length ? List({ id: "events", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(p.rows.length ? "Hoy" : "Luego", 15, "semibold", { minScale: 0.87, ...LEFT })), rows.map(e => (e.todo && p.todos.includes(e) ? HStack({ spacing: 4, height: h, ...LEFT }, tick(p, e), short(w, e, h, n > 1 ? 2 : 4, p.isDone(e))) : short(w, e, h, n > 1 ? 2 : 4))))
          : VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "bottomLeading" }, t(ctx.state.at ? "Semana sin eventos" : "Google Calendar", 15, "semibold"), second("Próximos 7 días", 13)), again("trailing")));
    }
    // The arc takes what few rows leave.
    const fit = room => { const solo = p.todos.length > 0 && !p.events.length, n = Math.min(f === "large" ? 4 : 5, solo ? p.todos.length : rows.length), rest = room - 44, arc = !n ? room - 88 : f === "large" && n > 2 ? 82 : Math.min(184, rest - (n === 1 ? 98 : n * (n > 4 ? 48 : 56))); return { arc, h: Math.floor((rest - arc) / (n || 1)) }; };
    const none = h => VStack({ spacing: 4, height: h, maxWidth: "infinity" }, t(ctx.state.at ? "Semana sin eventos" : "Google Calendar", 17, "semibold"), second("Próximos 7 días", 15));
    const solo = p.todos.length > 0 && !p.events.length, duo = p.todos.length > 0 && !solo;
    const under = h => (solo ? headed("todos", todosTitle(p), p.todos.map(e => todoRow(ctx, p, w, e, h)), true) : rows.length ? headed("events", eventsTitle(p), rows.map(e => wide(w, p, e, h)), true) : ZStack({ align: "topTrailing", ...FULL }, none(76), again("trailing")));
    if (f === "extraWide") {
      const c = Math.floor((W - 32) / 2), n = Math.min(5, rows.length) || 1;
      return HStack({ ...base, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 24, width: c, height: H }, top(ctx, p, w, c, H - 116), week(ctx, p, w, c)),
        VStack({ width: c, height: H, spacing: 12 }, duo ? both(ctx, p, w, split(p, H - 76, 3)) : under(Math.min(98, Math.floor((H - 32) / n)))));
    }
    const room = f === "large" ? H : H - 104, head = f === "large" ? 62 : 82;
    if (duo) { const c = split(p, room - head - 88, f === "large" ? 2 : 3); return VStack({ ...base, align: "leading", spacing: 12 }, top(ctx, p, w, W, head + c.rest), both(ctx, p, w, c), f === "large" ? null : week(ctx, p, w, W)); }
    const { arc, h } = fit(room);
    return VStack({ ...base, align: "leading", spacing: 12 }, top(ctx, p, w, W, arc), under(h), f === "large" ? null : week(ctx, p, w, W));
  },
};
