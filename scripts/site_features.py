"""Connect published entries and build their search index."""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from pelican import signals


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
        for kind in ("articles", "pages", "translations"):
            for document in getattr(generator, kind, []):
                if document.status == "published" and document.save_as:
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
    signals.all_generators_finalized.connect(collect_search_files)
    signals.finalized.connect(build_search)
