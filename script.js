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
  if (sidebar) {
    sidebar.setAttribute("aria-hidden", open ? "false" : "true");
    sidebar.inert = !open;
  }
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

document.querySelector(".sidebar")?.setAttribute("inert", "");

document.querySelector(".theme-switch")?.addEventListener("click", () => {
  applyTheme(currentTheme() === "light" ? "dark" : "light");
});

document.querySelector(".menu-toggle")?.addEventListener("click", () => {
  const open = !document.body.classList.contains("menu-open");
  setMenuOpen(open);
  if (open) document.querySelector(".sidebar-close")?.focus();
});

function closeMenu() {
  const wasOpen = document.body.classList.contains("menu-open");
  setMenuOpen(false);
  if (wasOpen) document.querySelector(".menu-toggle")?.focus();
}

document.querySelector(".sidebar-close")?.addEventListener("click", closeMenu);

document.querySelector(".sidebar-backdrop")?.addEventListener("click", closeMenu);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

initScrollStage();

function initScrollStage() {
  const stage = document.querySelector(".scroll-stage");
  if (!stage) return;

  document.body.classList.add("has-scroll-stage");

  const panels = [...stage.querySelectorAll(".scroll-copy")];
  const lastStep = panels.length - 1;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pixelsPerStep = 160;
  const slidePx = 28;
  let target = 0;
  let visual = 0;
  let frame = 0;
  let idleTimer = 0;
  let gestureOrigin = 0;
  let gestureActive = false;
  let touchY = null;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function menuIsOpen() {
    return document.body.classList.contains("menu-open");
  }

  function render(progress) {
    panels.forEach((panel, index) => {
      const distance = index - progress;
      const visible = Math.abs(distance) < 0.999;
      panel.hidden = !visible;
      panel.classList.toggle("is-active", Math.abs(distance) < 0.5);
      if (!visible) {
        panel.style.opacity = "0";
        panel.style.transform = `translateY(${distance > 0 ? slidePx : -slidePx}px)`;
        return;
      }
      panel.style.opacity = String(1 - Math.abs(distance));
      panel.style.transform = `translateY(${distance * slidePx}px)`;
    });
  }

  function tick() {
    if (reduceMotion.matches) {
      visual = target;
      render(visual);
      frame = 0;
      return;
    }
    visual += (target - visual) * 0.18;
    if (Math.abs(target - visual) < 0.002) visual = target;
    render(visual);
    frame = visual === target ? 0 : window.requestAnimationFrame(tick);
  }

  function requestTick() {
    if (!frame) frame = window.requestAnimationFrame(tick);
  }

  function setTarget(next) {
    target = clamp(next, 0, lastStep);
    if (reduceMotion.matches) {
      visual = Math.round(target);
      render(visual);
      return;
    }
    requestTick();
  }

  function beginGesture() {
    if (gestureActive) return;
    gestureOrigin = Math.round(visual);
    gestureActive = true;
  }

  function endGestureSoon() {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      gestureActive = false;
      setTarget(Math.round(target));
    }, 140);
  }

  function applyScroll(pixels) {
    beginGesture();
    const next = target + pixels / pixelsPerStep;
    const limited = clamp(next, gestureOrigin - 1, gestureOrigin + 1);
    setTarget(limited);
    endGestureSoon();
  }

  function wheelPixels(event) {
    if (event.deltaMode === 1) return event.deltaY * 16;
    if (event.deltaMode === 2) return event.deltaY * window.innerHeight;
    return event.deltaY;
  }

  render(0);

  window.addEventListener(
    "wheel",
    (event) => {
      if (menuIsOpen()) return;
      event.preventDefault();
      applyScroll(wheelPixels(event));
    },
    { passive: false }
  );

  window.addEventListener(
    "touchstart",
    (event) => {
      if (menuIsOpen() || event.touches.length !== 1) return;
      touchY = event.touches[0].clientY;
      beginGesture();
      window.clearTimeout(idleTimer);
    },
    { passive: true }
  );

  window.addEventListener(
    "touchmove",
    (event) => {
      if (menuIsOpen() || touchY == null) return;
      event.preventDefault();
      const nextY = event.touches[0].clientY;
      applyScroll(touchY - nextY);
      touchY = nextY;
      window.clearTimeout(idleTimer);
    },
    { passive: false }
  );

  window.addEventListener(
    "touchend",
    () => {
      if (touchY == null) return;
      touchY = null;
      gestureActive = false;
      setTarget(Math.round(target));
    },
    { passive: true }
  );

  window.addEventListener("keydown", (event) => {
    if (menuIsOpen()) return;
    const interactive = event.target.closest("button, a, .sidebar, input, textarea");
    if (interactive && (event.key === " " || event.key === "Enter")) return;

    const downKeys = ["ArrowDown", "PageDown", " "];
    const upKeys = ["ArrowUp", "PageUp"];
    const goDown = downKeys.includes(event.key) && !(event.key === " " && event.shiftKey);
    const goUp = upKeys.includes(event.key) || (event.key === " " && event.shiftKey);
    if (!goDown && !goUp) return;
    event.preventDefault();
    gestureActive = false;
    setTarget(Math.round(visual) + (goDown ? 1 : -1));
  });
}
