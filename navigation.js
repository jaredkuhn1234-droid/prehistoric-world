const motionButton = document.querySelector(".motion-toggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const hero = document.querySelector(".hero");
const progress = document.querySelector(".read-progress");
const chapters = Array.from(document.querySelectorAll("main > section[id]"));
const chapterLinks = Array.from(document.querySelectorAll(".chapter-nav a"));
let queued = false;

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

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("pending");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.02 });
  for (const chapter of chapters) {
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
  for (const link of chapterLinks) {
    if (active && link.hash === "#" + active.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function requestReading() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(updateReading);
}

addEventListener("scroll", requestReading, { passive: true });
addEventListener("resize", requestReading);
updateReading();
