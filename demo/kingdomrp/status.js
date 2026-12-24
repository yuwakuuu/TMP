// The status page: what the light in the head says, with more words, and the last 24 hours as one line.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el, SVG = "http://www.w3.org/2000/svg";
  var word = document.querySelector("[data-pulse-word]"), list = document.querySelector("[data-readings]"), on = document.querySelector("[data-on-now]");
  var chart = document.querySelector("[data-chart]"), plot = chart.querySelector(".day-plot"), drawn = "";
  var words = { open: "Open", beta: "Beta", waiting: "The roof is open", starting: "Waking up", maintenance: "Under repair", asleep: "Asleep" };

  function reading(name, value, more) { return el("div", null, el("dt", { text: name }), el("dd", null, el("b", { text: value }), more ? el("span", { text: more }) : null)); }

  KRP.onStatus(function (status, said) {
    var state = status && status.state, up = state === "open" || state === "beta" || state === "waiting";
    var door = KRP.gate(status), house = door && door.is === "house";
    word.textContent = house ? "Open house" : KRP.phase() === "before" && !up ? "Not open yet" : words[state] || "No word";
    var rows = [];
    if (up) {
      rows.push(reading("In the city", String(status.players), "of " + status.seats + " seats"));
      if (status.smooth) rows.push(reading("It runs", status.smooth, status.tps ? status.tps.toFixed(1) + " of 20 ticks a second" : ""));
      if (status.since) rows.push(reading("Awake for", KRP.ago(status.since)));
    }
    if (door) rows.push(house ? reading("The door", "Open", "until " + KRP.until(door.until) + ", no application today") : door.is === "everybody" ? reading("The door", "Open", "for everybody, no application")
      : reading("The door", "Whitelist", door.next ? "next open house: " + KRP.when(door.next) : "you apply first, for free"));
    if (status && status.versions) {
      if (status.versions.java) rows.push(reading("Java", status.versions.java));
      if (status.versions.bedrock) rows.push(reading("Bedrock", status.versions.bedrock));
    }
    list.replaceChildren.apply(list, rows);
    list.hidden = !rows.length;
    var now = up && status.now || [];
    on.querySelector("ul").replaceChildren.apply(on.querySelector("ul"), now.map(function (one) {
      return el("li", null, el("b", { text: one.name }), one.ends ? el("span", { text: one.ends * 1000 - Date.now() < 86400000 ? "until " + KRP.clock(one.ends) : "until " + KRP.day(one.ends - 1) }) : null);
    }));
    on.hidden = !now.length;
    day(status && status.day, status && status.at);
  });

  function svg(tag, has) { var node = document.createElementNS(SVG, tag); Object.keys(has).forEach(function (key) { node.setAttribute(key, has[key]); }); return node; }

  // hours: the most people in each of the last 24, the last one is the running hour. null: the server was off, so the line stops.
  function day(hours, at) {
    var some = Array.isArray(hours) && hours.length === 24 && hours.some(function (n) { return n > 0; });
    chart.hidden = !some;
    if (!some) return;
    var wide = Math.max(280, Math.round(plot.clientWidth || 800)), text = JSON.stringify([hours, wide]);
    if (text === drawn) return;
    drawn = text;
    var high = 190, left = 34, right = 14, top = 26, bottom = 30, most = Math.max.apply(null, hours.concat(4));
    var each = (wide - left - right) / 23, last = Math.floor(Date.now() / 3600000) * 3600;
    function x(i) { return left + i * each; }
    function y(n) { return top + (high - top - bottom) * (1 - n / most); }
    function hour(i) { return KRP.clock(last - (23 - i) * 3600, { minute: undefined }); }

    var image = svg("svg", { viewBox: "0 0 " + wide + " " + high, width: wide, height: high, role: "img", "aria-label": "At most " + KRP.many(Math.max.apply(null, hours), "person", "people") + " at once in the last 24 hours." });
    [0, most].forEach(function (n) {
      image.append(svg("line", { "class": "grid", x1: left, x2: wide - right, y1: y(n), y2: y(n) }));
      var label = svg("text", { "class": "axis", x: left - 10, y: y(n) + 5, "text-anchor": "end" });
      label.textContent = n;
      image.append(label);
    });
    var step = wide < 560 ? 8 : 4;
    for (var i = 23; i >= 0; i -= step) {
      var label = svg("text", { "class": "axis", x: x(i), y: high - 6, "text-anchor": i === 23 ? "end" : "middle" });
      label.textContent = i === 23 ? "now" : hour(i);
      image.append(label);
    }
    var path = "", alone = [];
    hours.forEach(function (n, i) {
      if (n === null) return;
      path += (i && hours[i - 1] !== null ? "L" : "M") + x(i).toFixed(1) + " " + y(n).toFixed(1);
      if ((i === 0 || hours[i - 1] === null) && (i === 23 || hours[i + 1] === null)) alone.push(i);
    });
    image.append(svg("path", { "class": "line", d: path }));
    alone.forEach(function (i) { image.append(svg("circle", { "class": "dot", cx: x(i), cy: y(hours[i]), r: 4 })); });
    // One look at an hour at a time: with the mouse, a finger, or the arrow keys.
    var hair = svg("line", { "class": "hair", y1: top, y2: high - bottom, x1: 0, x2: 0, visibility: "hidden" }), dot = svg("circle", { "class": "dot", r: 5, visibility: "hidden" });
    image.append(hair, dot);
    var tip = el("p", { "class": "tip", role: "status" }), spot = 23;
    tip.hidden = true;
    function point(i) {
      spot = Math.max(0, Math.min(23, i));
      var n = hours[spot];
      hair.setAttribute("x1", x(spot)); hair.setAttribute("x2", x(spot)); hair.setAttribute("visibility", "visible");
      dot.setAttribute("visibility", n === null ? "hidden" : "visible");
      if (n !== null) { dot.setAttribute("cx", x(spot)); dot.setAttribute("cy", y(n)); }
      tip.replaceChildren(el("b", { text: n === null ? "Asleep" : KRP.many(n, "person", "people") }), " " + (spot === 23 ? "this hour" : hour(spot)));
      tip.hidden = false;
      tip.style.left = Math.max(70, Math.min(wide - 70, x(spot))) + "px";
    }
    function away() { tip.hidden = true; hair.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); }
    plot.tabIndex = 0;
    plot.setAttribute("aria-label", "The last 24 hours. Arrow keys go from hour to hour.");
    plot.setAttribute("role", "group");
    plot.onpointermove = plot.onpointerdown = function (e) { point(Math.round((e.clientX - plot.getBoundingClientRect().left - left) / each)); };
    plot.onblur = away;
    plot.onpointerleave = function (e) { if (e.pointerType !== "touch") away(); };      // a finger is gone at once, what it asked for stays
    plot.onkeydown = function (e) { var by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); point(tip.hidden ? 23 : spot + by); } };
    plot.replaceChildren(image, tip);

    chart.querySelector(".day-table").replaceChildren(el("table", null, el("thead", null, el("tr", null, el("th", { scope: "col", text: "Hour" }), el("th", { scope: "col", text: "People" }))),
      hours.reduce(function (body, n, i) { body.append(el("tr", null, el("td", { text: i === 23 ? "now" : hour(i) }), el("td", { text: n === null ? "asleep" : String(n) }))); return body; }, el("tbody"))));
  }
  var wait = 0;
  window.addEventListener("resize", function () { clearTimeout(wait); wait = setTimeout(function () { drawn = ""; KRP.redraw(); }, 150); });
})();
