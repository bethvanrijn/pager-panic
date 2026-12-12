// The HD player uses the media clock. Phones and the fallback player draw
// one second per WebP sheet (four by three frames) on an independent clock.
const fps = 12;
const columns = 4;
const opening = {
  title: "Tomorrow is canceled.",
  media: "/media/frames/",
  captions: "/media/intro.vtt",
  poster: "/media/intro-poster.webp",
  download: "/media/intro.mp4",
  duration: 14,
};
export const interludes = [
  ["forwarding", "Forwarding address."],
  ["reservation", "Out of office."],
  ["restore", "Yesterday, again."],
  ["airtime", "Please hold for dawn."],
].map(([id, title]) => {
  const media = "/media/" + id + "/";
  return {
    title,
    media,
    captions: media + "captions.vtt",
    poster: media + "poster.webp",
    download: media + "film.mp4",
    duration: 7,
  };
});
const clock = (seconds) => "0:" + String(Math.floor(seconds)).padStart(2, "0");

function loadCaptions(url) {
  const seconds = (timestamp) =>
    timestamp.split(":").reduce((n, part) => 60 * n + Number(part), 0);
  return fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error("Captions unavailable");
      return r.text();
    })
    .then((text) =>
      text
        .trim()
        .split(/\r?\n\r?\n/)
        .slice(1)
        .map((block) => {
          const [timing, ...lines] = block.split(/\r?\n/);
          const [start, end] = timing.split(" --> ").map(seconds);
          return { start, end, text: lines.join("\n") };
        }),
    );
}

