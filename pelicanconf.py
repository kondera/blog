import logging
import re
from enum import StrEnum
from html.parser import HTMLParser
from os import environ
from pathlib import Path
from typing import ClassVar
from urllib.parse import urlsplit
from xml.etree import ElementTree

from markdown.extensions import Extension
from markdown.extensions.toc import slugify_unicode
from markdown.inlinepatterns import InlineProcessor
from markdown.treeprocessors import Treeprocessor
from markdown.util import AtomicString

from markupsafe import Markup
from pelican.readers import MarkdownReader
from pelican.settings import DEFAULT_CONFIG
from pelican.utils import slugify, truncate_html_paragraphs


class Tag(StrEnum):
    python = "Python"
    statistics = "Statistics"
    writing = "Writing"


class Gloss(InlineProcessor):
    ANCESTOR_EXCLUDES = ("a", "button")

    def handleMatch(self, match, data):
        source_language, translation_language, original, translation = match.groups()
        original = self.unescape(original).strip()
        translation = self.unescape(translation).strip()
        if not original or not translation:
            return None, None, None
        gloss = ElementTree.Element(
            "span",
            {"class": "inline-gloss", "data-translation": translation},
        )
        if translation_language:
            gloss.set("data-translation-language", translation_language)
        source = ElementTree.SubElement(gloss, "span", {"class": "gloss-source"})
        if source_language:
            source.set("lang", source_language)
        source.text = AtomicString(original)
        return gloss, match.start(), match.end()


class BibliographyHeading(Treeprocessor):
    def run(self, root):
        for section in root.iter("div"):
            if section.get("class") == "footnote" and len(section) and section[0].tag == "hr":
                section[0].tag = "h2"
                section[0].text = "Bibliography"


class CaptionedImages(Treeprocessor):
    @staticmethod
    def make_figure(group):
        if [child.tag for child in group] not in (["dt", "dd"], ["dt", "dd", "dd"]):
            return None
        term, caption, *credit = group
        if len(term) != 1 or (term.text or "").strip():
            return None
        image = term[0]
        if image.tag != "img" or (image.tail or "").strip():
            return None

        figure = ElementTree.Element("figure")
        caption.tag = "figcaption"
        figure.extend([image, caption])
        if credit:
            credit[0].tag = "div"
            credit[0].set("class", "figure-credit")
            caption.append(credit[0])
        return figure

    def run(self, root):
        for parent in list(root.iter()):
            for definitions in parent.findall("dl"):
                groups = [[]]
                for index, child in enumerate(definitions):
                    if child.tag == "dt" and index and definitions[index - 1].tag == "dd":
                        groups.append([])
                    groups[-1].append(child)

                # Markdown joins adjacent definitions into a single list.
                blocks = []
                for group in groups:
                    figure = self.make_figure(group)
                    if figure is not None:
                        blocks.append(figure)
                    else:
                        if not blocks or blocks[-1].tag != "dl":
                            blocks.append(ElementTree.Element("dl"))
                        blocks[-1].extend(group)

                if any(block.tag == "figure" for block in blocks):
                    blocks[0].attrib.update(definitions.attrib)
                    blocks[-1].tail = definitions.tail
                    index = list(parent).index(definitions)
                    parent[index:index + 1] = blocks


class HeadingPermalinks(Treeprocessor):
    def run(self, root):
        for heading in root.iter():
            if heading.tag not in ("h1", "h2", "h3", "h4", "h5", "h6"):
                continue
            fragment = heading.get("id")
            if fragment:
                ElementTree.SubElement(
                    heading,
                    "a",
                    {
                        "class": "heading-link",
                        "href": "#" + fragment,
                        "aria-label": "Link to this section",
                        "data-pagefind-ignore": "",
                    },
                )


class PostMarkdown(Extension):
    def extendMarkdown(self, md):
        language_tag = r"[a-zA-Z]+(?:-[a-zA-Z0-9]+)*"
        pattern = (
            rf":gloss(?:\(({language_tag})(?:, *({language_tag}))?\))?"
            r"\[([^\]\n]+)\]\{([^}\n]+)\}"
        )
        md.inlinePatterns.register(Gloss(pattern, md), "inline-gloss", 155)
        md.treeprocessors.register(BibliographyHeading(md), "bibliography-heading", 45)
        md.treeprocessors.register(CaptionedImages(md), "captioned-images", 7)
        md.treeprocessors.register(ServiceLinks(md), "service-links", 5)
        md.treeprocessors.register(HeadingPermalinks(md), "heading-permalinks", 4)


