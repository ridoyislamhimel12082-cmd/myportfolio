(() => {
  const storageKey = "portfolio-graphics-projects";
  const defaults = window.PORTFOLIO_GRAPHICS_CONFIG || [];
  const projects = defaults.map((project) => ({ ...project }));

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      saved.forEach((item) => {
        const project = projects.find((entry) => entry.id === item.id);
        if (project) {
          project.title = item.title || project.title;
          project.image = item.image || project.image;
        }
      });
    }
  } catch (_) {}

  const sourceImages = new Map(
    defaults.map((project) => [
      project.image,
      projects.find((entry) => entry.id === project.id)
    ])
  );

  function replaceTextInCard(card, oldTitle, newTitle) {
    const candidates = card.querySelectorAll("h1,h2,h3,h4,h5,h6,p,span");
    for (const element of candidates) {
      if (element.children.length === 0 && element.textContent.trim() === oldTitle) {
        element.textContent = newTitle;
        return;
      }
    }
  }

  function applyProject(element) {
    if (!(element instanceof HTMLImageElement)) return;

    const source = element.getAttribute("src") || "";
    const normalized = source.replace(/^https?:\/\/[^/]+/, "");
    let project = sourceImages.get(source) || sourceImages.get(normalized);

    if (!project) {
      project = projects.find((entry) => {
        const defaultProject = defaults.find((item) => item.id === entry.id);
        return defaultProject &&
          (normalized.endsWith(defaultProject.image.replace("./", "/")) ||
            normalized.endsWith(defaultProject.image));
      });
    }

    if (!project) return;

    const oldTitle = defaults.find((entry) => entry.id === project.id)?.title || project.title;
    if (element.getAttribute("src") !== project.image) element.setAttribute("src", project.image);
    if (element.getAttribute("alt") !== project.title) element.setAttribute("alt", project.title);

    let card = element.parentElement;
    for (let depth = 0; card && depth < 5; depth += 1) {
      replaceTextInCard(card, oldTitle, project.title);
      card = card.parentElement;
    }
  }

  function applyToExistingProjects() {
    document.querySelectorAll("img").forEach(applyProject);
  }

  applyToExistingProjects();

  new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node instanceof HTMLImageElement) applyProject(node);
        node.querySelectorAll("img").forEach(applyProject);
      });

      if (mutation.type === "attributes" && mutation.target instanceof Element) {
        mutation.target.querySelectorAll("img").forEach(applyProject);
        applyProject(mutation.target);
      }
    });
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src", "alt"]
  });

  if (!new URLSearchParams(location.search).has("edit")) return;

  function initEditor() {

    const style = document.createElement("style");
    style.textContent = `
    #graphics-editor {
      position: fixed; z-index: 99999; right: 18px; bottom: 18px;
      width: min(350px, calc(100vw - 36px)); padding: 18px;
      color: #fff; background: #111; border: 1px solid #ff6a1a;
      border-radius: 14px; box-shadow: 0 18px 60px #000b;
      font: 14px/1.4 system-ui, sans-serif;
    }
    #graphics-editor h3 { margin: 0 0 14px; font-size: 18px; }
    #graphics-editor label { display: block; margin-top: 12px; color: #ddd; }
    #graphics-editor input { box-sizing: border-box; width: 100%; margin-top: 5px;
      padding: 9px; color: #fff; background: #080808; border: 1px solid #444;
      border-radius: 7px; }
    #graphics-editor .actions { display: flex; gap: 8px; margin-top: 16px; }
    #graphics-editor button { flex: 1; padding: 9px; color: #fff;
      background: #ff6a1a; border: 0; border-radius: 7px; cursor: pointer; }
    #graphics-editor button.reset { background: #333; }
  `;
    document.head.append(style);

    const panel = document.createElement("section");
    panel.id = "graphics-editor";
    panel.innerHTML = "<h3>Graphics Projects Editor</h3>";

    projects.forEach((project) => {
      const label = document.createElement("label");
      label.textContent = project.title;

      const title = document.createElement("input");
      title.type = "text";
      title.value = project.title;

      const image = document.createElement("input");
      image.type = "file";
      image.accept = "image/*";

      label.append(title, image);
      panel.append(label);

      project.editorTitle = title;
      project.editorImage = image;
    });

    const actions = document.createElement("div");
    actions.className = "actions";
    const save = document.createElement("button");
    save.textContent = "Save";
    const reset = document.createElement("button");
    reset.className = "reset";
    reset.textContent = "Reset";
    actions.append(save, reset);
    panel.append(actions);
    document.body.append(panel);

    async function readFile(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    save.addEventListener("click", async () => {
      for (const project of projects) {
        project.title = project.editorTitle.value.trim() || project.title;
        if (project.editorImage.files[0]) {
          project.image = await readFile(project.editorImage.files[0]);
        }
      }

      localStorage.setItem(storageKey, JSON.stringify(projects));
      location.reload();
    });

    reset.addEventListener("click", () => {
      localStorage.removeItem(storageKey);
      location.reload();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEditor);
  } else {
    initEditor();
  }
})();
