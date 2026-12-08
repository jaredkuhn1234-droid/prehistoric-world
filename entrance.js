const intro = document.querySelector(".book-intro");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");

function showBook() {
  if (motionPreference.matches || location.hash || scrollY > 48 ||
      document.documentElement.hasAttribute("data-species-arrival")) return;
  try {
    if (sessionStorage.getItem("pw-book-opened-v2")) return;
    sessionStorage.setItem("pw-book-opened-v2", "true");
  } catch {
    // The entrance still works if session storage is disabled.
  }

  const skip = intro.querySelector(".book-skip");
  const cover = intro.querySelector(".book-cover");
  const leaf = intro.querySelector(".book-leaf");
  const fallback = setTimeout(finish, 3500);

  function finish() {
    clearTimeout(fallback);
    const restoreFocus = document.activeElement === skip;
    intro.hidden = true;
    removeEventListener("keydown", onKey);
    removeEventListener("scroll", onScroll);
    motionPreference.removeEventListener("change", finish);
    if (restoreFocus) document.querySelector(".hero .cta").focus({ preventScroll: true });
  }

  function onKey(event) {
    if (event.key === "Escape") finish();
  }

  function onScroll() {
    if (scrollY > 48) finish();
  }

  skip.addEventListener("click", finish, { once: true });
  cover.addEventListener("animationcancel", finish, { once: true });
  leaf.addEventListener("animationend", finish, { once: true });
  motionPreference.addEventListener("change", finish, { once: true });
  addEventListener("keydown", onKey);
  addEventListener("scroll", onScroll, { passive: true });
  intro.hidden = false;
}

showBook();
