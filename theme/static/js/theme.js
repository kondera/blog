const root = document.documentElement;
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const faviconLink = document.querySelector('link[rel="icon"]');
const defaultFavicon = faviconLink.href;
const defaultFont = "source-serif";
const defaultCustomPalette = { accent: "#245c51", companion: "#244e5c", harmony: "analogous" };

function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Keep the choice on the current page when storage is unavailable.
  }
}

function readCustomPalette() {
  const defaults = { ...defaultCustomPalette };
  try {
    const saved = JSON.parse(readPreference("fieldnotes-custom-palette"));
    if (!saved) return defaults;
    const hex = /^#[0-9a-f]{6}$/i;
    return {
      accent: hex.test(saved.accent) ? saved.accent : defaults.accent,
      companion: hex.test(saved.companion) ? saved.companion : defaults.companion,
      harmony: saved.harmony === "manual" || Object.hasOwn(themePalettes.hueOffsets, saved.harmony)
        ? saved.harmony : defaults.harmony,
    };
  } catch {
    return defaults;
  }
}

let preference = readPreference("fieldnotes-theme");
const storedPalette = readPreference("fieldnotes-palette");
let palette = Object.hasOwn(themePalettes.presets, storedPalette) ? storedPalette : "current";
let custom = readCustomPalette();
let headingFontStylesheet;
const readingFonts = new Set(["source-serif", "lora", "georgia", "atkinson", "sans", "plex-mono", "mono"]);
const storedFont = readPreference("fieldnotes-reading-font");
root.dataset.readingFont = readingFonts.has(storedFont) ? storedFont : defaultFont;

function applyTheme() {
  root.dataset.theme = preference === "dark" || preference === "light"
    ? preference
    : systemTheme.matches ? "dark" : "light";
}

function applyHeadingFont(font) {
  if (!font) {
    headingFontStylesheet?.remove();
    headingFontStylesheet = undefined;
    root.removeAttribute("data-heading-font");
    return;
  }

  const url = new URL("https://fonts.googleapis.com/css2");
  url.searchParams.set("family", `${font.family}:wght@${font.weight}`);
  url.searchParams.set("display", "swap");
  if (headingFontStylesheet?.href === url.href) return;

  headingFontStylesheet?.remove();
  headingFontStylesheet = document.createElement("link");
  headingFontStylesheet.rel = "stylesheet";
  headingFontStylesheet.href = url.href;
  document.head.append(headingFontStylesheet);
  root.style.setProperty("--heading-font", `"${font.family}"`);
  root.style.setProperty("--heading-weight", String(font.weight));
  root.setAttribute("data-heading-font", "");
}

function applyPalette() {
  const preset = themePalettes.presets[palette];
  const generated = palette === "custom" ? themePalettes.applyCustom(root, custom) : null;
  const icon = generated?.icon ?? preset.icon;
  root.dataset.palette = palette;
  faviconLink.href = (icon && themePalettes.favicon(icon)) || defaultFavicon;
  applyHeadingFont(preset.headingFont);
  return generated?.companion ?? custom.companion;
}

function parseHexColor(value, allowShort) {
  const digits = value.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(digits)) return `#${digits}`;
  if (allowShort && /^[0-9a-f]{3}$/.test(digits)) {
    return `#${Array.from(digits, (digit) => digit.repeat(2)).join("")}`;
  }
  return null;
}

function appearanceDropdown(select) {
  const details = document.createElement("details");
  details.className = "appearance-select";
  const summary = document.createElement("summary");
  const selectedLabel = document.createElement("span");
  selectedLabel.id = `${select.id}-selection`;
  summary.setAttribute("aria-labelledby", `${select.getAttribute("aria-labelledby")} ${selectedLabel.id}`);
  summary.append(selectedLabel);
  const menu = document.createElement("div");
  menu.className = "appearance-menu";
  details.append(summary, menu);
  select.after(details);
  select.hidden = true;

  const buttons = Array.from(select.options, (option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.value = option.value;
    button.textContent = option.text;
    button.addEventListener("click", () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change"));
      details.open = false;
      summary.focus();
    });
    menu.append(button);
    return button;
  });

  function update() {
    selectedLabel.textContent = select.selectedOptions[0].text;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.value === select.value));
    }
  }

  select.addEventListener("change", update);
  return update;
}

function colorSquare(input, onChange) {
  const square = input.parentElement.querySelector(".color-area");
  const hue = input.parentElement.querySelector(".color-hue");
  let saturation = 0;
  let brightness = 0;

  function clamp(value) {
    return Math.max(0, Math.min(100, value));
  }

  function draw() {
    square.style.setProperty("--hue", hue.value);
    square.style.setProperty("--saturation-position", `${saturation}%`);
    square.style.setProperty("--brightness-position", `${100 - brightness}%`);
    square.setAttribute("aria-label", `Saturation ${Math.round(saturation)}%, brightness ${Math.round(brightness)}%. Use the arrow keys to adjust.`);
  }

  function update() {
    draw();
    onChange(themePalettes.fromHsv(Number(hue.value), saturation, brightness));
  }

  function point(event) {
    const rect = square.getBoundingClientRect();
    saturation = clamp((event.clientX - rect.left) / rect.width * 100);
    brightness = clamp((rect.bottom - event.clientY) / rect.height * 100);
    update();
  }

  square.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    square.setPointerCapture(event.pointerId);
    point(event);
  });
  square.addEventListener("pointermove", (event) => {
    if (square.hasPointerCapture(event.pointerId)) point(event);
  });
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  square.addEventListener("keydown", (event) => {
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    const [horizontal, vertical] = directions[event.key];
    const step = event.shiftKey ? 5 : 1;
    saturation = clamp(saturation + horizontal * step);
    brightness = clamp(brightness + vertical * step);
    update();
  });
  hue.addEventListener("input", update);

  return (color) => {
    let angle;
    [angle, saturation, brightness] = themePalettes.toHsv(color);
    hue.value = Math.round(angle);
    draw();
  };
}