class ServiceLinks(Treeprocessor):
    services = {
        "github.com": ("github", "GitHub"),
        "www.github.com": ("github", "GitHub"),
        "youtube.com": ("youtube", "YouTube"),
        "www.youtube.com": ("youtube", "YouTube"),
        "m.youtube.com": ("youtube", "YouTube"),
        "youtu.be": ("youtube", "YouTube"),
        "open.spotify.com": ("spotify", "Spotify"),
        "spotify.com": ("spotify", "Spotify"),
        "www.spotify.com": ("spotify", "Spotify"),
    }

    def run(self, root):
        for link in root.iter("a"):
            try:
                destination = urlsplit(link.get("href", ""))
            except ValueError:
                continue
            service = self.services.get(destination.hostname)
            if service is None or destination.scheme not in ("http", "https"):
                continue
            slug, name = service
            classes = link.get("class") or ""
            link.set("class", f"{classes} service-link service-{slug}".strip())
            if name.casefold() not in "".join(link.itertext()).casefold():
                ElementTree.SubElement(
                    link, "span", {"class": "visually-hidden"}
                ).text = f" ({name})"


class TaggedMarkdownReader(MarkdownReader):
    def _parse_metadata(self, meta):
        # Pelican reuses the Markdown parser to render formatted metadata.
        table_of_contents = self._md.toc if self._md.toc_tokens else ""
        metadata = super()._parse_metadata(meta)
        metadata["table_of_contents"] = table_of_contents
        return metadata

    def read(self, source_path):
        content, metadata = super().read(source_path)
        tags = metadata.get("tags")
        # Pelican uses a discard marker for an empty Tags field.
        if isinstance(tags, list):
            unknown = [tag.name for tag in tags if tag.name not in Tag]
            if unknown:
                spellings = ", ".join(map(repr, unknown))
                allowed = ", ".join(Tag)
                message = (
                    f"{source_path}: unknown Markdown tags {spellings}. "
                    f"Use one of {allowed}, or add a value to Tag in pelicanconf.py."
                )
                logging.getLogger(__name__).error(message)
                raise ValueError(message)
        return content, metadata


ROOT = Path(__file__).resolve().parent
SITENAME = "Fieldnotes"
AUTHOR = SITENAME
SITEDESCRIPTION = "Notes on code, data, and learning by doing."
PATH = str(ROOT / "content")
THEME = str(ROOT / "theme")
OUTPUT_PATH = str(ROOT / "dist")
RELATIVE_URLS = True
TYPOGRIFY = True
PLUGIN_PATHS = [str(ROOT / "scripts")]
PLUGINS = [
    "pelican.plugins.render_math",
    "pelican.plugins.series",
    "pelican.plugins.photos",
    "pelican.plugins.statistics",
    "site_features",
]
PHOTO_LIBRARY = str(ROOT / "content" / "images")
PHOTO_WATERMARK = False
PHOTO_ARTICLE = (1440, 1440, 85)
PHOTO_RESIZE_JOBS = 1
MATH_JAX = {"responsive": True, "message_style": "none"}
READERS = dict.fromkeys(MarkdownReader.file_extensions, TaggedMarkdownReader)
MARKDOWN = {
    **DEFAULT_CONFIG["MARKDOWN"],
    "extensions": [PostMarkdown()],
    "extension_configs": {
        **DEFAULT_CONFIG["MARKDOWN"]["extension_configs"],
        "markdown.extensions.toc": {"marker": "", "slugify": slugify_unicode},
        "markdown.extensions.extra": {
            "footnotes": {
                "USE_DEFINITION_ORDER": False,
                "BACKLINK_TITLE": "Return to citation {}",
            },
        },
    },
}
DIRECT_TEMPLATES = [
    "index", "til", "tags", "search", "appearance", "palette_styles", "palette_data", "not_found",
]
APPEARANCE_URL = "appearance/"
APPEARANCE_SAVE_AS = "appearance/index.html"
PALETTE_STYLES_SAVE_AS = "theme/css/preset-palettes.css"
PALETTE_DATA_SAVE_AS = "theme/js/preset-palettes.js"
SEARCH_URL = "search/"
SEARCH_SAVE_AS = "search/index.html"
TIL_URL = "til/"
TIL_SAVE_AS = "til/index.html"
NOT_FOUND_SAVE_AS = "404.html"
# GitHub Pages supplies the prefix for project sites.
NOT_FOUND_BASE_PATH = environ.get("PAGES_BASE_PATH", "").rstrip("/")

