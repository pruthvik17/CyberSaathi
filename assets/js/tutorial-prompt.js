(() => {
  const prompt = document.getElementById("tutorialPrompt");
  const watch = document.getElementById("promptWatchTutorial");
  const skip = document.getElementById("promptSkipTutorial");
  const homeWatch = document.getElementById("homeWatchTutorial");

  const showPrompt = () => {
    if (!prompt || prompt.open) return;
    if (typeof prompt.showModal === "function") prompt.showModal();
    else prompt.setAttribute("open", "");
  };

  window.addEventListener("cybersaathi:intro-finished", showPrompt, { once: true });

  skip?.addEventListener("click", () => prompt?.close());

  watch?.addEventListener("click", () => {
    prompt?.close();
    // Use the existing Home navigation button so the app's normal page state stays in sync.
    homeWatch?.click();
    window.setTimeout(() => {
      const tutorialVideo = document.getElementById("tutorialVideo");
      if (tutorialVideo) tutorialVideo.play().catch(() => {});
    }, 250);
  });

  // The Home-page Watch the tutorial button already navigates to the Learn screen.
  homeWatch?.addEventListener("click", () => {
    const tutorialVideo = document.getElementById("tutorialVideo");
    if (tutorialVideo) tutorialVideo.pause();
  });
})();
