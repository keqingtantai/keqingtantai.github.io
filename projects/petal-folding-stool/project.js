(() => {
  const sections = [...document.querySelectorAll("[data-title]")];
  const links = [...document.querySelectorAll(".section-index a")];
  const title = document.getElementById("chapter-name");
  const head = document.querySelector(".running-head");
  const index = document.querySelector(".section-index");
  const darkPlates = [...document.querySelectorAll(".screen-plate--dark .zoom")];

  function updateNavigation() {
    const scrolled = document.documentElement.scrollTop;
    const extent = document.documentElement.scrollHeight - innerHeight;
    head.style.setProperty("--scroll", extent > 0 ? scrolled / extent : 0);
    const current = sections.findLast(section => section.getBoundingClientRect().top < innerHeight * 0.42);
    title.textContent = current?.dataset.title ?? "";
    index.classList.toggle("over-dark", darkPlates.some(plate => {
      const { top, bottom } = plate.getBoundingClientRect();
      return top < innerHeight / 2 && bottom > innerHeight / 2;
    }));
    links.forEach(link => {
      if (link.hash === "#" + current?.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  let updateQueued = false;
  function scheduleNavigation() {
    if (updateQueued) return;
    updateQueued = true;
    requestAnimationFrame(() => {
      updateQueued = false;
      updateNavigation();
    });
  }
  addEventListener("scroll", scheduleNavigation, { passive: true });
  addEventListener("resize", scheduleNavigation);
  addEventListener("load", scheduleNavigation);
  updateNavigation();

  const lightbox = document.querySelector(".lightbox");
  const expandedImage = lightbox.querySelector("img");
  const expandedCaption = lightbox.querySelector("figcaption");
  document.querySelectorAll(".zoom").forEach(button => {
    const img = button.querySelector("img");
    button.setAttribute("aria-label", "Enlarge image: " + img.alt);
    button.addEventListener("click", () => {
      expandedImage.src = img.currentSrc || img.src;
      expandedImage.alt = img.alt;
      expandedCaption.textContent = button.parentElement.querySelector("figcaption")?.textContent ?? "";
      lightbox.showModal();
    });
  });
  lightbox.querySelector(".close").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", event => {
    if (event.target === lightbox) lightbox.close();
  });

  const video = document.getElementById("fold-video");
  const poses = [...document.querySelectorAll(".pose-buttons button")];
  let bufferedVideo;
  let poseRequest = 0;
  function markPose(active) {
    poses.forEach(pose => {
      const current = pose === active;
      pose.classList.toggle("selected", current);
      pose.setAttribute("aria-pressed", String(current));
    });
  }
  poses.forEach(pose => pose.addEventListener("click", async () => {
    const request = ++poseRequest;
    const target = Number(pose.dataset.time);
    video.pause();
    // Buffer the short clip before direct pose jumps. Local static servers may ignore Range requests.
    if (target > 0 && location.protocol !== "file:") {
      bufferedVideo ??= fetch(video.src).then(response => {
        if (!response.ok) throw new Error("Video could not be loaded");
        return response.blob();
      }).then(blob => {
        video.src = URL.createObjectURL(blob);
        return new Promise((resolve, reject) => {
          video.addEventListener("loadedmetadata", resolve, { once: true });
          video.addEventListener("error", reject, { once: true });
        });
      });
      try { await bufferedVideo; }
      catch {
        bufferedVideo = undefined;
        return;
      }
    }
    if (request !== poseRequest) return;
    video.currentTime = target;
    markPose(pose);
  }));
  video.addEventListener("play", () => markPose(null));
  video.addEventListener("seeked", () => {
    if (!video.paused) return;
    markPose(poses.find(pose => Math.abs(Number(pose.dataset.time) - video.currentTime) < 0.1));
  });
})();

(() => {
  if (typeof petalForceData === "undefined") return;
  const position = document.getElementById("leg-case");
  const load = document.getElementById("load");
  const loadValue = document.getElementById("load-value");
  const quantity = document.getElementById("quantity");
  const bucklingChart = document.getElementById("buckling-chart");
  const bendingChart = document.getElementById("bending-chart");
  const bucklingReading = document.getElementById("buckling-reading");
  const deflectionReading = document.getElementById("deflection-reading");
  const stressReading = document.getElementById("stress-reading");
  const diameters = [8, 10, 12, 16];
  const colours = ["#696e70", "#81502c", "#817f6d", "#a2a39f"];
  const dashes = ["8 5", "", "3 4", "1.5 4"];
  const svg = (width, height, markup) =>
    `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${markup}</svg>`;

  function drawBuckling(series) {
    const left = 52;
    const units = 37.5;
    const grid = [0, 2, 4, 6, 8, 10, 12].map(tick => {
      const x = left + units * tick;
      return `<path d="M${x} 29V234" stroke="#e4e0da"/><text x="${x}" y="253" text-anchor="middle">${tick}</text>`;
    }).join("");
    const bars = diameters.map((dia, index) => {
      const y = 49 + index * 49;
      const force = series[dia].buckling / 1000;
      const width = force * units;
      const selected = dia === 10;
      return `<text x="0" y="${y + 5}" class="${selected ? "selected-datum" : ""}">Ø${dia}</text>
        <rect x="${left}" y="${y - 10}" width="${width}" height="20" fill="${selected ? colours[1] : "#cdc9c0"}"/>
        <text class="${selected ? "selected-datum" : "chart-value"}" x="${left + width + 7}" y="${y + 5}">${force.toFixed(2)}</text>`;
    }).join("");
    bucklingChart.innerHTML = svg(555, 263, grid + bars);
    bucklingChart.setAttribute("aria-label", "Ideal critical axial force in kilonewtons. " + diameters.map(diameter =>
      `${diameter} millimetres: ${(series[diameter].buckling / 1000).toFixed(2)}`).join(". "));
  }

  function drawBending(series, pointLoad, measure) {
    const top = 30, bottom = 224, left = 46, right = 513;
    const max = measure === "deflection" ? 15 : 250;
    const interval = measure === "deflection" ? 5 : 50;
    const atX = value => left + value / 100 * (right - left);
    const atY = value => bottom - value / max * (bottom - top);
    const labels = [];
    for (let value = 0; value <= max; value += interval) {
      const y = atY(value);
      labels.push(`<path d="M${left} ${y}H${right}" stroke="#e4e0da"/><text x="${left - 8}" y="${y + 5}" text-anchor="end">${value}</text>`);
    }
    for (let value = 0; value <= 100; value += 20) {
      labels.push(`<text x="${atX(value)}" y="247" text-anchor="middle">${value}</text>`);
    }
    const curves = diameters.map((dia, i) => {
      const coords = series[dia][measure].map(([force, result]) => `${atX(force).toFixed(2)},${atY(result).toFixed(2)}`).join(" ");
      return `<polyline points="${coords}" fill="none" stroke="${colours[i]}" stroke-width="${dia === 10 ? 3 : 2}" stroke-dasharray="${dashes[i]}"/>`;
    }).join("");
    const legend = diameters.map((dia, i) => {
      const x = 48 + i * 86;
      return `<path d="M${x},13h18" stroke="${colours[i]}" stroke-width="2.5" stroke-dasharray="${dashes[i]}"/>
        <text x="${x + 24}" y="18" class="${dia === 10 ? "selected-datum" : ""}">Ø${dia}</text>`;
    }).join("");
    const x = atX(pointLoad);
    const reading = series[10][measure].find(([force]) => force === pointLoad)[1];
    const marker = `<path d="M${x} ${top} V${bottom}" stroke="#a9a196" stroke-dasharray="4 4"/>
      <circle cx="${x}" cy="${atY(reading)}" r="5" fill="${colours[1]}" stroke="white" stroke-width="1.5"/>
      <text x="513" y="18" text-anchor="end">${measure === "deflection" ? "mm" : "MPa"}</text>
      <text x="549" y="247" text-anchor="end">N</text>`;
    bendingChart.innerHTML = svg(555, 263, labels.join("") + curves + legend + marker);
    bendingChart.setAttribute("aria-label",
      `Midspan ${measure} versus point load. At ${pointLoad} newtons, the 10 millimetre rod gives ${reading.toFixed(2)} ${measure === "deflection" ? "millimetres" : "megapascals"}.`);
  }

  function refresh() {
    const series = petalForceData[position.value];
    const pointLoad = Number(load.value);
    loadValue.value = pointLoad + " N";
    const selected = series[10];
    const atLoad = key => selected[key].find(([force]) => force === pointLoad)[1].toFixed(2);
    bucklingReading.textContent = (selected.buckling / 1000).toFixed(2) + " kN";
    deflectionReading.textContent = atLoad("deflection") + " mm";
    stressReading.textContent = atLoad("stress") + " MPa";
    drawBuckling(series);
    drawBending(series, pointLoad, quantity.value);
  }

  [position, load, quantity].forEach(control => control.addEventListener("input", refresh));
  refresh();
})();

