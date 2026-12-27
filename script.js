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

  // Dissolving cursor-only web/smoke trail (matches Airmuse Halo FX)
  const canvas = document.getElementById("trail-canvas");
  const ctx = canvas.getContext("2d");
  const fxBtn = document.getElementById("fx-toggle");
  const trail = [];
  const LIFE_MS = 480;
  let fxEnabled = true;
  let lastPt = null;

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
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  });

  function render() {
    const now = performance.now();
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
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
