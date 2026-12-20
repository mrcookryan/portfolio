document.documentElement.classList.add("js");

var heroHeightLock = 0;
var mobileHeroQuery = window.matchMedia("(max-width: 959px)");

function clearHeroHeight() {
  heroHeightLock = 0;
  document.documentElement.style.removeProperty("--hero-height");
  var hero = document.querySelector(".hero");
  if (!hero) return;
  hero.style.removeProperty("--hero-height");
  var visual = hero.querySelector(".hero__visual");
  var img = visual ? visual.querySelector("img") : null;
  if (visual) visual.style.removeProperty("height");
  if (img) img.style.removeProperty("height");
}

function lockHeroHeight(force) {
  if (!mobileHeroQuery.matches) {
    clearHeroHeight();
    return;
  }

  if (force || !heroHeightLock) {
    var measured = window.innerHeight || document.documentElement.clientHeight || 0;
    if (measured > 0) heroHeightLock = Math.round(measured);
  }
  if (!heroHeightLock) return;

  var value = heroHeightLock + "px";
  document.documentElement.style.setProperty("--hero-height", value);

  var hero = document.querySelector(".hero");
  if (!hero) return;

  hero.style.setProperty("--hero-height", value);
  var visual = hero.querySelector(".hero__visual");
  var img = visual ? visual.querySelector("img") : null;
  var box = hero.offsetHeight > heroHeightLock ? hero.offsetHeight : heroHeightLock;
  var boxValue = box + "px";
  if (visual) visual.style.height = boxValue;
  if (img) img.style.height = boxValue;
}

lockHeroHeight(false);

document.addEventListener("DOMContentLoaded", function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  initNav();
  initReveals(reduce);
  initPraise(reduce);
  initFilmstrip(reduce);
  initMenuSpy();
  initForm();
  lockHeroHeight(false);

  window.addEventListener("orientationchange", function () {
    window.setTimeout(function () {
      lockHeroHeight(true);
    }, 250);
  });
  if (mobileHeroQuery.addEventListener) {
    mobileHeroQuery.addEventListener("change", function () {
      lockHeroHeight(true);
    });
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      lockHeroHeight(false);
    });
  }
});

function initNav() {
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;

  function sync() {
    toggle.setAttribute("aria-expanded", toggle.checked ? "true" : "false");
  }

  toggle.addEventListener("change", sync);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && toggle.checked) {
      toggle.checked = false;
      sync();
      toggle.focus();
    }
  });

  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      if (window.matchMedia("(max-width: 959px)").matches) {
        toggle.checked = false;
        sync();
      }
    });
  });

  sync();
}

function initReveals(reduce) {
  var nodes = document.querySelectorAll(".reveal");
  if (!nodes.length) return;

  if (reduce || !("IntersectionObserver" in window)) {
    nodes.forEach(function (node) {
      node.classList.add("is-in");
    });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  nodes.forEach(function (node) {
    observer.observe(node);
  });
}

function initPraise(reduce) {
  var root = document.querySelector("[data-praise]");
  if (!root) return;

  var quotes = Array.prototype.slice.call(root.querySelectorAll("[data-quote]"));
  var tabs = Array.prototype.slice.call(root.querySelectorAll("[data-tab]"));
  var prev = root.querySelector("[data-prev]");
  var next = root.querySelector("[data-next]");
  var count = root.querySelector("[data-count]");
  var index = 0;
  var timer = 0;

  function show(nextIndex) {
    index = (nextIndex + quotes.length) % quotes.length;
    quotes.forEach(function (quote, quoteIndex) {
      quote.classList.toggle("is-active", quoteIndex === index);
    });
    tabs.forEach(function (tab, tabIndex) {
      var active = tabIndex === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });
    if (count) {
      count.textContent = String(index + 1).padStart(2, "0") + " / " + String(quotes.length).padStart(2, "0");
    }
  }

  function stop() {
    window.clearInterval(timer);
  }

  function start() {
    stop();
    if (reduce || quotes.length < 2) return;
    timer = window.setInterval(function () {
      show(index + 1);
    }, 7200);
  }

  tabs.forEach(function (tab, tabIndex) {
    tab.addEventListener("click", function () {
      show(tabIndex);
      start();
    });
  });

  if (prev) {
    prev.addEventListener("click", function () {
      show(index - 1);
      start();
    });
  }

  if (next) {
    next.addEventListener("click", function () {
      show(index + 1);
      start();
    });
  }

  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", function (event) {
    if (!root.contains(event.relatedTarget)) start();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  show(0);
  start();
}

function initFilmstrip(reduce) {
  var root = document.querySelector("[data-filmstrip]");
  if (!root) return;

  var track = root.querySelector(".filmstrip__track");
  var prev = root.querySelector("[data-gallery-prev]");
  var next = root.querySelector("[data-gallery-next]");
  if (!track) return;

  var behavior = reduce ? "auto" : "smooth";

  function amount() {
    return Math.min(track.clientWidth * 0.72, 460);
  }

  if (prev) {
    prev.addEventListener("click", function () {
      track.scrollBy({ left: -amount(), behavior: behavior });
    });
  }

  if (next) {
    next.addEventListener("click", function () {
      track.scrollBy({ left: amount(), behavior: behavior });
    });
  }

  track.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      track.scrollBy({ left: amount(), behavior: behavior });
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      track.scrollBy({ left: -amount(), behavior: behavior });
    }
  });

  var dragging = false;
  var startX = 0;
  var startScroll = 0;

  track.addEventListener("pointerdown", function (event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging = true;
    startX = event.clientX;
    startScroll = track.scrollLeft;
    track.classList.add("is-dragging");
    track.setPointerCapture(event.pointerId);
  });

  track.addEventListener("pointermove", function (event) {
    if (!dragging) return;
    track.scrollLeft = startScroll - (event.clientX - startX);
  });

  function endDrag() {
    dragging = false;
    track.classList.remove("is-dragging");
  }

  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", endDrag);
}