export function createIntro(audio, onEnd, onMute) {
  const screen = document.querySelector("#film-screen");
  const canvas = screen.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const poster = screen.querySelector("#film-poster");
  const feedback = screen.querySelector(".film-feedback");
  const status = screen.querySelector("#film-status");
  const retry = screen.querySelector("#film-retry");
  const toggle = screen.querySelector("#film-toggle");
  const sound = screen.querySelector("#film-sound");
  const slider = screen.querySelector("#film-position");
  const time = screen.querySelector("#film-time");
  const cc = screen.querySelector("#film-cc");
  const caption = screen.querySelector("#film-caption");
  let film = opening;
  let duration = opening.duration;
  let session = 0;
  let video = null;
  let stallTimer;

  const sheets = new Map();
  let position = 0,
    started = null,
    playing = false,
    raf = 0;
  let portrait = false;
  let displayed = -1,
    wanted = -1;
  let withSound = false,
    score = null,
    pendingScore = null,
    voice = null;
  let cues = null,
    captionsOn = false;

  function now(t = performance.now()) {
    if (video) return video.readyState ? video.currentTime : position;
    return Math.min(
      duration,
      position + (started === null ? 0 : (t - started) / 1000),
    );
  }
  function stopSound() {
    if (voice) {
      voice.stop();
      voice.disconnect();
      voice = null;
    }
  }
  function playSound() {
    if (
      !withSound ||
      !score ||
      voice ||
      started === null ||
      audio.ctx?.state !== "running"
    )
      return;
    const offset = now();
    if (offset >= score.duration) return;
    voice = audio.ctx.createBufferSource();
    voice.buffer = score;
    voice.connect(audio.master);
    voice.start(0, offset);
  }
  function prepareSound() {
    audio.unlock();
    if (audio.ctx && !score && !pendingScore) {
      const current = session;
      pendingScore = fetch(film.media + "score.wav")
        .then((r) => {
          if (!r.ok) throw new Error("Score unavailable");
          return r.arrayBuffer();
        })
        .then((bytes) => audio.ctx.decodeAudioData(bytes))
        .then((buffer) => {
          if (session !== current) return;
          score = buffer;
          playSound();
        })
        .catch(() => {
          /* The visual clock is independent of the soundtrack. */
        })
        .finally(() => {
          if (session === current) pendingScore = null;
        });
    }
    playSound();
  }
  function soundLabel() {
    sound.textContent = withSound ? "Sound on" : "Sound off";
    sound.setAttribute("aria-pressed", String(withSound));
  }
  function freeze(t) {
    position = now(t);
    started = null;
    stopSound();
  }
  function schedule() {
    if (screen.open && !video && !raf) raf = requestAnimationFrame(paint);
  }
  function releaseVideo() {
    if (!video) return;
    const clip = video;
    video = null;
    clearTimeout(stallTimer);
    clip.pause();
    clip.remove();
    clip.removeAttribute("src");
    clip.load();
    canvas.hidden = false;
  }
  function useSheets() {
    position = now();
    releaseVideo();
    if (withSound) prepareSound();
    schedule();
  }
  function watchVideo(clip) {
    clearTimeout(stallTimer);
    if (playing || clip.readyState < 2 || clip.seeking)
      stallTimer = setTimeout(() => {
        if (video === clip) useSheets();
      }, 3500);
  }
  async function playVideo(clip) {
    watchVideo(clip);
    try {
      await clip.play();
    } catch {
      if (video === clip && playing && clip.paused) useSheets();
    }
  }
  function startVideo() {
    const clip = document.createElement("video");
    if (!clip.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"'))
      return false;
    video = clip;
    clip.playsInline = true;
    clip.preload = "auto";
    clip.volume = 0.45;
    clip.muted = !withSound;
    clip.setAttribute("aria-label", canvas.getAttribute("aria-label"));
    clip.onloadedmetadata = () => {
      if (video === clip && position) clip.currentTime = position;
    };
    clip.onloadeddata =
      clip.ontimeupdate =
      clip.onseeked =
        () => {
          if (video !== clip || clip.readyState < 2 || clip.seeking) return;
          poster.hidden = true;
          showPosition(clip.currentTime);
          watchVideo(clip);
        };
    clip.onerror = () => {
      if (video === clip) useSheets();
    };
    clip.onended = () => {
      if (video === clip && playing) onEnd();
    };
    canvas.hidden = true;
    canvas.after(clip);
    clip.src = film.download;
    if (playing) playVideo(clip);
    else watchVideo(clip);
    return true;
  }
  function loadSheet(index) {
    if (index >= duration || sheets.has(index)) return;
    const image = new Image();
    image.fetchPriority = index === wanted ? "high" : "low";
    const entry = { image, ready: false, failed: false };
    sheets.set(index, entry);
    image.onload = () => {
      entry.ready = true;
      if (wanted === index) schedule();
    };
    image.onerror = () => {
      entry.failed = true;
      if (wanted === index) schedule();
    };
    image.src =
      film.media +
      (portrait ? "portrait/" : "") +
      "scene-" +
      String(index).padStart(2, "0") +
      ".webp";
  }
  function clearSheets() {
    for (const entry of sheets.values())
      entry.image.onload = entry.image.onerror = null;
    sheets.clear();
  }
  function fitPicture() {
    if (!screen.open) return;
    const bounds = canvas.parentElement.getBoundingClientRect();
    const tall = bounds.height > bounds.width;
    if (tall === portrait) return;
    portrait = tall;
    canvas.width = tall ? 320 : 480;
    canvas.height = tall ? 480 : 270;
    displayed = wanted = -1;
    clearSheets();
    if (video && tall) useSheets();
    schedule();
  }
  new ResizeObserver(fitPicture).observe(canvas.parentElement);

  function windowAt(index) {
    wanted = index;
    for (const [key, entry] of sheets) {
      if (key < index || key > index + 2) {
        entry.image.onload = entry.image.onerror = null;
        sheets.delete(key);
      }
    }
    for (let next = index; next <= index + 2; next++) loadSheet(next);
  }
  function updateCaption(value) {
    const line =
      captionsOn && cues?.find((cue) => cue.start <= value && value < cue.end);
    caption.hidden = !line;
    caption.textContent = line ? line.text : "";
  }
  function showPosition(value) {
    slider.value = String(value);
    const label = clock(value) + " / " + clock(duration);
    time.textContent = label;
    slider.setAttribute("aria-valuetext", label);
    updateCaption(value);
  }
  function paint(t) {
    raf = 0;
    if (!screen.open || video) return;
    const value = now(t);
    const frame = Math.min(duration * fps - 1, Math.floor(value * fps));
    const index = Math.floor(frame / fps);
    if (index !== wanted) windowAt(index);
    const entry = sheets.get(index);
    if (!entry.ready) {
      freeze(t);
      status.textContent = entry.failed
        ? "This scene couldn’t load."
        : "Loading film…";
      retry.hidden = !entry.failed;
      feedback.hidden = false;
      return;
    }
    feedback.hidden = true;
    if (frame !== displayed) {
      const local = frame % fps;
      const { width, height } = canvas;
      ctx.drawImage(
        entry.image,
        (local % columns) * width,
        Math.floor(local / columns) * height,
        width,
        height,
        0,
        0,
        width,
        height,
      );
      displayed = frame;
      poster.hidden = true;
      showPosition(value);
    }
    if (playing && value >= duration) {
      onEnd();
      return;
    }
    if (playing) {
      if (started === null) started = t;
      playSound();
      schedule();
    }
  }
  function pause() {
    if (!screen.open) return;
    freeze();
    playing = false;
    toggle.textContent = "Play";
    if (video) {
      video.pause();
      watchVideo(video);
      return;
    }
    // Settle the transport and picture together, including a tap between frames.
    slider.value = String(position);
    cancelAnimationFrame(raf);
    paint(performance.now());
  }
  toggle.onclick = () => {
    if (playing) {
      pause();
      return;
    }
    playing = true;
    toggle.textContent = "Pause";
    if (video) return playVideo(video);
    if (withSound) prepareSound();
    schedule();
  };
  sound.onclick = () => {
    withSound = !withSound;
    onMute(!withSound);
    soundLabel();
    if (video) video.muted = !withSound;
    else if (withSound) prepareSound();
    else stopSound();
  };
  slider.oninput = () => {
    freeze();
    position = Number(slider.value);
    if (video) {
      if (video.readyState) video.currentTime = position;
      watchVideo(video);
      return;
    }
    displayed = -1;
    schedule();
  };
  cc.onclick = () => {
    captionsOn = !captionsOn;
    cc.setAttribute("aria-pressed", String(captionsOn));
    updateCaption(now());
  };
  retry.onclick = () => {
    sheets.delete(wanted);
    loadSheet(wanted);
    schedule();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });

  return {
    visible: () => screen.open,
    pause,
    open(firstVisit, reducedMotion, selection = opening) {
      if (screen.open) return;
      film = selection;
      duration = film.duration;
      slider.max = String(duration);
      const current = ++session;
      cues = score = pendingScore = null;
      const isOpening = film === opening;
      screen.querySelector("#film-title").textContent = film.title;
      screen.querySelector("#close-film").textContent = isOpening
        ? "Skip intro"
        : "Skip scene";
      screen.querySelector(".film-actions a").href = film.download;
      canvas.setAttribute(
        "aria-label",
        isOpening ? "Pager Panic opening film" : film.title,
      );
      poster.src = film.poster;
      playing = !((firstVisit || !isOpening) && reducedMotion);
      position = playing ? 0 : 0.5;
      started = null;
      displayed = wanted = -1;
      withSound = !firstVisit && !audio.muted;
      soundLabel();
      toggle.textContent = playing ? "Pause" : "Play";
      slider.value = String(position);
      time.textContent = "0:00 / " + clock(duration);
      caption.hidden = true;
      poster.hidden = false;
      feedback.hidden = true;
      screen.hidden = false;
      screen.showModal();
      fitPicture();
      const wide = matchMedia(
        "(min-width: 960px), (min-width: 680px) and (hover: hover)",
      ).matches;
      const hd =
        wide && !portrait && !navigator.connection?.saveData && startVideo();
      if (!hd && withSound) prepareSound();
      loadCaptions(film.captions)
        .then((result) => {
          if (session !== current) return;
          cues = result;
          if (screen.open) updateCaption(now());
        })
        .catch(() => {});
      schedule();
    },
    close() {
      session++;
      playing = false;
      started = null;
      releaseVideo();
      stopSound();
      cancelAnimationFrame(raf);
      raf = 0;
      clearSheets();
      screen.close();
      screen.hidden = true;
    },
  };
}
