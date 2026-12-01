"""Export a published entry's notebook into the entry's output directory."""

import argparse
import subprocess
import sys
from pathlib import Path

from pelican.contents import Article
from pelican.readers import Readers
from pelican.settings import read_settings

ROOT = Path(__file__).resolve().parents[1]


def needs_export(notebook: Path, destination: Path) -> bool:
    index = destination / "index.html"
    if not index.is_file() or not (destination / "assets").is_dir():
        return True

    built_at = index.stat().st_mtime_ns
    inputs = (notebook, ROOT / "uv.lock", Path(__file__))
    return any(source.stat().st_mtime_ns > built_at for source in inputs)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--if-needed", action="store_true", help="Reuse up-to-date exports")
    parser.add_argument("--output", type=Path, help="Override the Pelican output directory")
    args = parser.parse_args()
    settings = read_settings(str(ROOT / "pelicanconf.py"))
    content = Path(settings["PATH"])
    output = args.output.resolve() if args.output else Path(settings["OUTPUT_PATH"])
    readers = Readers(settings)

    for notebook in sorted((content / "entries").glob("*/notebook.py")):
        entry = notebook.with_name("index.md")
        if not entry.is_file():
            raise SystemExit(f"Missing index.md beside {notebook.relative_to(ROOT)}.")
        article = readers.read_file(content, entry, content_class=Article)
        if not isinstance(article, Article) or article.status != "published":
            continue
        destination = output / Path(article.save_as).parent / "notebook"
        if args.if_needed and not needs_export(notebook, destination):
            continue

        subprocess.run(
            [
                sys.executable, "-m", "marimo", "export", "html-wasm",
                str(notebook), "--mode", "run", "--no-show-code",
                "--no-sandbox", "--force",
                "--output", str(destination),
            ],
            check=True,
            cwd=notebook.parent,
        )


if __name__ == "__main__":
    main()