function initMenuSpy() {
  var links = Array.prototype.slice.call(document.querySelectorAll(".menu-nav a"));
  if (!links.length || !("IntersectionObserver" in window)) return;

  var sections = links
    .map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    })
    .filter(Boolean);

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = "#" + entry.target.id;
        links.forEach(function (link) {
          link.classList.toggle("is-current", link.getAttribute("href") === id);
        });
      });
    },
    { rootMargin: "-45% 0px -48% 0px", threshold: 0 }
  );

  sections.forEach(function (section) {
    observer.observe(section);
  });
}

function initForm() {
  var form = document.querySelector("[data-inquiry]");
  if (!form) return;

  var select = form.querySelector("#service");
  var day = document.getElementById("preferred-day");
  var params = new URLSearchParams(window.location.search);
  var requested = params.get("service");

  if (day) {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, "0");
    var date = String(now.getDate()).padStart(2, "0");
    day.min = now.getFullYear() + "-" + month + "-" + date;
  }

  if (select && requested) {
    Array.prototype.forEach.call(select.options, function (option) {
      if (option.value === requested) select.value = requested;
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var fields = [
      { id: "full-name", test: function (value) { return value.trim().length >= 2; }, message: "Please enter your name." },
      { id: "email", test: function (value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()); }, message: "Enter a valid email address." },
      { id: "phone", test: function (value) { return value.replace(/\D/g, "").length >= 10; }, message: "Enter a phone number we can reach you on." },
      { id: "service", test: function (value) { return value.trim() !== ""; }, message: "Choose a service, or tell us you are not sure yet." },
      { id: "preferred-day", test: function (value) { return isUpcoming(value); }, message: "Choose today or a future day." },
      { id: "notes", test: function (value) { return value.trim().length <= 800; }, message: "Please keep notes under 800 characters." }
    ];

    var firstInvalid = null;

    fields.forEach(function (field) {
      var input = document.getElementById(field.id);
      var wrap = input ? input.closest(".field") : null;
      var error = wrap ? wrap.querySelector(".field__error") : null;
      if (!input || !wrap || !error) return;

      var valid = field.test(input.value);
      wrap.classList.toggle("is-invalid", !valid);
      error.textContent = valid ? "" : field.message;
      if (!valid && !firstInvalid) firstInvalid = input;
    });

    var status = document.getElementById("form-status");
    if (firstInvalid) {
      if (status) {
        status.hidden = true;
        status.textContent = "";
      }
      firstInvalid.focus();
      return;
    }

    var name = document.getElementById("full-name").value.trim().split(" ")[0];
    if (status) {
      status.hidden = false;
      status.textContent = "Thank you, " + name + ". Your request is noted in this browser. To hold a chair, call (212) 555-0148 or email hello@sterlingandstone.com. We confirm every appointment personally.";
      status.focus();
    }
    form.querySelectorAll(".field").forEach(function (wrap) {
      wrap.classList.remove("is-invalid");
      var error = wrap.querySelector(".field__error");
      if (error) error.textContent = "";
    });
    form.reset();
  });
}

function isUpcoming(value) {
  if (!value) return false;
  var chosen = new Date(value + "T00:00:00");
  if (Number.isNaN(chosen.getTime())) return false;
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  return chosen >= today;
}
