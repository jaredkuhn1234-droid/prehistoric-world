const root = document.documentElement;
const controls = document.querySelectorAll(".ambience-toggle");
const preference = "pw-exhibit-ambience";
const level = .42;
const tracks = new Map();
let scene = currentScene();
let wanted = false;
let context;
let departing = false;

try { wanted = sessionStorage.getItem(preference) === "on"; } catch { /* Optional preference. */ }

function currentScene() {
  return document.body.dataset.exhibitEnvironment === "marine" ? "ocean" : "jungle";
}

function audible(track) {
  return Boolean(track && !track.player.paused && (!track.gain || context.state === "running"));
}

function updateControls() {
  const track = tracks.get(scene);
  const active = wanted && audible(track);
  const text = active ? "on" : track?.starting ? "…" : wanted ? "resume" : "off";
  controls.forEach(button => {
    button.setAttribute("aria-label", (scene === "ocean" ? "Ocean" : "Jungle") + " sound");
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-busy", String(Boolean(track?.starting)));
    button.querySelector("span").textContent = text;
    button.title = track?.failed ? "Sound couldn’t start. Press to retry." : "";
  });
}

function fade(track) {
  const quiet = !wanted || departing || document.hidden ||
    track.scene !== scene || root.hasAttribute("data-narration-audible");
  const volume = quiet ? 0 : level;
  if (track.gain) {
    const now = context.currentTime;
    track.gain.gain.cancelScheduledValues(now);
    track.gain.gain.setTargetAtTime(volume, now, .13);
  } else {
    track.player.volume = volume;
    track.player.muted = quiet;
  }
}

function prepareTrack() {
  const player = document.createElement("audio");
  const track = { scene, player, starting: false, failed: false, pauseTimer: 0 };
  tracks.set(scene, track);
  player.id = "exhibit-ambience";
  player.loop = true;
  player.preload = "none";
  player.hidden = true;
  player.src = new URL("assets/ambience/" + scene + ".mp3", document.baseURI).href;
  document.body.append(player);
  player.addEventListener("playing", updateControls);
  player.addEventListener("pause", updateControls);
  player.addEventListener("error", () => {
    track.failed = true;
    updateControls();
  });

  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (AudioContext) {
    try {
      if (!context) {
        context = new AudioContext();
        context.addEventListener("statechange", updateControls);
      }
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
      context.createMediaElementSource(player).connect(gain);
      track.gain = gain;
    } catch {
      // Use the media element directly if Web Audio is unavailable.
    }
  }
  return track;
}

async function start() {
  if (!wanted || document.hidden || departing) return;
  const track = tracks.get(scene) || prepareTrack();
  clearTimeout(track.pauseTimer);
  if (track.starting) return;
  const { player } = track;
  if (player.error) player.load();
  track.failed = false;
  track.starting = true;
  fade(track);
  updateControls();

  // Request both kinds of playback inside the click handler for browsers that require activation.
  if (track.gain && context.state !== "running") context.resume().catch(() => {});
  try {
    await player.play();
    if (!wanted || departing || document.hidden || scene !== track.scene) player.pause();
  } catch (error) {
    track.failed = wanted && error.name !== "AbortError" && error.name !== "NotAllowedError";
  } finally {
    track.starting = false;
    fade(track);
    updateControls();
  }
}

function fadeAndPause(track) {
  fade(track);
  clearTimeout(track.pauseTimer);
  track.pauseTimer = setTimeout(() => { if (!wanted || track.scene !== scene) track.player.pause(); }, 450);
}

controls.forEach(button => {
  button.hidden = false;
  button.addEventListener("click", () => {
    const track = tracks.get(scene);
    if (track?.starting) return;
    wanted = !(wanted && audible(track));
    try { sessionStorage.setItem(preference, wanted ? "on" : "off"); } catch { /* Optional preference. */ }
    if (wanted) {
      start();
    } else {
      track.failed = false;
      tracks.forEach(fadeAndPause);
      updateControls();
    }
  });
});

document.addEventListener("pw:exhibit-environment-change", () => {
  const next = currentScene();
  if (scene === next) return;
  const previous = tracks.get(scene);
  scene = next;
  if (previous) {
    previous.player.removeAttribute("id");
    fadeAndPause(previous);
  }
  const track = tracks.get(scene);
  if (track) track.player.id = "exhibit-ambience";
  updateControls();
  start();
});
document.addEventListener("pw:narration-change", () => tracks.forEach(fade));
document.addEventListener("pw:exhibit-leaving", () => {
  departing = true;
  tracks.forEach(fade);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) tracks.forEach(track => track.player.pause());
  else start();
});
addEventListener("pagehide", () => {
  departing = true;
  tracks.forEach(track => {
    fade(track);
    track.player.pause();
  });
});
addEventListener("pageshow", event => {
  departing = false;
  if (event.persisted) start();
});
updateControls();
start();
