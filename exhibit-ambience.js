const scene = document.body.dataset.exhibitEnvironment === "marine" ? "ocean" : "jungle";
const root = document.documentElement;
const controls = document.querySelectorAll(".ambience-toggle");
const preference = "pw-exhibit-ambience";
const level = .42;
let wanted = false;
let player;
let context;
let gain;
let departing = false;
let starting = false;
let failure = false;
let pauseTimer = 0;

try { wanted = sessionStorage.getItem(preference) === "on"; } catch { /* Optional preference. */ }

function audible() {
  return Boolean(player && !player.paused && (!context || context.state === "running"));
}

function updateControls() {
  const active = wanted && audible();
  const text = active ? "on" : starting ? "…" : wanted ? "resume" : "off";
  controls.forEach(button => {
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-busy", String(starting));
    button.querySelector("span").textContent = text;
    button.title = failure ? "Sound couldn’t start. Press to retry." : "";
  });
}

function fade() {
  if (!player) return;
  const quiet = !wanted || departing || document.hidden || root.hasAttribute("data-narration-audible");
  const volume = quiet ? 0 : level;
  if (gain) {
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(volume, now, .13);
  } else {
    player.volume = volume;
    player.muted = quiet;
  }
}

function preparePlayer() {
  player = document.createElement("audio");
  player.id = "exhibit-ambience";
  player.loop = true;
  player.preload = "none";
  player.hidden = true;
  player.src = new URL("assets/ambience/" + scene + ".mp3", document.baseURI).href;
  document.body.append(player);
  player.addEventListener("playing", updateControls);
  player.addEventListener("pause", updateControls);
  player.addEventListener("error", () => {
    failure = true;
    updateControls();
  });

  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (AudioContext) {
    try {
      const audioContext = new AudioContext();
      const volume = audioContext.createGain();
      volume.gain.value = 0;
      volume.connect(audioContext.destination);
      audioContext.createMediaElementSource(player).connect(volume);
      context = audioContext;
      gain = volume;
      context.addEventListener("statechange", updateControls);
    } catch {
      // Media still plays at its native volume if a Web Audio graph cannot be created.
    }
  }
}

async function start() {
  if (!wanted || document.hidden || departing || starting) return;
  clearTimeout(pauseTimer);
  if (!player) preparePlayer();
  if (player.error) player.load();
  failure = false;
  starting = true;
  fade();
  updateControls();

  // Request both kinds of playback inside the click handler for browsers that require activation.
  if (context && context.state !== "running") context.resume().catch(() => {});
  try {
    await player.play();
    if (!wanted || departing || document.hidden) player.pause();
  } catch (error) {
    failure = wanted && error.name !== "AbortError" && error.name !== "NotAllowedError";
  } finally {
    starting = false;
    fade();
    updateControls();
  }
}

controls.forEach(button => {
  button.hidden = false;
  button.setAttribute("aria-label", (scene === "ocean" ? "Ocean" : "Jungle") + " sound");
  button.addEventListener("click", () => {
    if (starting) return;
    wanted = !(wanted && audible());
    try { sessionStorage.setItem(preference, wanted ? "on" : "off"); } catch { /* Optional preference. */ }
    if (wanted) {
      start();
      return;
    }
    failure = false;
    fade();
    updateControls();
    pauseTimer = setTimeout(() => { if (!wanted) player?.pause(); }, 450);
  });
});

document.addEventListener("pw:narration-change", fade);
document.addEventListener("pw:exhibit-leaving", () => {
  departing = true;
  fade();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) player?.pause();
  else start();
});
addEventListener("pagehide", () => {
  departing = true;
  fade();
  player?.pause();
});
addEventListener("pageshow", event => {
  departing = false;
  if (event.persisted) start();
});
updateControls();
start();
