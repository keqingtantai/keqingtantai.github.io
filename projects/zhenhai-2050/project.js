const toolbar = document.getElementById("plan-controls");
const planButtons = [...toolbar.querySelectorAll("button")];
const planPanels = new Map(planButtons.map(button => [button.dataset.plan, document.getElementById(button.dataset.plan)]));

function selectPlan(id) {
  if (!planPanels.has(id)) return;
  for (const button of planButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.plan === id));
  }
  for (const [key, panel] of planPanels) panel.hidden = key !== id;
  scheduleReadingUpdate();
}

toolbar.hidden = false;
toolbar.addEventListener("click", event => {
  const button = event.target.closest("button[data-plan]");
  if (button) selectPlan(button.dataset.plan);
});

const atlas = document.getElementById("atlas");

function revealFragment(hash) {
  const id = hash.slice(1);
  const target = document.getElementById(id);
  if (target && target !== atlas && atlas.contains(target)) atlas.open = true;
  if (planPanels.has(id)) selectPlan(id);
}

document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) revealFragment(link.hash);
});
window.addEventListener("hashchange", () => revealFragment(location.hash));

const lightbox = document.querySelector(".lightbox");
const zoomImage = lightbox.querySelector("img");
const zoomCaption = lightbox.querySelector("figcaption");

document.addEventListener("click", event => {
  const link = event.target.closest("a[data-zoom]");
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (typeof lightbox.showModal !== "function") return;
  event.preventDefault();
  const figureCaption = link.closest("figure")?.querySelector("figcaption");
  zoomImage.alt = link.querySelector("img")?.alt || "Expanded project figure";
  zoomImage.src = link.href;
  zoomCaption.textContent = link.dataset.caption || figureCaption?.textContent.trim() || "";
  lightbox.showModal();
});

lightbox.querySelector("button").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", event => {
  if (event.target !== lightbox) return;
  const { left, right, top, bottom } = lightbox.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) lightbox.close();
});
lightbox.addEventListener("close", () => zoomImage.removeAttribute("src"));

const chapterIndex = document.querySelector(".chapter-index");
const chapters = [...document.querySelectorAll("[data-chapter]")];
const chapterLinks = [...chapterIndex.querySelectorAll("a")];
const runningTitle = document.getElementById("current-chapter");
const progress = document.querySelector(".progress span");
let pendingFrame = 0;

function updateReadingPosition() {
  pendingFrame = 0;
  let current;
  for (const chapter of chapters) {
    if (chapter.getBoundingClientRect().top > window.innerHeight * 0.38) break;
    current = chapter;
  }
  runningTitle.textContent = current?.dataset.chapter || "Overview";
  chapterIndex.classList.toggle("is-visible", Boolean(current));
  for (const link of chapterLinks) {
    if (current && link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0) + ")";
}

function scheduleReadingUpdate() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(updateReadingPosition);
}

window.addEventListener("scroll", scheduleReadingUpdate, { passive: true });
window.addEventListener("resize", scheduleReadingUpdate);
window.addEventListener("load", scheduleReadingUpdate, { once: true });
atlas.addEventListener("toggle", scheduleReadingUpdate);
selectPlan("plan-overall");
revealFragment(location.hash);
