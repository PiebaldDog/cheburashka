/* ============================================================
   Онлайн-школа «Чебурашка» — интерактив
   reveal-анимации, parallax-блобы, 3D-tilt, меню, шапка
   и форма записи через Яндекс.Формы (хранение в РФ, без Google Таблицы)
   ============================================================ */
(function () {
  "use strict";

  /* Страховка: скрипт загрузился — снимаем аварийный показ контента */
  if (window.__revealFallback) { clearTimeout(window.__revealFallback); }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 0. Тяжёлые фоновые анимации стартуют после полной загрузки ---------- */
  function enableBgAnim() {
    document.documentElement.classList.add("is-loaded");
  }
  if (document.readyState === "complete") { enableBgAnim(); } else { window.addEventListener("load", enableBgAnim); }

  /* ---------- 1. Scroll-reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in-view");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in-view"); });
  }

  /* ---------- 1b. Весёлые счётчики цифр ---------- */
  var numEls = document.querySelectorAll(".num[data-count]");
  function formatNum(v, dec, prefix) {
    return prefix + v.toFixed(dec);
  }
  function animateNum(el) {
    var target = parseFloat(el.getAttribute("data-count")) || 0;
    var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var prefix = el.getAttribute("data-prefix") || "";
    var dur = 1200, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNum(target * eased, dec, prefix);
      if (p < 1) { requestAnimationFrame(step); } else { el.textContent = formatNum(target, dec, prefix); }
    }
    requestAnimationFrame(step);
  }
  function initCounters() {
    if (reduceMotion) {
      numEls.forEach(function (el) {
        el.textContent = formatNum(parseFloat(el.getAttribute("data-count")) || 0, parseInt(el.getAttribute("data-decimals") || "0", 10), el.getAttribute("data-prefix") || "");
      });
      return;
    }
    if ("IntersectionObserver" in window) {
      var numIo = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { animateNum(en.target); numIo.unobserve(en.target); }
          });
        },
        { threshold: 0.4 }
      );
      numEls.forEach(function (el) { numIo.observe(el); });
    } else {
      numEls.forEach(function (el) { animateNum(el); });
    }
  }
  initCounters();

  /* ---------- 2. Parallax-блобы на скролле ---------- */
  var blobs = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var scrollY = window.pageYOffset || 0;
  var maxTravel = 150;

  function moveBlobs() {
    if (reduceMotion) return;
    blobs.forEach(function (b) {
      var speed = parseFloat(b.getAttribute("data-parallax")) || 0.1;
      var y = Math.max(-maxTravel, Math.min(maxTravel, scrollY * speed * 0.55));
      var x = -y * 0.45;
      b.style.transform = "translate3d(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px, 0)";
    });
  }

  var rafId = null;
  window.addEventListener(
    "scroll",
    function () {
      scrollY = window.pageYOffset || 0;
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = null;
        moveBlobs();
      });
    },
    { passive: true }
  );
  moveBlobs();

  /* ---------- 3. Шапка: фон при скролле ---------- */
  var header = document.getElementById("siteHeader");
  function onScrollHeader() {
    header.classList.toggle("scrolled", (window.pageYOffset || 0) > 24);
  }
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- 4. Мобильное меню ---------- */
  var burger = document.getElementById("burger");
  var nav = document.getElementById("siteNav");
  if (burger && nav) {
    function setMenu(open, focusTarget) {
      nav.classList.toggle("open", open);
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      if (open && focusTarget === "link") {
        var firstLink = nav.querySelector("a");
        if (firstLink) firstLink.focus({ preventScroll: true });
      } else if (!open && focusTarget === "burger") {
        burger.focus({ preventScroll: true });
      }
    }
    burger.addEventListener("click", function (e) {
      e.stopPropagation();
      var willOpen = !nav.classList.contains("open");
      setMenu(willOpen, willOpen ? "link" : null);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !e.target.closest(".header-inner")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open") && !document.body.classList.contains("modal-open")) {
        setMenu(false, "burger");
      }
    });
  }

  /* ---------- 6. 3D-tilt для дашборда ---------- */
  var tiltWrap = document.querySelector("[data-tilt]");
  var dash = tiltWrap ? tiltWrap.querySelector(".dash") : null;
  if (tiltWrap && dash && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    var mx = 0, my = 0, tx = 0, ty = 0, ticking = false;

    tiltWrap.addEventListener("pointermove", function (e) {
      var r = tiltWrap.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          tx += (mx - tx) * 0.08;
          ty += (my - ty) * 0.08;
          dash.style.transform =
            "rotateX(" + (-ty * 5).toFixed(2) + "deg) rotateY(" + (tx * 6).toFixed(2) + "deg)";
          ticking = false;
        });
      }
    });

    tiltWrap.addEventListener("pointerleave", function () {
      mx = 0; my = 0;
      dash.style.transition = "transform .6s cubic-bezier(.22,.8,.36,1)";
      dash.style.transform = "rotateX(0deg) rotateY(0deg)";
      setTimeout(function () { dash.style.transition = ""; }, 650);
    });
  }

