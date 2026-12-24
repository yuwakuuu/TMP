// The credits at the end of the start page roll by themselves, slowly, in under twenty seconds. Whoever scrolls in them, touches
// them or presses the button takes over. With less motion they stand still and are as long as they are.
(function () {
  "use strict";
  var box = document.getElementById("credits"), roll = box && box.querySelector(".roll");
  if (!roll || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var button = document.createElement("button"), on = false, seen = false, last = 0, y = 0;
  box.classList.add("rolling");
  roll.tabIndex = 0;
  roll.setAttribute("role", "region");
  roll.setAttribute("aria-labelledby", "credits-h");
  button.type = "button";
  button.className = "key";
  box.append(button);

  function end() { return roll.scrollHeight - roll.clientHeight; }
  function say() { button.textContent = roll.scrollTop >= end() - 2 ? "Again" : on ? "Stop" : "Roll on"; }
  function step(now) {
    if (!on) return;
    if (last) y += Math.max(60, end() / 19) * Math.min(now - last, 100) / 1000;
    last = now;
    roll.scrollTop = y;
    if (y >= end()) stop(); else City.frame(step);
  }
  function start() { if (on) return; on = true; last = 0; y = roll.scrollTop; say(); City.frame(step); }
  function stop() { on = false; say(); }
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (kind) { roll.addEventListener(kind, stop, { passive: true }); });
  roll.addEventListener("scroll", say, { passive: true });
  button.addEventListener("click", function () {
    if (on) return stop();
    if (roll.scrollTop >= end() - 2) roll.scrollTop = 0;
    start();
  });
  // It begins once most of it can be seen, and waits while nobody looks.
  new IntersectionObserver(function (all) {
    var here = all[all.length - 1].intersectionRatio > .7;
    if (here && !seen) { seen = true; start(); }
    if (!here && on) { stop(); seen = false; }
  }, { threshold: [0, .7, .75] }).observe(box);
  say();
})();
