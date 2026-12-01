# Fieldnotes

A local Pelican blog with Markdown posts, interactive marimo notebooks, and a custom theme inspired by [Hugo PaperMod](https://github.com/adityatelange/hugo-PaperMod).

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and run the notebook exporter and Pelican:

```sh
uv run --locked scripts/export_notebooks.py --if-needed
uv run --locked scripts/preview.py
```

With [just](https://github.com/casey/just), run `just preview` to do both. Open http://127.0.0.1:8000. Preview startup exports only missing or stale notebooks. Pelican rebuilds when posts change. Refresh the browser to see the new output. To select another port, use `just preview 8080` or add `--port 8080` to the preview command.

## Project layout

```text
content/        Markdown entries, notebook sources, and pages
theme/          Jinja templates, CSS, and JavaScript
scripts/        Draft creation, notebook export, and local preview
justfile        Shortcuts for the uv commands
pelicanconf.py  Site configuration
dist/           Generated static site
```

## Write a post or TIL note

```sh
uv run --locked scripts/new_entry.py post "A longer piece"
uv run --locked scripts/new_entry.py til "A useful thing I learned"
```

With `just`, the shortcut is `just new til "A useful thing I learned"`.

Both commands create a Markdown draft in `content/entries/`. The filename is `YYYY-MM-DD-slug.md` and provides the publication date and URL slug. Add `Date` or `Slug` metadata to override either. Keep the slug unique within its section.

```markdown
Title: A useful thing I learned
Status: draft
Section: til
Tags: Python

A sentence or two about what you learned.
```

Use `Section: til` for short notes. Omit it for Writing posts. `Tags` and `Modified` are optional. Remove `Status: draft` to include the entry in the build, and adjust its date if you publish it later.

Use the exact spelling of a value from the `Tag` enum in [`pelicanconf.py`](pelicanconf.py). For multiple tags, write `Tags: Python, Statistics`. Add a value to the enum before using a new tag. The build flags unknown tags in Markdown files, including drafts.

Edit standalone pages in `content/pages/` and the design in `theme/`. Pages can set their own `Date` and `Modified` metadata.

Run `just build` or use these commands to generate the complete static site in `dist/`:

```sh
uv run --locked scripts/export_notebooks.py
uv run --locked pelican --fatal errors
```

## Add glosses and citations

Write inline math as <code>$x^2$</code> and put display equations between <code>$$</code> delimiters on separate lines. Pelican's Render Math plugin protects LaTeX during Markdown and typography processing, then MathJax renders it in the browser. Math rendering requires an internet connection. Use marimo when readers should change inputs or run calculations.

Use backticks for inline code and fenced blocks with a language such as Python for syntax highlighting. GitHub, YouTube, and Spotify Markdown links receive service icons automatically.

Write `:gloss[szaleństwo]{madness}` in a Markdown paragraph. Put the original word or phrase in square brackets and the translation in braces. The translation takes the place of the highlighted text on hover, keyboard focus, or tap.

Both texts inherit the page language by default. You can mark the original language for screen readers with `:gloss(pl)[szaleństwo]{madness}`, or give both language codes with `:gloss(pl,fr)[szaleństwo]{folie}`.

Use Markdown footnote syntax for citations. Give each source a short key and add its bibliography entry at the end of the post. You can cite the same key more than once.

```markdown
I kept coming back to the word :gloss(pl)[szaleństwo]{madness}.[^lem]

[^lem]: Stanisław Lem, *Solaris* (1961).
```

The build adds a **Bibliography** heading. Numbered citations jump to their sources, and the ↩ links jump back to the corresponding places in the text. Bibliography entries can contain ordinary Markdown links.

## Update your lists

Edit `content/pages/lists.md` to add content under an existing list. Each populated `##` heading gets a direct link in the main navigation. Empty lists are hidden.

Use `###` headings to group entries by year. A Markdown table keeps titles, authors, and optional notes aligned. Use a regular Markdown link for an external URL or a Pelican `{filename}` link to a post, with the source path relative to `lists.md`.

```markdown
## Reading

### 2026

| Book | Author | Notes |
| --- | --- | --- |
| A book I read | Author name | [My review]({filename}../entries/2026-11-26-my-review.md) |
```

## Add a notebook to a post

A post can be a folder named `YYYY-MM-DD-slug`. Put the writing in `index.md` and the marimo source in `notebook.py` beside it. The folder name supplies the date and slug.

```sh
just new-bundle "A small experiment"
# Or use uv directly:
uv run --locked scripts/new_entry.py post "A small experiment" --bundle
```

Open marimo with the path to `notebook.py`. For example:

```sh
uv run --locked marimo edit content/entries/2026-11-26-sampling/notebook.py
```

Embed the export with `src="notebook/"`, as shown in the sampling post. The build refreshes all published notebook exports next to their posts in `dist/`. During preview, run `just export` after changing the notebook, then refresh. Browser notebooks need HTTP and an internet connection to load Python. The browser export includes the notebook source. The exporter uses the project's locked uv environment. Add any dependencies needed locally with `uv add` and keep notebook-specific browser dependencies in the notebook's inline metadata.

The `uv.lock` file pins the Python dependencies. Typogrify improves punctuation and spacing in the generated prose.

## URLs and the 404 page

Pages link to directory URLs such as `/posts/sampling/` and `/search/`. Use a static host that serves each directory’s `index.html` automatically.

The build writes `dist/404.html`. Configure your host to serve it with HTTP status 404 for missing routes. The local preview also serves this page for missing routes. If you host the blog under a path like `/blog/`, set `NOT_FOUND_BASE_PATH = "/blog"` in `pelicanconf.py` so the error page’s links work from nested URLs.

## Search, navigation, and images

Pagefind indexes published posts and pages automatically after each Pelican build, including preview rebuilds. Run the site over HTTP to use search. The generated search files in dist/pagefind/ are included for static hosting such as GitHub Pages.

Previous and next links follow publication order across Writing and TIL. To group posts, add a Series metadata field and optionally Series_index to set the order. The theme displays the series contents on each member post.

Place original photos in content/images/. In Markdown, use ![Description]({photo}filename.jpg) to have the Photos plugin resize the image for the article. The image description supplies alternative text. Use {static}/images/filename.png for an asset that should be copied directly.

The favicon lives in theme/static/favicon.ico, with an Apple touch icon alongside it. Both use a Fieldnotes “F”.

For a GitHub Pages project site, set NOT_FOUND_BASE_PATH to the project path such as /blog. Build with the locked uv environment and publish the contents of dist/. Relative asset links and the search bundle resolve beneath the project path.
