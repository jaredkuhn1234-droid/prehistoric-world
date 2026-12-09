const motionButton = document.querySelector(".motion-toggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const hero = document.querySelector(".hero");
const progress = document.querySelector(".read-progress");
const chapters = Array.from(document.querySelectorAll("main > section[id]"));
const chapterNav = document.querySelector(".chapter-nav");
const chapterToggle = chapterNav.querySelector(".chapter-toggle");
const chapterList = chapterNav.querySelector(".chapter-links");
const chapterCurrent = chapterToggle.querySelector(".chapter-current");
const chapterLinks = Array.from(chapterList.querySelectorAll("a"));
const compactChapters = matchMedia("(max-width: 1000px)");
let queued = false;
let activeChapter;

function updateMotionPreference() {
  motionButton.hidden = reducedMotion.matches;
}
updateMotionPreference();
reducedMotion.addEventListener("change", updateMotionPreference);

motionButton.addEventListener("click", () => {
  const paused = document.documentElement.classList.toggle("motion-paused");
  motionButton.setAttribute("aria-pressed", String(paused));
  motionButton.textContent = paused ? "Resume motion" : "Pause motion";
});

function setChapterMenu(open) {
  chapterToggle.setAttribute("aria-expanded", String(open));
  chapterList.hidden = compactChapters.matches && !open;
}

function syncChapterLayout() {
  chapterNav.classList.toggle("compact-chapters", compactChapters.matches);
  chapterToggle.hidden = !compactChapters.matches;
  setChapterMenu(false);
}

syncChapterLayout();
compactChapters.addEventListener("change", syncChapterLayout);
chapterToggle.addEventListener("click", () => {
  const open = chapterList.hidden;
  if (open && chapterNav.getBoundingClientRect().top > 0) {
    chapterNav.scrollIntoView({ block: "start", behavior: "instant" });
  }
  setChapterMenu(open);
});
chapterNav.addEventListener("keydown", event => {
  if (event.key !== "Escape" || chapterToggle.getAttribute("aria-expanded") !== "true") return;
  event.preventDefault();
  setChapterMenu(false);
  chapterToggle.focus();
});
chapterNav.addEventListener("focusout", event => {
  if (event.relatedTarget && !chapterNav.contains(event.relatedTarget)) setChapterMenu(false);
});
document.addEventListener("click", event => {
  if (!chapterNav.contains(event.target)) setChapterMenu(false);
});

function connectChapterLink(link, chapter) {
  link.addEventListener("click", event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    chapter.classList.remove("pending");
    setChapterMenu(false);
    const heading = chapter.querySelector("h2");
    if (!heading) return;
    heading.tabIndex = -1;
    requestAnimationFrame(() => heading.focus({ preventScroll: true }));
  });
}

chapterLinks.forEach((link, index) => {
  const chapter = document.getElementById(link.hash.slice(1));
  connectChapterLink(link, chapter);
  if (index === 0) return;

  const next = document.createElement("a");
  const label = document.createElement("span");
  const title = document.createElement("strong");
  next.className = "chapter-next";
  next.href = link.hash;
  label.textContent = "Next chapter";
  title.textContent = link.dataset.nextLabel || link.textContent;
  next.append(label, title);
  document.getElementById(chapterLinks[index - 1].hash.slice(1)).append(next);
  connectChapterLink(next, chapter);
});

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("pending");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.02 });
  for (const chapter of chapters) {
    if (chapter.classList.contains("skeleton-guide")) continue;
    if (chapter.getBoundingClientRect().top <= innerHeight + 40) continue;
    chapter.classList.add("chapter-reveal", "pending");
    observer.observe(chapter);
  }
}

function updateReading() {
  queued = false;
  if (!reducedMotion.matches && scrollY < hero.offsetHeight) {
    hero.style.setProperty("--scene-shift", Math.min(scrollY * 0.08, 14) + "px");
  }
  const max = document.documentElement.scrollHeight - innerHeight;
  const fraction = max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0;
  progress.style.transform = "scaleX(" + fraction + ")";
  const active = chapters.findLast(chapter => chapter.getBoundingClientRect().top <= innerHeight * 0.35);
  if (activeChapter === active) return;
  activeChapter = active;
  for (const link of chapterLinks) {
    if (active && link.hash === "#" + active.id) {
      link.setAttribute("aria-current", "location");
      chapterCurrent.textContent = link.textContent;
    } else {
      link.removeAttribute("aria-current");
    }
  }
  if (!active) chapterCurrent.textContent = "";
}

function requestReading() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(updateReading);
}

addEventListener("scroll", requestReading, { passive: true });
addEventListener("resize", requestReading);
updateReading();
