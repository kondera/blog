{
  const contents = document.querySelector(".article-toc");
  const article = contents.closest("article");
  const title = article.querySelector(".post-header h1");
  const contentsTitle = contents.querySelector(".article-toc-title");
  const progress = contents.querySelector(".article-progress");
  const prose = article.querySelector(".article-reading > .prose");
  const sections = Array.from(contents.querySelectorAll('a[href^="#"]'), (link) => ({
    link,
    heading: document.getElementById(link.getAttribute("href").slice(1)),
  })).filter(({ heading }) => prose.contains(heading));

  let currentLink;
  let frame;

  function updateReadingPosition() {
    frame = undefined;
    const root = document.documentElement;
    const viewportHeight = root.clientHeight;
    const scrolled = Math.max(0, window.scrollY);
    const maxScroll = root.scrollHeight - viewportHeight;
    const titleBottom = title.getBoundingClientRect().bottom;
    const titleEnd = scrolled + titleBottom;
    const revealDistance = Math.max(1, Math.min(160, maxScroll - titleEnd));
    const titleReveal = Math.min(1, Math.max(0, -titleBottom / revealDistance));
    const remaining = Math.max(0, prose.getBoundingClientRect().bottom - viewportHeight);
    const readingLine = Math.min(viewportHeight / 4, 160);
    const atBottom = scrolled >= maxScroll - 1;

    // At the bottom a fragment jump can leave its heading below the reading line.
    const jumpedTo = atBottom && sections.find(({ link, heading }) => (
      link.hash === location.hash && heading.getBoundingClientRect().top > readingLine
    ));
    const reached = sections.findLast(({ heading }) => heading.getBoundingClientRect().top <= readingLine);
    const currentSection = jumpedTo || (atBottom && scrolled > 0 ? sections.at(-1) : reached);

    contentsTitle.toggleAttribute("data-visible", titleReveal > 0);
    contentsTitle.style.setProperty("--title-reveal", titleReveal);
    progress.value = remaining ? scrolled / (scrolled + remaining) : 1;
    if (currentSection?.link !== currentLink) {
      currentLink?.removeAttribute("aria-current");
      currentLink = currentSection?.link;
      currentLink?.setAttribute("aria-current", "location");
    }
  }

  function scheduleUpdate() {
    frame ??= requestAnimationFrame(updateReadingPosition);
  }

  contentsTitle.hidden = false;
  progress.hidden = false;
  updateReadingPosition();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("hashchange", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate);
  new ResizeObserver(scheduleUpdate).observe(article);
}
