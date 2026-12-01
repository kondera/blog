const graph = document.getElementById("tag-graph");

if (graph) {
  const tags = new Map(Array.from(document.querySelectorAll("#browse-tags [data-tag]"), link => [
    link.dataset.tag,
    { title: link.querySelector("span").textContent, url: link.href, type: "tag" },
  ]));
  const network = document.getElementById("graph-network");
  const layer = document.getElementById("graph-nodes");
  const canvas = network.querySelector("canvas");
  const context = canvas.getContext("2d");
  const graphStatus = document.getElementById("graph-status");
  const posts = JSON.parse(document.getElementById("graph-index").textContent);
  const maxNodes = 65;
  const nodes = [];
  const edges = [];
  let focused = null;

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
    if (!width || !height) return;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.scale(scale, scale);
    context.strokeStyle = getComputedStyle(network).color;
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
    if (!graph.open || nodes.length) return;

    const topics = new Set();
    const articles = [];
    for (const [title, url, slugs, section] of posts) {
      const linkedTags = Array.from(new Set(slugs), slug => tags.get(slug)).filter(Boolean);
      const newTopics = linkedTags.filter(tag => !topics.has(tag));
      if (!linkedTags.length || topics.size + articles.length + newTopics.length + 1 > maxNodes) {
        continue;
      }

      const article = { title, url, type: section === "til" ? "til" : "article" };
      articles.push(article);
      for (const tag of linkedTags) {
        topics.add(tag);
        edges.push([tag, article]);
      }
    }

    nodes.push(...topics, ...articles);
    if (!nodes.length) {
      network.hidden = true;
      graphStatus.textContent = "The tagged entries are too large to show in the graph.";
      return;
    }
    graphStatus.textContent = articles.length < posts.length
      ? `Showing ${articles.length} of ${posts.length} tagged entries.`
      : "Select a node to open its tag or article.";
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

  if (context) {
    graph.hidden = false;
    graph.addEventListener("toggle", renderGraph);
    new ResizeObserver(draw).observe(network);
    new MutationObserver(draw).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }
}
