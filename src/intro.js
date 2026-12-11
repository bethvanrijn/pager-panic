// Keep the video element attached to the cabinet for the life of the page.
// The title button makes the first play() call inside its own tap handler.
const screen = document.querySelector("#film-screen");
const video = document.querySelector("#intro-film");
const feedback = screen.querySelector(".film-feedback");
const status = document.querySelector("#film-status");
const retry = document.querySelector("#film-retry");
const compact = "/media/intro-inline.mp4";
const master = "/media/intro.mp4";

let session;
let objectURL;
let watchdog;

function message(text = "", action = "", callback = null) {
  status.textContent = text;
  retry.textContent = action;
  retry.hidden = !action;
  retry.onclick = callback;
  feedback.hidden = !text && !action;
}

function play() {
  const current = session;
  const source = video.src;
  if (!current || document.hidden || document.querySelector("dialog[open]"))
    return;
  message();
  clearTimeout(watchdog);
  const startTime = video.currentTime;
  watchdog = setTimeout(() => {
    if (current !== session || video.currentTime > startTime + 0.05) return;
    if (objectURL) message("", "Play film", play);
    else message("Still loading the film.", "Try another way", bufferMaster);
  }, 7000);
  video.play().catch((error) => {
    if (
      current !== session ||
      source !== video.src ||
      error.name === "AbortError"
    )
      return;
    clearTimeout(watchdog);
    if (error.name === "NotAllowedError") {
      message("", "Play film", play);
    } else {
      recover();
    }
  });
}

// Some mobile players can open the downloadable film even when their inline
// media request fails. Fetch that same file normally and play it in this screen.
async function bufferMaster() {
  const current = session;
  if (!current || current.buffering) return;
  current.buffering = true;
  clearTimeout(watchdog);
  message("Loading the film…");
  try {
    const response = await fetch(master, { signal: current.controller.signal });
    if (!response.ok) throw new Error("Film unavailable");
    const blob = await response.blob();
    if (current !== session) return;
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = URL.createObjectURL(blob);
    video.src = objectURL;
    video.load();
    if (document.hidden || document.querySelector("dialog[open]")) {
      message("", "Play film", play);
    } else {
      play();
    }
  } catch {
    if (current === session)
      message("The film couldn’t load.", "Retry film", bufferMaster);
  } finally {
    current.buffering = false;
  }
}

function recover() {
  if (!session) return;
  clearTimeout(watchdog);
  if (objectURL) {
    message("Playback stopped.", "Retry film", bufferMaster);
  } else {
    bufferMaster();
  }
}

video.addEventListener("error", () => {
  if (video.error) recover();
});
video.addEventListener("playing", () => message());
video.addEventListener("timeupdate", () => {
  if (!video.paused && video.currentTime > 0) clearTimeout(watchdog);
});

export const intro = {
  video,
  visible: () => !screen.hidden,

  open(muted) {
    session = { controller: new AbortController(), buffering: false };
    screen.hidden = false;
    video.muted = muted;
    video.src = compact;
    video.load();
    play();
  },

  close() {
    screen.hidden = true;
    session?.controller.abort();
    session = null;
    clearTimeout(watchdog);
    video.pause();
    video.removeAttribute("src");
    video.load();
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
    message();
  },
};
