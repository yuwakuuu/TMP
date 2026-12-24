// The corners at the top of every page: the menu's button, the switch for the sound, money and stars; and the phone they open. On a small
// screen the phone is the menu. On every screen it is the pocket: the radio, what one bought and the crowns (radio.js, city.js, tags.js).
// A browser without <dialog> keeps the row of links.
(function () {
  "use strict";
  var head = document.querySelector(".hud"), body = document.body;
  if (!head) return;

  // A game within the page: what one makes and spends here, and who is looking for one (city.js). Not where money of another
  // kind stands: in the store it is real, and on a player's page it is theirs.
  if (!body.matches(".shop, .mine")) {
    head.insertAdjacentHTML("beforeend", '<div class="hud-score" aria-hidden="true"><span class="money" data-money>$0</span><span class="stars" data-stars><i></i><i></i><i></i><i></i><i></i></span></div>');
  }

  var phone = document.createElement("dialog"), call = document.createElement("button");
  if (!phone.showModal) return;
  var at = body.querySelector(".lost") ? head.querySelector(".hud-home").getAttribute("href").replace("index.html", "") : "", start = body.classList.contains("home") ? "" : at + "index.html";
  phone.className = "phone";
  phone.setAttribute("aria-label", "Menu");
  phone.innerHTML = '<div class="phone-top"><a href="' + at + 'status.html"><span class="hide">Server status:</span><i class="lamp" aria-hidden="true"></i><span data-light-short>Status</span></a>' +
    '<button class="key" type="button" data-sound="back">Close</button></div><div class="compass"><ul class="apps routes">' +
    [["city.html", "plan", "City"], ["updates.html", "parcel", "News"], ["boards.html", "belt", "Boards"], ["store.html", "coins-1", "Store"], ["you.html", "phone", "You"], [start + "#join", "room", "Get in"]].map(function (one) {
      return '<li><a href="' + (one[0].charAt(0) === "#" || one[0].indexOf(at + "index") === 0 ? "" : at) + one[0] + '"><span><img src="' + at + "img/item-" + one[1] + '.webp" width="360" height="300" loading="lazy" alt="">' + one[2] + "</span></a></li>";
    }).join("") + '</ul>' +
    '<a class="hub" href="' + at + 'index.html" aria-label="Home"><span><img alt="" src="' + at + 'img/mark-k.webp"><img alt="" src="' + at + 'img/mark-crown.webp"></span>Home</a></div>' +
    '<div class="phone-radio"></div><div class="phone-crowns"></div><p class="phone-more"><a href="' + start + '#questions">Questions</a> <a href="' + at + 'rules.html">Rules</a> <a href="' + at + 'privacy.html">Privacy</a> ' +
    '<a data-link="discord" data-if="discord" hidden>Discord</a></p>';
  body.appendChild(phone);

  call.type = "button"; call.className = "hud-phone key"; call.textContent = "Menu";
  call.setAttribute("aria-haspopup", "dialog");
  head.querySelector(".hud-nav").after(call);
  document.documentElement.classList.add("phoned");
  var wheel = phone.querySelector(".compass"), hub = wheel.querySelector(".hub");
  var routes = Array.from(wheel.querySelectorAll(".routes a"));
  call.addEventListener("click", function () {
    phone.showModal();
    phone.scrollTop = 0;
  });

  // Keep real links for taps, screen readers, opening in a new tab and keyboard use.
  wheel.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    var i = routes.indexOf(document.activeElement);
    routes[i < 0 ? (step > 0 ? 0 : routes.length - 1) : (i + step + routes.length) % routes.length].focus();
  });

  // Slide from the crown to a sector. Returning to the centre cancels a drag.
  // The outer links still allow scrolling down to the radio and the crowns.
  var current = head.querySelector(".hud-nav [aria-current]");
  routes.forEach(function (link) {
    if (current && link.href === current.href) link.setAttribute("aria-current", "page");
  });
  var held = null, pointed = null, dragged = false;
  function point(link) {
    if (link === pointed) return;
    if (pointed) pointed.classList.remove("aim");
    pointed = link;
    if (pointed) pointed.classList.add("aim");
  }
  function release() { held = null; point(null); }
  hub.addEventListener("dragstart", function (e) { e.preventDefault(); });
  hub.addEventListener("pointerdown", function (e) {
    if (!e.isPrimary || e.button !== 0) return;
    dragged = false;
    held = e.pointerId;
    hub.setPointerCapture(held);
  });
  hub.addEventListener("pointermove", function (e) {
    if (e.pointerId !== held) return;
    var box = wheel.getBoundingClientRect(), r = box.width / 2;
    var x = e.clientX - box.left - r, y = e.clientY - box.top - r, d = Math.hypot(x, y);
    if (d > r * .34) dragged = true;
    var sector = Math.round(Math.atan2(x, -y) * routes.length / (2 * Math.PI));
    point(d > r * .34 && d <= r ? routes[(sector + routes.length) % routes.length] : null);
  });
  hub.addEventListener("pointerup", function (e) {
    if (e.pointerId !== held) return;
    var link = pointed;
    release();
    if (link) link.click();
  });
  hub.addEventListener("click", function (e) {
    if (dragged && e.detail) { e.preventDefault(); e.stopPropagation(); }
    dragged = false;
  });
  hub.addEventListener("lostpointercapture", release);
  phone.addEventListener("close", release);
  phone.addEventListener("cancel", function () { if (window.City) City.sound("back"); });
  phone.addEventListener("click", function (e) {
    if (e.target === phone && window.City) City.sound("back");
    if (e.target === phone || e.target.closest("a, .phone-top button")) phone.close();
  });
})();
