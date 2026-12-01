default:
    @just --list

# Install the locked Python environment.
setup:
    uv sync --locked

# Build the complete static site into dist/.
build: export
    uv run --locked pelican --fatal errors

# Preview the blog and rebuild on content changes.
[positional-arguments]
preview port="8000":
    uv run --locked scripts/export_notebooks.py --if-needed
    uv run --locked scripts/preview.py --port "$1" --fatal errors

# Compare three layouts on the homepage in a separate local preview.
[positional-arguments]
preview-tmux port="8001":
    uv run --locked scripts/export_notebooks.py --if-needed --output dist-tmux-preview
    uv run --locked scripts/preview.py --port "$1" --output dist-tmux-preview --fatal errors -e 'THEME_TEMPLATES_OVERRIDES=["theme/tmux-prototype"]'

# Regenerate browser notebooks after editing their Python source.
export:
    uv run --locked scripts/export_notebooks.py

# Create a draft post or TIL note.
[positional-arguments]
new kind title:
    uv run --locked scripts/new_entry.py "$1" "$2"

# Create a draft post in a folder for a notebook.
[positional-arguments]
new-bundle title:
    uv run --locked scripts/new_entry.py post "$1" --bundle

# Open the example in marimo's editor.
notebook:
    uv run --locked marimo edit content/entries/2026-11-26-sampling/notebook.py

# Validate and execute the example notebook.
check:
    uv run --locked marimo check content/entries/2026-11-26-sampling/notebook.py
    uv run --locked python content/entries/2026-11-26-sampling/notebook.py