ARTICLE_PATHS = ["entries"]
FILENAME_METADATA = r"^(?P<date>\d{4}-\d{2}-\d{2})-(?P<slug>[a-z0-9]+(?:-[a-z0-9]+)*)$"
PATH_METADATA = rf"^entries/{FILENAME_METADATA[1:-1]}/index\.md$"
# Pelican expects a category on drafts even when category pages are disabled.
DEFAULT_METADATA = {"section": "posts", "category": "misc"}
DRAFT_SAVE_AS = DRAFT_LANG_SAVE_AS = ""
PAGE_PATHS = ["pages"]
STATIC_PATHS = ["images"]
ARTICLE_URL = "{section}/{slug}/"
ARTICLE_SAVE_AS = "{section}/{slug}/index.html"
PAGE_URL = "{slug}/"
PAGE_SAVE_AS = "{slug}/index.html"
PAGE_LANG_URL = "{slug}-{lang}/"
PAGE_LANG_SAVE_AS = "{slug}-{lang}/index.html"
TAGS_SAVE_AS = "tags/index.html"
ARTICLE_LANG_URL = "{section}/{slug}-{lang}/"
ARTICLE_LANG_SAVE_AS = "{section}/{slug}-{lang}/index.html"
TAG_URL = "tags/{slug}/"
TAG_SAVE_AS = "tags/{slug}/index.html"
ARCHIVES_SAVE_AS = CATEGORIES_SAVE_AS = AUTHORS_SAVE_AS = ""
CATEGORY_SAVE_AS = AUTHOR_SAVE_AS = ""
FEED_ALL_ATOM = CATEGORY_FEED_ATOM = AUTHOR_FEED_ATOM = AUTHOR_FEED_RSS = None
TRANSLATION_FEED_ATOM = None
DEFAULT_DATE_FORMAT = "%Y-%m-%d"
TIMEZONE = "Europe/Warsaw"
WITH_FUTURE_DATES = True
JINJA_ENVIRONMENT = {"autoescape": True, "trim_blocks": True, "lstrip_blocks": True}


class ListHeadings(HTMLParser):
    """Locate the top-level headings in the rendered Markdown."""

    void_tags: ClassVar[set[str]] = {
        "area",
        "base",
        "br",
        "col",
        "embed",
        "hr",
        "img",
        "input",
        "link",
        "meta",
        "param",
        "source",
        "track",
        "wbr",
    }

    def __init__(self, html):
        super().__init__()
        self.headings = []
        self.depth = 0
        self.heading = None
        self.line_offsets = [0, *(match.end() for match in re.finditer("\n", html))]
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "h2" and self.depth == 0:
            line, column = self.getpos()
            start = self.line_offsets[line - 1] + column
            self.heading = (
                start, start + len(self.get_starttag_text()), dict(attrs).get("id")
            )
        if tag not in self.void_tags:
            self.depth += 1

    def handle_startendtag(self, tag, attrs):
        pass

    def handle_endtag(self, tag):
        if tag in self.void_tags:
            return
        self.depth = max(0, self.depth - 1)
        if tag == "h2" and self.depth == 0 and self.heading is not None:
            line, column = self.getpos()
            start, title_start, heading_id = self.heading
            close = self.line_offsets[line - 1] + column
            self.headings.append((start, title_start, close, heading_id))
            self.heading = None


def split_lists(html):
    headings = ListHeadings(html).headings
    intro_end = headings[0][0] if headings else len(html)
    sections = []
    used_ids = set()
    for index, (_, title_start, close, heading_id) in enumerate(headings):
        end = headings[index + 1][0] if index + 1 < len(headings) else len(html)
        title_html = html[title_start:close]
        title = Markup(title_html).striptags()
        body_start = html.index(">", close) + 1
        body = re.sub(r"<!--.*?-->", "", html[body_start:end], flags=re.DOTALL).strip()
        if not body or re.fullmatch(r"<p>Nothing listed(?:\s|&nbsp;)+yet\.</p>", body):
            continue
        slug = slugify(
            title_html, DEFAULT_CONFIG["SLUG_REGEX_SUBSTITUTIONS"], use_unicode=True
        )
        base_id = f"list-{slug or 'section'}"
        section_id = base_id
        suffix = 2
        while section_id in used_ids:
            section_id = f"{base_id}-{suffix}"
            suffix += 1
        used_ids.add(section_id)
        sections.append(
            {
                "id": section_id, "title": title, "heading": title_html,
                "heading_id": heading_id, "body": body,
            }
        )
    return {"intro": html[:intro_end], "sections": sections}


def opening_excerpt(html):
    opening = truncate_html_paragraphs(html, 1) or html
    words = Markup(opening).striptags().split()
    limit = 36
    return " ".join(words[:limit]) + ("…" if len(words) > limit else "")


JINJA_FILTERS = {"split_lists": split_lists, "opening_excerpt": opening_excerpt}
