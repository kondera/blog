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
    showEmptyFilters: false,
    pageSize: 10,
    translations: { placeholder: "Search posts and pages" },
  });
} else {
  status.hidden = false;
  status.textContent = "Search could not load. Refresh the page to try again.";
}
