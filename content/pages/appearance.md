Title: Appearance
Slug: appearance
Template: appearance

# Theme palettes

Keep `Template: appearance` at the top of this file. Change `Slug` to change the page URL.

Edit the six-digit hex colors below to change the built-in palettes. Each pair lists the light color first and the dark color second. `icon` lists the favicon background, letter, and dot. When `icon` is omitted, the Default palette uses the site favicon and other palettes use their dark page, text, and link colors.

An optional `heading_font` selects a Google Fonts family and a single weight for headings. The browser requests it when that palette is active. The reading-font choice still sets article body text.

To add a palette, copy a block and give it a unique lowercase ID and a display name. Keep the `current` ID for the Default palette. The Appearance page lists these palettes in file order. Rebuild the site or save the file while the local preview is running to see your changes.

## Default

```toml
[current]
name = "Default"
page = ["#ffffff", "#1d1e20"]
card = ["#ffffff", "#292b2e"]
text = ["#202124", "#ececef"]
muted = ["#5d6066", "#b4b6bf"]
line = ["#dedfe2", "#42444a"]
code = ["#f1f2f4", "#292b2e"]
link = ["#245c51", "#a1d5c6"]
match = ["#dcece5", "#304b42"]
syntax_keyword = ["#71429c", "#ceb0f0"]
syntax_string = ["#276547", "#a1d5b4"]
syntax_number = ["#92431e", "#ffc29b"]
```

## Gruvbox

```toml
[gruvbox]
name = "Gruvbox"
page = ["#fbf1c7", "#282828"]
card = ["#f9f5d7", "#32302f"]
text = ["#3c3836", "#ebdbb2"]
muted = ["#665c54", "#bdae93"]
line = ["#d5c4a1", "#504945"]
code = ["#ebdbb2", "#3c3836"]
link = ["#9d0006", "#fabd2f"]
match = ["#edd9a6", "#504945"]
syntax_keyword = ["#8f3f71", "#e39aab"]
syntax_string = ["#52621b", "#b8bb26"]
syntax_number = ["#9d0006", "#fabd2f"]
icon = ["#3c3836", "#fbf1c7", "#fabd2f"]
```

## Catppuccin

```toml
[catppuccin]
name = "Catppuccin"
page = ["#eff1f5", "#1e1e2e"]
card = ["#fafafd", "#181825"]
text = ["#4c4f69", "#cdd6f4"]
muted = ["#5c5f77", "#a6adc8"]
line = ["#bcc0cc", "#45475a"]
code = ["#e6e9ef", "#313244"]
link = ["#732bbd", "#cba6f7"]
match = ["#e6d8fb", "#493c60"]
syntax_keyword = ["#732bbd", "#cba6f7"]
syntax_string = ["#38651c", "#a6e3a1"]
syntax_number = ["#9b4019", "#fab387"]
icon = ["#1e1e2e", "#e6d9fc", "#f5c2e7"]
```

## Pocket LCD

```toml
[pocket-lcd]
name = "Pocket LCD"
page = ["#d8dfaa", "#1c2515"]
card = ["#ebefc7", "#27331d"]
text = ["#202d13", "#e3edb9"]
muted = ["#485730", "#a9ba86"]
line = ["#a1ae77", "#465734"]
code = ["#c2ce91", "#303e24"]
link = ["#304c19", "#c2df79"]
match = ["#b8c786", "#46582b"]
syntax_keyword = ["#354723", "#c2df79"]
syntax_string = ["#3e5223", "#d3e6ab"]
syntax_number = ["#554913", "#dac781"]
icon = ["#c2ce91", "#26381a", "#526621"]
```

## Evangelion Amber

```toml
[evangelion]
name = "Evangelion Amber"
heading_font = { family = "Shippori Mincho", weight = 800 }
page = ["#f7ede3", "#201818"]
card = ["#fff5eb", "#2c211e"]
text = ["#33201a", "#ffe0c4"]
muted = ["#744a37", "#ccaa95"]
line = ["#d9b8a4", "#583a2b"]
code = ["#f0dfd1", "#30211d"]
link = ["#993a12", "#ff9859"]
match = ["#f4d0b6", "#553222"]
syntax_keyword = ["#9f2d3e", "#ff8e99"]
syntax_string = ["#655124", "#dec77f"]
syntax_number = ["#993a12", "#ff9859"]
icon = ["#2c211e", "#ffab69", "#ff7b82"]
```

## Alien Terminal

```toml
[alien]
name = "Alien Terminal"
heading_font = { family = "Zilla Slab", weight = 300 }
page = ["#e5eee7", "#101b17"]
card = ["#f1f7f1", "#16251f"]
text = ["#20352b", "#ccebd7"]
muted = ["#496358", "#94b5a2"]
line = ["#b6c8bc", "#2d4b3b"]
code = ["#d8e6db", "#192b23"]
link = ["#176044", "#76e3a8"]
match = ["#cadfd2", "#244638"]
syntax_keyword = ["#275d54", "#7cddd1"]
syntax_string = ["#356034", "#90d9a0"]
syntax_number = ["#65511f", "#d5cd8c"]
icon = ["#101b17", "#b3eed3", "#76e3a8"]
```
