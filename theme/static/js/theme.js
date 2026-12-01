const root = document.documentElement;
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let preference;

try {
  preference = localStorage.getItem("fieldnotes-theme");
} catch {
  // Storage can be unavailable in private browsing contexts.
}

function applyTheme() {
  root.dataset.theme = preference === "dark" || preference === "light"
    ? preference
    : systemTheme.matches ? "dark" : "light";
}

applyTheme();
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("theme-toggle");
  function update() {
    applyTheme();
    toggle.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  }

  update();
  toggle.hidden = false;
  systemTheme.addEventListener("change", update);
  toggle.addEventListener("click", () => {
    preference = root.dataset.theme === "dark" ? "light" : "dark";
    update();
    try {
      localStorage.setItem("fieldnotes-theme", preference);
    } catch {
      // Keep the chosen theme on the current page.
    }
  });
});
