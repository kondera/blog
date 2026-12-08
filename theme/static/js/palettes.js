const themePalettes = (() => {
  const presets = { ...presetPalettes, custom: { icon: null, headingFont: null } };
  const hueOffsets = { analogous: 30, complementary: 180, triadic: 120 };

  function channels(color) {
    return [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16));
  }

  function hex(rgb) {
    return "#" + rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("");
  }

  function toHsl(color) {
    const [red, green, blue] = channels(color).map((channel) => channel / 255);
    const brightest = Math.max(red, green, blue);
    const darkest = Math.min(red, green, blue);
    const chroma = brightest - darkest;
    const lightness = (brightest + darkest) / 2;
    if (chroma === 0) return [0, 0, lightness * 100];

    let sector;
    if (brightest === red) sector = (green - blue) / chroma;
    else if (brightest === green) sector = 2 + (blue - red) / chroma;
    else sector = 4 + (red - green) / chroma;

    const hue = (sector * 60 + 360) % 360;
    const saturation = chroma / (1 - Math.abs(2 * lightness - 1));
    return [hue, saturation * 100, lightness * 100];
  }

  function fromHsl(hue, saturation, lightness) {
    const brightness = lightness / 100;
    const chroma = (1 - Math.abs(2 * brightness - 1)) * saturation / 100;
    const darkest = brightness - chroma / 2;
    const fraction = (hue % 360) / 60;
    const middle = chroma * (1 - Math.abs(fraction % 2 - 1));
    const sectors = [[chroma, middle, 0], [middle, chroma, 0], [0, chroma, middle],
      [0, middle, chroma], [middle, 0, chroma], [chroma, 0, middle]];
    return hex(sectors[Math.floor(fraction)].map((channel) => (channel + darkest) * 255));
  }

  function companionColor({ accent, companion, harmony }) {
    if (harmony === "manual") return companion;
    const [hue, saturation, lightness] = toHsl(accent);
    return fromHsl(hue + hueOffsets[harmony], saturation, lightness);
  }

  function toHsv(color) {
    const [hue, saturation, lightness] = toHsl(color);
    const chroma = (1 - Math.abs(2 * lightness / 100 - 1)) * saturation / 100;
    const brightness = lightness / 100 + chroma / 2;
    return [hue, brightness ? 100 * chroma / brightness : 0, brightness * 100];
  }

  function fromHsv(hue, saturation, brightness) {
    const chroma = saturation * brightness / 10000;
    const lightness = brightness / 100 - chroma / 2;
    const hslSaturation = chroma ? chroma / (1 - Math.abs(2 * lightness - 1)) : 0;
    return fromHsl(hue, hslSaturation * 100, lightness * 100);
  }

  function mix(color, tint, amount) {
    const target = channels(tint);
    return hex(channels(color).map((channel, index) => channel + (target[index] - channel) * amount));
  }

  function luminance(color) {
    const [red, green, blue] = channels(color).map((channel) => {
      const value = channel / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    return .2126 * red + .7152 * green + .0722 * blue;
  }

  function readableColor(color, surfaces, towards) {
    const backgrounds = surfaces.map(luminance);
    for (let step = 0; step < 50; step++) {
      const shade = mix(color, towards, step / 50);
      const foreground = luminance(shade);
      if (backgrounds.every((background) => (
        (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05) >= 4.5
      ))) return shade;
    }
    return towards;
  }

  function colorsForMode(accent, companion, dark) {
    const base = dark ? "#16181a" : "#ffffff";
    const ink = dark ? "#ffffff" : "#000000";
    const page = mix(base, companion, dark ? .10 : .07);
    const card = mix(base, companion, dark ? .14 : .035);
    const code = mix(base, companion, dark ? .19 : .13);
    const match = mix(page, accent, .18);
    const surfaces = [page, card, code, match];
    return {
      page, card, code, match,
      line: mix(page, companion, .30),
      text: readableColor(mix(ink, companion, .18), surfaces, ink),
      muted: readableColor(mix(ink, companion, .43), surfaces, ink),
      link: readableColor(accent, surfaces, ink),
      secondary: readableColor(companion, surfaces, ink),
    };
  }

  function applyCustom(root, settings) {
    const { accent } = settings;
    const companion = companionColor(settings);
    const light = colorsForMode(accent, companion, false);
    const dark = colorsForMode(accent, companion, true);
    for (const [name, color] of Object.entries(light)) {
      root.style.setProperty(`--custom-${name}`, `light-dark(${color}, ${dark[name]})`);
    }
    return { companion, icon: [dark.page, dark.text, dark.link] };
  }

  function favicon([background, ink, accent]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.scale(.25, .25);
    context.fillStyle = background;
    context.beginPath();
    context.roundRect(0, 0, 256, 256, 46);
    context.fill();
    context.strokeStyle = ink;
    context.lineCap = "round";
    context.lineWidth = 27;
    context.beginPath();
    context.moveTo(74, 61);
    context.lineTo(74, 192);
    context.moveTo(77, 156);
    context.lineTo(143, 94);
    context.moveTo(109, 127);
    context.lineTo(150, 192);
    context.stroke();
    context.fillStyle = accent;
    context.beginPath();
    context.arc(191, 191, 15, 0, Math.PI * 2);
    context.fill();
    return canvas.toDataURL();
  }

  return { presets, hueOffsets, toHsv, fromHsv, applyCustom, favicon };
})();
