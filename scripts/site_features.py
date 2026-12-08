"""Load site palettes, connect entries, and build their search index."""

import json
import re
import shutil
import subprocess
import sys
import tempfile
import tomllib
from hashlib import sha256
from pathlib import Path

from pelican import signals


def load_theme_palettes(generator):
    pages = [page for page in generator.pages if page.template == "appearance"]
    if len(pages) != 1:
        raise ValueError("Set 'Template: appearance' on exactly one published page.")
    (appearance_page,) = pages
    theme = Path(generator.theme)
    path = Path(appearance_page.source_path)
    source = path.read_text(encoding="utf-8")
    blocks = re.findall(r"^```toml[ \t]*\n(.*?)^```[ \t]*$", source, re.MULTILINE | re.DOTALL)
    try:
        definitions = tomllib.loads("\n".join(blocks))
    except tomllib.TOMLDecodeError as error:
        raise ValueError(f"{path}: {error}") from error
    if "current" not in definitions:
        raise ValueError(f"{path}: add a [current] palette for the site default.")

    roles = ("page", "card", "text", "muted", "line", "code", "link", "match",
             "syntax_keyword", "syntax_string", "syntax_number")
    palettes = {}
    for key, definition in definitions.items():
        if key == "custom" or not re.fullmatch(r"[a-z][a-z0-9-]*", key):
            raise ValueError(f"{path}: invalid palette ID {key!r}.")
        name = definition.get("name") if isinstance(definition, dict) else None
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"{path}: palette {key!r} needs a display name.")
        colors = {
            role.replace("_", "-"): palette_colors(path, key, role, definition.get(role), 2)
            for role in roles
        }
        icon = None
        if "icon" in definition:
            icon = palette_colors(path, key, "icon", definition["icon"], 3)
        elif key != "current":
            icon = [colors[role][1] for role in ("page", "text", "link")]
        heading_font = definition.get("heading_font")
        if heading_font is not None:
            family = heading_font.get("family") if isinstance(heading_font, dict) else None
            weight = heading_font.get("weight") if isinstance(heading_font, dict) else None
            if (
                not isinstance(family, str)
                or not re.fullmatch(r"[A-Za-z0-9 -]+", family)
                or not family.strip()
                or type(weight) is not int
                or not 1 <= weight <= 1000
            ):
                raise ValueError(f"{path}: {key}.heading_font needs a Google Fonts family and weight.")
            heading_font = {"family": family.strip(), "weight": weight}
        palettes[key] = {"name": name, "colors": colors, "icon": icon, "heading_font": heading_font}
    generator.context["appearance_page"] = appearance_page
    generator.context["THEME_PALETTES"] = palettes
    generator.context["THEME_ASSET_VERSION"] = theme_asset_version(theme, palettes)


def theme_asset_version(theme, palettes):
    digest = sha256(json.dumps(palettes).encode("utf-8"))
    paths = [
        *(theme / "static").rglob("*"),
        theme / "templates/palette_data.html",
        theme / "templates/palette_styles.html",
    ]
    for path in sorted(paths):
        if path.is_file():
            digest.update(path.relative_to(theme).as_posix().encode("utf-8") + b"\0")
            digest.update(sha256(path.read_bytes()).digest())
    return digest.hexdigest()[:12]


def palette_colors(path, palette, role, values, count):
    if not isinstance(values, list) or len(values) != count or not all(
        isinstance(value, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", value) for value in values
    ):
        raise ValueError(f"{path}: {palette}.{role} must have {count} hex colors like '#245c51'.")
    return values


def link_section_neighbors(generator):
    writing = []
    til = []
    for article in generator.articles:
        (til if article.section == "til" else writing).append(article)

    for articles in (writing, til):
        for index, article in enumerate(articles):
            older = articles[index + 1] if index + 1 < len(articles) else None
            newer = articles[index - 1] if index else None
            for entry in (article, *article.translations):
                entry.prev_article = neighbor_in_language(older, entry.lang)
                entry.next_article = neighbor_in_language(newer, entry.lang)


def neighbor_in_language(article, language):
    if article is None or article.lang == language:
        return article
    return next((entry for entry in article.translations if entry.lang == language), article)


def collect_search_files(generators):
    files = set()
    for generator in generators:
        generator.settings["_SEARCH_FILES"] = files
        appearance_page = generator.context["appearance_page"]
        for kind in ("articles", "pages", "translations"):
            for document in getattr(generator, kind, []):
                if (
                    document.status == "published"
                    and document.save_as
                    and document.save_as != appearance_page.save_as
                ):
                    files.add(document.save_as)


def build_search(pelican):
    output = Path(pelican.settings["OUTPUT_PATH"]).resolve()
    with tempfile.TemporaryDirectory(prefix="fieldnotes-search-") as directory:
        site = Path(directory)
        for relative in pelican.settings["_SEARCH_FILES"]:
            target = site / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(output / relative, target)
        subprocess.run(
            [sys.executable, "-m", "pagefind", "--site", str(site),
             "--output-path", str(output / "pagefind")],
            check=True,
        )


def register():
    signals.article_generator_finalized.connect(link_section_neighbors)
    signals.page_generator_finalized.connect(load_theme_palettes)
    signals.all_generators_finalized.connect(collect_search_files)
    signals.finalized.connect(build_search)
