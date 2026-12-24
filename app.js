(() => {
  const cfg = Object.assign(
    {
      eyebrow: "for my love · ending 2026",
      question: "Before 2026 ends, I made something for us.",
      subline: "Ready to see my favorite memories of you?",
      yesText: "Yes, show me",
      noText: "No",
      dodgeMessages: [
        "No? You already said yes once.",
        "Nice try, my love.",
        "That button is shy too.",
        "Nope, wrong button.",
        "Come on, just tap Yes.",
        "You really can't catch me.",
      ],
      lockEyebrow: "just between us",
      lockTitle: "Unlock our little secret",
      lockHint: "Hint: date of you accepted my love and you said yes",
      lockFormat: "DD · MM · YY",
      lockHash: "a6a13cdff5270366",
      lockError: "Not quite, my love… think back to the day you said yes.",
      lockSuccess: "You remembered.",
      pageTitle: "Us · Ending 2026",
      memories: [],
      finaleEyebrow: "26 · 08 · 2026  ·  always us",
      finaleTitle: "2026 → 2027",
      finaleMessage: "",
      finaleSignoff: "Always yours.",
      heroDotCols: 184,
      memoryDotCols: 136,
      heroIntroSeconds: 4.8,
      slideDotSeconds: 2.0,
      slideHoldSeconds: 4.0,
      autoAdvance: true,
      colorMode: "soft",
      bg: "#171117",
      ink: "#f7e8e3",
      accent: "#f2b8c6",
      seed: 7,
    },
    window.SURPRISE_CONFIG || {}
  );

  const rawMemories = Array.isArray(window.HARDCODED_MEMORIES)
    ? window.HARDCODED_MEMORIES
    : [];

  const slides = rawMemories.map((m, i) => {
    const meta = cfg.memories[i] || {};
    return {
      id: m.id,
      src: m.src,
      w: m.w,
      h: m.h,
      tag: meta.tag || `memory ${String(i + 1).padStart(2, "0")}`,
      caption: meta.caption || "",
      alwaysDots: Boolean(meta.alwaysDots),
      vignette: meta.vignette || "card",
    };
  });

  // Apply palette & copy
  document.title = cfg.pageTitle;
  document.documentElement.style.setProperty("--bg", cfg.bg);
  document.documentElement.style.setProperty("--ink", cfg.ink);
  document.documentElement.style.setProperty("--accent", cfg.accent);

  const $ = (id) => document.getElementById(id);
  const introScreen = $("intro-screen");
  const lockScreen = $("lock-screen");
  const storyScreen = $("story-screen");
  const finaleScreen = $("finale-screen");

  const introEyebrow = $("intro-eyebrow");
  const introQuestion = $("intro-question");
  const introSubline = $("intro-subline");
  const attemptHint = $("attempt-hint");
  const buttonStage = $("button-stage");
  const yesBtn = $("yes-btn");
  const noBtn = $("no-btn");

  const lockCard = lockScreen.querySelector(".lock-card");
  const lockEyebrow = $("lock-eyebrow");
  const lockTitle = $("lock-title");
  const lockFormat = $("lock-format");
  const lockHint = $("lock-hint");
  const lockFeedback = $("lock-feedback");
  const lockForm = $("lock-form");
  const lockBackBtn = $("lock-back-btn");
  const pinBoxes = Array.from(document.querySelectorAll(".pin-box"));

  const ambientCanvas = $("ambient-canvas");
  const progressRail = $("progress-rail");
  const storyStage = $("story-stage");
  const mediaFrame = $("media-frame");
  const memoryPhoto = $("memory-photo");
  const dotCanvas = $("dot-canvas");
  const storyLabel = $("story-label");
  const storyCaption = $("story-caption");
  const prevBtn = $("prev-btn");
  const playBtn = $("play-btn");
  const pauseIcon = $("pause-icon");
  const playIcon = $("play-icon");
  const playLabel = $("play-label");
  const modeBtn = $("mode-btn");
  const modeLabel = $("mode-label");
  const nextBtn = $("next-btn");
  const storyStartBtn = $("story-start-btn");

  const finaleEyebrow = $("finale-eyebrow");
  const finaleTitle = $("finale-title");
  const finaleMessage = $("finale-message");
  const finaleSignoff = $("finale-signoff");
  const memoryGrid = $("memory-grid");
  const replayAllBtn = $("replay-all-btn");
  const finaleStartBtn = $("finale-start-btn");

  introEyebrow.textContent = cfg.eyebrow;
  introQuestion.textContent = cfg.question;
  introSubline.textContent = cfg.subline;
  yesBtn.textContent = cfg.yesText;
  noBtn.textContent = cfg.noText;
  lockEyebrow.textContent = cfg.lockEyebrow;
  lockTitle.textContent = cfg.lockTitle;
  lockFormat.textContent = cfg.lockFormat;
  lockHint.textContent = cfg.lockHint;
  finaleEyebrow.textContent = cfg.finaleEyebrow;
  finaleTitle.textContent = cfg.finaleTitle;
  finaleMessage.textContent = cfg.finaleMessage;
  finaleSignoff.textContent = cfg.finaleSignoff;

  // ---------- Helpers ----------
  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function pinHash(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b1;
    const s = `love2026:${str}:us`;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (ch + i * 17), 0x85ebca6b) >>> 0;
    }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  // ---------- Ambient Soft Bokeh Dots ----------
  const ambientCtx = ambientCanvas.getContext("2d");
  let ambientDots = [];

  function resizeAmbient() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    ambientCanvas.width = Math.round(w * dpr);
    ambientCanvas.height = Math.round(h * dpr);
    ambientCanvas.style.width = `${w}px`;
    ambientCanvas.style.height = `${h}px`;
    ambientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(82, Math.max(34, Math.floor((w * h) / 16000)));
    ambientDots = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + Math.random() * 2.1,
      vy: 4 + Math.random() * 10,
      phase: i * 0.65 + Math.random() * Math.PI * 2,
      speed: 0.55 + Math.random() * 0.95,
      color: i % 3 === 0 ? cfg.accent : cfg.ink,
      alpha: 0.08 + Math.random() * 0.24,
    }));
  }

  function drawAmbient(nowMs) {
    const t = nowMs / 1000;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ambientCtx.clearRect(0, 0, w, h);

    for (const p of ambientDots) {
      const y = (p.y - t * p.vy) % h;
      const wrappedY = y < 0 ? y + h : y;
      const x = p.x + Math.sin(t * 0.4 + p.phase) * 8;
      const shimmer = 0.5 + 0.5 * Math.sin(t * p.speed + p.phase);
      ambientCtx.globalAlpha = p.alpha * shimmer;
      ambientCtx.fillStyle = p.color;
      ambientCtx.beginPath();
      ambientCtx.arc(x, wrappedY, p.r, 0, Math.PI * 2);
      ambientCtx.fill();
    }
    ambientCtx.globalAlpha = 1;
    requestAnimationFrame(drawAmbient);
  }

  resizeAmbient();
  requestAnimationFrame(drawAmbient);

  // ---------- Runaway Floating "No" Button ----------
  let activeScreen = "intro"; // "intro" | "lock" | "story" | "finale"
  let isUnlocked = false;
  let noDodges = 0;
  let noIsFree = false;
  let lastDodgeAt = 0;

  function dockNoBesideYes() {
    noBtn.classList.remove("is-free", "is-floating", "is-hidden");
    noBtn.style.left = "";
    noBtn.style.top = "";
    if (noBtn.parentNode !== buttonStage) {
      buttonStage.appendChild(noBtn);
    }
  }

  function overlaps(a, b, pad = 0) {
    return !(
      a.left + a.width + pad < b.left ||
      a.left - pad > b.left + b.width ||
      a.top + a.height + pad < b.top ||
      a.top - pad > b.top + b.height
    );
  }

  function pickSafePosition(cursorX, cursorY) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = noBtn.getBoundingClientRect();
    const bw = rect.width || 90;
    const bh = rect.height || 48;
    const margin = Math.min(24, Math.max(12, vw * 0.04));

    const maxX = Math.max(margin, vw - bw - margin);
    const maxY = Math.max(margin, vh - bh - margin);
    const yesRect = yesBtn.getBoundingClientRect();
    const qRect = introQuestion.getBoundingClientRect();
    const curX = rect.left;
    const curY = rect.top;
    const minJump = Math.min(180, Math.max(95, Math.min(vw, vh) * 0.25));

    let best = null;
    let bestScore = -Infinity;

    for (let i = 0; i < 60; i++) {
      const x = margin + Math.random() * Math.max(0, maxX - margin);
      const y = margin + Math.random() * Math.max(0, maxY - margin);
      const cand = { left: x, top: y, width: bw, height: bh };

      if (overlaps(cand, yesRect, 34)) continue;
      if (i < 42 && overlaps(cand, qRect, 14)) continue;

      const distCur = Math.hypot(x - curX, y - curY);
      const distCursor =
        cursorX != null && cursorY != null
          ? Math.hypot(x + bw / 2 - cursorX, y + bh / 2 - cursorY)
          : distCur;

      if (i < 35 && distCur < minJump) continue;
      if (i < 35 && cursorX != null && distCursor < 140) continue;

      const score = distCursor * 0.7 + distCur * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }

    if (!best) {
      const corners = [
        { x: margin, y: margin },
        { x: maxX, y: margin },
        { x: margin, y: maxY },
        { x: maxX, y: maxY },
      ];
      corners.sort((a, b) => {
        const da = Math.hypot(a.x - (cursorX ?? curX), a.y - (cursorY ?? curY));
        const db = Math.hypot(b.x - (cursorX ?? curX), b.y - (cursorY ?? curY));
        return db - da;
      });
      best = corners[0];
    }

    return best;
  }

  function swapSubline(text) {
    introSubline.classList.add("is-swapping");
    window.setTimeout(() => {
      introSubline.textContent = text;
      introSubline.classList.remove("is-swapping");
    }, 150);
  }

  function dodgeNo(ev) {
    if (activeScreen !== "intro") return;
    const now = performance.now();
    if (now - lastDodgeAt < 110) return;
    lastDodgeAt = now;

    if (!noIsFree) {
      const startRect = noBtn.getBoundingClientRect();
      noIsFree = true;
      noBtn.style.transition = "none";
      noBtn.style.left = `${startRect.left}px`;
      noBtn.style.top = `${startRect.top}px`;
      noBtn.classList.add("is-free");
      document.body.appendChild(noBtn);
      void noBtn.offsetWidth;
      noBtn.style.transition = "";
    }

    const pt = ev && ev.touches ? ev.touches[0] : ev;
    const cx = pt && typeof pt.clientX === "number" ? pt.clientX : null;
    const cy = pt && typeof pt.clientY === "number" ? pt.clientY : null;

    const { x, y } = pickSafePosition(cx, cy);
    noBtn.style.left = `${x}px`;
    noBtn.style.top = `${y}px`;
    noBtn.classList.add("is-floating");
    noBtn.blur();

    noDodges += 1;
    const msgs = cfg.dodgeMessages;
    if (msgs && msgs.length) {
      swapSubline(msgs[(noDodges - 1) % msgs.length]);
    }

    const nextScale = Math.min(1.24, 1 + noDodges * 0.042);
    yesBtn.style.setProperty("--yes-scale", nextScale.toFixed(3));

    if (noDodges === 1) {
      attemptHint.textContent = "try the other button";
    } else if (noDodges >= 3) {
      attemptHint.textContent = `nice tries: ${noDodges}`;
    }
  }

  noBtn.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "touch") dodgeNo(e);
  });
  noBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dodgeNo(e);
  });
  noBtn.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      dodgeNo(e);
    },
    { passive: false }
  );
  noBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dodgeNo(e);
  });
  noBtn.addEventListener("focus", () => {
    if (activeScreen === "intro") dodgeNo(null);
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      if (activeScreen !== "intro" || e.pointerType === "touch") return;
      const rect = noBtn.getBoundingClientRect();
      const nearestX = clamp(e.clientX, rect.left, rect.right);
      const nearestY = clamp(e.clientY, rect.top, rect.bottom);
      const dist = Math.hypot(e.clientX - nearestX, e.clientY - nearestY);
      if (dist < 42) {
        dodgeNo(e);
      }
    },
    { passive: true }
  );

  // ---------- Private Love Lock (260826) ----------
  let unlockTimer = 0;

  function clearPins(focusFirst = true) {
    pinBoxes.forEach((box) => {
      box.value = "";
      box.classList.remove("is-filled");
    });
    if (focusFirst && pinBoxes[0]) pinBoxes[0].focus();
  }

  function getPinValue() {
    return pinBoxes.map((b) => b.value).join("");
  }

  function openLockScreen() {
    clearTimeout(unlockTimer);
    lockCard.classList.remove("is-shake", "is-unlocked");
    lockFeedback.textContent = "";
    lockFeedback.classList.remove("is-error");
    clearPins(false);
    showOnlyScreen("lock");
    window.setTimeout(() => {
      if (activeScreen === "lock" && pinBoxes[0]) pinBoxes[0].focus();
    }, 360);
  }

  function checkPin() {
    const val = getPinValue();
    if (val.length < 6) {
      lockFeedback.textContent = "Enter all 6 digits of our date.";
      lockFeedback.classList.add("is-error");
      return;
    }

    if (pinHash(val) === cfg.lockHash) {
      isUnlocked = true;
      lockFeedback.textContent = cfg.lockSuccess;
      lockFeedback.classList.remove("is-error");
      lockCard.classList.add("is-unlocked");
      pinBoxes.forEach((b) => b.blur());
      clearTimeout(unlockTimer);
      unlockTimer = window.setTimeout(() => {
        openStoryAt(0, { pausedOnOpen: false });
      }, 650);
    } else {
      lockFeedback.textContent = cfg.lockError;
      lockFeedback.classList.add("is-error");
      lockCard.classList.remove("is-shake");
      void lockCard.offsetWidth;
      lockCard.classList.add("is-shake");
      window.setTimeout(() => clearPins(true), 420);
    }
  }

  pinBoxes.forEach((box, idx) => {
    box.addEventListener("input", () => {
      const digit = box.value.replace(/\D/g, "").slice(-1);
      box.value = digit;
      box.classList.toggle("is-filled", Boolean(digit));
      if (digit && idx < pinBoxes.length - 1) {
        pinBoxes[idx + 1].focus();
      }
      if (getPinValue().length === 6) {
        checkPin();
      }
    });

    box.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !box.value && idx > 0) {
        pinBoxes[idx - 1].focus();
        pinBoxes[idx - 1].value = "";
        pinBoxes[idx - 1].classList.remove("is-filled");
      } else if (e.key === "ArrowLeft" && idx > 0) {
        pinBoxes[idx - 1].focus();
      } else if (e.key === "ArrowRight" && idx < pinBoxes.length - 1) {
        pinBoxes[idx + 1].focus();
      }
    });

    box.addEventListener("paste", (e) => {
      const pasted = (e.clipboardData || window.clipboardData)
        .getData("text")
        .replace(/\D/g, "")
        .slice(0, 6);
      if (!pasted) return;
      e.preventDefault();
      for (let i = 0; i < 6; i++) {
        pinBoxes[i].value = pasted[i] || "";
        pinBoxes[i].classList.toggle("is-filled", Boolean(pasted[i]));
      }
      if (pasted.length === 6) checkPin();
      else if (pinBoxes[pasted.length]) pinBoxes[pasted.length].focus();
    });
  });

  lockForm.addEventListener("submit", (e) => {
    e.preventDefault();
    checkPin();
  });

  lockBackBtn.addEventListener("click", () => showOnlyScreen("intro"));

  // ---------- Preload all 14 hardcoded images ----------
  const loadedImages = new Array(slides.length).fill(null);
  slides.forEach((s, i) => {
    const img = new Image();
    img.onload = () => {
      loadedImages[i] = img;
      if (activeScreen === "story" && currentIndex === i && !dots.length) {
        renderSlide(i, { resetClock: true });
      }
    };
    img.src = s.src;
  });

  // ---------- Build Progress Rail (14 memories + finale) ----------
  const progressFills = [];
  const progressSegs = [];
  for (let i = 0; i <= slides.length; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "progress-seg";
    btn.setAttribute(
      "aria-label",
      i < slides.length ? `Memory ${i + 1}: ${slides[i].tag}` : "2026 Finale"
    );
    const track = document.createElement("span");
    track.className = "progress-track";
    const fill = document.createElement("span");
    fill.className = "progress-fill";
    track.appendChild(fill);
    btn.appendChild(track);
    btn.addEventListener("click", () => {
      if (!isUnlocked) {
        openLockScreen();
        return;
      }
      if (i < slides.length) goToSlide(i);
      else showFinale();
    });
    progressRail.appendChild(btn);
    progressSegs.push(btn);
    progressFills.push(fill);
  }

  // ---------- Build Finale 14-Photo Collage (7x2 desktop / 2x7 mobile) ----------
  const tilts = [-2.2, 1.8, -1.2, 2.0, -1.7, 1.5, -2.0, 1.6, -1.4, 2.2, -1.8, 1.3, -1.5, 1.9];
  slides.forEach((s, i) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = s.vignette === "eyes" ? "memory-tile memory-tile--wide" : "memory-tile";
    tile.style.setProperty("--tilt", `${tilts[i % tilts.length]}deg`);
    tile.setAttribute("aria-label", `Open memory ${i + 1}: ${s.tag}`);
    const img = document.createElement("img");
    img.src = s.src;
    img.alt = s.tag;
    img.loading = "lazy";
    const label = document.createElement("span");
    label.textContent = `${String(i + 1).padStart(2, "0")} · ${s.tag}`;
    tile.appendChild(img);
    tile.appendChild(label);
    tile.addEventListener("click", () => {
      openStoryAt(i, { pausedOnOpen: true });
    });
    memoryGrid.appendChild(tile);
  });

  // ---------- Dotted Portrait Engine ----------
  const dotCtx = dotCanvas.getContext("2d");
  const settledCanvas = document.createElement("canvas");
  const settledCtx = settledCanvas.getContext("2d");
  const sampleCanvas = document.createElement("canvas");
  const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });

  let currentIndex = 0;
  let forceDotsMode = false;
  let isPaused = false;
  let slideElapsedSec = 0;
  let lastFrameMs = 0;
  let storyRAF = 0;

  let dots = [];
  let settledIdx = 0;
  let frameW = 540;
  let frameH = 500;
  let captionShown = false;
  let photoShown = false;

  function sampleLuminance(data, w, h, x, y) {
    const cx = clamp(Math.round(x), 0, w - 1);
    const cy = clamp(Math.round(y), 0, h - 1);
    const i = (cy * w + cx) * 4;
    return (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  }

  function buildDotsForSlide(index) {
    const slide = slides[index];
    const img = loadedImages[index];
    if (!slide || !img) {
      dots = [];
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const aspect = slide.h / slide.w;
    const isHero = slide.alwaysDots;

    const maxW = Math.min(
      vw - (vw < 560 ? 28 : 72),
      slide.vignette === "eyes" ? 780 : isHero ? 640 : 540
    );
    const maxH = vh * (isHero ? 0.66 : 0.62);
    frameW = Math.round(Math.min(maxW, maxH / aspect));
    frameH = Math.round(frameW * aspect);

    mediaFrame.style.width = `${frameW}px`;
    mediaFrame.style.height = `${frameH}px`;
    mediaFrame.classList.toggle("is-hero-dots", isHero);
    mediaFrame.classList.toggle("is-photo-card", !isHero);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dotCanvas.width = Math.round(frameW * dpr);
    dotCanvas.height = Math.round(frameH * dpr);
    dotCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    settledCanvas.width = dotCanvas.width;
    settledCanvas.height = dotCanvas.height;
    settledCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    settledCtx.clearRect(0, 0, frameW, frameH);

    const sw = Math.min(360, img.naturalWidth);
    const sh = Math.round(sw * aspect);
    sampleCanvas.width = sw;
    sampleCanvas.height = sh;
    sampleCtx.drawImage(img, 0, 0, sw, sh);
    const pixels = sampleCtx.getImageData(0, 0, sw, sh).data;

    const baseCols = isHero ? cfg.heroDotCols : cfg.memoryDotCols;
    const targetCols =
      vw < 480 ? Math.min(122, baseCols) : vw < 760 ? Math.min(144, baseCols) : baseCols;
    const stepX = frameW / targetCols;
    const stepY = stepX * 0.866;
    const rows = Math.floor(frameH / stepY);
    const maxRadius = stepX * (isHero ? 0.56 : 0.58);

    const rng = makeRng(cfg.seed + index * 31);
    const built = [];

    for (let r = 0; r < rows; r++) {
      const y = (r + 0.5) * stepY;
      const ny = y / frameH;
      const offsetX = r % 2 === 1 ? stepX * 0.5 : 0;

      for (let c = 0; c < targetCols; c++) {
        const x = (c + 0.5) * stepX + offsetX;
        if (x > frameW - stepX * 0.2) continue;
        const nx = x / frameW;

        const sx = clamp(Math.round(nx * (sw - 1)), 0, sw - 1);
        const sy = clamp(Math.round(ny * (sh - 1)), 0, sh - 1);
        const idx = (sy * sw + sx) * 4;

        let red = pixels[idx];
        let green = pixels[idx + 1];
        let blue = pixels[idx + 2];
        const rawLum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

        const lx = sampleLuminance(pixels, sw, sh, sx + 1, sy) - sampleLuminance(pixels, sw, sh, sx - 1, sy);
        const ly = sampleLuminance(pixels, sw, sh, sx, sy + 1) - sampleLuminance(pixels, sw, sh, sx, sy - 1);
        const edge = Math.min(1, Math.hypot(lx, ly) * 3.1);

        let mask = 1;
        let faceFocus = 0;

        if (slide.vignette === "eyes") {
          // Soft horizontal oval framing her close-up eyes with crisp eyelashes & iris highlights
          const ex = (nx - 0.5) / 0.53;
          const ey = (ny - 0.5) / 0.55;
          const edgeDist = Math.hypot(ex, ey);
          mask = 1 - smoothstep(0.76, 1.03, edgeDist);
          if (mask <= 0.02) continue;
          faceFocus = Math.exp(-(((nx - 0.56) * (nx - 0.56)) / 0.14 + ((ny - 0.62) * (ny - 0.62)) / 0.12));
        } else if (slide.vignette === "hat") {
          const ex = (nx - 0.5) / 0.51;
          const ey = (ny - 0.49) / 0.55;
          const edgeDist = Math.hypot(ex, ey);
          const vignette = 1 - smoothstep(0.82, 1.04, edgeDist);
          if (vignette <= 0.02) continue;

          const maxCh = Math.max(red, green, blue);
          const minCh = Math.min(red, green, blue);
          const sat = maxCh > 0 ? (maxCh - minCh) / maxCh : 0;
          const distFromHatCenter = Math.hypot((nx - 0.49) / 0.47, (ny - 0.44) / 0.48);
          const skyFade =
            1 -
            smoothstep(0.76, 1.02, distFromHatCenter) *
              smoothstep(0.68, 0.86, rawLum) *
              (1 - smoothstep(0.08, 0.2, sat));
          const topSkyFade =
            1 -
            (1 - smoothstep(0.22, 0.42, ny)) *
              smoothstep(0.84, 0.94, rawLum) *
              (1 - smoothstep(0.07, 0.16, sat)) *
              0.94;
          mask = vignette * skyFade * topSkyFade;
          if (mask < 0.06) continue;

          faceFocus = Math.exp(-(((nx - 0.55) * (nx - 0.55)) / 0.08 + ((ny - 0.49) * (ny - 0.49)) / 0.095));
        }

        const lum = Math.pow(
          clamp(rawLum + faceFocus * (slide.vignette === "eyes" ? 0.06 : 0.095), 0, 1),
          isHero ? 0.84 : 0.92
        );
        const radiusFactor = clamp(
          (isHero ? 0.15 + lum * 0.85 : 0.28 + lum * 0.72) * (0.94 + edge * 0.2),
          0.08,
          1.0
        );
        const radius = maxRadius * radiusFactor * (isHero ? 0.5 + 0.5 * Math.sqrt(mask) : 1);
        if (radius < 0.34) continue;

        let dotColor;
        let alpha = clamp((isHero ? 0.3 + lum * 0.7 : 0.52 + lum * 0.48) * mask, 0.08, 0.99);

        if (cfg.colorMode === "pearl") {
          dotColor = "rgb(247,232,227)";
          alpha = clamp((0.2 + lum * 0.8) * mask, 0.06, 0.97);
        } else {
          const lift = isHero
            ? 1.03 + (1 - rawLum) * 0.12 + faceFocus * 0.1 + edge * 0.08
            : 1.0 + (1 - rawLum) * 0.08;
          red = clamp(red * lift * 0.91 + 249 * 0.09, 0, 255);
          green = clamp(green * lift * 0.91 + 229 * 0.09, 0, 255);
          blue = clamp(blue * lift * 0.91 + 224 * 0.09, 0, 255);
          dotColor = `rgb(${Math.round(red)},${Math.round(green)},${Math.round(blue)})`;
        }

        const cx = slide.vignette === "eyes" ? 0.58 : isHero ? 0.55 : 0.5;
        const cy = slide.vignette === "eyes" ? 0.65 : isHero ? 0.49 : 0.38;
        const centerDist = Math.hypot((nx - cx) * 1.1, (ny - cy) * 1.0);
        const revealAt = clamp(centerDist * (isHero ? 0.52 : 0.45) + rng() * (isHero ? 0.46 : 0.4), 0, 0.95);

        built.push({
          x,
          y,
          r: radius,
          color: dotColor,
          alpha,
          revealAt,
          driftX: (rng() - 0.5) * (isHero ? 18 : 12),
          driftY: (rng() - 0.5) * (isHero ? 18 : 12) + 4,
        });
      }
    }

    built.sort((a, b) => a.revealAt - b.revealAt);
    dots = built;
    settledIdx = 0;
  }

  function slideUsesPhotoOverlay(index) {
    const slide = slides[index];
    if (!slide) return false;
    return !slide.alwaysDots && !forceDotsMode;
  }

  function slideDurations(index) {
    const slide = slides[index];
    if (!slide) return { dotSec: 4, totalSec: 6 };
    if (slide.alwaysDots || forceDotsMode) {
      const dotSec = slide.alwaysDots ? cfg.heroIntroSeconds : Math.max(2.6, cfg.slideDotSeconds + 0.8);
      return { dotSec, totalSec: dotSec + 2.8 };
    }
    return { dotSec: cfg.slideDotSeconds, totalSec: cfg.slideDotSeconds + cfg.slideHoldSeconds };
  }

  function updateModeButton() {
    const slide = slides[currentIndex];
    if (!slide) return;
    if (slide.alwaysDots) {
      modeBtn.hidden = true;
    } else {
      modeBtn.hidden = false;
      modeLabel.textContent = forceDotsMode ? "Photo" : "Dots";
    }
  }

  function updatePlayButton() {
    pauseIcon.hidden = isPaused;
    playIcon.hidden = !isPaused;
    playLabel.textContent = isPaused ? "Play" : "Pause";
  }

  function updateProgressUI(fraction) {
    for (let i = 0; i <= slides.length; i++) {
      const seg = progressSegs[i];
      const fill = progressFills[i];
      if (i < currentIndex) {
        seg.classList.add("is-done");
        fill.style.width = "100%";
      } else if (i === currentIndex) {
        seg.classList.remove("is-done");
        fill.style.width = `${clamp(fraction * 100, 0, 100)}%`;
      } else {
        seg.classList.remove("is-done");
        fill.style.width = "0%";
      }
    }
  }

  function renderSlide(index, { resetClock = true } = {}) {
    currentIndex = clamp(index, 0, slides.length - 1);
    const slide = slides[currentIndex];
    if (!slide) return;

    if (resetClock) {
      slideElapsedSec = 0;
      captionShown = false;
      photoShown = false;
      storyCaption.classList.remove("is-visible");
      mediaFrame.classList.remove("show-photo");
    }

    memoryPhoto.src = slide.src;
    memoryPhoto.alt = slide.caption || slide.tag;
    storyLabel.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}  ·  ${slide.tag}`;
    storyCaption.textContent = slide.caption;

    buildDotsForSlide(currentIndex);
    updateModeButton();
    updateProgressUI(0);

    if (!slideUsesPhotoOverlay(currentIndex)) {
      mediaFrame.classList.remove("show-photo");
      photoShown = false;
    }

    lastFrameMs = performance.now();
    if (!storyRAF) storyRAF = requestAnimationFrame(tickStory);
  }

  function tickStory(nowMs) {
    if (activeScreen !== "story") {
      storyRAF = 0;
      return;
    }

    const dt = lastFrameMs ? Math.min(0.08, (nowMs - lastFrameMs) / 1000) : 0;
    lastFrameMs = nowMs;

    const { dotSec, totalSec } = slideDurations(currentIndex);
    if (!isPaused || slideElapsedSec < dotSec) {
      slideElapsedSec += dt;
    }

    const progress = clamp(slideElapsedSec / Math.max(0.4, dotSec), 0, 1);
    const fadeWindow = 0.14;

    if (dots.length) {
      while (settledIdx < dots.length && dots[settledIdx].revealAt + fadeWindow <= progress) {
        const d = dots[settledIdx++];
        settledCtx.globalAlpha = d.alpha;
        settledCtx.fillStyle = d.color;
        settledCtx.beginPath();
        settledCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        settledCtx.fill();
      }
      settledCtx.globalAlpha = 1;

      dotCtx.clearRect(0, 0, frameW, frameH);
      dotCtx.drawImage(settledCanvas, 0, 0, frameW, frameH);

      for (let i = settledIdx; i < dots.length; i++) {
        const d = dots[i];
        if (d.revealAt > progress) break;
        const p = clamp((progress - d.revealAt) / fadeWindow, 0, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        const px = d.x + d.driftX * (1 - ease);
        const py = d.y + d.driftY * (1 - ease);
        const pr = d.r * (0.4 + 0.6 * ease);
        dotCtx.globalAlpha = d.alpha * ease;
        dotCtx.fillStyle = d.color;
        dotCtx.beginPath();
        dotCtx.arc(px, py, pr, 0, Math.PI * 2);
        dotCtx.fill();
      }

      if (progress > 0.85 && !photoShown) {
        const base = Math.floor(nowMs / 110);
        for (let k = 0; k < 34; k++) {
          const idx = (base * 79 + k * 997) % dots.length;
          const d = dots[idx];
          const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.004 + k * 1.9);
          dotCtx.globalAlpha = 0.24 * pulse * d.alpha;
          dotCtx.fillStyle = cfg.ink;
          dotCtx.beginPath();
          dotCtx.arc(d.x, d.y, d.r * 1.18, 0, Math.PI * 2);
          dotCtx.fill();
        }
      }
      dotCtx.globalAlpha = 1;
    }

    if (slideUsesPhotoOverlay(currentIndex) && !photoShown && slideElapsedSec >= dotSec * 0.9) {
      photoShown = true;
      mediaFrame.classList.add("show-photo");
    }

    if (!captionShown && slideElapsedSec >= Math.min(1.1, dotSec * 0.55)) {
      captionShown = true;
      storyCaption.classList.add("is-visible");
    }

    updateProgressUI(slideElapsedSec / totalSec);

    if (cfg.autoAdvance && !isPaused && slideElapsedSec >= totalSec) {
      if (currentIndex + 1 < slides.length) {
        renderSlide(currentIndex + 1, { resetClock: true });
      } else {
        showFinale();
        storyRAF = 0;
        return;
      }
    }

    storyRAF = requestAnimationFrame(tickStory);
  }

  // ---------- Screen Switching ----------
  function showOnlyScreen(name) {
    activeScreen = name;
    document.body.classList.toggle("is-story", name === "story");
    document.body.classList.toggle("is-finale", name === "finale");

    const map = {
      intro: introScreen,
      lock: lockScreen,
      story: storyScreen,
      finale: finaleScreen,
    };
    Object.entries(map).forEach(([key, el]) => {
      const active = key === name;
      el.classList.toggle("screen--active", active);
      el.setAttribute("aria-hidden", active ? "false" : "true");
    });

    if (name === "intro") {
      noIsFree = false;
      noDodges = 0;
      yesBtn.style.transition = "none";
      yesBtn.style.setProperty("--yes-scale", "1");
      void yesBtn.offsetWidth;
      yesBtn.style.transition = "";
      introSubline.textContent = cfg.subline;
      attemptHint.textContent = "";
      dockNoBesideYes();
    } else {
      noBtn.classList.add("is-hidden");
    }
  }

  function openStoryAt(index = 0, { pausedOnOpen = false } = {}) {
    if (!isUnlocked) {
      openLockScreen();
      return;
    }
    isPaused = pausedOnOpen;
    updatePlayButton();
    showOnlyScreen("story");
    renderSlide(index, { resetClock: true });
  }

  function goToSlide(index) {
    if (!isUnlocked) {
      openLockScreen();
      return;
    }
    if (index < 0) renderSlide(0, { resetClock: true });
    else if (index >= slides.length) showFinale();
    else renderSlide(index, { resetClock: true });
  }

  function showFinale() {
    if (!isUnlocked) {
      openLockScreen();
      return;
    }
    finaleScreen.scrollTop = 0;
    showOnlyScreen("finale");
  }

  // ---------- Controls & Gestures ----------
  yesBtn.addEventListener("click", () => {
    openLockScreen();
  });
  prevBtn.addEventListener("click", () => goToSlide(currentIndex - 1));
  nextBtn.addEventListener("click", () => goToSlide(currentIndex + 1));

  playBtn.addEventListener("click", () => {
    isPaused = !isPaused;
    updatePlayButton();
    lastFrameMs = performance.now();
  });

  modeBtn.addEventListener("click", () => {
    const slide = slides[currentIndex];
    if (!slide || slide.alwaysDots) return;
    forceDotsMode = !forceDotsMode;
    updateModeButton();
    if (forceDotsMode) {
      mediaFrame.classList.remove("show-photo");
      photoShown = false;
    } else {
      photoShown = true;
      mediaFrame.classList.add("show-photo");
    }
  });

  storyStartBtn.addEventListener("click", () => showOnlyScreen("intro"));
  finaleStartBtn.addEventListener("click", () => showOnlyScreen("intro"));
  replayAllBtn.addEventListener("click", () => {
    forceDotsMode = false;
    openStoryAt(0, { pausedOnOpen: false });
  });

  // Swipe left/right on phone
  let touchStartX = null;
  storyStage.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
    },
    { passive: true }
  );
  storyStage.addEventListener(
    "touchend",
    (e) => {
      if (touchStartX == null) return;
      const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchStartX;
      const dx = endX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 48) {
        if (dx < 0) goToSlide(currentIndex + 1);
        else goToSlide(currentIndex - 1);
      }
    },
    { passive: true }
  );

  window.addEventListener("keydown", (e) => {
    if (activeScreen === "story") {
      if (e.key === "ArrowRight") goToSlide(currentIndex + 1);
      else if (e.key === "ArrowLeft") goToSlide(currentIndex - 1);
      else if (e.key === " ") {
        e.preventDefault();
        isPaused = !isPaused;
        updatePlayButton();
      } else if (e.key === "Escape") {
        showOnlyScreen("intro");
      }
    } else if ((activeScreen === "finale" || activeScreen === "lock") && e.key === "Escape") {
      showOnlyScreen("intro");
    }
  });

  // Responsive resize
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeAmbient();
      if (activeScreen === "intro") {
        if (noIsFree) {
          const rect = noBtn.getBoundingClientRect();
          const maxX = Math.max(12, window.innerWidth - rect.width - 12);
          const maxY = Math.max(12, window.innerHeight - rect.height - 12);
          noBtn.style.left = `${clamp(rect.left, 12, maxX)}px`;
          noBtn.style.top = `${clamp(rect.top, 12, maxY)}px`;
        }
      } else if (activeScreen === "story") {
        buildDotsForSlide(currentIndex);
        const { dotSec } = slideDurations(currentIndex);
        if (slideElapsedSec >= dotSec * 0.9) {
          while (settledIdx < dots.length) {
            const d = dots[settledIdx++];
            settledCtx.globalAlpha = d.alpha;
            settledCtx.fillStyle = d.color;
            settledCtx.beginPath();
            settledCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            settledCtx.fill();
          }
          settledCtx.globalAlpha = 1;
          dotCtx.clearRect(0, 0, frameW, frameH);
          dotCtx.drawImage(settledCanvas, 0, 0, frameW, frameH);
        }
      }
    }, 90);
  });

  dockNoBesideYes();
})();
