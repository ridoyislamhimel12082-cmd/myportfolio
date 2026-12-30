(() => {
  const config = window.PORTFOLIO_VIDEO_CONFIG || {};

  function getYouTubeId(url) {
    const match = String(url).match(/(?:youtube\.com\/(?:embed\/|watch\?(?:.*&)?v=)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return match ? match[1] : null;
  }

  function toEmbedUrl(url) {
    const id = getYouTubeId(url);
    return id ? `https://www.youtube.com/embed/${id}` : url;
  }

  function applyVideoConfig(element) {
    if (!element.matches("iframe")) return;

    const source = element.getAttribute("src") || element.getAttribute("data-src");
    const id = getYouTubeId(source);
    if (!id || !config[id]) return;

    const target = toEmbedUrl(config[id]);
    if (source !== target) element.setAttribute("src", target);
  }

  function applyToExistingVideos() {
    document.querySelectorAll("iframe").forEach(applyVideoConfig);
  }

  applyToExistingVideos();

  new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches("iframe")) applyVideoConfig(node);
        node.querySelectorAll("iframe").forEach(applyVideoConfig);
      });

      if (mutation.type === "attributes" && mutation.target instanceof Element) {
        applyVideoConfig(mutation.target);
      }
    });
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src", "data-src"]
  });
})();
