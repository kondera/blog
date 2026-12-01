"""Build search from the current published documents after each Pelican run."""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from pelican import signals


def collect_search_files(generators):
    for generator in generators:
        files = generator.settings.setdefault("_SEARCH_FILES", set())
        for kind in ("articles", "pages", "translations"):
            for document in getattr(generator, kind, []):
                if document.status == "published" and document.save_as:
                    files.add(document.save_as)


def reset_search(pelican):
    pelican.settings["_SEARCH_FILES"] = set()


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
    signals.initialized.connect(reset_search)
    signals.all_generators_finalized.connect(collect_search_files)
    signals.finalized.connect(build_search)
