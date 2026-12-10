(() => {
  const key = "pw-species-turn";
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let leaving = false;
  let cancelDeparture;

  const transitions = {
    page: { cover: ["species-turn-cover", 490], reveal: ["species-turn-reveal", 590] },
    dive: { cover: ["species-wave-cover", 860], reveal: ["species-wave-dive", 910] },
    surface: { cover: ["species-wave-cover", 860], reveal: ["species-wave-surface", 940] },
  };

  function motionAllowed() {
    return !motion.matches && !root.classList.contains("motion-paused");
  }

  function clearTransition() {
    delete root.dataset.speciesTurn;
    delete root.dataset.speciesDirection;
    delete root.dataset.speciesWave;
  }

  function prepareTransition(direction, effect) {
    root.dataset.speciesDirection = direction;
    if (effect !== "page") root.dataset.speciesWave = effect;
  }

  function afterAnimation(name, fallback, complete) {
    const timer = setTimeout(finish, fallback);
    function cancel() {
      clearTimeout(timer);
      root.removeEventListener("animationend", onEnd);
    }
    function finish() {
      cancel();
      complete();
    }
    function onEnd(event) {
      if (event.target === root && event.animationName === name) finish();
    }
    root.addEventListener("animationend", onEnd);
    return cancel;
  }

  let arrival;
  try {
    arrival = JSON.parse(sessionStorage.getItem(key) || "null");
    sessionStorage.removeItem(key);
  } catch {
    // Normal link navigation still works when session storage is unavailable.
  }

  if (arrival?.path === location.pathname + location.search &&
      Date.now() - arrival.time < 20000 && motionAllowed()) {
    const effect = arrival.effect === "dive" || arrival.effect === "surface" ? arrival.effect : "page";
    root.dataset.speciesArrival = "";
    prepareTransition(arrival.direction, effect);
    root.dataset.speciesTurn = "hold";
    document.addEventListener("DOMContentLoaded", () => {
      const image = document.querySelector(".hero-scene img");
      const ready = image?.decode ? image.decode().catch(() => {}) : Promise.resolve();
      const timeout = new Promise(resolve => setTimeout(resolve, 550));
      Promise.race([ready, timeout]).then(() => {
        afterAnimation(...transitions[effect].reveal, clearTransition);
        root.dataset.speciesTurn = "reveal";
      });
    }, { once: true });
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || !motionAllowed()) return;

    const link = event.target instanceof Element && event.target.closest("a[data-species-link]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

    const destination = new URL(link.href);
    if (destination.origin !== location.origin || destination.pathname === location.pathname) return;
    if (leaving) {
      event.preventDefault();
      return;
    }

    const direction = link.dataset.speciesLink;
    const fromMarine = document.body.dataset.exhibitEnvironment === "marine";
    const toMarine = link.dataset.exhibitEnvironment === "marine";
    const effect = fromMarine === toMarine ? "page" : toMarine ? "dive" : "surface";
    try {
      sessionStorage.setItem(key, JSON.stringify({
        path: destination.pathname + destination.search,
        direction,
        effect,
        time: Date.now(),
      }));
    } catch {
      return;
    }

    event.preventDefault();
    leaving = true;
    document.dispatchEvent(new Event("pw:exhibit-leaving"));
    prepareTransition(direction, effect);
    cancelDeparture = afterAnimation(...transitions[effect].cover, () => location.assign(destination.href));
    root.dataset.speciesTurn = "cover";
  });

  addEventListener("pagehide", () => cancelDeparture?.());
  addEventListener("pageshow", event => {
    if (!event.persisted) return;
    leaving = false;
    clearTransition();
  });
})();
