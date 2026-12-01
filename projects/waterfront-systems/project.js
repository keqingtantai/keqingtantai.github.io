const lightbox = document.querySelector(".lightbox");
const zoomImage = lightbox.querySelector("img");
const zoomCaption = lightbox.querySelector("figcaption");
const fullImageLink = lightbox.querySelector(".full-image");

document.addEventListener("click", event => {
  const link = event.target.closest("a[data-zoom]");
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (typeof lightbox.showModal !== "function") return;

  event.preventDefault();
  zoomImage.alt = link.querySelector("img").alt;
  zoomImage.src = link.href;
  fullImageLink.href = link.href;
  zoomCaption.textContent = link.closest("figure").querySelector("figcaption").innerText;
  lightbox.showModal();
});

lightbox.addEventListener("click", event => {
  if (event.target !== lightbox) return;
  const { left, right, top, bottom } = lightbox.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) lightbox.close();
});
lightbox.addEventListener("close", () => zoomImage.removeAttribute("src"));

const gapMap = document.getElementById("hangzhou-gaps");
function revealGapMap() {
  if (location.hash === "#hangzhou-gaps") gapMap.open = true;
}
window.addEventListener("hashchange", revealGapMap);
revealGapMap();

const chapters = [...document.querySelectorAll("[data-chapter]")];
const chapterLinks = [...document.querySelectorAll(".chapter-index a")];
const runningTitle = document.getElementById("current-chapter");
const progress = document.querySelector(".progress span");
let pendingFrame = 0;

function updateReadingPosition() {
  pendingFrame = 0;
  let current;
  for (const chapter of chapters) {
    if (chapter.getBoundingClientRect().top > window.innerHeight * .38) break;
    current = chapter;
  }
  runningTitle.textContent = current?.dataset.chapter || "Overview";
  for (const link of chapterLinks) {
    if (current && link.hash === `#${current.id}`) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }

  const range = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
  progress.style.transform = `scaleX(${fraction})`;
}

function scheduleReadingUpdate() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(updateReadingPosition);
}

window.addEventListener("scroll", scheduleReadingUpdate, { passive: true });
window.addEventListener("resize", scheduleReadingUpdate);
document.addEventListener("load", scheduleReadingUpdate, true);
scheduleReadingUpdate();
