export function bindInput(canvas, renderer, api) {
  const keys = new Set();
  let touch = null;
  const isLeft = (k) => k === "ArrowLeft" || k === "KeyA";
  const moving = (k) => isLeft(k) || k === "ArrowRight" || k === "KeyD";
  function direction() {
    const g = api.active();
    if (!g) return;
    g.direction =
      Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    if (!g.direction) g.aim = g.x;
  }
  function reset() {
    keys.clear();
    touch = null;
    direction();
  }
  window.addEventListener("keydown", (e) => {
    if (
      document.querySelector("dialog[open]") ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (moving(e.code) && api.active()) {
      e.preventDefault();
      keys.add(e.code);
      direction();
      return;
    }
    if (e.repeat) return;
    if ((e.code === "Escape" || e.code === "KeyP") && api.inRun()) {
      e.preventDefault();
      api.pause();
    } else if (e.code === "KeyM") {
      api.mute();
    } else if (
      e.code === "Enter" &&
      !api.inRun() &&
      !e.target.closest("button,a,input,video")
    ) {
      e.preventDefault();
      api.start();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (keys.delete(e.code)) direction();
  });
  canvas.addEventListener("pointerdown", (e) => {
    const g = api.active();
    if (!g || !e.isPrimary) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === "touch")
      touch = {
        id: e.pointerId,
        at: renderer.laneFromScreen(e.clientX),
        x: g.x,
      };
    else {
      g.direction = 0;
      g.aim = renderer.laneFromScreen(e.clientX);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    const g = api.active();
    if (!g || !e.isPrimary) return;
    if (e.pointerType === "touch" && !touch) return;
    g.direction = 0;
    g.aim = touch
      ? touch.x + (renderer.laneFromScreen(e.clientX) - touch.at) * 1.35
      : renderer.laneFromScreen(e.clientX);
  });
  const release = (e) => {
    if (touch?.id === e.pointerId) touch = null;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  window.addEventListener("blur", () => {
    reset();
    api.away();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      reset();
      api.away();
    }
  });
  return reset;
}
