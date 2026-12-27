(() => {
  const PALETTES = [
    { name: "Titanium Silver", color: "#d6dce3", ink: "#101418" },
    { name: "Midnight Obsidian", color: "#858f9f", ink: "#101418" },
    { name: "Deep Sea Blue", color: "#379cff", ink: "#0d131a" },
    { name: "Royal Champagne", color: "#efbf65", ink: "#18140c" },
    { name: "Emerald Kinetic", color: "#43d6a5", ink: "#0c1714" },
  ];

  const root = document.documentElement;
  const swatches = document.querySelectorAll(".swatch");
  let activeColor = PALETTES[0].color;

  function setPalette(idx) {
    const p = PALETTES[idx] || PALETTES[0];
    activeColor = p.color;
    root.style.setProperty("--accent", p.color);
    root.style.setProperty("--accent-ink", p.ink);
    swatches.forEach((btn, i) => btn.classList.toggle("active", i === idx));
    try {
      localStorage.setItem("airmuse_palette", String(idx));
    } catch {}
  }

  swatches.forEach((btn) => {
    btn.addEventListener("click", () => setPalette(Number(btn.dataset.palette || 0)));
  });

  try {
    const saved = Number(localStorage.getItem("airmuse_palette"));
    if (saved >= 0 && saved < PALETTES.length) setPalette(saved);
  } catch {}

  // Copy SHA-256 buttons
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy || "";
      try {
        await navigator.clipboard.writeText(value);
        const old = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => (btn.textContent = old), 1400);
      } catch {
        btn.textContent = "Unavailable";
      }
    });
  });

  // Dissolving cursor-only web/smoke trail + gentle New Year snowfall
  const canvas = document.getElementById("trail-canvas");
  const ctx = canvas.getContext("2d");
  const fxBtn = document.getElementById("fx-toggle");
  const trail = [];
  const LIFE_MS = 480;
  let fxEnabled = true;
  let lastPt = null;

  const snowflakes = [];
  const SNOW_COUNT = window.innerWidth < 720 ? 28 : 52;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  function makeFlake(randomY = false) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -10 - Math.random() * 40,
      r: 1.0 + Math.random() * 1.7,
      vy: 20 + Math.random() * 30,
      vx: -6 + Math.random() * 12,
      swayAmp: 8 + Math.random() * 14,
      swayFreq: 0.45 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + Math.random() * 0.36,
    };
  }

  for (let i = 0; i < SNOW_COUNT; i++) {
    snowflakes.push(makeFlake(true));
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  window.addEventListener("pointermove", (e) => {
    if (!fxEnabled) return;
    const now = performance.now();
    if (lastPt) {
      const dt = Math.max(8, now - lastPt.t) / 1000;
      const vx = (e.clientX - lastPt.x) / dt;
      const vy = (e.clientY - lastPt.y) / dt;
      if (Math.hypot(e.clientX - lastPt.x, e.clientY - lastPt.y) >= 2) {
        trail.push({ x: e.clientX, y: e.clientY, vx, vy, t: now });
        if (trail.length > 42) trail.shift();
        lastPt = { x: e.clientX, y: e.clientY, t: now };
      }
    } else {
      lastPt = { x: e.clientX, y: e.clientY, t: now };
    }
  });

  fxBtn?.addEventListener("click", () => {
    fxEnabled = !fxEnabled;
    fxBtn.textContent = `Trail FX: ${fxEnabled ? "On" : "Off"}`;
    if (!fxEnabled) {
      trail.length = 0;
    }
  });

  let lastFrame = performance.now();
  function render() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    const w = window.innerWidth;
    const h = window.innerHeight;

    ctx.clearRect(0, 0, w, h);

    // Subtle New Year snowfall
    if (!reducedMotion) {
      ctx.fillStyle = "#eef5ff";
      for (let i = 0; i < snowflakes.length; i++) {
        const f = snowflakes[i];
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(now * 0.001 * f.swayFreq + f.phase) * f.swayAmp) * dt;
        if (f.y > h + 12) {
          Object.assign(f, makeFlake(false));
        } else if (f.x < -16) {
          f.x = w + 12;
        } else if (f.x > w + 16) {
          f.x = -12;
        }
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    while (trail.length && now - trail[0].t > LIFE_MS) trail.shift();

    if (fxEnabled && trail.length >= 2) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const k = (now - b.t) / LIFE_MS;
        const alpha = Math.max(0, Math.pow(1 - k, 1.6));
        ctx.strokeStyle = activeColor;
        ctx.globalAlpha = alpha * 0.42;
        ctx.lineWidth = 1.6 * (1 - 0.5 * k);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x + a.vx * k * 0.04, a.y + a.vy * k * 0.04);
        ctx.lineTo(b.x + b.vx * k * 0.04, b.y + b.vy * k * 0.04);
        ctx.stroke();

        // Soft dissolving puff
        ctx.globalAlpha = alpha * 0.09;
        ctx.fillStyle = activeColor;
        ctx.beginPath();
        ctx.arc(b.x + b.vx * k * 0.08, b.y + b.vy * k * 0.08 - k * 6, 3 + 9 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();
