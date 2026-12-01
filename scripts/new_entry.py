"""Create a dated Markdown draft for a post or TIL note."""

import argparse
from datetime import date
from pathlib import Path

from pelican.settings import DEFAULT_CONFIG
from pelican.utils import slugify

ROOT = Path(__file__).resolve().parents[1]
ENTRIES = ROOT / "content" / "entries"


def new_entry(kind: str, title: str, *, bundle: bool = False) -> Path:
    """Create an unpublished entry without replacing an existing file."""
    if not title.strip() or len(title.splitlines()) != 1:
        raise SystemExit("Give the entry a title on one line.")
    title = title.strip()
    slug = slugify(title, regex_subs=DEFAULT_CONFIG["SLUG_REGEX_SUBSTITUTIONS"])
    if not slug:
        raise SystemExit("The title needs letters or digits for a filename.")

    if bundle and kind != "post":
        raise SystemExit("Notebook folders are available for posts.")
    name = f"{date.today().isoformat()}-{slug}"
    if any(ENTRIES.glob(f"????-??-??-{slug}.md")) or any(
        ENTRIES.glob(f"????-??-??-{slug}/index.md")
    ):
        raise SystemExit(f"An entry already uses the slug {slug!r}. Choose a different title.")
    lines = [f"Title: {title}", "Status: draft"]
    if kind == "til":
        lines.append("Section: til")
    path = ENTRIES / f"{name}.md"
    if bundle:
        folder = ENTRIES / name
        folder.mkdir()
        path = folder / "index.md"
    with path.open("x", encoding="utf-8") as file:
        file.write("\n".join(lines) + "\n\n")
    return path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("post", "til"))
    parser.add_argument("title")
    parser.add_argument("--bundle", action="store_true", help="Put a post in a folder for a notebook")
    args = parser.parse_args()
    entry = new_entry(args.kind, args.title, bundle=args.bundle)
    print(entry.relative_to(ROOT))


if __name__ == "__main__":
    main()
