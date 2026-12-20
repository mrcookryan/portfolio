(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var header = document.querySelector("[data-header]");
  var toggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("#site-nav");

  function setScrolled() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  setScrolled();
  window.addEventListener("scroll", setScrolled, { passive: true });

  function closeNav() {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
      nav.classList.toggle("is-open", !open);
      document.body.classList.toggle("nav-open", !open);
      if (!open) {
        var first = nav.querySelector("a");
        if (first) first.focus();
      }
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeNav();
        toggle.focus();
      }
    });
  }

  document.querySelectorAll("img[data-placeholder]").forEach(function (img) {
    function markMissing() {
      img.classList.add("is-missing");
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
    }
    img.addEventListener("error", markMissing);
    img.addEventListener("load", function () {
      if (img.naturalWidth > 0) {
        var shot = img.closest("[data-shot]");
        if (shot) shot.classList.add("has-photo");
      }
    });
    if (img.complete && img.naturalWidth === 0) markMissing();
    if (img.complete && img.naturalWidth > 0) {
      var shot = img.closest("[data-shot]");
      if (shot) shot.classList.add("has-photo");
    }
  });

  var reveals = document.querySelectorAll("[data-reveal]");
  if (reveals.length && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reveals.forEach(function (el) {
      el.style.animation = "none";
      el.style.opacity = "0";
      el.style.transform = "translateY(16px)";
    });
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.style.transition = "opacity 0.7s ease, transform 0.7s ease";
          entry.target.style.opacity = "1";
          entry.target.style.transform = "none";
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.16 }
    );
    reveals.forEach(function (el) {
      observer.observe(el);
    });
  }

  function showStatusFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var sent = params.get("sent");
    if (!sent) return;
    var success = document.querySelector("[data-success]");
    var failure = document.querySelector("[data-failure]");
    var form = document.querySelector("[data-form]");
    if (sent === "1" && success) {
      success.hidden = false;
      if (form) form.hidden = true;
      success.focus();
    } else if (failure) {
      failure.hidden = false;
      failure.focus();
    }
  }

  showStatusFromQuery();

  document.querySelectorAll("[data-form]").forEach(function (form) {
    var started = form.querySelector('input[name="form_started"]');
    if (started && !started.value) started.value = String(Date.now());

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validateForm(form)) return;

      var button = form.querySelector('[type="submit"]');
      var success = form.parentElement.querySelector("[data-success]");
      var failure = form.parentElement.querySelector("[data-failure]");
      if (button) {
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
      }
      if (failure) failure.hidden = true;

      var data = new FormData(form);
      fetch(form.action, {
        method: "POST",
        body: data,
        headers: {
          Accept: "application/json",
          "X-Requested-With": "fetch"
        }
      })
        .then(function (response) {
          var type = response.headers.get("content-type") || "";
          if (type.indexOf("application/json") === -1) {
            throw new Error("Please call (555) 014-2080 or email hello@marlowstudio.com.");
          }
          return response.json().then(function (body) {
            return { ok: response.ok, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.body || !result.body.ok) {
            throw new Error((result.body && result.body.message) || "Unable to send.");
          }
          form.reset();
          if (started) started.value = String(Date.now());
          form.hidden = true;
          if (success) {
            success.hidden = false;
            success.focus();
          }
        })
        .catch(function (error) {
          if (failure) {
            var message = failure.querySelector("[data-failure-message]");
            if (message) message.textContent = error.message || "Please call (555) 014-2080 or email hello@marlowstudio.com.";
            failure.hidden = false;
            failure.focus();
          }
        })
        .finally(function () {
          if (button) {
            button.disabled = false;
            button.removeAttribute("aria-busy");
          }
        });
    });
  });

  function validateForm(form) {
    var fields = [
      { name: "name", label: "Name", test: function (v) { return v.trim().length >= 2; }, message: "Enter your name." },
      { name: "email", label: "Email", test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); }, message: "Enter a valid email address." },
      { name: "phone", label: "Phone", test: function (v) { return v.replace(/\D/g, "").length >= 10; }, message: "Enter a phone number with at least 10 digits." },
      { name: "message", label: "Message", test: function (v) { return v.trim().length >= 10; }, message: "Share a few words about your goals (at least 10 characters)." }
    ];

    var errors = [];
    clearErrors(form);

    fields.forEach(function (field) {
      var input = form.querySelector('[name="' + field.name + '"]');
      if (!input) return;
      var wrap = input.closest(".field");
      var slot = wrap ? wrap.querySelector(".field-error") : null;
      if (!field.test(input.value || "")) {
        errors.push({ id: input.id, label: field.label, message: field.message });
        if (wrap) wrap.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        if (slot) slot.textContent = field.message;
      } else {
        input.removeAttribute("aria-invalid");
      }
    });

    var summary = form.querySelector("[data-errors]");
    if (!summary) return errors.length === 0;

    if (errors.length) {
      var items = errors.map(function (err) {
        return '<li><a href="#' + err.id + '">' + err.label + ": " + err.message + "</a></li>";
      }).join("");
      summary.innerHTML = "<strong>Please fix the following:</strong><ul>" + items + "</ul>";
      summary.hidden = false;
      summary.focus();
      return false;
    }

    summary.hidden = true;
    summary.innerHTML = "";
    return true;
  }

  function clearErrors(form) {
    form.querySelectorAll(".is-invalid").forEach(function (el) {
      el.classList.remove("is-invalid");
    });
    form.querySelectorAll(".field-error").forEach(function (el) {
      el.textContent = "";
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) {
      el.removeAttribute("aria-invalid");
    });
  }
})();
