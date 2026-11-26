(() => {
  const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefersReducedMotion) {
    document.documentElement.classList.add("js-anim");
  }

  // Ensure Back/Forward cache restores visible page
  window.addEventListener("pageshow", () => {
    document.body.classList.remove("page-leaving");
    document.body.classList.add("is-ready");
  });

  requestAnimationFrame(() => {
    requestAnimationFrame(() => document.body.classList.add("is-ready"));
  });

  // Theme toggle (preserving existing cbn-theme storage key)
  const tb = document.querySelector("[data-theme-toggle]");
  if (tb) {
    if (localStorage.getItem("cbn-theme") === "light") {
      document.body.classList.add("light");
    }
    const syncTheme = () => {
      const isLight = document.body.classList.contains("light");
      tb.textContent = isLight ? "Dark mode" : "Light mode";
      tb.setAttribute("aria-pressed", String(isLight));
    };
    syncTheme();
    tb.addEventListener("click", () => {
      document.body.classList.toggle("light");
      localStorage.setItem(
        "cbn-theme",
        document.body.classList.contains("light") ? "light" : "dark",
      );
      syncTheme();
    });
  }

  // Mobile menu
  const mb = document.querySelector(".menu-btn");
  const nl = document.querySelector(".nav-links");
  if (mb && nl) {
    mb.addEventListener("click", () => {
      const open = nl.classList.toggle("open");
      mb.setAttribute("aria-expanded", String(open));
      mb.textContent = open ? "Close" : "Menu";
    });
  }

  // Smooth internal page cross-fade
  if (!prefersReducedMotion) {
    document.querySelectorAll('a[href$=".html"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        if (
          e.defaultPrevented ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          link.target === "_blank"
        ) {
          return;
        }
        const href = link.getAttribute("href");
        if (!href || href.startsWith("http")) return;
        e.preventDefault();
        document.body.classList.add("page-leaving");
        setTimeout(() => {
          window.location.href = href;
        }, 210);
      });
    });
  }

  // Scroll progress hairline + sticky nav state + hero parallax
  const nav = document.querySelector(".nav");
  const heroSection = document.querySelector(".hero");
  const scrollBar = document.querySelector(".scroll-progress");
  const heroStage = document.querySelector("[data-hero-parallax]");
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      if (nav) {
        nav.classList.toggle("scrolled", y > 24);
        nav.classList.toggle(
          "over-hero",
          Boolean(heroSection && y < heroSection.offsetHeight - 76),
        );
      }
      if (scrollBar) {
        const max = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        scrollBar.style.transform = `scaleX(${Math.min(1, y / max)})`;
      }
      if (heroStage && !prefersReducedMotion && y < window.innerHeight * 1.2) {
        heroStage.style.transform = `translate3d(0, ${Math.round(y * 0.22)}px, 0)`;
      }
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Scroll-triggered stagger reveals
  const revealEls = [...document.querySelectorAll("[data-reveal]")];
  if (revealEls.length) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -36px 0px" },
      );
      revealEls.forEach((el, idx) => {
        if (!el.style.getPropertyValue("--rd")) {
          el.style.setProperty("--rd", `${(idx % 6) * 55}ms`);
        }
        io.observe(el);
      });
      // Safety fallback so scrolled/tall elements never remain invisible
      setTimeout(() => {
        revealEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 1.15) {
            el.classList.add("is-visible");
          }
        });
      }, 900);
    }
  }

  // Custom Viewfinder Cursor + Magnetic Buttons + Card Spotlight
  const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (canHover && !prefersReducedMotion) {
    const cursor = document.createElement("div");
    cursor.className = "lens-cursor";
    cursor.innerHTML =
      '<div class="lens-cursor-ring"><span class="lens-cursor-dot"></span><span class="lens-cursor-label"></span></div>';
    document.body.append(cursor);
    const labelEl = cursor.querySelector(".lens-cursor-label");

    let tx = -100,
      ty = -100,
      cx = -100,
      cy = -100,
      rafId = null;

    const tickCursor = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        rafId = requestAnimationFrame(tickCursor);
      } else {
        rafId = null;
      }
    };

    window.addEventListener(
      "mousemove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        cursor.classList.add("visible");
        if (!rafId) rafId = requestAnimationFrame(tickCursor);
      },
      { passive: true },
    );

    document.addEventListener("mouseleave", () => {
      cursor.classList.remove("visible");
    });

    document.addEventListener("mouseover", (e) => {
      const target = e.target.closest("[data-cursor]");
      if (target) {
        labelEl.textContent = target.dataset.cursor;
        cursor.classList.add("has-label");
      } else {
        cursor.classList.remove("has-label");
      }
    });

    // Magnetic hover on buttons & arrows
    document.querySelectorAll(".button, .arrow, [data-magnetic]").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
      });
    });

    // Pointer spotlight tracking on feature cards
    document.querySelectorAll(".feature").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });
  }

  // Hero scene switcher on Home
  const heroSlides = [...document.querySelectorAll(".hero-slide")];
  const heroTabs = [...document.querySelectorAll(".hero-tab")];
  const heroSceneTitle = document.querySelector("[data-hero-title]");
  const heroSceneNum = document.querySelector("[data-hero-num]");
  if (heroSlides.length && heroTabs.length) {
    let activeSlide = 0;
    let heroTimer = null;

    const setHeroSlide = (index) => {
      activeSlide = (index + heroSlides.length) % heroSlides.length;
      heroSlides.forEach((s, i) => s.classList.toggle("active", i === activeSlide));
      heroTabs.forEach((t, i) => {
        t.classList.toggle("active", i === activeSlide);
        t.setAttribute("aria-selected", String(i === activeSlide));
      });
      const activeTab = heroTabs[activeSlide];
      if (heroSceneTitle && activeTab?.dataset.sceneTitle) {
        heroSceneTitle.textContent = activeTab.dataset.sceneTitle;
      }
      if (heroSceneNum) {
        heroSceneNum.textContent = `FRAME ${String(activeSlide + 1).padStart(2, "0")} / ${String(heroSlides.length).padStart(2, "0")}`;
      }
    };

    heroTabs.forEach((tab, i) => {
      tab.addEventListener("click", () => {
        setHeroSlide(i);
        if (heroTimer) clearInterval(heroTimer);
      });
    });

    if (!prefersReducedMotion) {
      heroTimer = setInterval(() => {
        if (!document.hidden) setHeroSlide(activeSlide + 1);
      }, 6200);
    }
  }

  // Carousels with drag-to-scroll + progress + auto-advance
  document.querySelectorAll("[data-carousel]").forEach((c) => {
    const id = c.id;
    const items = [...c.querySelectorAll(".project")];
    const prog = document.querySelector(`[data-progress="${id}"]`);
    const counter = document.querySelector(`[data-counter="${id}"]`);

    const update = () => {
      const step =
        (items[0]?.getBoundingClientRect().width || 1) +
        (parseFloat(getComputedStyle(c).gap) || 0);
      const i = Math.min(items.length - 1, Math.round(c.scrollLeft / step));
      if (prog) prog.style.width = `${((i + 1) / items.length) * 100}%`;
      if (counter) {
        counter.textContent = `${String(i + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
      }
    };

    document.querySelectorAll(`[data-move="${id}"]`).forEach((b) =>
      b.addEventListener("click", () =>
        c.scrollBy({
          left: Number(b.dataset.dir) * c.clientWidth * 0.8,
          behavior: "smooth",
        }),
      ),
    );

    // Drag-to-scroll on track whitespace
    let isDown = false,
      startX = 0,
      scrollStart = 0;
    c.addEventListener("mousedown", (e) => {
      if (e.target.closest("video, iframe, button, a")) return;
      isDown = true;
      startX = e.pageX;
      scrollStart = c.scrollLeft;
      c.classList.add("is-dragging");
    });
    window.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      c.scrollLeft = scrollStart - (e.pageX - startX);
    });
    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      c.classList.remove("is-dragging");
    });

    c.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();

    if (!prefersReducedMotion && items.length > 2) {
      setInterval(() => {
        if (document.hidden || c.matches(":hover") || isDown) return;
        const max = c.scrollWidth - c.clientWidth;
        if (c.scrollLeft >= max - 5) c.scrollTo({ left: 0, behavior: "smooth" });
        else c.scrollBy({ left: c.clientWidth * 0.7, behavior: "smooth" });
      }, 7500);
    }
  });

  // Archive before/after slider support
  document.querySelectorAll(".ba-range").forEach((i) => {
    const s = i.closest(".ba-stage");
    const u = () => s.style.setProperty("--split", `${i.value}%`);
    i.addEventListener("input", u);
    u();
  });

  // Copy email helper on About
  const copyBtn = document.querySelector("[data-copy-email]");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.dataset.copyEmail;
      try {
        await navigator.clipboard.writeText(email);
        const orig = copyBtn.textContent;
        copyBtn.textContent = "Copied ✓";
        setTimeout(() => {
          copyBtn.textContent = orig;
        }, 2000);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  // Video mutual exclusion + YouTube fallback
  const localPlayers = [...document.querySelectorAll(".video-visual video")];
  const youtubeFrames = [
    ...document.querySelectorAll(".video-visual iframe[data-video-id]"),
  ];
  const youtubePlayers = [];

  function pauseOtherPlayers(activePlayer) {
    localPlayers.forEach((player) => {
      if (player !== activePlayer && !player.paused) player.pause();
    });
    youtubePlayers.forEach((player) => {
      if (player !== activePlayer && typeof player.pauseVideo === "function") {
        player.pauseVideo();
      }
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
              if (event.data === YT.PlayerState.PLAYING) {
                pauseOtherPlayers(player);
              }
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
      if (location.protocol === "http:" || location.protocol === "https:") {
        params.set("origin", location.origin);
      }
      frame.src = embedUrl.toString();
    });

    window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
    const apiScript = document.createElement("script");
    apiScript.src = "https://www.youtube.com/iframe_api";
    document.head.append(apiScript);
  }

  // Dynamic footer year
  document
    .querySelectorAll(".year")
    .forEach((e) => (e.textContent = new Date().getFullYear()));
})();
