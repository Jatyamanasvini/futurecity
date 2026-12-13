/* THE LIVING CITY — presentation controller */
(function () {
  "use strict";

  const stage = document.getElementById("stage");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  const progress = document.getElementById("progress");
  const currentNum = document.getElementById("currentNum");
  const totalNum = document.getElementById("totalNum");
  const overview = document.getElementById("overview");
  const overviewGrid = document.getElementById("overviewGrid");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const closeOverview = document.getElementById("closeOverview");
  const counterBtn = document.getElementById("counterBtn");
  const visionCard = document.getElementById("visionCard");

  let index = 0;
  let isOverviewOpen = false;
  let wheelLock = 0;
  let touchStartX = 0;
  let hideTimer = null;

  const pad = (n) => String(n).padStart(2, "0");
  const isMobile = () => window.matchMedia("(max-width: 980px)").matches;
  const STATIC = new URLSearchParams(location.search).has("static");
  const params = new URLSearchParams(location.search);
  if (STATIC) document.body.classList.add("is-static");

  /* ---------- scale 1600×900 stage ---------- */
  function resize() {
    if (isMobile()) {
      stage.style.transform = "";
      return;
    }
    const s = Math.min((window.innerWidth - 20) / 1600, (window.innerHeight - 20) / 900);
    stage.style.transform = "scale(" + s + ")";
  }
  window.addEventListener("resize", resize);
  resize();

  /* ---------- build index ---------- */
  totalNum.textContent = pad(total);
  slides.forEach((slide, i) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "overview-item";
    item.innerHTML =
      '<span class="n">' + pad(i + 1) + "</span>" +
      '<span class="t">' + slide.dataset.title + "</span>" +
      '<span class="c">' + slide.dataset.theme + "</span>";
    item.addEventListener("click", () => {
      goTo(i);
      toggleOverview(false);
    });
    overviewGrid.appendChild(item);
  });
  const overviewItems = Array.from(overviewGrid.children);
  const chapters = ["Opening", "The vision", "The goal", "The system", "Benchmark", "Case study", "The summit", "The why", "Technology", "Outcomes", "Reality check", "The distinction", "2050", "Conclusion", "References"];
  overviewItems.forEach((el, i) => {
    const c = el.querySelector(".c");
    if (c) c.textContent = chapters[i] || "";
  });

  /* ---------- slide activation ---------- */
  function syncChrome() {
    currentNum.textContent = pad(index + 1);
    progress.style.width = ((index + 1) / total) * 100 + "%";
    document.body.classList.toggle("on-light", slides[index].dataset.theme === "light");
    overviewItems.forEach((el, i) => el.classList.toggle("is-on", i === index));
  }

  function goTo(next, skipHash) {
    next = Math.max(0, Math.min(total - 1, next));
    if (next === index) return;

    slides[index].classList.remove("is-active");
    slides[index].setAttribute("aria-hidden", "true");
    index = next;
    slides[index].classList.add("is-active");
    slides[index].removeAttribute("aria-hidden");

    syncChrome();
    if (!skipHash) {
      try { history.replaceState(null, "", "#" + (index + 1)); } catch (e) {}
    }
    if (isMobile()) window.scrollTo({ top: 0, behavior: "auto" });
    animateCounters(slides[index]);
    resetVision();
  }

  const next = () => goTo(index + 1);
  const prev = () => goTo(index - 1);

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", (e) => {
    const key = e.key;
    if (key === "g" || key === "G") { toggleOverview(!isOverviewOpen); return; }
    if (key === "Escape") { if (isOverviewOpen) toggleOverview(false); return; }
    if (isOverviewOpen) return;

    if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(key)) {
      e.preventDefault(); next();
    } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(key)) {
      e.preventDefault(); prev();
    } else if (key === "Home") {
      e.preventDefault(); goTo(0);
    } else if (key === "End") {
      e.preventDefault(); goTo(total - 1);
    } else if (key === "f" || key === "F") {
      toggleFullscreen();
    }
  });

  /* ---------- overview ---------- */
  function toggleOverview(open) {
    isOverviewOpen = open;
    overview.classList.toggle("is-open", open);
    overview.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) closeOverview.focus({ preventScroll: true });
  }
  closeOverview.addEventListener("click", () => toggleOverview(false));
  counterBtn.addEventListener("click", () => toggleOverview(true));
  overview.addEventListener("click", (e) => { if (e.target === overview) toggleOverview(false); });

  /* ---------- fullscreen ---------- */
  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  /* ---------- wheel ---------- */
  window.addEventListener("wheel", (e) => {
    if (isMobile() || isOverviewOpen) return;
    const now = Date.now();
    if (now < wheelLock || Math.abs(e.deltaY) < 34) return;
    wheelLock = now + 900;
    if (e.deltaY > 0) next(); else prev();
  }, { passive: true });

  /* ---------- touch ---------- */
  stage.addEventListener("touchstart", (e) => {
    if (isMobile()) return;
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (isMobile()) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 60) (dx < 0 ? next : prev)();
  }, { passive: true });

  /* ---------- counters ---------- */
  function animateCounters(slide) {
    const nums = Array.from(slide.querySelectorAll("[data-count]"));
    if (!nums.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    nums.forEach((el) => {
      const end = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      if (reduced || STATIC) { el.textContent = end.toFixed(decimals); return; }
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 1200);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (end * eased).toFixed(decimals);
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = end.toFixed(decimals);
      };
      el.textContent = (0).toFixed(decimals);
      requestAnimationFrame(tick);
    });
  }

  /* ---------- 2050 hotspots ---------- */
  const visionData = [
    ["07:10 · A 10-minute walk", "Shade, a safe crossing, and a bus that arrives."],
    ["13:30 · Cool public space", "Trees, water and covered walkways make hot afternoons usable."],
    ["18:00 · Clean last mile", "Electric shuttles connect the station to the doorstep."]
  ];

  function setHotspot(i) {
    document.querySelectorAll(".hotspot").forEach((h, n) => {
      h.classList.toggle("is-on", n === i);
      h.setAttribute("aria-pressed", n === i ? "true" : "false");
    });
    if (!visionCard) return;
    visionCard.querySelector(".label").textContent = visionData[i][0];
    visionCard.querySelector("p").textContent = visionData[i][1];
  }

  function resetVision() { setHotspot(0); }

  document.querySelectorAll(".hotspot").forEach((h) => {
    h.setAttribute("role", "button");
    h.setAttribute("tabindex", "0");
    h.setAttribute("aria-pressed", "false");
    const set = () => setHotspot(parseInt(h.dataset.spot, 10));
    h.addEventListener("click", set);
    h.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(); }
    });
  });

  /* ---------- chrome auto-hide ---------- */
  function showChrome() {
    document.body.classList.add("ui-visible");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!isOverviewOpen) document.body.classList.remove("ui-visible");
    }, 2600);
  }
  ["mousemove", "mousedown", "touchstart", "keydown"].forEach((evt) => {
    window.addEventListener(evt, showChrome, { passive: true });
  });
  showChrome();

  /* ---------- deep link ---------- */
  function applyDirect(n) {
    slides[0].classList.remove("is-active");
    slides[0].setAttribute("aria-hidden", "true");
    index = n - 1;
    slides[index].classList.add("is-active");
    slides[index].removeAttribute("aria-hidden");
    syncChrome();
    animateCounters(slides[index]);
    resetVision();
  }

  const initial = parseInt((location.hash || "").replace("#", ""), 10);
  const slideParam = parseInt(params.get("slide") || "", 10);
  if (slideParam >= 1 && slideParam <= total) applyDirect(slideParam);
  else if (initial >= 1 && initial <= total) applyDirect(initial);

  window.addEventListener("hashchange", () => {
    const n = parseInt((location.hash || "").replace("#", ""), 10);
    if (n >= 1 && n <= total && n - 1 !== index) goTo(n - 1, true);
  });

  syncChrome();
  resetVision();
})();