/* ---------- 7. Форма записи → Яндекс.Формы ---------- */
  /* Данные формы попадают в ваш аккаунт Яндекса (РФ) — без иностранных
     сервисов и без Google Таблицы. Яндекс.Форма подключена как iframe.
     Чтобы подключить свою форму:
       1. Создайте форму на forms.yandex.ru (поля: Имя, Фамилия, Email,
          согласие на обработку персональных данных).
       2. Нажмите «Поделиться» → «Встроить» и скопируйте адрес iframe.
       3. Вставьте этот адрес в атрибут data-src у iframe #yandexFormFrame
          в index.html — больше ничего менять не нужно. */
  var modal = document.getElementById("leadModal");
  if (modal) {
    var frame = document.getElementById("yandexFormFrame");
    var formView = document.getElementById("modalFormView");
    var privacyView = document.getElementById("modalPrivacyView");
    var dialog = modal.querySelector(".modal-card");
    var frameInited = false;
    var lastOpener = null;
    var backgroundElements = Array.prototype.slice.call(document.body.children).filter(function (el) {
      return el !== modal;
    });

    function setBackgroundInert(on) {
      backgroundElements.forEach(function (el) {
        if (on) el.setAttribute("inert", "");
        else el.removeAttribute("inert");
      });
    }

    function modalFocusables() {
      var els = modal.querySelectorAll('a[href], button:not([disabled]), iframe, input, select, textarea, [tabindex]:not([tabindex="-1"])');
      return Array.prototype.filter.call(els, function (el) {
        var r = el.getBoundingClientRect();
        var s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
      });
    }

    function burstConfetti() {
      var card = modal.querySelector(".modal-card");
      if (!card) return;
      var colors = ["#E6A23C", "#D96C3B", "#B65229", "#4A2E1E", "#8A6A4A", "#F3D9A4"];
      var count = 36;
      for (var c = 0; c < count; c++) {
        var p = document.createElement("i");
        p.className = "confetti";
        p.style.left = (3 + Math.random() * 94).toFixed(1) + "%";
        p.style.width = (5 + Math.random() * 3).toFixed(1) + "px";
        p.style.height = (7 + Math.random() * 4).toFixed(1) + "px";
        p.style.background = colors[(Math.random() * colors.length) | 0];
        p.style.setProperty("--cx", ((-22 + Math.random() * 44)).toFixed(0) + "px");
        p.style.animationDelay = (Math.random() * 0.6).toFixed(2) + "s";
        card.appendChild(p);
        (function (el) {
          setTimeout(function () { if (el.parentNode) { el.parentNode.removeChild(el); } }, 3400);
        })(p);
      }
    }

    function showView(view) {
      var privacy = view === "privacy";
      if (formView) formView.hidden = privacy;
      if (privacyView) privacyView.hidden = !privacy;
      if (dialog) {
        dialog.setAttribute("aria-labelledby", privacy ? "privacyModalTitle" : "leadModalTitle");
        dialog.scrollTop = 0;
      }
      modal.classList.toggle("is-privacy", privacy);
    }

    function openModal(opener, view) {
      lastOpener = opener || null;
      showView(view);
      /* Ленивая загрузка: src подставляется только при открытии формы */
      if (view === "form" && frame && !frameInited) {
        frameInited = true;
        var src = frame.getAttribute("data-src");
        if (src) frame.src = src;
      }
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      setBackgroundInert(true);
      if (view === "form") burstConfetti();
      var closeButton = modal.querySelector(".modal-close");
      if (closeButton && closeButton.focus) closeButton.focus({ preventScroll: true });
    }

    function closeModal(restoreFocus) {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      setBackgroundInert(false);
      if (restoreFocus !== false && lastOpener && lastOpener.focus) {
        lastOpener.focus({ preventScroll: true });
      }
    }

    document.querySelectorAll("[data-open-modal]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        openModal(el, "form");
      });
    });

    document.querySelectorAll("[data-open-privacy]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        var alreadyOpen = modal.classList.contains("open");
        openModal(alreadyOpen ? lastOpener : el, "privacy");
      });
    });

    modal.querySelectorAll("[data-modal-close]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        var href = el.tagName === "A" ? el.getAttribute("href") : "";
        if (href && href.charAt(0) === "#") {
          e.preventDefault();
          closeModal(false);
          var target = document.querySelector(href);
          if (target) {
            history.pushState(null, "", href);
            if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
            target.focus({ preventScroll: true });
            requestAnimationFrame(function () {
              target.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          }
          return;
        }
        closeModal();
      });
    });
    document.addEventListener("keydown", function (e) {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") {
        closeModal();
        return;
      }
      if (e.key !== "Tab") return;
      var focusables = modalFocusables();
      if (!focusables.length) {
        e.preventDefault();
        return;
      }
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      var active = document.activeElement;
      if (!modal.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }
})();