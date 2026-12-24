// What's on: the thing that runs or comes next, the calendar on the wall, and the seasons. On the start page only one line of it.
// A season that hasn't begun has no name here: the service doesn't know it either until the day comes.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el, site = window.SITE || {};
  var DAY = 86400, HOME = "America/Phoenix";
  var KIND = { season: "Season", pack: "Update", holiday: "Holiday", vote: "Election", war: "District War", pay: "Bonus day", fish: "Bonus", race: "Bonus", xp: "Bonus" };
  var PICTURE = ["run", "drive", "rob", "fish", "drive", "bet", "fight", "fish", "own", "rob", "run", "own"];     // January to December
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var page = document.querySelector("[data-whats-on]"), line = document.querySelector("[data-next]");
  var told = null, dates = [], past = [], edge = Infinity;

  function now() { return Date.now() / 1000; }
  function find(name) { return document.querySelector("[data-" + name + "]"); }

  // ---- Words and hours. In the visitor's own zone, or in Arizona's when one is named. ------------------------------------

  function say(seconds, how, zone, tongue) { return new Intl.DateTimeFormat(tongue || "en-GB", Object.assign({ timeZone: zone }, how)).format(new Date(seconds * 1000)).replace(/\s/g, " "); }
  function hour(seconds, zone) { return say(seconds, { hour: "numeric", minute: "2-digit", hour12: true }, zone, "en-US").replace(":00", "").toLowerCase(); }
  function day(seconds, zone, year) { return say(seconds, Object.assign({ weekday: year ? undefined : "long", day: "numeric", month: "long" }, year ? { year: "numeric" } : {}), zone).replace(",", ""); }
  // "12 am" at the end of something is the midnight of the day before.
  function until(seconds, zone) { return hour(seconds, zone) === "12 am" ? { day: day(seconds - 1, zone), hour: "midnight" } : { day: day(seconds, zone), hour: hour(seconds, zone) }; }
  function span(one, zone, whole) {
    var first = day(one.from, zone) + ", " + hour(one.from, zone), end = one.to && until(one.to, zone);
    var text = !end ? first : first + " to " + (end.day === day(one.from, zone) ? "" : end.day + ", ") + end.hour;
    return whole ? text : text.replace(/([SMTWF][a-z]{2})[a-z]*day (\d+ [A-Z][a-z]{2})[a-z]*/g, "$1 $2");       // Fri 8 Jan
  }
  function both(one) {
    var here = span(one), there = span(one, HOME);
    return el("p", { "class": "on-when" }, el("b", { text: here }), here === there ? null : el("span", { text: "In Arizona: " + there }));
  }
  function left(seconds) {
    var days = Math.floor(seconds / DAY), hours = Math.floor(seconds / 3600) % 24, minutes = Math.floor(seconds / 60) % 60;
    if (days) return KRP.many(days, "day") + (hours && days < 10 ? ", " + KRP.many(hours, "hour") : "");
    return hours ? KRP.many(hours, "hour") + (minutes ? ", " + KRP.many(minutes, "minute") : "") : seconds < 60 ? "less than a minute" : KRP.many(minutes, "minute");
  }

  // ---- The dates. ----------------------------------------------------------------------------------------------------------

  // The boosts are told apart by what the game calls them; a kind we don't know yet looks like a boost.
  function sign(one) {
    if (one.kind !== "boost" && KIND[one.kind]) return one.kind;
    return /pay/.test(one.id) ? "pay" : /fish/.test(one.id) ? "fish" : /race/.test(one.id) ? "race" : "xp";
  }
  function mark() { return el("i", { "class": "cal-sign", "aria-hidden": "true" }); }
  function name(one) { return one.kind === "season" ? "Season " + one.number + (one.name ? ": " + one.name : "") : one.name; }
  function begun(one) { return one.from <= now() && !one.locked; }

  // What the game says, and the two dates that stand in site.js anyway. Season 1 is no secret, only the ones after it are.
  function gather() {
    var list = ((told && told.dates) || []).filter(function (one) { return (!one.to || one.to > now()) && (one.kind !== "season" || one.number !== null); });
    var beta = Date.parse(site.beta || "") / 1000, opens = Date.parse(site.opens || "") / 1000;
    var first = { kind: "season", id: "season-1", number: 1, from: opens, to: null, locked: false, name: "Welcome to Gilbertia", line: "The city opens for everybody.", gives: [], chapters: [], cover: "img/season-1.webp" };
    if (opens > now()) {
      var known = list.filter(function (one) { return one.kind === "season" && one.number === 1; })[0];
      if (known) list[list.indexOf(known)] = Object.assign(first, { from: known.from, to: known.to }); else list.push(first);
      if (beta) list.push({ kind: "pack", id: "beta", name: "The beta for members", line: "The city is for members. Everybody else can connect too, and waits on a roof above it.", from: beta, to: opens, gives: [], chapters: [] });
    }
    dates = list.sort(function (a, b) { return a.from - b.from || (a.id < b.id ? -1 : 1); });
    // A season that ended since the last answer is one of the past already.
    past = ((told && told.past) || []).concat(((told && told.dates) || []).filter(function (one) { return one.kind === "season" && one.number !== null && !one.locked && one.to && one.to <= now(); }));
    edge = Math.min.apply(null, dates.reduce(function (all, one) { return all.concat(one.from, one.to || Infinity); }, [Infinity]).filter(function (when) { return when > now(); }));
  }
  // The loudest thing: a season in its first three days, then what ends within a week, soonest first. Else whatever begins next.
  function top(list) {
    var on = list.filter(begun);
    var loud = on.filter(function (one) { return one.kind === "season" ? now() - one.from < 3 * DAY : one.id !== "beta" && one.to - now() < 7 * DAY; });
    loud.sort(function (a, b) { return (b.kind === "season") - (a.kind === "season") || a.to - b.to || b.from - a.from; });
    return loud[0] || list.filter(function (one) { return !begun(one); })[0] || on[0];
  }
  function gives(one) {
    return one.gives && one.gives.length ? el.apply(null, ["ul", { "class": "on-gives" }].concat(one.gives.map(function (text) { return el("li", { text: text }); }))) : null;
  }

  // ---- On top. ---------------------------------------------------------------------------------------------------------------

  var parts = null, end = 0;
  function two(n) { return n < 10 ? "0" + n : String(n); }
  function tick() {
    if (!parts) return;
    var more = Math.max(0, Math.ceil(end - now()));
    parts.soon.hidden = more > 0;
    parts.clock.hidden = more === 0;
    [Math.floor(more / DAY), two(Math.floor(more / 3600) % 24), two(Math.floor(more / 60) % 60), two(more % 60)].forEach(function (text, i) {
      if (parts.b[i].textContent !== String(text)) { parts.b[i].textContent = text; parts.b[i].nextSibling.data = [" day", " hour", " min", " sec"][i] + (i < 2 && +text !== 1 ? "s" : ""); }
    });
  }
  function big() {
    var one = top(dates), on = one && begun(one), box = find("top");
    if (!one) return;
    end = on ? one.to || 0 : one.from;
    parts = { b: [0, 1, 2, 3].map(function () { return el("b"); }), soon: el("p", { "class": "on-soon", text: "Any moment now.", hidden: "" }) };
    parts.clock = el.apply(null, ["div", { "class": "clock on-clock", role: "timer", "aria-label": on ? "Time left" : "Until it begins" }].concat(parts.b.map(function (b, i) { return el("span", null, b, " "); })));
    var rest = dates.filter(function (other) { return other !== one && !(other.kind === "season" && begun(other)); });
    rest = rest.filter(begun).concat(rest.filter(function (other) { return !begun(other); })).slice(0, 4);
    box.replaceChildren(
      el("div", { "class": "on-big", "data-sign": sign(one) }, mark(),
        el("p", { "class": "on-kind" }, on ? (one.kind === "season" ? "It has begun" : "On now") : "Next"),
        el("h2", { text: name(one) }),
        one.line ? el("p", { "class": "on-line", text: one.line }) : null,
        gives(one),
        end ? el("p", { "class": "on-until", text: on ? "Ends in" : "Begins in" }) : null, end ? parts.clock : null, end && !on ? parts.soon : null,
        both(one)),
      rest.length ? el("div", { "class": "on-rest" }, el("h3", { text: "Also in the calendar" }), el.apply(null, ["ol", null].concat(rest.map(function (other) {
        return el("li", { "data-sign": sign(other) }, mark(), el("b", { text: name(other) }), el("span", { text: begun(other) ? "On now, until " + until(other.to).day : day(other.from) + ", " + hour(other.from) }));
      })))) : null);
    if (!end) parts = null;
    tick();
  }

  // ---- The calendar on the wall, and the same as a list on a phone. -------------------------------------------------------------

  var month = null, pinned = null, all = false;       // month: how many months from this one on

  // Days as whole numbers, on the visitor's calendar: that way no hour of summer time gets lost between them.
  function number(seconds) { var d = new Date(seconds * 1000); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }
  function weekday(no) { return (no + 4) % 7; }       // the first day of 1970 was a Thursday
  function reach(one) { var from = number(one.from); return { one: one, from: from, to: one.kind === "season" || !one.to ? from : Math.max(from, number(one.to - 6 * 3600)) }; }       // what ends in the small hours belongs to the evening before
  function months() {
    var today = new Date(Date.now()), last = dates.reduce(function (most, one) { return one.kind === "season" && one.number !== 1 ? most : Math.max(most, one.from); }, now()), d = new Date(last * 1000);
    return (d.getFullYear() - today.getFullYear()) * 12 + d.getMonth() - today.getMonth();
  }
  function note() {
    var one = dates.filter(function (one) { return one.id === pinned; })[0];
    return el("div", { "class": "wall-note" + (one ? "" : " wall-hint"), "aria-live": "polite", "data-sign": one ? sign(one) : null }, one ? null : el("p", { text: "Press a line, and it gets pinned here." }),
      one ? el("p", { "class": "on-kind" }, mark(), KIND[sign(one)]) : null, one ? el("h3", { text: name(one) + (one.kind === "season" && !begun(one) ? (one.name ? "" : " begins") : "") }) : null,
      one && one.line ? el("p", { text: one.line }) : null, one ? gives(one) : null,
      one ? both(one.kind === "season" ? { from: one.from } : one) : null);
  }
  function pin(id) {
    pinned = pinned === id ? null : id;
    var old = find("month").querySelector(".wall-note");
    KRP.each(".wall-bar", function (bar) { bar.setAttribute("aria-pressed", String(bar.dataset.id === pinned)); });
    old.className = note().className;
    if (pinned) old.dataset.sign = note().dataset.sign; else delete old.dataset.sign;
    old.replaceChildren.apply(old, Array.prototype.slice.call(note().childNodes));
  }
  function sheet() {
    var today = number(now()), d = new Date(Date.now()), first = Date.UTC(d.getFullYear(), d.getMonth() + month, 1) / 864e5, last = Date.UTC(d.getFullYear(), d.getMonth() + month + 1, 0) / 864e5;
    var when = new Date(first * 864e5), called = say(first * DAY, { month: "long" }, "UTC"), spans = dates.map(reach), weeks = [];
    for (var sunday = first - weekday(first); sunday <= last; sunday += 7) {
      var lanes = [], row = el("div", { "class": "wall-week" });
      for (var no = sunday; no < sunday + 7; no++) {
        var inside = no >= first && no <= last, cell = el("span", { "class": "wall-day" + (!inside ? " blank" : no < today ? " gone" : no === today ? " today" : ""), "aria-hidden": "true" }, inside ? el("b", { text: no - first + 1 }) : null);
        cell.style.gridColumn = no - sunday + 1;
        row.append(cell);
      }
      spans.filter(function (it) { return Math.max(it.from, first, sunday) <= Math.min(it.to, last, sunday + 6); })
        .sort(function (a, b) { return a.from - b.from || b.to - a.to; }).forEach(function (it) {
          var from = Math.max(it.from, first, sunday), to = Math.min(it.to, last, sunday + 6), lane = 0, one = it.one;
          while (lanes[lane] >= from) lane++;
          lanes[lane] = to;
          var starts = it.from === from || from === first && it.from < first;        // the rest of a long one is only a picture of it
          var bar = el("button", { type: "button", "class": "wall-bar" + (it.from === from ? " starts" : "") + (it.to === to ? " ends" : ""), "data-sign": sign(one), "data-id": one.id, "aria-pressed": String(one.id === pinned),
            "aria-label": starts ? name(one) + (one.kind === "season" ? " begins, " + day(one.from) + ", " + hour(one.from) : ", " + span(one, undefined, true)) : null, "aria-hidden": starts ? null : "true", tabindex: starts ? null : "-1" },
            mark(), el("span", { text: one.kind === "season" ? "Season " + one.number : one.name }));
          bar.style.gridColumn = (from - sunday + 1) + " / " + (to - sunday + 2);
          bar.style.gridRow = String(lane + 2);
          bar.addEventListener("click", function () { pin(one.id); });
          row.append(bar);
        });
      row.style.gridTemplateRows = "2.1rem" + (lanes.length ? " repeat(" + lanes.length + ", auto)" : "") + " minmax(.4rem, 1fr)";
      weeks.push(row);
    }
    var names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (text) { return el("span", { text: text }); });
    return el("div", { "class": "wall-sheet" },
      el("div", { "class": "wall-picture" }, el("img", { src: "img/panel-" + PICTURE[when.getUTCMonth()] + ".webp", width: 600, height: 1200, alt: "", loading: "lazy" }), el("p", { "class": "wall-name" }, el("b", { text: called }), el("span", { text: when.getUTCFullYear() })), note()),
      el.apply(null, ["div", { "class": "wall-grid", role: "group", "aria-label": called + " " + when.getUTCFullYear() }, el.apply(null, ["div", { "class": "wall-names", "aria-hidden": "true" }].concat(names))].concat(weeks)));
  }
  function wall(turned) {
    var hang = find("month"), most = months(), old = hang.querySelector(".wall-sheet");
    month = Math.min(Math.max(month || 0, 0), most);
    hang.replaceChildren(sheet());
    KRP.each("[data-turn]", function (button) { button.disabled = button.dataset.turn < 0 ? month === 0 : month === most; });
    if (turned > 0 && old && !calm.matches) {        // the old sheet is torn off
      old.classList.add("torn");
      old.setAttribute("aria-hidden", "true");
      old.inert = true;
      old.addEventListener("animationend", function () { old.remove(); });
      hang.append(old);
    }
  }
  KRP.each("[data-turn]", function (button) {
    button.addEventListener("click", function () {
      month += +button.dataset.turn;
      wall(+button.dataset.turn);
      find("said").textContent = find("month").querySelector(".wall-grid").getAttribute("aria-label");
    });
  });

  function days() {
    var list = dates.filter(function (one) { return one !== top(dates) && (one.kind !== "season" || !begun(one)); }), most = 7, groups = [];
    var near = list.filter(function (one) { return one.kind !== "season" || one.number === 1 || one.from < now() + 70 * DAY; });
    (all ? near : near.slice(0, most)).forEach(function (one) {
      var key = begun(one) ? "now" : number(one.from), last = groups[groups.length - 1];
      if (!last || last.key !== key) groups.push(last = { key: key, from: one.from, of: [] });
      last.of.push(one);
    });
    var box = find("days"), button = find("all");
    box.replaceChildren.apply(box, groups.map(function (group) {
      var on = group.key === "now";
      return el("li", { "class": on ? "on-days-now" : null },
        el("p", { "class": "on-date" }, on ? el("b", { text: "Now" }) : el("b", { text: say(group.from, { day: "numeric" }) }), on ? null : el("span", { text: say(group.from, { weekday: "short" }) + ", " + say(group.from, { month: "long" }) })),
        el.apply(null, ["ul", null].concat(group.of.map(function (one) {
          return el("li", { "data-sign": sign(one) }, mark(), el("h3", { text: name(one) + (one.kind === "season" ? " begins" : "") }), one.line ? el("p", { text: one.line }) : null, gives(one), both(one.kind === "season" ? { from: one.from } : one));
        }))));
    }));
    button.hidden = all || near.length <= most;
    button.textContent = "Show all " + near.length;
  }

  // ---- The seasons. ----------------------------------------------------------------------------------------------------------------

  var chosen = null, covered = {}, placed = false;
  function cloth() { return el("img", { "class": "sheet", src: "img/sheet.webp", width: 480, height: 670, alt: "" }); }
  function face(one) {
    if (one.cover) return el("img", { src: one.cover, width: 640, height: 960, loading: "lazy", alt: "" });
    var plain = el("span", { "class": "cover-plain", "aria-hidden": "true" }, el("b", { text: one.number }));
    (one.look || []).forEach(function (colour, i) { plain.style.setProperty(i ? "--two" : "--one", colour); });
    return plain;
  }
  function when(one) { return one.to && one.to <= now() ? "It is over" : begun(one) ? "On now" : "From " + day(one.from, undefined, true); }
  function details(one) {
    var box = find("season");
    if (!one) return box.replaceChildren();
    var stood = one.to ? day(one.from, undefined, true) + " to " + day(one.to - 1, undefined, true) : "From " + day(one.from, undefined, true);
    box.replaceChildren(el("div", { "class": "season-say" }, el("div", null, el("h3", { text: name(one) }), one.line ? el("p", { "class": "lead", text: one.line }) : null, el("p", { "class": "note", text: stood })),
      one.chapters && one.chapters.length ? el("div", null, el("h4", { text: one.to && one.to <= now() ? "What happened" : "What has happened so far" }), el.apply(null, ["ol", null].concat(one.chapters.map(function (chapter) {
        return el("li", null, el("span", { text: "Week " + chapter.week }), el("b", { text: chapter.name }));
      })))) : null));
  }
  function covers() {
    var mine = dates.filter(function (one) { return one.kind === "season"; }), running = mine.filter(begun)[0];
    var open = past.concat(mine.filter(function (one) { return !one.locked; })), list = past.concat(mine), row = find("covers"), strip = row.scrollLeft;
    var shown = open.filter(function (one) { return one.number === chosen; })[0] || running || open[open.length - 1];
    chosen = shown ? shown.number : null;
    // Without a word from the city we only know that there is more to come, not when.
    if (mine.length === 1 && mine[0].from > now()) for (var more = 2; more < 7; more++) list.push({ number: more, locked: true });
    list = list.slice(0, past.length + 6);
    row.replaceChildren.apply(row, list.map(function (one) {
      if (one.locked) {
        covered[one.number] = true;
        return el("li", { "class": "cover locked" }, el("div", { "class": "cover-art" }, cloth()),
          el("p", null, el("b", { text: "Season " + one.number }), el("span", { text: !one.from ? "Still a secret" : one.from > now() ? "A secret until " + day(one.from, undefined, true) : "Any moment now" })));
      }
      var art = el("div", { "class": "cover-art" }, face(one));
      if (covered[one.number]) {         // it was under its sheet a moment ago, and somebody is looking
        delete covered[one.number];
        chosen = one.number;
        shown = one;
        find("said").textContent = name(one) + ". It has begun.";
        if (!calm.matches) {
          var off = cloth();
          off.classList.add("falls");
          off.addEventListener("animationend", function () { off.remove(); });
          art.append(off);
        }
      }
      var button = el("button", { type: "button", "data-id": one.number }, art, el("b", { text: "Season " + one.number }), el("strong", { text: one.name }), el("span", { text: when(one) }));
      button.addEventListener("click", function () { chosen = one.number; choose(); details(one); });
      return el("li", { "class": "cover" }, button);
    }));
    function choose() { [].forEach.call(row.querySelectorAll("button"), function (button) { button.setAttribute("aria-pressed", String(+button.dataset.id === chosen)); }); }
    choose();
    details(shown);
    row.scrollLeft = strip;
    if (!placed && told) {          // begin at the one that runs, with a corner of the one before
      placed = true;
      if (running && past.length) row.scrollLeft = row.children[past.length].offsetLeft - row.firstChild.offsetLeft - row.firstChild.offsetWidth * .4;
    }
  }

  // ---- Put it in my calendar. -----------------------------------------------------------------------------------------------------------

  function take() {
    var button = find("copy"), text = find("address"), to = location.host + "/demo/kingdomrp/calendar.ics";
    find("subscribe").href = "webcal://" + to;
    text.replaceChildren(location.protocol + "//" + location.host, el("wbr"), "/demo/kingdomrp/calendar.ics");
    button.addEventListener("click", function () {
      function done(word) { button.textContent = word; setTimeout(function () { button.textContent = "Copy"; }, 2500); }
      function by() { window.getSelection().selectAllChildren(text); done("Marked"); }      // then it is one key to copy it
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text.textContent).then(function () { done("Copied"); }, by); else by();
    });
  }

  // ---- Drawing and asking. ----------------------------------------------------------------------------------------------------------------

  function whole() {
    var active = document.activeElement, place = active && active.closest && active.closest("[data-month], [data-covers]"), id = place && active.dataset.id;
    var real = told && told.dates && told.dates.length, old = told && told.at && now() - told.at > 3600;
    big();
    wall();
    days();
    covers();
    if (id) { var again = place.querySelector('[data-id="' + id + '"]'); if (again) again.focus({ preventScroll: true }); }
    find("wall").hidden = !dates.length;
    find("seasons").hidden = !find("covers").children.length;
    find("take").hidden = !real;
    find("word").textContent = !real ? (dates.length ? "No word from the city yet about anything else. These dates are certain." : "No word from the city right now, so the wall is empty. Look in again later.")
      : old ? "Last heard from the city " + KRP.ago(told.at) + " ago. The dates below are the ones it told us then." : "";
    var zone = find("zone"), here = Intl.DateTimeFormat().resolvedOptions().timeZone, mine;
    // "Central European Time", not "... Standard Time": a date after the clocks change is right, too. An old phone only has the long one.
    ["long", "longGeneric"].forEach(function (how) { try { mine = say(now(), { hour: "numeric", timeZoneName: how }, here, "en-US").replace(/^.*?[AP]M /, ""); } catch (_) { /* it doesn't know that word */ } });
    zone.textContent = hour(now()) + day(now()) === hour(now(), HOME) + day(now(), HOME) ? "All times are Arizona's, and those are yours, too." : "All times are on your clock: " + mine + ". Arizona's stand beside them.";
    zone.hidden = false;
  }
  function short() {
    // The clock above this line counts to the opening already.
    var one = top(dates.filter(function (one) { return one.kind !== "season" || one.number !== 1 || one.from <= now(); })), on = one && begun(one);
    line.hidden = !one || on && !one.to;
    if (line.hidden) return;
    line.dataset.sign = sign(one);
    line.replaceChildren(mark(), el("b", { text: (on ? (one.kind === "season" ? "Just begun: " : "On now: ") : "Next: ") + name(one) }), el("span", { text: on ? left(one.to - now()) + " left" : one.from > now() ? "in " + left(one.from - now()) : "any moment now" }), el("em", { text: "What's on" }));
  }
  function draw() { gather(); if (page) whole(); if (line) short(); }
  var was = null, asked = 0;
  function look() {
    if (document.hidden) return;
    asked = now();
    KRP.ask("/api/calendar").then(function (said) {
      var text = JSON.stringify([said.dates, said.past]);
      if (said.ok) told = said;
      if (text === was && now() < edge) return;       // nothing new: leave whoever reads alone
      was = text;
      draw();
    });
  }
  if (page) {
    take();
    find("all").addEventListener("click", function () { all = true; days(); find("days").focus(); });
    find("days").tabIndex = -1;
  }
  draw();
  look();
  setInterval(function () {
    if (document.hidden) return;
    var due = dates.some(function (one) { return one.locked && one.from <= now(); });       // it should be open: ask until the game says so
    if (now() >= edge) { draw(); look(); }
    else if (now() - asked > (due ? 5 : 60)) look();
    if (page) tick(); else if (Math.floor(now()) % 30 === 0) short();
  }, 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && now() - asked > 60) look(); });
})();
