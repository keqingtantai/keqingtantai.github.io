const viewer = document.querySelector(".figure-viewer");
const viewerImage = viewer.querySelector("img");
const viewerCaption = viewer.querySelector("figcaption");
const viewerLink = viewer.querySelector(".viewer-original");
const imageFrame = viewer.querySelector(".viewer-image");
const scaleButton = viewer.querySelector("[data-scale]");
let activeFigure = null;

function showActualSize(enabled) {
  imageFrame.classList.toggle("actual", enabled);
  scaleButton.setAttribute("aria-pressed", String(enabled));
  scaleButton.textContent = enabled ? "Fit to window" : "Actual size";
  imageFrame.scrollTop = 0;
  imageFrame.scrollLeft = 0;
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-zoom]");
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (!link || event.defaultPrevented || modified || typeof viewer.showModal !== "function") return;

  event.preventDefault();
  activeFigure = link;
  const preview = link.querySelector("img");
  const caption = link.closest("figure").querySelector("figcaption");
  viewerImage.alt = preview.alt;
  viewerImage.src = link.href;
  viewerCaption.textContent = [...caption.querySelectorAll("strong, span, small")]
    .map(part => part.textContent.trim())
    .filter(Boolean)
    .join(" · ");
  viewerLink.href = link.href;
  showActualSize(false);
  viewer.showModal();
});

scaleButton.addEventListener("click", () => {
  showActualSize(scaleButton.getAttribute("aria-pressed") === "false");
});

viewer.addEventListener("click", (event) => {
  if (event.target !== viewer) return;
  const { left, right, top, bottom } = viewer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) viewer.close();
});

viewer.addEventListener("close", () => {
  viewerImage.removeAttribute("src");
  activeFigure?.focus({ preventScroll: true });
  activeFigure = null;
});

const chapters = [...document.querySelectorAll("[data-chapter]")];
const chapterLinks = [...document.querySelectorAll(".chapter-index a")];
const chapterTitle = document.querySelector("#current-chapter");
const progress = document.querySelector(".progress span");
let readingFrame = 0;

function updateReadingPosition() {
  readingFrame = 0;
  const chapter = chapters.findLast(section => section.getBoundingClientRect().top <= window.innerHeight * .38);
  const label = chapter?.dataset.chapter || "Overview";
  if (chapterTitle.textContent !== label) chapterTitle.textContent = label;
  for (const link of chapterLinks) {
    if (chapter && link.hash === '#' + chapter.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }

  const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = scrollRange > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollRange)) : 0;
  progress.style.transform = 'scaleX(' + fraction + ')';
}

function scheduleReadingUpdate() {
  if (!readingFrame) readingFrame = requestAnimationFrame(updateReadingPosition);
}

window.addEventListener("scroll", scheduleReadingUpdate, { passive: true });
window.addEventListener("resize", scheduleReadingUpdate);
document.addEventListener("toggle", scheduleReadingUpdate, true);
scheduleReadingUpdate();
