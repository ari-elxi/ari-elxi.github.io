const THEME_KEY = "ari-elxi-theme";

function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "light"
    ? "light"
    : "dark";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const toggle = document.querySelector(".theme-switch");
  if (toggle) {
    toggle.setAttribute("aria-checked", theme === "light" ? "true" : "false");
    toggle.setAttribute(
      "aria-label",
      theme === "light" ? "Switch to dark mode" : "Switch to light mode"
    );
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (_) {
    /* private mode / blocked storage */
  }
}

function setMenuOpen(open) {
  document.body.classList.toggle("menu-open", open);
  const toggle = document.querySelector(".menu-toggle");
  const sidebar = document.querySelector(".sidebar");
  if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
  if (sidebar) sidebar.setAttribute("aria-hidden", open ? "false" : "true");
}

applyTheme(
  (() => {
    try {
      return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
    } catch (_) {
      return "dark";
    }
  })()
);

document.querySelector(".theme-switch")?.addEventListener("click", () => {
  applyTheme(currentTheme() === "light" ? "dark" : "light");
});

document.querySelector(".menu-toggle")?.addEventListener("click", () => {
  setMenuOpen(!document.body.classList.contains("menu-open"));
});

document.querySelector(".sidebar-close")?.addEventListener("click", () => {
  setMenuOpen(false);
});

document.querySelector(".sidebar-backdrop")?.addEventListener("click", () => {
  setMenuOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenuOpen(false);
});

initScrollStage();

function initScrollStage() {
  const stage = document.querySelector(".scroll-stage");
  if (!stage) return;

  document.body.classList.add("has-scroll-stage");

  const panels = [...stage.querySelectorAll(".scroll-copy")];
  const lastStep = panels.length - 1;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let step = 0;
  let animating = false;
  let wheelLocked = false;
  let wheelAccum = 0;
  let wheelIdleTimer = 0;
  let touchStartY = null;

  function showStep(nextStep, direction) {
    const target = Math.max(0, Math.min(lastStep, nextStep));
    if (target === step || animating) return;

    const current = panels[step];
    const incoming = panels[target];
    const goingDown = direction > 0;
    step = target;

    panels.forEach((panel) => {
      panel.hidden = panel !== current && panel !== incoming;
      panel.classList.remove("is-active", "is-leaving-up", "is-leaving-down");
    });

    if (reduceMotion.matches) {
      current.hidden = true;
      incoming.hidden = false;
      incoming.classList.add("is-active");
      return;
    }

    animating = true;
    incoming.hidden = false;
    incoming.style.transition = "none";
    incoming.style.transform = goingDown ? "translateY(1.4rem)" : "translateY(-1.4rem)";
    incoming.style.opacity = "0";
    incoming.getBoundingClientRect();
    incoming.style.transition = "";
    incoming.style.transform = "";
    incoming.style.opacity = "";

    current.classList.add(goingDown ? "is-leaving-up" : "is-leaving-down");
    incoming.classList.add("is-active");

    window.setTimeout(() => {
      current.hidden = true;
      current.classList.remove("is-leaving-up", "is-leaving-down");
      animating = false;
    }, 400);
  }

  function menuIsOpen() {
    return document.body.classList.contains("menu-open");
  }

  function releaseWheelLockSoon() {
    window.clearTimeout(wheelIdleTimer);
    wheelIdleTimer = window.setTimeout(() => {
      wheelLocked = false;
      wheelAccum = 0;
    }, 220);
  }

  window.addEventListener(
    "wheel",
    (event) => {
      if (menuIsOpen()) return;
      event.preventDefault();
      if (wheelLocked || animating) {
        releaseWheelLockSoon();
        return;
      }

      wheelAccum += event.deltaY;
      if (Math.abs(wheelAccum) < 28) {
        releaseWheelLockSoon();
        return;
      }

      const direction = wheelAccum > 0 ? 1 : -1;
      wheelLocked = true;
      wheelAccum = 0;
      showStep(step + direction, direction);
      releaseWheelLockSoon();
    },
    { passive: false }
  );

  window.addEventListener(
    "touchstart",
    (event) => {
      if (menuIsOpen() || event.touches.length !== 1) return;
      touchStartY = event.touches[0].clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    "touchmove",
    (event) => {
      if (menuIsOpen()) return;
      event.preventDefault();
    },
    { passive: false }
  );

  window.addEventListener(
    "touchend",
    (event) => {
      if (menuIsOpen() || touchStartY == null) return;
      const endY = event.changedTouches[0]?.clientY;
      const delta = touchStartY - (endY ?? touchStartY);
      touchStartY = null;
      if (Math.abs(delta) < 36 || animating) return;
      const direction = delta > 0 ? 1 : -1;
      showStep(step + direction, direction);
    },
    { passive: true }
  );

  window.addEventListener("keydown", (event) => {
    if (menuIsOpen()) return;
    const interactive = event.target.closest("button, a, .sidebar, input, textarea");
    if (interactive && (event.key === " " || event.key === "Enter")) return;

    const downKeys = ["ArrowDown", "PageDown", " "];
    const upKeys = ["ArrowUp", "PageUp"];
    if (event.key === " " && event.shiftKey) {
      event.preventDefault();
      showStep(step - 1, -1);
      return;
    }
    if (downKeys.includes(event.key)) {
      event.preventDefault();
      showStep(step + 1, 1);
    } else if (upKeys.includes(event.key)) {
      event.preventDefault();
      showStep(step - 1, -1);
    }
  });
}
