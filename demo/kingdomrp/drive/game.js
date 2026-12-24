// What happens in the drive: how a car moves, who else is out, the parcel, the till and the police. world.js draws it,
// drive.js opens and closes it. Lengths are blocks, time is seconds, angles go from east over south. Nobody can be run over.
//
//   var game = KRP_DRIVE_GAME(world, city, stage);   stage: {canvas, City, places, calm, car, hud}
//   game.open(from)   the first picture, seen from {x, z, y}; then game.go() and the map comes closer
//   game.shut(to, done)
window.KRP_DRIVE_GAME = function (world, city, stage) {
  "use strict";
  var City = stage.City, hud = stage.hud, W = world.w, OX = -city.x0, OZ = -city.z0, solid = world.solid;
  var PI = Math.PI, STEP = 1 / 120;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function near(v, to, rate, dt) { return v + (to - v) * (1 - Math.exp(-rate * dt)); }
  function apart(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  function any(list) { return list[(Math.random() * list.length) | 0]; }
  function cell(x, z) { return x < 0 || z < 0 || x >= W || z >= world.h ? 1 : solid[(z | 0) * W + (x | 0)]; }

  // ---- The streets, and the way from one place to another. ------------------------------------------------------------

  var streets = city.streets.map(function (s) {
    var o = OZ + 0.5, p = OX + 0.5;
    return s[1] ? { name: s[0], flat: true, mid: s[2] + o, a: s[3] + p, b: s[4] + p, lane: s[5] ? 3 : 2.3, walk: s[5] ? 8 : 6 }
      : { name: s[0], flat: false, mid: s[2] + p, a: s[3] + o, b: s[4] + o, lane: s[5] ? 3 : 2.3, walk: s[5] ? 8 : 6 };
  });
  function point(s, t) { return s.flat ? { x: t, z: s.mid } : { x: s.mid, z: t }; }
  // The nearest spot in the middle of a street.
  function kerb(p) {
    var best = null, far = Infinity;
    streets.forEach(function (s) {
      var q = point(s, clamp(s.flat ? p.x : p.z, s.a, s.b)), d = apart(p, q);
      if (d < far) { far = d; best = q; best.s = s; }
    });
    best.far = far;
    return best;
  }
  var nodes = [];
  streets.forEach(function (s) {
    if (!s.flat) return;
    streets.forEach(function (o) {
      if (o.flat || o.mid < s.a - 2 || o.mid > s.b + 2 || s.mid < o.a - 2 || s.mid > o.b + 2) return;
      nodes.push({ x: o.mid, z: s.mid, on: [s, o], next: [], id: nodes.length });
    });
  });
  streets.forEach(function (s) {
    var on = nodes.filter(function (n) { return n.on.indexOf(s) > -1; }).sort(function (a, b) { return s.flat ? a.x - b.x : a.z - b.z; });
    s.nodes = on;
    for (var i = 1; i < on.length; i++) { on[i - 1].next.push(on[i]); on[i].next.push(on[i - 1]); }
  });
  function ends(k) {
    var t = k.s.flat ? k.x : k.z, on = k.s.nodes, before = null, after = null;
    on.forEach(function (n) { var u = k.s.flat ? n.x : n.z; if (u <= t) before = n; else if (!after) after = n; });
    return [before, after].filter(Boolean);
  }
  function way(p, q) {
    var a = kerb(p), b = kerb(q), cost = {}, back = {}, open = [], goal = ends(b), i;
    if (a.s === b.s) return [a, b];
    ends(a).forEach(function (n) { cost[n.id] = apart(a, n); open.push(n); });
    while (open.length) {
      open.sort(function (m, n) { return cost[n.id] - cost[m.id]; });
      var at = open.pop();
      at.next.forEach(function (n) {
        var c = cost[at.id] + apart(at, n);
        if (cost[n.id] === undefined || c < cost[n.id] - 0.01) { cost[n.id] = c; back[n.id] = at; open.push(n); }
      });
    }
    goal.sort(function (m, n) { return cost[m.id] + apart(m, b) - cost[n.id] - apart(n, b); });
    var line = [b];
    for (i = goal[0]; i; i = back[i.id]) line.unshift(i);
    line.unshift(a);
    return line.filter(function (n, k) { return !k || apart(n, line[k - 1]) > 0.5; });
  }
  function long(line) { var sum = 0; for (var i = 1; i < line.length; i++) sum += apart(line[i - 1], line[i]); return sum; }
  // Can one see from here to there? Trees and fences don't hide a car, houses do.
  function sees(a, b) {
    var d = apart(a, b), n = Math.ceil(d * 1.5);
    for (var i = 1; i < n; i++) {
      var x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
      if (world.wall[(z | 0) * W + (x | 0)]) return false;
    }
    return true;
  }

  // ---- A car. --------------------------------------------------------------------------------------------------------------

  // Top speeds stand to each other as in the game (90, 83, 113, 129 miles an hour).
  var KINDS = {
    weston_sedan: { top: 25, pull: 13, mph: 90 }, weston_hauler: { top: 23.5, pull: 12, mph: 83 }, gilbert_gt: { top: 29, pull: 17, mph: 113 },
    stroud_mauler: { top: 31, pull: 18, mph: 129 }, gpd_cruiser: { top: 26.5, pull: 15, mph: 109 }, weston_taxi: { top: 25, pull: 12, mph: 92 }
  };
  function make(id, paint, x, z, a) {
    var g = world.garage[id], c = g.paint[paint] || g.paint[Object.keys(g.paint)[0]];
    return {
      id: id, kind: KINDS[id], look: { id: id, paint: c.map(function (v) { return v / 255; }), red: 0, blue: 0, brake: 0 }, r: g.half[0], out: g.half[1] - g.half[0], light: g.light, seat: g.seat,
      x: x, z: z, a: a, vx: 0, vz: 0, w: 0, vf: 0, vs: 0, roll: 0, pitch: 0, sliding: false, stuck: 0, back: 0, bump: 0
    };
  }
  function drive(c, gas, steer, slide, dt) {
    var fx = Math.cos(c.a), fz = Math.sin(c.a), vf = c.vx * fx + c.vz * fz, soft = world.soft[(c.z | 0) * W + (c.x | 0)], k = c.kind, was = vf;
    var top = soft ? k.top * 0.55 : k.top, braking = false;
    if (gas > 0) vf += (vf < -0.4 ? 26 : k.pull * (vf < top ? 1 - Math.pow(Math.max(0, vf) / top, 2) : (top - vf) * 0.12)) * gas * dt;
    else if (gas < 0 && vf > 0.6) { vf = Math.max(0, vf + 27 * gas * dt); braking = true; }
    else if (gas < 0) vf += 11 * gas * Math.max(0, 1 + vf / 9) * dt;
    else vf -= clamp(vf * 0.5 + (vf > 0 ? 1.4 : -1.4), -Math.abs(vf) / dt, Math.abs(vf) / dt) * dt;
    if (slide) vf -= vf * 0.55 * dt;
    // The wheel turns the car as far as the tyres hold, a handbrake a good deal further.
    var fast = Math.abs(vf), turn = clamp(vf * 0.24, -1, 1) * steer * Math.min(2.9, (slide ? 54 : 35) / Math.max(1, fast));
    c.w = near(c.w, turn, slide ? 8 : 12, dt);
    var rx = -fz, rz = fx, vs = c.vx * rx + c.vz * rz;
    c.vx = fx * vf + rx * vs; c.vz = fz * vf + rz * vs;
    c.a = wrap(c.a + c.w * dt);
    fx = Math.cos(c.a); fz = Math.sin(c.a); rx = -fz; rz = fx;
    vf = c.vx * fx + c.vz * fz; vs = c.vx * rx + c.vz * rz;
    // What goes sideways is worn off by the tyres; part of it helps the car round the corner.
    var hold = slide ? 2.1 : soft ? 4.5 : 8.5, most = (slide ? 13 : soft ? 20 : 36) * dt, less = clamp(vs * (1 - Math.exp(-hold * dt)), -most, most);
    vs -= less; vf += Math.abs(less) * 0.3 * (vf > 0 ? 1 : -1) * (fast > 3 ? 1 : 0);
    c.vx = fx * vf + rx * vs; c.vz = fz * vf + rz * vs;
    c.x += c.vx * dt; c.z += c.vz * dt;
    c.vf = vf; c.vs = vs;
    c.sliding = Math.abs(vs) > 4 || (slide && fast > 5) || (braking && was > 13);
    c.look.brake = braking || slide ? 1 : 0;
    c.roll = near(c.roll, clamp(-c.w * vf * 0.0022, -0.07, 0.07), 9, dt);
    c.pitch = near(c.pitch, clamp((was - vf) / dt * 0.0016, -0.03, 0.045), 8, dt);
  }
  // Three rounds in a row are a car. x, z of each: middle, front, back.
  function round(c, i) { var o = i === 1 ? c.out : i === 2 ? -c.out : 0; return { x: c.x + Math.cos(c.a) * o, z: c.z + Math.sin(c.a) * o }; }
  var HEAVY = 2.9;                                        // how much a car minds being turned round
  function knock(c, px, pz, nx, nz, give) {
    var vx = c.vx - c.w * pz, vz = c.vz + c.w * px, vn = vx * nx + vz * nz;
    if (vn >= 0) return 0;
    var arm = px * nz - pz * nx, j = -(1 + give) * vn / (1 + arm * arm / HEAVY);
    c.vx += j * nx; c.vz += j * nz; c.w += j * arm / HEAVY;
    var tx = -nz, tz = nx, vt = c.vx * tx + c.vz * tz, rub = clamp(vt * 0.35, -j * 0.22, j * 0.22);
    c.vx -= tx * rub; c.vz -= tz * rub;
    return -vn;
  }
  function walls(c) {
    var hard = 0;
    c.x = clamp(c.x, 4, W - 4); c.z = clamp(c.z, 4, world.h - 4);
    for (var i = 0; i < 3; i++) {
      var p = round(c, i), r = c.r, x0 = Math.floor(p.x - r), x1 = Math.floor(p.x + r), z0 = Math.floor(p.z - r), z1 = Math.floor(p.z + r);
      for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) {
        var s = cell(x, z);
        if (!s) continue;
        var in_ = s === 2 ? 0.3 : 0, qx = clamp(p.x, x + in_, x + 1 - in_), qz = clamp(p.z, z + in_, z + 1 - in_), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 0.001) { dx = p.x - x - 0.5; dz = p.z - z - 0.5; d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; d = 0; } else { dx /= d; dz /= d; }
        c.x += dx * (r - d); c.z += dz * (r - d); p.x += dx * (r - d); p.z += dz * (r - d);
        hard = Math.max(hard, knock(c, qx - c.x, qz - c.z, dx, dz, 0.25));
      }
    }
    return hard;
  }
  function crash(a, b) {
    var hard = 0;
    if (Math.abs(a.x - b.x) > 6 || Math.abs(a.z - b.z) > 6) return 0;
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var p = round(a, i), q = round(b, j), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 0.01, r = a.r + b.r;
      if (d >= r) continue;
      dx /= d; dz /= d;
      var half = (r - d) / 2;
      a.x += dx * half; a.z += dz * half; b.x -= dx * half; b.z -= dz * half;
      var rel = (a.vx - b.vx) * dx + (a.vz - b.vz) * dz;
      if (rel >= 0) continue;
      var push = -rel * 0.62;
      a.vx += dx * push; a.vz += dz * push; b.vx -= dx * push; b.vz -= dz * push;
      a.w += ((p.x - a.x) * dz - (p.z - a.z) * dx) * push / HEAVY * 0.5; b.w -= ((q.x - b.x) * dz - (q.z - b.z) * dx) * push / HEAVY * 0.5;
      hard = Math.max(hard, -rel);
    }
    return hard;
  }
  // Somebody who wants to get to a point: a thumb on the glass, a cab, the police.
  function aim(c, turn, speed, dt, slide) {
    var off = wrap(turn - c.a), steer = clamp(off * 2.6, -1, 1), gas;
    if (c.back > 0) { c.back -= dt; drive(c, -1, off > 0 ? -1 : 1, false, dt); return; }
    if (Math.abs(off) > 2.1 && Math.abs(c.vf) < 6 && speed > 0) { drive(c, -1, off > 0 ? -1 : 1, false, dt); return; }
    speed *= Math.max(0.36, 1 - Math.abs(off) * 0.5);
    gas = clamp((speed - c.vf) * 0.45, -1, 1);
    c.stuck = speed > 2 && Math.abs(c.vf) < 0.7 ? c.stuck + dt : 0;
    if (c.stuck > 0.6) { c.stuck = 0; c.back = 0.75; }
    drive(c, gas, steer, !!slide, dt);
  }

  // ---- Those who follow the streets, on the right-hand side. ----------------------------------------------------------------

  function lane(a, b) { var k = kerb({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); return k.s.lane; }
  // The point `ahead` blocks further on along c.path, and how far it is to the next corner.
  function further(c, ahead) {
    for (;;) {
      var A = c.path[c.leg], B = c.path[c.leg + 1];
      if (!B) return null;
      var len = apart(A, B) || 1, dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, s = (c.x - A.x) * dx + (c.z - A.z) * dz, C = c.path[c.leg + 2];
      if (s > len - 3.5 && C) { c.leg++; continue; }
      var o = lane(A, B), left = len - s;
      if (left > ahead + 1 || !C) { var t = Math.min(len, s + ahead); return { x: A.x + dx * t - dz * o, z: A.z + dz * t + dx * o, corner: C ? left : 999, left: left, end: !C }; }
      var l2 = apart(B, C) || 1, ex = (C.x - B.x) / l2, ez = (C.z - B.z) / l2, o2 = lane(B, C), more = clamp(ahead - left + 1.5, 0, l2), same = dx * ex + dz * ez > 0.9;
      return { x: B.x + ex * more - ez * o2, z: B.z + ez * more + ex * o2, corner: same ? 999 : left, left: left };
    }
  }
  function wander(c) {
    var last = c.path[c.path.length - 1], before = c.path[c.path.length - 2], on = last.next.filter(function (n) { return n !== before; });
    c.path.push(any(on.length ? on : last.next));
    if (c.leg > 6) { c.path.splice(0, 4); c.leg -= 4; }
  }
  var PAINTS = ["white", "silver", "blue", "green", "wine", "sand", "night"];
  var TRAFFIC = 7;
  function someone(car, seen) {
    for (var tries = 0; tries < 24; tries++) {
      var n = any(nodes), m = any(n.next), k = Math.random(), p = { x: n.x + (m.x - n.x) * k, z: n.z + (m.z - n.z) * k }, d = apart(p, me), len = apart(n, m), dx = (m.x - n.x) / len, dz = (m.z - n.z) / len, o = lane(n, m);
      if (d < (seen ? 16 : 46) || d > 120 || (!seen && shown(p, 6))) continue;
      p.x -= dz * o; p.z += dx * o;
      if (others.concat(police).some(function (c) { return apart(c, p) < 12; }) || people.some(function (q) { return apart(q, p) < 5; })) continue;
      var c = car || make(any(["weston_sedan", "weston_sedan", "weston_taxi", "weston_hauler"]), any(PAINTS), 0, 0, 0);
      c.x = p.x; c.z = p.z; c.a = Math.atan2(dz, dx); c.vx = dx * 8; c.vz = dz * 8; c.w = 0; c.path = [n, m]; c.leg = 0; c.pace = 8 + Math.random() * 3; c.shock = 0;
      return c;
    }
    return car;
  }
  function traffic(c, dt) {
    while (c.path.length - c.leg < 4) wander(c);
    var to = further(c, 5 + c.vf * 0.35), speed = to.corner < 11 ? Math.min(c.pace, 6.5) : c.pace;
    // Whoever has just been hit stands there a moment and thinks about it.
    if (c.shock > 0) { c.shock -= dt; drive(c, 0, 0, true, dt); return; }
    var fx = Math.cos(c.a), fz = Math.sin(c.a);
    cars.forEach(function (o) {
      if (o === c) return;
      var dx = o.x - c.x, dz = o.z - c.z, on = dx * fx + dz * fz, side = Math.abs(dz * fx - dx * fz);
      if (on > 0 && on < 9 + c.vf * 0.5 && side < 2.3 && (o === me || o.id === "gpd_cruiser" || Math.abs(wrap(o.a - c.a)) < 2 || on < 7)) speed = Math.min(speed, Math.max(0, (on - 7) * 1.4));
    });
    c.patience = speed < 0.5 ? (c.patience || 0) + dt : 0;
    if (c.patience > 5 && !shown(c, 4)) { someone(c); c.patience = 0; return; }
    aim(c, Math.atan2(to.z - c.z, to.x - c.x), speed, dt);
  }

  // ---- The police: along the streets to where they saw one last. --------------------------------------------------------------

  var HIDE = 8;                                           // so many seconds out of sight and they go home
  var chase = null;
  function wanted(first) {
    chase = { hidden: 0, seen: 0, at: { x: me.x, z: me.z }, sent: 0, next: first ? 1.2 : 0.4, held: 0, warm: 0, told: "", time: 0 };
    City.heat(2);
  }
  function send() {
    var best = null;
    // Not beside one, not on the screen: two streets away.
    for (var i = 0; i < 60; i++) {
      var n = any(nodes), m = any(n.next), k = Math.random(), p = { x: n.x + (m.x - n.x) * k, z: n.z + (m.z - n.z) * k }, d = apart(p, me);
      if (d < 48 || d > 105 || shown(p, 5) || police.some(function (c) { return apart(c, p) < 30; }) || people.some(function (q) { return apart(q, p) < 7; })) continue;
      var far = long(way(p, me));
      if (far > 75 && (!best || far < best.far)) best = { p: p, far: far };
    }
    if (!best) return;
    var line = way(best.p, me), a = Math.atan2(line[1].z - line[0].z, line[1].x - line[0].x), o = lane(line[0], line[1]);
    var c = make("gpd_cruiser", "duty", best.p.x - Math.sin(a) * o, best.p.z + Math.cos(a) * o, a);
    c.vx = Math.cos(a) * 14; c.vz = Math.sin(a) * 14; c.path = line; c.leg = 0; c.plan = 0; c.spot = 0;
    police.push(c); chase.sent++;
  }
  function patrol(c, dt) {
    if (!chase) {                                          // off duty: they drive off like everybody else
      if (!c.home) { c.home = true; c.pace = 11; var k = kerb(c), e = ends(k); c.path = e.length > 1 ? e : [e[0], e[0].next[0]]; c.leg = 0; }
      traffic(c, dt);
      return;
    }
    var d = apart(c, me);
    c.sees = d < (chase.time > 70 ? 0 : 46 - chase.time * 0.36) && sees(c, me);   // they tire of it
    if (c.sees && d < 20) { aim(c, Math.atan2(me.z + me.vz * 0.25 - c.z, me.x + me.vx * 0.25 - c.x), d < 7 && Math.abs(me.vf) < 3 ? 4 : c.kind.top, dt); c.plan = 0; return; }
    c.plan -= dt;
    if (c.plan <= 0) {
      c.plan = 0.8;
      if (chase.hidden > 1.5) {                            // they look round the last place, each somewhere else
        if (!c.look_ || apart(c, c.look_) < 9) c.look_ = any(nodes.slice().sort(function (a, b) { return apart(a, chase.at) - apart(b, chase.at); }).slice(0, 5));
        c.path = way(c, c.look_);
      } else { c.look_ = null; c.path = way(c, chase.at); }
      c.leg = 0;
    }
    var to = c.path.length > 1 && further(c, 5 + c.vf * 0.4);
    if (!to) { drive(c, -1, 0, false, dt); return; }
    var speed = to.corner < 16 ? 11 + Math.max(0, to.corner - 8) * 1.2 : c.kind.top * (chase.hidden > 1.5 ? 0.6 : 0.92);
    if (to.end && to.left < 8) speed = 5;
    aim(c, Math.atan2(to.z - c.z, to.x - c.x), speed, dt);
  }
  function hunt(dt) {
    chase.time += dt; chase.next -= dt; chase.warm -= dt;
    if (chase.next <= 0 && chase.sent < (chase.time > 25 && chase.hidden < 1 ? 3 : 2)) { send(); chase.next = 2.6; }
    var seen = police.some(function (c) { return c.sees; });
    // They know where one is until they have been there: whoever hides before anybody has seen him has lost nobody.
    if (!chase.met) {
      chase.at = { x: me.x, z: me.z };
      if (police.some(function (c) { return c.sees && shown(c, 1); })) chase.met = true;
      else if (chase.time > 35) { chase.met = true; chase.hidden = 1.6; }
    } else if (seen) { chase.hidden = Math.max(0, chase.hidden - dt * 2); chase.at = { x: me.x, z: me.z }; }
    else { chase.hidden += dt; if (chase.hidden < 1.5) chase.at = { x: me.x, z: me.z }; }
    if (chase.warm <= 0) { chase.warm = 4; City.heat(2); }
    var gone = chase.hidden > 1.5;
    if (gone !== chase.gone) { chase.gone = gone; if (City.hide) City.hide(gone); City.heat(2); }
    // Standing still with an officer beside the door counts as giving up.
    var close = police.some(function (c) { return apart(c, me) < 6.2; });
    chase.held = close && Math.abs(me.vf) < 3.2 ? chase.held + dt : Math.max(0, chase.held - dt * 2);
    if (chase.held > 1.4) { lift(); return; }
    if (chase.hidden >= HIDE) away();
  }

  // ---- People on the pavement. They are quicker than any car. --------------------------------------------------------------------

  var HAIR = [[0.12, 0.08, 0.07], [0.35, 0.2, 0.1], [0.62, 0.45, 0.2], [0.05, 0.05, 0.06], [0.5, 0.5, 0.52], [0.55, 0.16, 0.12]];
  var SHIRT = [[0.72, 0.16, 0.2], [0.85, 0.82, 0.74], [0.14, 0.42, 0.45], [0.9, 0.55, 0.16], [0.2, 0.2, 0.28], [0.42, 0.24, 0.5], [0.78, 0.4, 0.5]];
  var SKIN = [[0.82, 0.6, 0.46], [0.6, 0.4, 0.28], [0.4, 0.26, 0.18], [0.92, 0.72, 0.58]], LEGS = [[0.14, 0.18, 0.32], [0.16, 0.15, 0.17], [0.42, 0.36, 0.28]];
  function stroll(p, seen) {
    for (var tries = 0; tries < 30; tries++) {
      var s = any(streets), t = (s.flat ? me.x : me.z) + (Math.random() * 2 - 1) * 60, side = Math.random() < 0.5 ? -1 : 1;
      if (t < s.a + 3 || t > s.b - 3) continue;
      var q = point(s, t), d = apart(q, me);
      if (d > 66 || d < 7 || (!seen && shown(q, 3))) continue;
      if (s.flat) q.z += side * s.walk; else q.x += side * s.walk;
      if (cell(q.x, q.z) || beside(q, 5, -1)) continue;
      p.x = q.x; p.z = q.z; p.s = s; p.side = side; p.way = Math.random() < 0.5 ? -1 : 1; p.a = 0; p.y = 0; p.jump = null; p.wait = 0; p.step = Math.random() * 6;
      return p;
    }
    p.x = p.z = -99; return p;
  }
  function person() {
    return stroll({ hair: any(HAIR), shirt: any(SHIRT), skin: any(SKIN), legs: any(LEGS), pace: 1.2 + Math.random() * 0.7 }, true);
  }
  // Is there a car within `far` that goes faster than `v`?
  function beside(p, far, v) {
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (Math.abs(c.x - p.x) < far && Math.abs(c.z - p.z) < far && apart(c, p) < far && Math.hypot(c.vx, c.vz) > v) return true;
    }
    return false;
  }
  function walk(p, dt) {
    if (apart(p, me) > 74) { stroll(p); return; }
    if (p.jump) {
      var j = p.jump;
      j.t += dt; j.up += dt / j.long;
      // Nobody comes down while there is a car underneath.
      if (j.up > 0.5 && beside(p, 3.1, 0.8)) j.up = 0.5;
      var k = Math.min(1, j.t / j.long);
      p.x = j.x + (j.tx - j.x) * k; p.z = j.z + (j.tz - j.z) * k; p.y = Math.sin(Math.min(1, j.up) * PI) * j.high;
      if (k < 1 || j.up < 1) return;
      p.y = 0; p.jump = null; p.wait = 1.1;
    }
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i], v = Math.hypot(c.vx, c.vz), dx = p.x - c.x, dz = p.z - c.z;
      if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue;
      var ux = v > 1 ? c.vx / v : Math.cos(c.a), uz = v > 1 ? c.vz / v : Math.sin(c.a), on = dx * ux + dz * uz, side = dz * ux - dx * uz;
      var close = Math.hypot(dx, dz) < 3.3 && v > 0.8, soon = v > 3 && on > -3 && on < v * 0.62 + 3.4 && Math.abs(side) < 2.3;
      if (!close && !soon) continue;
      var to = side >= 0 ? 1 : -1, spot = null;
      [to, -to].forEach(function (s) {
        if (spot) return;
        var by = 3.6 * s - side, x = p.x - uz * by, z = p.z + ux * by;
        if (!cell(x, z) && !cell(p.x - uz * by * 0.5, p.z + ux * by * 0.5)) spot = { x: x, z: z };
      });
      // A wall on either side: straight up, and over the roof.
      p.jump = { x: p.x, z: p.z, tx: spot ? spot.x : p.x, tz: spot ? spot.z : p.z, t: 0, up: 0, long: spot ? 0.4 : 0.75, high: spot ? 2.3 : 3.4 };
      p.a = Math.atan2(-dz, -dx);
      return;
    }
    if (p.wait > 0) { p.wait -= dt; return; }
    var s = p.s, line = s.mid + p.side * s.walk, dir = p.way * p.pace * dt;
    p.step += p.pace * dt * 5.2;
    var x2 = s.flat ? p.x + dir : near(p.x, line, 1.4, dt), z2 = s.flat ? near(p.z, line, 1.4, dt) : p.z + dir;
    if (cell(x2, z2) || beside({ x: x2, z: z2 }, 2.6, -1) || (s.flat ? x2 < s.a || x2 > s.b : z2 < s.a || z2 > s.b)) { p.way = -p.way; p.side = cell(x2, z2) && Math.random() < 0.3 ? -p.side : p.side; return; }
    p.x = x2; p.z = z2;
    p.a = near(p.a, s.flat ? (p.way > 0 ? 0 : PI) : p.way * PI / 2, 9, dt);
  }

  // ---- Bins and hydrants, where they stand in the city. ------------------------------------------------------------------------------

  var props = city.props.map(function (p) { return { kind: p[0], hx: p[1] + OX + 0.5, hz: p[2] + OZ + 0.5, at: 0 }; });
  function stand(p) { p.x = p.hx; p.z = p.hz; p.y = 0; p.at = 0; p.a = 0; p.t = 0; }
  props.forEach(stand);
  function kick(p, c) {
    var v = Math.hypot(c.vx, c.vz);
    p.at = 1; p.vx = c.vx * 0.95 + (Math.random() - 0.5) * 5; p.vz = c.vz * 0.95 + (Math.random() - 0.5) * 5; p.vy = 3 + v * 0.24; p.spin = 5 + Math.random() * 7; p.a = c.a; p.t = 0;
    c.vx *= 0.93; c.vz *= 0.93;
    sound(p.kind === 1 ? "splash" : "punch", { loud: clamp(v / 18, 0.3, 0.8) });
    shake = Math.max(shake, 0.25);
  }
  function tumble(p, dt) {
    if (p.at) p.t += dt;
    if (p.at !== 1) return;
    p.vy -= 24 * dt; p.y += p.vy * dt;
    var x = p.x + p.vx * dt, z = p.z + p.vz * dt;
    if (cell(x, p.z) === 1) p.vx *= -0.4; else p.x = x;
    if (cell(p.x, z) === 1) p.vz *= -0.4; else p.z = z;
    p.roll = (p.roll || 0) + p.spin * dt;
    if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy) > 3 ? -p.vy * 0.36 : 0; p.vx *= 0.62; p.vz *= 0.62; p.spin *= 0.6; if (!p.vy && Math.hypot(p.vx, p.vz) < 1) { p.at = 2; p.roll = PI / 2; } }
  }

  // ---- What there is to do: a parcel, a till, and then the police. ----------------------------------------------------------------------

  function spot(x, z) { return { x: x + OX + 0.5, z: z + OZ + 0.5 }; }
  var HALL = spot(-36, -62), MOTEL = spot(-25, 192), STORE = spot(-62, 217), STATION = spot(37, -62), BANK = spot(-57, 22);
  // Who carries parcels is paid as in the game: $60 and 80 cents a block.
  var fare = Math.round(60 + 0.8 * long(way(HALL, MOTEL))), allowed = Math.round(long(way(HALL, MOTEL)) / 8);
  // again: the card of a finished round. The card of a place covers it only as long as one stands there.
  var again = null, task = { name: "free" }, clock = 0, take = 0, line = null, lineAge = 9, best = 0, notes = City.notes ? City.notes.drive || {} : {};
  best = notes.best > 0 ? notes.best : 0;
  function time(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + s % 60; }
  function begin(name) {
    task = { name: name, t: 0, hold: 0, at: name === "parcel" ? HALL : name === "carry" ? MOTEL : name === "till" ? STORE : null };
    lineAge = 9;
    if (name === "parcel") { clock = 0; again = null; hud.card(null); }
    if (name === "carry") task.left = allowed;
  }
  function told() {
    if (chase && chase.held > 0.35) return ["Don't stop here.", ""];
    if (chase && chase.gone) return ["Out of sight. Stay there.", "", 1 - chase.hidden / HIDE];
    if (chase) return [chase.met ? "They see you. Get behind some houses." : "They are on their way. Leave.", ""];
    if (task.name === "parcel") return ["City Hall has a parcel.", ""];
    if (task.name === "carry") return task.left > 0 ? ["To the motel in G Town.", time(task.left)] : ["To the motel. You are late.", "0:00"];
    if (task.name === "till") return task.hold > 0 ? ["Stay. The drawer sticks.", "", task.hold / 4.2] : ["The corner store has a till.", ""];
    return ["", ""];
  }
  function mission(dt) {
    task.t += dt;
    if (task.name !== "parcel" && task.name !== "free") clock += dt;
    if (task.name === "carry") task.left -= dt;
    if (!task.at) return;
    var d = apart(me, task.at);
    if (task.name === "parcel" && d < 3.8) { begin("carry"); sound("door"); City.say("Yours.", "Against the clock, with nobody shooting."); }
    else if (task.name === "carry" && d < 4 && Math.abs(me.vf) < 14) {
      var late = task.left <= 0, pay = late ? Math.round(fare / 2) : fare;
      City.earn(pay, "the parcel"); City.say("Signed for.", late ? "Late. That is half the money." : "The till round the corner pays better.");
      begin("till");
    } else if (task.name === "till") {
      if (d < 3.6 && Math.abs(me.vf) < 1.4) {
        task.hold += dt;
        if (task.hold >= 4.2) {
          take = 2500 + Math.round(Math.random() * 350) * 10;
          City.earn(take, "the till"); sound("till");
          begin("run");
          after(0.9, function () { wanted(true); });
          after(1.6, function () { City.say("Till emptied.", "Two stars for that."); });
        }
      } else task.hold = Math.max(0, task.hold - dt * 3);
    }
  }
  function away() {
    chase = null;
    var mine = task.name === "run", record = mine && (!best || clock < best);
    if (mine) {
      if (record) best = Math.round(clock);
      if (City.notes) { City.notes.drive = { best: best, rounds: (notes.rounds || 0) + 1 }; notes = City.notes.drive; City.save(); }
    }
    City.lose("They lost you.", mine ? "" : "Drive slowly for a while.");
    if (mine) {
      begin("free");
      again = { big: time(clock), small: record ? "Parcel, till and gone. Your best so far." : "Parcel, till and gone. Your best is " + time(best) + ".", go: "Once more", then: function () { begin("parcel"); } };
      after(2.2, function () { if (!before) hud.card(again); });
    }
    take = 0;
  }
  // What comes a moment after something else, so that not everything is said at once.
  var later = [];
  function after(s, then) { later.push({ t: s, then: then }); }
  // Caught. No handcuffs, no fault of the car's: it stands in front of the station.
  function lift() {
    var had = Math.min(City.cash, take), back = task.name === "run" ? "till" : task.name;
    chase = null; held = 2.3;
    sound("chirp"); sound("door", { after: 0.8 });
    City.lose("");
    City.say("They gave you a lift.", had ? "The fine is what was in the till." : "The car is outside.");
    hud.shutter(true);
    after(stage.calm() ? 0.9 : 1.5, function () {
      if (had) City.spend(had, "the fine");
      take = 0; police.length = 0;
      place(me, STATION, 0); others.forEach(function (c) { if (apart(c, me) < 9) someone(c); });
      cam.x = me.x; cam.z = me.z; begin(back === "carry" ? "carry" : back);
      hud.shutter(false);
    });
  }

  // ---- Names: a district as one comes into it, a street as one turns into it. ------------------------------------------------------------

  // One street of Gilbertia is named like a famous one in another game. Until its owner has decided about it the website doesn't call it out.
  var UNSAID = "Grove Street", been = { district: "", street: "", at: 0, soon: "" };
  function where(dt) {
    been.at += dt;
    var x = me.x - OX, z = me.z - OZ, d = null, k = kerb(me), along = Math.abs(k.s.flat ? Math.cos(me.a) : Math.sin(me.a)) > 0.8;
    city.districts.some(function (q) { if (x >= q[1] && z >= q[2] && x <= q[3] && z <= q[4]) d = q[0]; return !!d; });
    if (d && d !== been.district) { been.district = d; been.at = 0; been.soon = ""; City.place(d); }
    if (k.far < 7 && along && k.s.name !== been.street) { been.street = k.s.name; been.soon = k.s.name; }
    if (been.soon && been.at > 3) { if (been.soon !== UNSAID) City.place(been.soon); been.soon = ""; been.at = 0; }
  }
  var stood = 0, before = null, places = stage.places.map(function (p) { var q = spot(p.x, p.z), k = kerb(q); return { p: p, x: k.x, z: k.z }; });
  function look(dt) {
    stood = Math.abs(me.vf) < 1.2 ? stood + dt : 0;
    if (chase || task.name === "run" || task.hold > 0) { if (before) { before = null; hud.card(again); } return; }
    if (stood > 0.7 && !before) {
      var one = places.filter(function (q) { return apart(q, me) < 11; }).sort(function (a, b) { return apart(a, me) - apart(b, me); })[0];
      if (one) { before = one; hud.card({ big: one.p.name, small: one.p.line, href: one.p.href, go: "Read on" }); }
    } else if (before && apart(before, me) > 14) { before = null; hud.card(again); }
  }

  // ---- Hands: keys, a thumb, a mouse, a gamepad. --------------------------------------------------------------------------------------------

  var keys = {}, thumb = null, slideHeld = false, padHorn = false;
  var KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "slide", KeyH: "horn" };
  function key(e, down) {
    var k = KEYS[e.code];
    if (!k || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (k === "slide" && down && e.target.closest && e.target.closest("a, button")) return false;
    if (k === "horn") { if (down && !e.repeat) horn(); } else keys[k] = down;
    return true;
  }
  function pad() {
    var all = navigator.getGamepads ? navigator.getGamepads() : [], p = null;
    for (var i = 0; i < all.length; i++) if (all[i] && all[i].connected && all[i].mapping === "standard") p = all[i];
    if (!p) return null;
    var press = function (n) { return p.buttons[n] ? p.buttons[n].value : 0; }, side = Math.abs(p.axes[0]) > 0.14 ? p.axes[0] : press(15) - press(14);
    if (press(3) && !padHorn) horn();
    padHorn = !!press(3);
    return { gas: Math.max(press(7), press(0)) - Math.max(press(6), press(1)), steer: side, slide: press(2) > 0.5 || press(5) > 0.5 };
  }
  function steerMe(dt) {
    if (held > 0) { drive(me, 0, 0, true, dt); return; }
    if (thumb) { aim(me, thumb.turn, me.kind.top * 1.4 * thumb.pull, dt, slideHeld); return; }
    me.back = me.stuck = 0;
    var p = padNow, gas = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), turn = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), slide = !!keys.slide || slideHeld;
    if (p) { gas = clamp(gas + p.gas, -1, 1); turn = clamp(turn + p.steer, -1, 1); slide = slide || p.slide; }
    // A key is all or nothing; the wheel isn't.
    wheel = near(wheel, turn, turn ? 9 : 14, dt);
    drive(me, gas, wheel, slide, dt);
  }

  // ---- Sound: the engine, the tyres, and sirens that come more often and nearer the more stars there are. ------------------------------------

  var engine = null, tyres = null, hornAt = 0, wailAt = 0;
  function sound(name, how) { return City.sound(name, how) || { stop: function () {}, rate: function () {}, loud: function () {} }; }
  function horn() { if (now - hornAt > 0.35) { hornAt = now; sound("horn"); } }
  function noises(on) {
    if (on && City.loud) { if (!engine) engine = sound("engine", { hold: true, rate: 1, loud: 0.6 }); return; }
    if (engine) engine.stop();
    if (tyres) tyres.stop();
    engine = tyres = null;
  }
  function hum() {
    if (!City.loud) return;
    var v = Math.abs(me.vf), gear = v < 7 ? v / 7 : v < 14 ? 0.35 + (v - 7) / 11 : v < 22 ? 0.42 + (v - 14) / 14 : 0.5 + (v - 22) / 18;
    // With a station on the car stays behind it: one turned on a song, not an engine.
    if (engine) { engine.rate(0.85 + gear * 1.7 + (keys.up || thumb ? 0.18 : 0)); engine.loud(City.tuned ? 0.25 : 0.6); }
    var slip = me.sliding ? clamp(Math.abs(me.vs) * 0.13, 0, 1) : 0;
    if (slip > 0.15) {
      if (!tyres) tyres = sound("skid", { hold: true, loud: slip });
      tyres.loud(slip); tyres.rate(0.86 + v * 0.009);
    } else if (tyres) { tyres.stop(); tyres = null; }
    if (!chase || now < wailAt) return;
    var near_ = police.reduce(function (d, c) { return Math.min(d, apart(c, me)); }, 95), many = City.stars;
    sound("siren", { loud: clamp(1.15 - near_ / 100, 0.3, 1) * (0.4 + many * 0.12) * (chase.gone ? 0.5 : 1), rate: 0.97 + Math.random() * 0.06 });
    wailAt = now + 2.1 + Math.max(0, 5 - many) * 0.55;
  }
  City.on("loud", function () { noises(false); if (running) noises(true); });

  // ---- Everybody together. ---------------------------------------------------------------------------------------------------------------------------

  var me = make("gilbert_gt", "red", 0, 0, 0), others = [], police = [], people = [], cars = [me];
  var held = 0, wheel = 0, shake = 0, now = 0, padNow = null, marks = [], markAt = 0, wasSliding = false, rear = null, hits = 0;
  var cam = { x: 0, z: 0, y: 62, sx: 0, sz: 0 }, view = { tx: 0.8, ty: 0.5 }, flight = null, running = false, last = 0, over = 0;
  function place(c, p, a) { c.x = p.x; c.z = p.z; c.a = a; c.vx = c.vz = c.w = c.vf = c.vs = 0; c.back = c.stuck = 0; }
  // Is it on the screen, or within `rim` blocks of it?
  function shown(p, rim) { return Math.abs(p.x - cam.x) < view.tx * cam.y + rim && Math.abs(p.z - cam.z) < view.ty * cam.y + rim; }
  function step(dt) {
    now += dt;
    if (held > 0) held -= dt;
    steerMe(dt);
    others.forEach(function (c) { traffic(c, dt); });
    police.forEach(function (c) { patrol(c, dt); });
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i], hard = walls(c);
      for (var j = i + 1; j < cars.length; j++) {
        var h = crash(c, cars[j]);
        if (h > 2) { if (c.path && !c.plan) c.shock = 1.6; if (cars[j].path && cars[j].id !== "gpd_cruiser") cars[j].shock = 1.6; }
        if (i === 0) hard = Math.max(hard, h);
      }
      if (i === 0 && hard > 4 && now - hits > 0.22) { hits = now; sound(hard > 9 ? "crash" : "punch", { loud: clamp(hard / 15, 0.4, 1) }); shake = Math.max(shake, clamp(hard * 0.05, 0.1, 1)); }
      if (Math.hypot(c.vx, c.vz) > 1.5) for (var k = 0; k < props.length; k++) {
        var p = props[k];
        if (p.at || Math.abs(p.x - c.x) > 4 || Math.abs(p.z - c.z) > 4) continue;
        for (var q = 0; q < 3; q++) if (apart(round(c, q), p) < c.r + 0.4) { kick(p, c); break; }
      }
    }
    props.forEach(function (p) { if (p.at) tumble(p, dt); });
    people.forEach(function (p) { walk(p, dt); });
    tracks();
  }
  function tracks() {
    if (!me.sliding) { rear = null; return; }
    var fx = Math.cos(me.a), fz = Math.sin(me.a), side = me.r - 0.28, b = -1.62, now_ = [me.x + fx * b - fz * side, me.z + fz * b + fx * side, me.x + fx * b + fz * side, me.z + fz * b - fx * side];
    if (rear && Math.hypot(now_[0] - rear[0], now_[1] - rear[1]) < 0.5) return;
    if (rear) { marks[markAt] = [rear, now_]; markAt = (markAt + 1) % 420; }
    rear = now_;
  }

  // ---- The picture of it. -------------------------------------------------------------------------------------------------------------------------------

  var LAMP = [1, 0.615, 0.18], RED = [1, 0.18, 0.23], BLUE = [0.18, 0.42, 1];
  function bar(x0, z0, x1, z1, wide, c, much, solidity, y) {
    var d = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / d * wide / 2, nz = (x1 - x0) / d * wide / 2;
    world.mark(x0 + nx, z0 + nz, x0 - nx, z0 - nz, x1 + nx, z1 + nz, x1 - nx, z1 - nz, c[0] * much, c[1] * much, c[2] * much, solidity, 0, y);
  }
  function square(x, z, r, c, much) { world.mark(x - r, z - r, x + r, z - r, x - r, z + r, x + r, z + r, c[0] * much, c[1] * much, c[2] * much, 1, 0); }
  // Arrows along the way, from where one is.
  function trail() {
    if (!line) return;
    var off = 4 + (stage.calm() ? 0 : (now * 5) % 4), drawn_ = 0;
    for (var i = 1; i < line.length && drawn_ < 44; i++) {
      var a = line[i - 1], b = line[i], d = apart(a, b), dx = (b.x - a.x) / d, dz = (b.z - a.z) / d;
      for (; off < d - 1 && drawn_ < 44; off += 4, drawn_++) {
        var x = a.x + dx * off, z = a.z + dz * off, k = Math.hypot(x - task.at.x, z - task.at.z) < 5.2 ? 0 : 0.86 * Math.min(1, (46 - drawn_) / 20);
        if (k) for (var s = -1; s < 2; s += 2) bar(x + dx * 0.75, z + dz * 0.75, x - dx * 0.55 - dz * 1.25 * s, z - dz * 0.55 + dx * 1.25 * s, 0.62, LAMP, k, k);
      }
      off = Math.max(2.5, off - d);
    }
  }
  function ring(p, r, c, part) {
    var n = 24, turn = stage.calm() ? 0 : now * 0.5;
    for (var i = 0; i < n; i++) {
      var on = part === undefined || i / n < part, a = i / n * 2 * PI + (part === undefined ? turn : -PI / 2), b = a + 2 * PI / n * 0.72;
      bar(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, p.x + Math.cos(b) * r, p.z + Math.sin(b) * r, 0.62, c, on ? 0.95 : 0.22, on ? 0.9 : 0.4);
    }
    world.mark(p.x - r * 1.5, p.z - r * 1.5, p.x + r * 1.5, p.z - r * 1.5, p.x - r * 1.5, p.z + r * 1.5, p.x + r * 1.5, p.z + r * 1.5, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 0, 1);
  }
  var m = new Float32Array(12);
  // Axes of something that stands at (x, y, z), looks to `a` and leans forward by `lean`.
  function pose(x, y, z, a, lean, size) {
    var c = Math.cos(a) * size, s = Math.sin(a) * size, cl = Math.cos(lean || 0), sl = Math.sin(lean || 0);
    m[0] = s; m[1] = 0; m[2] = -c; m[3] = c * sl; m[4] = size * cl; m[5] = s * sl; m[6] = c * cl; m[7] = -size * sl; m[8] = s * cl; m[9] = x; m[10] = y; m[11] = z;
    return m;
  }
  function figure(p) {
    var air = p.jump ? 1 : 0, swing = p.wait > 0 ? 0 : Math.sin(p.step) * 0.75, arms = air ? 2.4 : swing, y = 1 + p.y, S = 1.2 / 16;
    var fx = Math.cos(p.a), fz = Math.sin(p.a);
    function limb(side, up, lean, w, h, c, hand) {         // hangs from (side, up), swings by lean
      pose(p.x - -fz * side * S, y + up * S, p.z - fx * side * S, p.a, lean, S);
      world.box(m, -w / 2, -h, -2, w / 2, 0, 2, c[0], c[1], c[2]);
      if (hand) world.box(m, -w / 2, -h, -2, w / 2, -h + 4, 2, hand[0], hand[1], hand[2]);
    }
    limb(-2, 12, swing, 4, 12, p.legs); limb(2, 12, -swing, 4, 12, p.legs);
    pose(p.x, y, p.z, p.a, 0, S);
    world.box(m, -4, 12, -2, 4, 24, 2, p.shirt[0], p.shirt[1], p.shirt[2]);
    world.box(m, -4, 24, -4, 4, 30, 4, p.skin[0], p.skin[1], p.skin[2]);
    world.box(m, -4.3, 29, -4.3, 4.3, 32.3, 3.4, p.hair[0], p.hair[1], p.hair[2]);
    world.box(m, -4.3, 25, -4.4, 4.3, 30, -2, p.hair[0], p.hair[1], p.hair[2]);
    limb(-6, 23, air ? -arms : -swing, 4, 11, p.shirt, p.skin); limb(6, 23, air ? -arms : swing, 4, 11, p.shirt, p.skin);
  }
  function driver(c) {
    // Only the open car shows who is at the wheel.
    if (c.id !== "gilbert_gt") return;
    var fx = Math.cos(c.a), fz = Math.sin(c.a), S = 0.94 / 16, sx = c.seat[0], sz = c.seat[2];
    pose(c.x + fz * sx + fx * sz, 1.4, c.z - fx * sx + fz * sz, c.a, 0, S);
    world.box(m, -4, 0, -3, 4, 11, 1.5, 0.9, 0.88, 0.82); world.box(m, -7.6, 5, -2, -4, 9, 8, 0.9, 0.88, 0.82); world.box(m, 4, 5, -2, 7.6, 9, 8, 0.9, 0.88, 0.82);
    world.box(m, -4, 11, -4, 4, 17, 4, 0.82, 0.6, 0.46); world.box(m, -4.3, 16, -4.4, 4.3, 19.4, 3.2, 0.16, 0.1, 0.08); world.box(m, -4.3, 12, -4.6, 4.3, 17, -2, 0.16, 0.1, 0.08);
  }
  function wares(what, p) {
    var turn = stage.calm() ? 0.6 : now * 1.9, up = stage.calm() ? 0 : Math.sin(now * 2.4) * 0.18;
    pose(p.x, 2.1 + up, p.z, turn, 0, 0.115);
    if (what === "parcel") { world.box(m, -9, 0, -7, 9, 13, 7, 0.78, 0.55, 0.32, 5); world.box(m, -9.2, 5, -2, 9.2, 13.3, 2, 0.95, 0.8, 0.56, 5); world.box(m, -7, 13, -5.4, -2.4, 13.6, 0, 0.96, 0.95, 0.9, 5); }
    else if (what === "till") {
      world.box(m, -9, 0, -7, 9, 7, 7, 0.34, 0.37, 0.45, 5); world.box(m, -8, 7, -7, 8, 14, 0, 0.42, 0.46, 0.55, 5); world.box(m, -6, 9, 0, 6, 13, 0.8, 0.6, 0.95, 0.55, 5); world.box(m, -8, 1.4, 7, 8, 5.4, 11, 0.42, 0.88, 0.4, 5);
    } else {
      pose(p.x, 1.5 + up, p.z, Math.PI / 4, 0, 0.115);
      world.box(m, -13, 0, -2.6, 13, 3, 2.6, LAMP[0], LAMP[1], LAMP[2], 5); world.box(m, -2.6, 0, -13, 2.6, 3.02, 13, LAMP[0], LAMP[1], LAMP[2], 5);
    }
  }
  function stage_(show) {
    world.begin();
    var i, a, c;
    for (i = 0; i < marks.length; i++) { a = marks[i]; if (!a || !shown({ x: a[1][0], z: a[1][1] }, 2)) continue; var old = (markAt - i + 420) % 420, k = 0.42 * (old > 340 ? (420 - old) / 80 : 1); bar(a[0][0], a[0][1], a[1][0], a[1][1], 0.42, [0, 0, 0], 0, k); bar(a[0][2], a[0][3], a[1][2], a[1][3], 0.42, [0, 0, 0], 0, k); }
    if (task.at && !chase) { trail(); ring(task.at, 3.1, LAMP, task.hold > 0 ? task.hold / 4.2 : undefined); wares(task.name === "carry" ? "here" : task.name, task.at); }
    var blink = stage.calm() ? 0 : Math.floor(now * 4.4) % 2, lit = 0;
    for (i = 0; i < cars.length; i++) {
      c = cars[i];
      if (!shown(c, 14)) continue;
      var fx = Math.cos(c.a), fz = Math.sin(c.a), L = c.out + c.r, R = c.r;
      // Its shadow, away from the moon, and what its lamps throw on the road.
      world.mark(c.x + fx * L - fz * R + 0.45, c.z + fz * L + fx * R + 0.45, c.x + fx * L + fz * R + 0.45, c.z + fz * L - fx * R + 0.45, c.x - fx * L - fz * R + 0.45, c.z - fz * L + fx * R + 0.45, c.x - fx * L + fz * R + 0.45, c.z - fz * L - fx * R + 0.45, 0, 0, 0, 0.55, 0);
      if (i) {
        var n = L - 0.2, f = L + 13;
        world.mark(c.x + fx * n - fz * R, c.z + fz * n + fx * R, c.x + fx * n + fz * R, c.z + fz * n - fx * R, c.x + fx * f - fz * 5.2, c.z + fz * f + fx * 5.2, c.x + fx * f + fz * 5.2, c.z + fz * f - fx * 5.2, 0.4, 0.36, 0.26, 0, 2, 1.03);
      }
      var b = L + 0.8, t = 0.16 + (c.look.brake ? 0.34 : 0);
      world.mark(c.x - fx * b - 2.3, c.z - fz * b - 2.3, c.x - fx * b + 2.3, c.z - fz * b - 2.3, c.x - fx * b - 2.3, c.z - fz * b + 2.3, c.x - fx * b + 2.3, c.z - fz * b + 2.3, t, t * 0.1, t * 0.12, 0, 1, 1.03);
      if (c.id === "gpd_cruiser" && chase) {
        c.look.red = blink; c.look.blue = 1 - blink;
        if (lit < 2) { lit++; world.glow(c.x - fz, c.z + fx, blink ? 1 : 0.12, false); world.glow(c.x + fz, c.z - fx, blink ? 0.12 : 1, true); }
      } else c.look.red = c.look.blue = 0;
      world.car(c.look, c.x, 1, c.z, c.a, c.roll, c.pitch);
      driver(c);
    }
    people.forEach(function (p) { if (shown(p, 3)) { world.mark(p.x - 0.5, p.z - 0.5, p.x + 0.5, p.z - 0.5, p.x - 0.5, p.z + 0.5, p.x + 0.5, p.z + 0.5, 0, 0, 0, 0.5, 1); figure(p); } });
    props.forEach(function (p) {
      if (p.at === 2 && apart(p, me) > 85 && p.t > 12) stand(p);
      if (p.kind === 1 && p.at && p.t < 9 && shown({ x: p.hx, z: p.hz }, 3)) water(p);
      if (!shown(p, 3)) return;
      pose(p.x, 1 + p.y + (p.at === 2 ? 0.4 : 0), p.z, p.a, p.at ? p.roll : 0, 1);
      if (p.kind) { world.box(m, -0.24, 0, -0.24, 0.24, 0.85, 0.24, 0.72, 0.13, 0.13); world.box(m, -0.4, 0.42, -0.14, 0.4, 0.68, 0.14, 0.72, 0.13, 0.13); world.box(m, -0.3, 0.85, -0.3, 0.3, 1, 0.3, 0.86, 0.8, 0.7); }
      else { world.box(m, -0.4, 0, -0.4, 0.4, 0.95, 0.4, 0.27, 0.29, 0.33); world.box(m, -0.47, 0.95, -0.47, 0.47, 1.1, 0.47, 0.4, 0.42, 0.47); }
    });
    world.small();
    if (show) charted(blink);
  }
  function water(p) {
    var push = Math.min(1, (9 - p.t) / 2);
    for (var i = 0; i < 44; i++) {
      var odd = Math.sin(i * 127.1) * 43758.5, a = (odd - Math.floor(odd)) * 2 * PI, k = (p.t * 1.35 + i * 0.6181) % 1, r = k * (0.9 + (i % 5) * 0.42) * push, y = (k * 8.6 - k * k * 8.6) * push, s = 0.07 + 0.1 * k, c = 1 - k * 0.45;
      pose(p.hx + Math.cos(a) * r, 1 + Math.max(0, y), p.hz + Math.sin(a) * r, a, 0, 1);
      world.box(m, -s, 0, -s, s, s * 2, s, 0.66 * c, 0.86 * c, 0.92 * c, 5);
    }
    world.mark(p.hx - 3, p.hz - 3, p.hx + 3, p.hz - 3, p.hx - 3, p.hz + 3, p.hx + 3, p.hz + 3, 0.02, 0.09, 0.1, 0.45, 1);
  }
  function charted(blink) {
    if (line && !chase) [[5.4, [0, 0, 0], 0], [3, LAMP, 1]].forEach(function (one) { for (var i = 1; i < line.length; i++) { var a = line[i - 1], b = line[i], d = apart(a, b), ux = (b.x - a.x) / d * one[0] / 2, uz = (b.z - a.z) / d * one[0] / 2; bar(a.x - ux, a.z - uz, b.x + ux, b.z + uz, one[0], one[1], one[2], 1); } });
    if (task.at && !chase) { square(task.at.x, task.at.z, 5.4, LAMP, 0); square(task.at.x, task.at.z, 3.6, [1, 1, 1], 1); }
    if (chase) police.forEach(function (c) { square(c.x, c.z, 4.8, RED, 0); square(c.x, c.z, 3.4, blink ? RED : BLUE, 1); });
    [[7.4, 0], [5, 1]].forEach(function (q) {
      var r = q[0], fx = Math.cos(me.a), fz = Math.sin(me.a), v = q[1];
      world.mark(me.x + fx * r, me.z + fz * r, me.x - fx * r * 0.8 - fz * r * 0.8, me.z - fz * r * 0.8 + fx * r * 0.8, me.x - fx * r * 0.8 + fz * r * 0.8, me.z - fz * r * 0.8 - fx * r * 0.8, me.x - fx * r * 0.3, me.z - fz * r * 0.3, v, v, v, 1, 0);
    });
  }

  // ---- The clock behind it all. ----------------------------------------------------------------------------------------------------------------------------

  var HIGH = 60;                                          // how high the eye stands over a car that stands
  var scale = Math.min(window.matchMedia && matchMedia("(pointer: coarse)").matches ? 1.6 : 2, window.devicePixelRatio || 1), slow = 0, taken = 0, frames = 0, spent = 0, told_ = "";
  function fit() {
    var c = stage.canvas, w = c.clientWidth, h = c.clientHeight, s = w / h;
    if (!w || !h) return;
    if (c.width !== Math.round(w * scale) || c.height !== Math.round(h * scale)) { c.width = Math.round(w * scale); c.height = Math.round(h * scale); }
    if (s >= 1) { view.ty = 0.5; view.tx = 0.5 * s; if (view.tx > 1.05) { view.tx = 1.05; view.ty = 1.05 / s; } } else { view.tx = 0.36; view.ty = 0.36 / s; if (view.ty > 0.82) { view.ty = 0.82; view.tx = 0.82 * s; } }
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function smooth(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  // A moment of the game, without the picture of it.
  function play(dt) {
    for (over = Math.min(over + dt, STEP * 7); over >= STEP; over -= STEP) step(STEP);
    var due = later.filter(function (l) { return (l.t -= dt) <= 0; });
    if (due.length) { later = later.filter(function (l) { return l.t > 0; }); due.forEach(function (l) { l.then(); }); }
    if (chase) hunt(dt);
    if (held <= 0) { mission(dt); look(dt); where(dt); }
    cars = [me].concat(others, police);
    others.forEach(function (c) { if (apart(c, me) > 135) someone(c); });
    if (others.length < TRAFFIC) { var more = someone(null); if (more) others.push(more); }
    if (!chase) police = police.filter(function (c) { return apart(c, me) < 70 || shown(c, 4); });
    lineAge += dt;
    if (task.at && lineAge > 0.4) { lineAge = 0; line = way(me, task.at); }
    if (!task.at) line = null;
    // The eye runs ahead of the car and stands higher the faster it goes.
    var q = stage.calm() ? 0 : 0.5, lx = clamp(me.vx * q, -17, 17), lz = clamp(me.vz * q * 1.1, -17, 17);
    cam.sx = near(cam.sx, lx, 2.6, dt); cam.sz = near(cam.sz, lz, 2.6, dt);
    cam.y = near(cam.y, HIGH + (stage.calm() ? 0 : Math.abs(me.vf) * 0.7), 1.5, dt);
    cam.x = me.x + cam.sx; cam.z = me.z + cam.sz;
    hum();
    shake = Math.max(0, shake - dt * 3.2);
  }
  function frame(t) {
    if (!running) return;
    loop = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - last) / 1000 || 0), started = performance.now(), rise = 1, show = 1, close = null;
    last = t;
    if (world.lost()) { stage.leave(); return; }
    fit();
    padNow = pad();
    var fly = flight;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.long);
      var u = fly.down ? fly.t : 1 - fly.t, e = ease(u);
      var y1 = HIGH, y = Math.exp(Math.log(fly.y) + (Math.log(y1) - Math.log(fly.y)) * e), k = clamp((y - y1) / (fly.y - y1), 0, 1);
      cam.y = y; cam.x = me.x + (fly.x - me.x) * k; cam.z = me.z + (fly.z - me.z) * k;
      show = smooth(0.36, 0.6, u); rise = smooth(0.62, 1, u);
      close = [me.x - 95, me.z - 80, me.x + 95, me.z + 80];
      if (fly.t >= 1) { flight = null; if (fly.then) { fly.then(); if (!running) return; } }
    }
    if (!fly) play(dt);
    world.beam(me.x + Math.cos(me.a) * 2.4, me.z + Math.sin(me.a) * 2.4, me.a);
    stage_(!fly);
    var s = stage.calm() ? 0 : shake * shake, small = hud.small();
    world.draw({
      x: cam.x + (Math.random() - 0.5) * s * 1.6, z: cam.z + (Math.random() - 0.5) * s * 1.6, y: cam.y, back: rise < 1 ? rise * 9 : 9, tx: view.tx, ty: view.ty, rise: rise, show: show, near: close,
      head: [me.x + Math.cos(me.a) * 1.6, me.z + Math.sin(me.a) * 1.6, me.a], beam: 1, time: now, map: fly ? null : { x: small.x, y: small.y, size: small.size, span: small.span, at: [me.x, me.z] }
    });
    var say = told(), key_ = say.join("|");
    if (key_ !== told_) { told_ = key_; hud.task(say[0], say[1], say[2]); }
    hud.speed(Math.round(Math.abs(me.vf) / me.kind.top * me.kind.mph));
    // Too slow for this device? Then fewer points, not fewer pictures.
    spent += performance.now() - started; frames++;
    if (!fly && dt > 0.0205) slow++; else slow = Math.max(0, slow - 0.6);
    if (slow > 40 && scale > 0.8) { scale = Math.max(0.8, scale * 0.8); slow = 0; }
  }
  var loop = 0;
  function go() { if (running) return; running = true; last = performance.now(); loop = requestAnimationFrame(frame); noises(true); }
  function halt() { running = false; cancelAnimationFrame(loop); noises(false); keys = {}; thumb = null; }

  return {
    open: function (from) {
      var own = stage.car();
      if (own.id !== me.id) me = make(own.id, own.paint, 0, 0, 0);
      place(me, BANK, -PI / 2);
      fit(); cam.x = me.x; cam.z = me.z; cam.y = 62;
      others = []; police = []; marks = []; later = []; chase = null; held = 0; before = null;
      for (var i = 0; i < TRAFFIC; i++) { var one = someone(null, true); if (one) others.push(one); }
      while (people.length < 15) people.push(person());
      people.forEach(function (p) { stroll(p, true); });
      cars = [me].concat(others);
      props.forEach(stand);
      begin("parcel"); line = way(me, HALL); been = { district: "", street: "", at: 9, soon: "" };
      if (stage.calm()) flight = null; else flight = { down: true, t: 0, long: 1.75, x: from.x, z: from.z, y: from.y };
      if (City.stars > 1) wanted(false);
      // The first picture is there before anybody looks; the graphics card takes its time over it.
      running = true; frame(last = performance.now()); running = false; cancelAnimationFrame(loop); world.wait();
    },
    // Where the eye has to be so that the city lies exactly on the page's map: `s` points a block, the block (x, z) in the middle.
    eye: function (s, x, z) { fit(); return { x: x + OX, z: z + OZ, y: 1 + stage.canvas.clientHeight / 2 / (view.ty * s) }; },
    shut: function (to, done) { noises(false); if (stage.calm()) { halt(); done(); return; } flight = { down: false, t: 0, long: 0.8, x: to.x, z: to.z, y: to.y, then: function () { halt(); done(); } }; },
    go: go, halt: halt, horn: horn,
    key: key,
    slide: function (on) { slideHeld = on; },
    // A thumb: which way it is pulled (radians) and how far (0 to 1). A mouse: from the car to the pointer.
    thumb: function (turn, pull) { thumb = turn === null ? null : { turn: turn, pull: pull }; },
    onScreen: function () { var c = stage.canvas, d = view.ty * (cam.y - 1); return { x: c.clientWidth / 2 + (me.x - cam.x) / d * c.clientHeight / 2, y: c.clientHeight / 2 + (me.z - cam.z) / d * c.clientHeight / 2 }; },
    // For trying it out.
    look: function () { return { me: me, others: others, police: police, people: people, props: props, task: task, chase: chase, cam: cam, clock: clock, scale: scale, ms: spent / Math.max(1, frames), frames: frames, count: world.count(), cell: cell, way: way, further: further, aim: aim, begin: begin, wanted: wanted, place: place, spot: spot, nodes: nodes, fare: fare, allowed: allowed, play: play }; }
  };
};
