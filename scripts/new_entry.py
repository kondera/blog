"""Create a dated folder for a draft post or TIL note."""

import argparse
from datetime import date
from pathlib import Path

from pelican.settings import DEFAULT_CONFIG
from pelican.utils import slugify

ROOT = Path(__file__).resolve().parents[1]
ENTRIES = ROOT / "content" / "entries"


def new_entry(kind: str, title: str) -> Path:
    """Create an unpublished entry without replacing an existing file."""
    if not title.strip() or len(title.splitlines()) != 1:
        raise SystemExit("Give the entry a title on one line.")
    title = title.strip()
    slug = slugify(title, regex_subs=DEFAULT_CONFIG["SLUG_REGEX_SUBSTITUTIONS"])
    if not slug:
        raise SystemExit("The title needs letters or digits for a filename.")

    name = f"{date.today().isoformat()}-{slug}"
    if any(ENTRIES.glob(f"????-??-??-{slug}.md")) or any(
        ENTRIES.glob(f"????-??-??-{slug}/index.md")
    ):
        raise SystemExit(f"An entry already uses the slug {slug!r}. Choose a different title.")
    lines = [f"Title: {title}", "Status: draft"]
    if kind == "til":
        lines.append("Section: til")
    path = ENTRIES / name / "index.md"
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("x", encoding="utf-8") as file:
        file.write("\n".join(lines) + "\n\n")
    return path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("post", "til"))
    parser.add_argument("title")
    args = parser.parse_args()
    entry = new_entry(args.kind, args.title)
    print(entry.relative_to(ROOT))


if __name__ == "__main__":
    main()