applyTheme();
const initialCompanion = applyPalette();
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
    savePreference("fieldnotes-theme", preference);
  });

  const settings = document.getElementById("appearance-settings");
  if (!settings) return;
  const choices = settings.querySelectorAll('input[name="palette"]');
  const customFields = document.getElementById("custom-palette");
  const harmony = document.getElementById("palette-harmony");
  const accent = document.getElementById("palette-accent");
  const companion = document.getElementById("palette-companion");
  const font = document.getElementById("reading-font");
  const updateHarmony = appearanceDropdown(harmony);
  const updateFont = appearanceDropdown(font);
  const pickerUpdates = new Map();

  function showSwatches(resolvedCompanion, activePicker) {
    accent.parentElement.style.setProperty("--swatch", custom.accent);
    companion.parentElement.style.setProperty("--swatch", resolvedCompanion);
    if (activePicker !== accent) pickerUpdates.get(accent)(custom.accent);
    if (activePicker !== companion) pickerUpdates.get(companion)(resolvedCompanion);
  }

  function populateCustomFields(resolvedCompanion) {
    harmony.value = custom.harmony;
    updateHarmony();
    accent.value = custom.accent;
    companion.value = resolvedCompanion;
    accent.removeAttribute("aria-invalid");
    companion.removeAttribute("aria-invalid");
    showSwatches(resolvedCompanion);
  }

  function saveCustom() {
    savePreference("fieldnotes-custom-palette", JSON.stringify(custom));
  }

  function showSelectedPalette() {
    for (const choice of choices) choice.checked = choice.value === palette;
    customFields.hidden = palette !== "custom";
    const resolvedCompanion = applyPalette();
    if (palette === "custom") populateCustomFields(resolvedCompanion);
  }

  for (const choice of choices) {
    choice.checked = choice.value === palette;
    choice.addEventListener("change", () => {
      palette = choice.value;
      showSelectedPalette();
      savePreference("fieldnotes-palette", palette);
    });
  }
  harmony.addEventListener("change", () => {
    custom.harmony = harmony.value;
    if (custom.harmony === "manual") {
      custom.companion = parseHexColor(companion.value, true) ?? custom.companion;
    }
    companion.value = applyPalette();
    companion.removeAttribute("aria-invalid");
    showSwatches(companion.value);
    saveCustom();
  });

  for (const [field, key] of [[accent, "accent"], [companion, "companion"]]) {
    function updateColor(committed, activePicker) {
      const color = parseHexColor(field.value, committed);
      if (!color) {
        if (committed) field.setAttribute("aria-invalid", "true");
        return;
      }
      field.removeAttribute("aria-invalid");
      if (committed) field.value = color;
      custom[key] = color;
      if (key === "companion") {
        harmony.value = custom.harmony = "manual";
        updateHarmony();
      }
      const resolvedCompanion = applyPalette();
      if (custom.harmony !== "manual") {
        companion.value = resolvedCompanion;
        companion.removeAttribute("aria-invalid");
      }
      showSwatches(resolvedCompanion, activePicker);
      saveCustom();
    }

    field.addEventListener("input", () => updateColor(false));
    field.addEventListener("change", () => updateColor(true));
    pickerUpdates.set(field, colorSquare(field, (color) => {
      field.value = color;
      updateColor(true, field);
    }));
  }
  font.addEventListener("change", () => {
    root.dataset.readingFont = font.value;
    savePreference("fieldnotes-reading-font", font.value);
  });
  document.getElementById("appearance-random").addEventListener("click", () => {
    const harmonies = Object.keys(themePalettes.hueOffsets);
    custom.accent = themePalettes.fromHsv(
      Math.random() * 360, 45 + Math.random() * 45, 50 + Math.random() * 40,
    );
    custom.harmony = harmonies[Math.floor(Math.random() * harmonies.length)];
    palette = "custom";
    showSelectedPalette();
    saveCustom();
    savePreference("fieldnotes-palette", palette);
  });
  document.getElementById("appearance-reset").addEventListener("click", () => {
    preference = null;
    palette = "current";
    custom = { ...defaultCustomPalette };
    root.dataset.readingFont = font.value = defaultFont;
    for (const key of ["theme", "palette", "custom-palette", "reading-font"]) {
      savePreference(`fieldnotes-${key}`, null);
    }
    update();
    updateFont();
    showSelectedPalette();
  });
  document.addEventListener("pointerdown", (event) => {
    for (const details of settings.querySelectorAll("details[open]")) {
      if (!details.contains(event.target)) details.open = false;
    }
  });
  settings.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const details = event.target.closest("details[open]");
    if (!details) return;
    details.open = false;
    details.querySelector("summary").focus();
  });

  customFields.hidden = palette !== "custom";
  if (palette === "custom") populateCustomFields(initialCompanion);
  font.value = root.dataset.readingFont;
  updateFont();
  settings.hidden = false;
});
