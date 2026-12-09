const preference = "prehistoric-tour-muted";

function preferredMute() {
  try {
    return sessionStorage.getItem(preference) === "true";
  } catch {
    return false;
  }
}

export function createTourPlayback(audio, track, cues, { onCue, onState, onError }) {
  let playing = false;
  let muted = preferredMute();
  let cue = -1;
  let timer = 0;
  let silentClock;
  let request = 0;

  function clearClock() {
    clearTimeout(timer);
    silentClock = undefined;
  }

  function position() {
    return silentClock
      ? silentClock.offset + (performance.now() - silentClock.started) / 1000
      : audio.currentTime;
  }

  function report(finished = false) {
    onState({ playing, muted, finished });
  }

  function stop(finished = false) {
    if (!playing) return;
    playing = false;
    request++;
    clearClock();
    audio.pause();
    onError("");
    report(finished);
  }

  function sync(time) {
    if (!playing) return;
    if (time >= track.duration) {
      stop(true);
      return;
    }
    const index = Math.max(0, cues.findLastIndex(offset => offset <= time));
    if (index !== cue) {
      cue = index;
      onCue(index);
    }
  }

  function tick() {
    const time = position();
    sync(time);
    if (!playing || !silentClock) return;
    const next = cues[cue + 1] ?? track.duration;
    timer = setTimeout(tick, Math.max(20, (next - time) * 1000));
  }

  function silentFrom(offset) {
    clearClock();
    silentClock = { offset, started: performance.now() };
    tick();
  }

  function useSilentTour(error) {
    if (!playing) return;
    const offset = position();
    audio.pause();
    muted = true;
    audio.muted = true;
    if (!silentClock) silentFrom(offset);
    onError(error?.name === "NotAllowedError" ? "" : "Audio is unavailable. The tour is continuing silently.");
    report();
  }

  function playAudio(offset) {
    const attempt = ++request;
    if (!audio.hasAttribute("src")) audio.src = "assets/narration/" + track.file;
    else if (audio.error) audio.load();
    audio.currentTime = offset;
    audio.muted = muted;
    function finishSeek() {
      if (attempt !== request || !playing) return;
      if (audio.seeking) {
        audio.addEventListener("seeked", finishSeek, { once: true });
        return;
      }
      if (offset > 0 && Math.abs(audio.currentTime - offset) > 1) {
        useSilentTour();
        return;
      }
      audio.muted = muted;
      clearClock();
    }
    audio.play().then(finishSeek).catch(error => {
      if (attempt === request) useSilentTour(error);
    });
  }

  function start(index) {
    const offset = cues[index];
    request++;
    playing = true;
    cue = -1;
    report();
    onError("");
    silentFrom(offset);
    if (muted) audio.pause();
    else playAudio(offset);
  }

  function toggleMute() {
    muted = !muted;
    audio.muted = muted;
    try {
      sessionStorage.setItem(preference, String(muted));
    } catch {
      // The current tour can still remember the setting.
    }
    if (!muted && playing && silentClock) {
      onError("");
      playAudio(position());
    }
    report();
  }

  audio.addEventListener("timeupdate", () => {
    if (!silentClock && !audio.seeking) sync(audio.currentTime);
  });
  audio.addEventListener("ended", () => stop(true));
  audio.addEventListener("error", () => useSilentTour(audio.error));
  report();

  return { get playing() { return playing; }, start, stop, toggleMute };
}
