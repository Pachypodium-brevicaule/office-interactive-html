// The PowerPoint capture loads on request. Keep the live race in its iframe.
(() => {
  const byId = id => document.getElementById(id);
  const frame = byId("race-frame"), video = byId("race-video");
  const watch = byId("watch"), back = byId("return-game");
  const error = byId("video-error");
  function switchView(recording) {
    for (const el of [frame, watch, byId("race-keys"), byId("open-game")])
      el.hidden = recording;
    for (const el of [video, back, byId("video-note")])
      el.hidden = !recording;
    error.hidden = true;
    watch.setAttribute("aria-expanded", String(recording));
  }
  watch.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    switchView(true);
    if (!video.src) video.src = watch.href;
    if (video.ended) video.currentTime = 0;
    video.focus({preventScroll: true});
    video.play().catch(() => {
      if (!video.hidden) error.hidden = false;
    });
  });
  back.addEventListener("click", () => {
    video.pause();
    switchView(false);
    frame.focus({preventScroll: true});
  });
})();
