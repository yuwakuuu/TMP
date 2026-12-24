// Plays the city's sounds. They lie in sounds/, put there by the brand folder's sounds/take.py; what each one is and where it is heard
// stands in README.md. city.js fetches this file with the first press and is the only one that talks to it (City.sound).
//
// The rules: the same thing never twice within 40 ms, at most four at once (a new one takes the place of the oldest that would
// end anyway), nothing louder than its file, and a siren is over after two seconds, held or not.
window.City.band = function (ctx, out, here) {
  "use strict";
  // take.py writes these two lines. ROUND: where those that go on turn round, in seconds. TAKES: how many recordings there are of a sound.
  var ROUND = { spray: [0.16, 1.6254], skid: [0.5, 1.939], engine: [0.62, 2.2194], horn: [0.48, 1.4593], alarm: [0.2, 1.1232], reel: [0.5, 1.628] };
  var TAKES = { press: 3, point: 2, back: 2, boom: 2, slam: 3, can: 3, chirp: 2, pump: 2, cash: 2, punch: 2, splash: 2 };
  // What comes when, so that nobody loads what they won't hear: the menu's three with the first press, right after them what the start and the
  // wall of panels say, the rest with the part of the page that needs it (City.need). What isn't here when it is wanted is fetched then.
  var PARTS = {
    menu: "press point back level", start: "tv-on console shot boom siren door crowd slam stamp gold air lock", panels: "shot chirp skid lock door bell crowd dice splash slam",
    jobs: "till pump reel door alarm punch crash lock slam star squelch cash siren chirp stamp", showroom: "door slam horn lock stamp cash engine skid",
    fish: "spray splash reel slam punch cash", wall: "can spray slam stamp door lock splash", game: "engine skid siren horn crash punch till star squelch cash chirp splash door",
    today: "stamp", radio: "squelch", shots: "shot",
    road: "lock dice door slam", court: "bell air boom punch lock stamp dice press gold crowd level cash", families: "stamp slam press point cash level bell siren squelch back gold crowd door till", street: "door cash star siren squelch chirp stamp punch"
  };
  // Nothing sounds the same twice: takes are played in turn, and the pitch moves a little, in cents. What has a tune hardly may.
  var TUNED = { level: 4, gold: 4, console: 4, bell: 6, horn: 6, siren: 6, chirp: 8, alarm: 4 }, LOOSE = 25;
  // The game plays its engine between these two, from standing to flat out.
  function turned(name, r) { return name === "engine" ? 0.8 * Math.pow(r, 0.75) : r; }

  var hold = ctx.createDynamicsCompressor();
  hold.threshold.value = -9; hold.knee.value = 6; hold.ratio.value = 12; hold.attack.value = 0.002; hold.release.value = 0.12;
  out.gain.value = 0.7;
  out.connect(hold); hold.connect(ctx.destination);

  // ---- The files. Whoever can't read the small ones gets the others. ----------------------------------------------------

  var kind = new Audio().canPlayType('audio/ogg; codecs="opus"') ? ".ogg" : ".m4a", files = {}, asked = {}, turn = {}, line = [], busy = 0;
  function read(name, as) {
    return fetch(here + "sounds/" + name + as).then(function (r) { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then(function (raw) { return new Promise(function (yes, no) { ctx.decodeAudioData(raw, yes, no); }); });
  }
  function fetched(file) { return read(file, kind).catch(function () { return read(file, ".m4a").then(function (b) { kind = ".m4a"; return b; }); }); }
  // A sound is there with its first take; the others follow it.
  function get(name) {
    if (!asked[name]) asked[name] = fetched(name).then(function (b) {
      files[name] = [b];
      for (var i = 2; i <= (TAKES[name] || 1); i++) line.push(name + "-" + i);
      next();
    }, function (err) {
      delete asked[name]; // A temporary network failure must not silence later taps.
      throw err;
    });
    return asked[name];
  }
  function another(file) { return fetched(file).then(function (b) { files[file.replace(/-\d$/, "")].push(b); }); }
  function next() {
    while (busy < 3 && line.length) { var one = line.shift(); busy++; (/-\d$/.test(one) ? another(one) : get(one)).then(more, more); }
  }
  function more() { busy--; next(); }
  // On a line that has to be saved only the menu comes ahead.
  function come(part) {
    if (part !== "menu" && (navigator.connection || {}).saveData) return;
    line = line.concat((PARTS[part] || "").split(" ").filter(function (n) { return n && !asked[n] && line.indexOf(n) < 0; }));
    next();
  }
  come("menu");
  if (window.City.parts.indexOf("start") > -1) come("start");      // it is running already, and says its sounds in the order it needs them
  if (document.querySelector(".panels")) come("panels");
  window.City.parts.forEach(come);
  window.City.on("part", come);

  // ---- Playing. ------------------------------------------------------------------------------------------------------------

  var on = [], last = {};
  function play(name, how) {
    var takes = files[name], file = takes[(turn[name] = (turn[name] || 0) + 1) % takes.length], t = ctx.currentTime + (how.after || 0), round = how.hold && ROUND[name];
    if (Math.abs(t - (last[name] === undefined ? -1 : last[name])) < 0.04) return null;
    if (on.length > 3) {
      var old = on.filter(function (one) { return !one.round; })[0];
      if (!old || name === "point") return null;
      old.stop(0.012);
    }
    last[name] = t;
    var s = ctx.createBufferSource(), g = ctx.createGain(), full = Math.min(1, how.loud === undefined ? 1 : how.loud), one = { round: !!round };
    s.buffer = file;
    s.playbackRate.value = turned(name, how.rate || 1) * Math.pow(2, (Math.random() * 2 - 1) * (TUNED[name] || LOOSE) / 1200);
    if (round) { s.loop = true; s.loopStart = round[0]; s.loopEnd = round[1]; }
    g.gain.value = full;
    s.connect(g); g.connect(out);
    s.start(t);
    on.push(one);
    s.onended = function () { gone(); g.disconnect(); };
    function gone() { var i = on.indexOf(one); if (i > -1) on.splice(i, 1); }
    one.stop = function (soft) {
      gone();
      var now = ctx.currentTime;
      g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, soft || 0.035);
      try { s.stop(now + (soft || 0.035) * 6); } catch (e) { /* over already */ }
    };
    one.rate = function (r) { s.playbackRate.setTargetAtTime(turned(name, r), ctx.currentTime, 0.06); };
    one.loud = function (v) { g.gain.setTargetAtTime(Math.min(1, v), ctx.currentTime, 0.05); };
    if (how.long) setTimeout(one.stop, (how.long + (how.after || 0)) * 1000);
    return one;
  }
  // `then` hears when a sound is there: at once if it is, else as soon as it has come.
  function need(name, then) {
    if (files[name]) then(); else get(name).then(then, function () { /* silent, then */ });
  }
  return { play: play, need: need, now: function () { return on.length; } };
};
