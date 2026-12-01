const atlasGroups = [
  {
    key: "context", label: "Regional context",
    maps: [
      ["location", "Lupu in the coastal region", "Mid-review, p. 4 · Location map"],
      ["regional-plan", "Yinzhou district planning", "Mid-review, p. 5 · District planning map"],
      ["land-town", "Land use · Xianxiang", "Mid-review, p. 6 · Geospatial Data Cloud"],
      ["land-village", "Land use · Lupu", "Mid-review, p. 6 · Geospatial Data Cloud"]
    ]
  },
  {
    key: "terrain", label: "Terrain & water",
    maps: [
      ["terrain-nw", "Elevation", "Mid-review, p. 7 · DEM, Geospatial Data Cloud"],
      ["terrain-ne", "Relief amplitude", "Mid-review, p. 7 · DEM, Geospatial Data Cloud"],
      ["terrain-sw", "Slope", "Mid-review, p. 7 · DEM, Geospatial Data Cloud"],
      ["terrain-se", "Aspect", "Mid-review, p. 7 · DEM, Geospatial Data Cloud"],
      ["water", "Water resources · Lupu", "Mid-review, p. 8 · Satellite interpretation; Geospatial Data Cloud"]
    ]
  },
  {
    key: "climate", label: "Seasonal climate",
    maps: [
      ["climate-spring-rain", "Spring · Precipitation"],
      ["climate-spring-temp", "Spring · Temperature"],
      ["climate-summer-rain", "Summer · Precipitation"],
      ["climate-summer-temp", "Summer · Temperature"],
      ["climate-autumn-rain", "Autumn · Precipitation"],
      ["climate-autumn-temp", "Autumn · Temperature"],
      ["climate-winter-rain", "Winter · Precipitation"],
      ["climate-winter-temp", "Winter · Temperature"]
    ]
  },
  {
    key: "settlement", label: "Village core",
    maps: [
      ["core-function", "Functional layout"],
      ["core-style", "Building character"],
      ["core-age", "Building age"],
      ["core-activity", "Activity nodes"],
      ["core-movement", "Transport network"],
      ["core-landscape", "Landscape network"]
    ]
  },
  {
    key: "industry", label: "Industry",
    maps: [
      ["industry-map", "Industry distribution", "Mid-review, p. 15 · Team map"],
      ["industry-structure", "Primary, secondary and tertiary activity", "Mid-review, p. 15 · Team diagram"]
    ]
  }
];

const atlasSources = {
  climate: "Mid-review, p. 9 · Xianxiang · Geospatial Data Cloud and National Earth System Science Data Center",
  settlement: "Mid-review, p. 12 · Village-core mapping by Group 1"
};

const grid = document.getElementById("atlas-grid");
const filters = document.getElementById("atlas-controls");
const status = document.getElementById("atlas-status");

for (const group of atlasGroups) {
  for (const [id, title, source = atlasSources[group.key]] of group.maps) {
    const figure = document.createElement("figure");
    figure.className = "plate atlas-card";
    figure.id = id;
    figure.dataset.topic = group.key;

    const link = document.createElement("a");
    link.href = `assets/${id}.webp`;
    link.dataset.zoom = "";
    link.setAttribute("aria-label", `Enlarge ${title}`);

    const image = document.createElement("img");
    image.src = `assets/${id}-thumb.webp`;
    image.alt = title;
    image.loading = "lazy";
    link.append(image);

    const caption = document.createElement("figcaption");
    const heading = document.createElement("strong");
    heading.textContent = title;
    caption.append(heading, source);
    figure.append(link, caption);
    grid.append(figure);
  }
}

function selectTheme(theme) {
  let count = 0;
  for (const card of grid.children) {
    card.hidden = theme !== "all" && card.dataset.topic !== theme;
    if (!card.hidden) count++;
  }
  for (const button of filters.children) {
    button.setAttribute("aria-pressed", String(button.dataset.topic === theme));
  }
  status.textContent = `${count} figures`;
}

for (const { key, label } of [{ key: "all", label: "All figures" }, ...atlasGroups]) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.topic = key;
  button.setAttribute("aria-controls", "atlas-grid");
  button.addEventListener("click", () => selectTheme(key));
  filters.append(button);
}
filters.hidden = false;
selectTheme("all");

function revealLinkedMap(hash) {
  const figure = document.getElementById(hash.slice(1));
  if (figure?.parentElement === grid && figure.hidden) {
    selectTheme(figure.dataset.topic);
    figure.scrollIntoView();
  }
}

window.addEventListener("hashchange", () => revealLinkedMap(location.hash));
document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) revealLinkedMap(link.hash);
});
if (document.getElementById(location.hash.slice(1))?.parentElement === grid) {
  window.addEventListener("load", () => document.getElementById(location.hash.slice(1))?.scrollIntoView(), { once: true });
}

const lightbox = document.querySelector(".lightbox");
const zoomImage = lightbox.querySelector("img");
const zoomCaption = lightbox.querySelector("figcaption");

document.addEventListener("click", event => {
  const link = event.target.closest("a[data-zoom]");
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (typeof lightbox.showModal !== "function") return;
  event.preventDefault();
  const caption = link.closest("figure")?.querySelector("figcaption");
  zoomImage.src = link.href;
  zoomImage.alt = link.querySelector("img")?.alt || "Expanded project figure";
  zoomCaption.textContent = link.dataset.caption || (caption ? [...caption.childNodes].map(part => part.textContent.trim()).join(" ") : "");
  lightbox.showModal();
});

lightbox.querySelector("button").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", event => {
  if (event.target !== lightbox) return;
  const bounds = lightbox.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) lightbox.close();
});
lightbox.addEventListener("close", () => zoomImage.removeAttribute("src"));

const chapterIndex = document.querySelector(".chapter-index");
const chapters = [...document.querySelectorAll("[data-chapter]")];
const currentChapter = document.getElementById("current-chapter");
const progress = document.querySelector(".progress span");
let pendingFrame = 0;

function updateReadingPosition() {
  pendingFrame = 0;
  let current;
  for (const chapter of chapters) {
    if (chapter.getBoundingClientRect().top > window.innerHeight * 0.38) break;
    current = chapter;
  }
  currentChapter.textContent = current?.dataset.chapter || "Future Village";
  chapterIndex.classList.toggle("index-visible", Boolean(current));
  for (const link of chapterIndex.querySelectorAll("a")) {
    if (current && link.hash === `#${current.id}`) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
  progress.style.transform = `scaleX(${fraction})`;
}

function scheduleReadingUpdate() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(updateReadingPosition);
}

window.addEventListener("scroll", scheduleReadingUpdate, { passive: true });
window.addEventListener("resize", scheduleReadingUpdate);
scheduleReadingUpdate();
