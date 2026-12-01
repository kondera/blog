const search = document.getElementById("search");
const status = document.getElementById("search-status");
if (window.PagefindUI) {
  const base = new URL(search.dataset.baseUrl, location.href);
  new PagefindUI({
    element: "#search",
    baseUrl: base.pathname,
    bundlePath: new URL("pagefind/", base).pathname,
    showImages: false,
    showSubResults: true,
    pageSize: 10,
    translations: { placeholder: "Search posts and pages" },
  });
  status.hidden = true;
} else {
  status.textContent = "Search could not load. Refresh the page to try again.";
}
