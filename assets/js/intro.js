(() => {
  const screen = document.getElementById("introScreen");
  const video = document.getElementById("introVideo");
  const skip = document.getElementById("skipIntro");
  const playButton = document.getElementById("introPlay");
  const status = document.getElementById("introStatus");
  let closed = false;

  const closeIntro = () => {
    if (closed) return;
    closed = true;
    if (video) video.pause();
    if (screen) screen.classList.add("intro-exit");
    window.setTimeout(() => {
      if (screen) screen.hidden = true;
      // The tutorial invitation is deliberately fired only after the intro has closed.
      window.dispatchEvent(new CustomEvent("cybersaathi:intro-finished"));
    }, 520);
  };

  if (!screen || !video) {
    window.dispatchEvent(new CustomEvent("cybersaathi:intro-finished"));
    return;
  }

  // Skip becomes available after three seconds. Both Skip and video-ended use closeIntro().
  window.setTimeout(() => { if (!closed && skip) skip.hidden = false; }, 3000);
  skip?.addEventListener("click", closeIntro);
  video.addEventListener("ended", closeIntro);

  video.muted = false;
  video.defaultMuted = false;
  video.play().then(() => {
    if (playButton) playButton.hidden = true;
    if (status) status.hidden = true;
  }).catch(() => {
    if (playButton) playButton.hidden = false;
    if (status) status.hidden = false;
  });

  playButton?.addEventListener("click", () => {
    video.play().then(() => {
      playButton.hidden = true;
      if (status) status.hidden = true;
    }).catch(() => {
      if (status) { status.hidden = false; status.textContent = "Unable to play this video on this device."; }
    });
  });

  video.addEventListener("error", () => {
    if (status) { status.hidden = false; status.textContent = "The intro video could not be loaded. You can skip to the app."; }
    if (playButton) playButton.hidden = true;
  });
})();
