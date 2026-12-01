const filter = document.getElementById("tag-filter");

if (filter) {
  const tags = Array.from(document.querySelectorAll("[data-tag]"), link => ({
    id: link.dataset.tag,
    title: link.querySelector("span").textContent,
    url: link.href,
    item: link.closest("li"),
    type: "tag",
  }));
  const graph = document.getElementById("tag-graph");
  const network = document.getElementById("graph-network");
  const layer = document.getElementById("graph-nodes");
  const canvas = network.querySelector("canvas");
  const context = canvas.getContext("2d");
  const graphStatus = document.getElementById("graph-status");
  const tagStatus = document.getElementById("tag-status");
  const posts = JSON.parse(document.getElementById("graph-index").textContent);
  const maxNodes = 65;
  let visibleTags = tags;
  let nodes = [];
  let edges = [];
  let focused = null;

  function normalize(value) {
    return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  }

  // A bounded force layout with repulsion, springs along links, and a pull toward the center.
  function layout() {
    for (const [i, node] of nodes.entries()) {
      const angle = i * 2.399963;
      const radius = 0.12 + 0.27 * Math.sqrt((i + 1) / nodes.length);
      node.x = 0.5 + Math.cos(angle) * radius;
      node.y = 0.5 + Math.sin(angle) * radius;
    }

    for (let step = 0; step < 140; step++) {
      const cooling = 1 - step / 160;
      for (const node of nodes) {
        node.dx = (0.5 - node.x) * 0.028;
        node.dy = (0.5 - node.y) * 0.028;
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const repulsion = 0.00065 / Math.max(0.0025, dx * dx + dy * dy);
          a.dx += dx * repulsion;
          a.dy += dy * repulsion;
          b.dx -= dx * repulsion;
          b.dy -= dy * repulsion;
        }
      }

      for (const [a, b] of edges) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.max(0.01, Math.hypot(dx, dy));
        const pull = (distance - 0.16) * 0.13 / distance;
        a.dx -= dx * pull;
        a.dy -= dy * pull;
        b.dx += dx * pull;
        b.dy += dy * pull;
      }

      for (const node of nodes) {
        node.x = Math.min(0.92, Math.max(0.08, node.x + node.dx * cooling));
        node.y = Math.min(0.9, Math.max(0.1, node.y + node.dy * cooling));
      }
    }
  }

  function draw() {
    if (!graph.open || network.hidden) return;
    const { width, height } = network.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.scale(scale, scale);
    context.strokeStyle = getComputedStyle(network).getPropertyValue("--muted").trim();
    for (const [a, b] of edges) {
      const connected = a === focused || b === focused;
      context.globalAlpha = focused ? (connected ? 0.95 : 0.13) : 0.42;
      context.lineWidth = connected ? 2 : 1;
      context.beginPath();
      context.moveTo(a.x * width, a.y * height);
      context.lineTo(b.x * width, b.y * height);
      context.stroke();
    }
  }

  function renderGraph() {
    if (!context || !graph.open) return;

    const topics = new Map(visibleTags.map(tag => [tag.id, { ...tag }]));
    const articles = [];
    edges = [];
    focused = null;

    for (const [title, url, slugs, section] of posts) {
      const linkedTags = slugs.map(slug => topics.get(slug)).filter(Boolean);
      if (!linkedTags.length) continue;
      const article = { title, url, type: section === "til" ? "til" : "article" };
      articles.push(article);
      for (const tag of linkedTags) edges.push([tag, article]);
    }
    nodes = [...topics.values(), ...articles];
    layer.replaceChildren();
    network.hidden = nodes.length === 0 || nodes.length > maxNodes;

    if (network.hidden) {
      graphStatus.textContent = nodes.length
        ? "Filter the tags above to open a smaller network."
        : "No matching tags to show.";
      return;
    }

    graphStatus.textContent = "Select a node to open its tag or article.";
    layout();
    for (const node of nodes) {
      const link = document.createElement("a");
      link.className = "graph-node graph-" + node.type;
      link.href = node.url;
      link.style.left = (node.x * 100) + "%";
      link.style.top = (node.y * 100) + "%";
      const kind = { tag: "Tag", article: "Writing", til: "TIL note" }[node.type];
      link.setAttribute("aria-label", kind + ": " + node.title);
      const label = document.createElement("span");
      label.textContent = node.title;
      link.append(label);
      const highlight = () => { focused = node; draw(); };
      const reset = () => { focused = null; draw(); };
      link.addEventListener("pointerenter", highlight);
      link.addEventListener("pointerleave", reset);
      link.addEventListener("focus", highlight);
      link.addEventListener("blur", reset);
      layer.append(link);
    }
    draw();
  }

  function filterTags() {
    const words = normalize(filter.value).trim().split(/\s+/).filter(Boolean);
    visibleTags = tags.filter(tag => {
      const label = normalize(tag.title);
      const matches = words.every(word => label.includes(word));
      tag.item.hidden = !matches;
      return matches;
    });
    const count = visibleTags.length;
    tagStatus.textContent = count ? count + (count === 1 ? " tag" : " tags") : "No tags found.";
    renderGraph();
  }

  if (context) {
    graph.hidden = false;
    graph.addEventListener("toggle", renderGraph);
    new ResizeObserver(draw).observe(network);
    new MutationObserver(draw).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }
  filter.addEventListener("input", filterTags);
  window.addEventListener("pageshow", filterTags);
  filterTags();
  document.getElementById("tag-controls").hidden = false;
}
