const tb = document.querySelector("[data-theme-toggle]");
if (tb) {
  if (localStorage.getItem("cbn-theme") === "light")
    document.body.classList.add("light");
  function sync() {
    tb.textContent = document.body.classList.contains("light")
      ? "Dark mode"
      : "Light mode";
  }
  sync();
  tb.addEventListener("click", () => {
    document.body.classList.toggle("light");
    localStorage.setItem(
      "cbn-theme",
      document.body.classList.contains("light") ? "light" : "dark",
    );
    sync();
  });
}
const mb = document.querySelector(".menu-btn"),
  nl = document.querySelector(".nav-links");
if (mb && nl)
  mb.addEventListener("click", () => {
    nl.classList.toggle("open");
    mb.setAttribute("aria-expanded", String(nl.classList.contains("open")));
  });
document.querySelectorAll("[data-carousel]").forEach((c) => {
  const id = c.id,
    items = [...c.querySelectorAll(".project")],
    prog = document.querySelector('[data-progress="' + id + '"]'),
    counter = document.querySelector('[data-counter="' + id + '"]');
  function update() {
    const step =
        (items[0]?.getBoundingClientRect().width || 1) +
        (parseFloat(getComputedStyle(c).gap) || 0),
      i = Math.min(items.length - 1, Math.round(c.scrollLeft / step));
    if (prog) prog.style.width = ((i + 1) / items.length) * 100 + "%";
    if (counter)
      counter.textContent =
        String(i + 1).padStart(2, "0") +
        " / " +
        String(items.length).padStart(2, "0");
  }
  document
    .querySelectorAll('[data-move="' + id + '"]')
    .forEach((b) =>
      b.addEventListener("click", () =>
        c.scrollBy({
          left: Number(b.dataset.dir) * c.clientWidth * 0.8,
          behavior: "smooth",
        }),
      ),
    );
  c.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
  if (
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    items.length > 2
  )
    setInterval(() => {
      if (document.hidden || c.matches(":hover")) return;
      const max = c.scrollWidth - c.clientWidth;
      if (c.scrollLeft >= max - 5) c.scrollTo({ left: 0, behavior: "smooth" });
      else c.scrollBy({ left: c.clientWidth * 0.7, behavior: "smooth" });
    }, 6500);
});
document.querySelectorAll(".ba-range").forEach((i) => {
  const s = i.closest(".ba-stage"),
    u = () => s.style.setProperty("--split", i.value + "%");
  i.addEventListener("input", u);
  u();
});

const localPlayers = [...document.querySelectorAll(".video-visual video")];
const youtubeFrames = [...document.querySelectorAll(".video-visual iframe[data-video-id]")];
const youtubePlayers = [];

function pauseOtherPlayers(activePlayer) {
  localPlayers.forEach((player) => {
    if (player !== activePlayer && !player.paused) player.pause();
  });
  youtubePlayers.forEach((player) => {
    if (player !== activePlayer) player.pauseVideo();
  });
}

localPlayers.forEach((player) =>
  player.addEventListener("play", () => pauseOtherPlayers(player)),
);

if (youtubeFrames.length) {
  const onYouTubeIframeAPIReady = () => {
    youtubeFrames.forEach((frame) => {
      const player = new YT.Player(frame, {
        events: {
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.PLAYING)
              pauseOtherPlayers(player);
          },
          onError: () => {
            const container = frame.closest(".video-visual");
            if (!container || container.querySelector(".video-fallback")) return;

            const link = document.createElement("a");
            link.className = "video-fallback";
            link.href =
              "https://www.youtube.com/watch?v=" +
              encodeURIComponent(frame.dataset.videoId);
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Watch on YouTube";
            container.append(link);
          },
        },
      });
      youtubePlayers.push(player);
    });
  };

  youtubeFrames.forEach((frame) => {
    const embedUrl = new URL(frame.src);
    const params = embedUrl.searchParams;
    params.set("enablejsapi", "1");
    params.set("playsinline", "1");
    if (location.protocol === "http:" || location.protocol === "https:")
      params.set("origin", location.origin);
    frame.src = embedUrl.toString();
  });

  window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
  const apiScript = document.createElement("script");
  apiScript.src = "https://www.youtube.com/iframe_api";
  document.head.append(apiScript);
}
