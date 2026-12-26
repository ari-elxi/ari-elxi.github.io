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
