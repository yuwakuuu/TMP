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
  var at = body.querySelector(".lost") ? "/" : "", start = body.classList.contains("home") ? "" : at + "index.html";
  phone.className = "phone";
  phone.setAttribute("aria-label", "Menu");
  phone.innerHTML = '<div class="phone-top"><a href="' + at + 'status.html"><span class="hide">Server status:</span><i class="lamp" aria-hidden="true"></i><span data-light-short>Status</span></a>' +
    '<button class="key" type="button" data-sound="back">Close</button></div><ul class="apps">' +
    [["city.html", "plan", "City"], ["updates.html", "parcel", "News"], ["boards.html", "belt", "Boards"], ["store.html", "coins-1", "Store"], ["you.html", "phone", "You"], [start + "#join", "room", "Get in"]].map(function (one) {
      return '<li><a href="' + (one[0].charAt(0) === "#" || one[0].indexOf(at + "index") === 0 ? "" : at) + one[0] + '"><img src="' + at + "img/item-" + one[1] + '.webp" width="360" height="300" loading="lazy" alt="">' + one[2] + "</a></li>";
    }).join("") + '</ul><div class="phone-radio"></div><div class="phone-crowns"></div><p class="phone-more"><a href="' + start + '#questions">Questions</a> <a href="' + at + 'rules.html">Rules</a> <a href="' + at + 'privacy.html">Privacy</a> ' +
    '<a data-link="discord" data-if="discord" hidden>Discord</a></p>';
  body.appendChild(phone);

  call.type = "button"; call.className = "hud-phone key"; call.textContent = "Menu";
  call.setAttribute("aria-haspopup", "dialog");
  head.querySelector(".hud-nav").after(call);
  document.documentElement.classList.add("phoned");
  call.addEventListener("click", function () { phone.showModal(); });
  phone.addEventListener("cancel", function () { if (window.City) City.sound("back"); });
  phone.addEventListener("click", function (e) {
    if (e.target === phone && window.City) City.sound("back");
    if (e.target === phone || e.target.closest("a, .phone-top button")) phone.close();
  });
})();
