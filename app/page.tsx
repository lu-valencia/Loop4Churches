"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* Datos                                                              */
/* ------------------------------------------------------------------ */

const PALETTES: Record<string, string[]> = {
  Carmesí: ["#050102", "#640415", "#dc1e29", "#fe9683"],
  Océano: ["#01040c", "#0b2766", "#2873e0", "#b4dcff"],
  Bosque: ["#020702", "#184a1c", "#65b045", "#e2ffc8"],
  Violeta: ["#06020e", "#2c1472", "#6d4cf5", "#e0dcff"],
  Oro: ["#0a0601", "#5a3806", "#d99a2b", "#ffefb5"],
  Plata: ["#050507", "#383e4c", "#9aa2b1", "#ffffff"],
  Atardecer: ["#14041f", "#7b1e6b", "#f0504a", "#ffc15e", "#fff1c9"],
  Aurora: ["#010812", "#0b4f6c", "#18b48f", "#9df25a", "#e8ffd9"],
  Galaxia: ["#030212", "#2a1b6e", "#a02bc4", "#ff5fa2", "#7ee8ff"],
  Navidad: ["#03100a", "#0f5a32", "#b5121b", "#f2c14e", "#ffffff"],
};

const LOOKS = [
  { id: "rayos", name: "Rayos divinos" },
  { id: "haces", name: "Haces diagonales" },
  { id: "cortina", name: "Cortina de luz" },
  { id: "marco", name: "Marco de luz" },
  { id: "niebla", name: "Niebla de color" },
  { id: "oculo", name: "Óculo" },
  { id: "vidrio", name: "Vidrio estriado" },
  { id: "barrido", name: "Barrido" },
  { id: "horizonte", name: "Horizonte" },
  { id: "bokeh", name: "Luces bokeh" },
];

const DIMS = [
  { w: 1920, h: 1080, label: "16:9", name: "Horizontal" },
  { w: 1440, h: 1080, label: "4:3", name: "Clásico" },
  { w: 1080, h: 1920, label: "9:16", name: "Vertical" },
  { w: 1080, h: 1080, label: "1:1", name: "Cuadrado" },
];

const DEFAULT_WORDS = "Santo\nPríncipe de paz\nRey de reyes\nAlfa y Omega\nEmmanuel";

type Cfg = {
  look: string;
  colors: string[];
  mixWith: string;
  mix: number;
  zones: boolean;
  dur: number;
  speed: number;
  amp: number;
  scale: number;
  sx: number;
  sy: number;
  grain: number;
  vig: number;
  words: string;
  textStyle: string;
  textSpeed: number;
  caps: boolean;
  w: number;
  h: number;
};

const DEFAULT_CFG: Cfg = {
  look: "rayos",
  colors: PALETTES.Océano,
  mixWith: "Violeta",
  mix: 0,
  zones: false,
  dur: 20,
  speed: 2,
  amp: 100,
  scale: 110,
  sx: 0,
  sy: 0,
  grain: 20,
  vig: 50,
  words: DEFAULT_WORDS,
  textStyle: "muro",
  textSpeed: 1,
  caps: true,
  w: 1920,
  h: 1080,
};

/* ------------------------------------------------------------------ */
/* Motor de renderizado (adaptado del estudio de luz)                  */
/* ------------------------------------------------------------------ */

const TAU = Math.PI * 2;
const rn = (i: number) => {
  const x = Math.sin(i * 127.1 + 9) * 43758.5;
  return x - Math.floor(x);
};
const mod = (x: number) => ((x % 1) + 1) % 1;
const wv = (x: number) => Math.sin(TAU * x);

function gradientRow(list: string[]) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 1;
  const ctx = c.getContext("2d")!;
  const gr = ctx.createLinearGradient(0, 0, 256, 0);
  list.forEach((k, i) => gr.addColorStop(i / (list.length - 1), k));
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 256, 1);
  return Array.from(ctx.getImageData(0, 0, 256, 1).data);
}

function mixLut(a: number[], b: number[], m: number) {
  return a.map((n, i) => n + (b[i] - n) * m);
}

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

export default function Home() {
  const [cfg, setCfg] = useState<Cfg>(DEFAULT_CFG);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const [tab, setTab] = useState("luz");

  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const lcRef = useRef<HTMLCanvasElement | null>(null);
  const lutRef = useRef<number[]>([]);
  const recRef = useRef<MediaRecorder | null>(null);
  const t0Ref = useRef(performance.now());

  useEffect(() => {
    const t = document.documentElement.dataset.theme as "light" | "dark";
    if (t) setTheme(t);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("l4c-theme", next);
    } catch {}
  };

  const set = <K extends keyof Cfg>(k: K, v: Cfg[K]) =>
    setCfg((c) => ({ ...c, [k]: v }));

  /* recalcular LUT al cambiar colores */
  useEffect(() => {
    lutRef.current = mixLut(
      gradientRow(cfg.colors),
      gradientRow(PALETTES[cfg.mixWith] ?? cfg.colors),
      cfg.mix / 100
    );
  }, [cfg.colors, cfg.mixWith, cfg.mix]);

  /* redimensionar canvas */
  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    cv.width = cfg.w;
    cv.height = cfg.h;
    const lc = lcRef.current!;
    const k = 640 / Math.max(cfg.w, cfg.h);
    lc.width = Math.round(cfg.w * k);
    lc.height = Math.round(cfg.h * k);
  }, [cfg.w, cfg.h]);

  /* bucle de animación */
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const cv = cvRef.current,
        lc = lcRef.current;
      if (!cv || !lc) return;
      const g = cv.getContext("2d")!;
      const l = lc.getContext("2d", { willReadFrequently: true })!;
      const c = cfgRef.current;
      const D = Math.max(4, c.dur);
      const t = ((performance.now() - t0Ref.current) / 1000) % D;
      const p = t / D;

      /* --- capa de luz --- */
      const W = lc.width,
        H = lc.height,
        sp = c.speed,
        a = c.amp / 100;
      l.globalCompositeOperation = "source-over";
      l.globalAlpha = 1;
      l.filter = "none";
      l.fillStyle = "#000";
      l.fillRect(0, 0, W, H);
      l.save();
      l.translate(W * (0.5 + c.sx / 100), H * (0.5 + c.sy / 100));
      const R = Math.min(W, H) * 0.34 * (c.scale / 100);
      const s = Math.sin(p * TAU * sp);
      const gl = l.createRadialGradient(0, 0, 0, 0, 0, R * 2.2);
      gl.addColorStop(0, "#777");
      gl.addColorStop(1, "#000");
      l.fillStyle = gl;
      l.fillRect(-W, -H, W * 2, H * 2);
      l.fillStyle = l.strokeStyle = "#fff";
      l.shadowColor = "#fff";
      l.shadowBlur = R * 0.15;
      l.globalCompositeOperation = "lighter";
      const t2 = p * sp;

      const blob = (x: number, y: number, r: number, al = 1) => {
        const q = l.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, `rgba(255,255,255,${al})`);
        q.addColorStop(1, "rgba(255,255,255,0)");
        l.fillStyle = q;
        l.fillRect(x - r, y - r, r * 2, r * 2);
      };
      const ramp = (
        x0: number, y0: number, x1: number, y1: number,
        st: number[]
      ) => {
        const q = l.createLinearGradient(x0, y0, x1, y1);
        st.forEach((v, i) => q.addColorStop(i / (st.length - 1), `rgba(255,255,255,${v})`));
        l.fillStyle = q;
      };
      const ring = (x: number, y: number, r: number, w: number, al = 1) => {
        l.globalAlpha = al;
        l.lineWidth = w;
        l.beginPath();
        l.arc(x, y, r, 0, TAU);
        l.stroke();
      };

      switch (c.look) {
        case "rayos":
          for (let i = 0; i < 14; i++) {
            const g0 = 0.1 + i * 0.11 + 0.08 * a * wv(t2 + rn(i));
            l.globalAlpha = 0.15 + rn(i) * 0.45;
            l.beginPath();
            l.moveTo(-W, -H);
            for (const d of [0, 0.01 + rn(i + 3) * 0.05])
              l.lineTo(-W + Math.cos(g0 + d) * W * 2, -H + Math.sin(g0 + d) * W * 2);
            l.fill();
          }
          break;
        case "haces":
          l.rotate(-0.5);
          for (let i = 0; i < 45; i++) {
            l.globalAlpha = rn(i) * 0.6;
            l.fillRect((mod(rn(i + 50) + t2 / 4) - 0.5) * W * 1.8, -W, 2 + rn(i + 9) * R * 0.14, W * 2);
          }
          break;
        case "cortina":
          for (let i = 0; i < 14; i++) {
            l.globalAlpha = 0.15 + 0.5 * Math.max(0, wv(t2 + rn(i)));
            l.fillRect((rn(i + 4) - 0.5) * W, -H, i % 4 ? 2 : R * 0.3, H * 2);
          }
          break;
        case "marco": {
          const d = H * (0.3 + 0.05 * wv(t2));
          [
            [0, -H / 2, 0, -H / 2 + d],
            [0, H / 2, 0, H / 2 - d],
            [-W / 2, 0, -W / 2 + d, 0],
            [W / 2, 0, W / 2 - d, 0],
          ].forEach((q) => {
            ramp(q[0], q[1], q[2], q[3], [0.8, 0]);
            l.fillRect(-W / 2, -H / 2, W, H);
          });
          break;
        }
        case "niebla":
          for (let i = 0; i < 5; i++)
            blob(
              W * (rn(i) - 0.5) + R * wv(t2 + rn(i + 1)),
              H * (rn(i + 2) - 0.5) + R * wv(t2 + rn(i + 3)),
              R * 2.2, 0.55
            );
          break;
        case "oculo":
          l.shadowBlur = R * 0.6;
          ramp(0, -R, 0, R, [0.8, 0.35 + 0.2 * wv(t2)]);
          l.beginPath();
          l.arc(0, 0, R * 1.15, 0, TAU);
          l.fill();
          break;
        case "vidrio":
          l.shadowBlur = 0;
          for (let x = -W / 2; x < W / 2; x += 7)
            for (let j = 0; j < 3; j++) {
              l.globalAlpha = 0.1 + 0.5 * Math.max(0, wv((x / W) * 1.5 + t2 + j * 0.3));
              l.fillRect(x, -H / 2 + j * (H / 3) + 5, 4, H / 3 - 10);
            }
          break;
        case "barrido": {
          const x = W * 0.3 * wv(t2);
          ramp(x - W * 0.35, -H * 0.2, x + W * 0.35, H * 0.2, [0, 0.3, 0.8]);
          l.fillRect(-W, -H, W * 2, H * 2);
          break;
        }
        case "horizonte":
          ramp(0, -R, 0, R, [0, 0.2, 0.7 + 0.3 * wv(t2), 0.2, 0]);
          l.fillRect(-W, -R, W * 2, R * 2);
          l.fillStyle = "#fff";
          l.globalAlpha = 1;
          l.fillRect(-W, -1.5, W * 2, 3);
          break;
        case "bokeh":
          for (let i = 0; i < 28; i++) {
            const x = (rn(i) - 0.5) * W + R * 0.2 * wv(t2 + rn(i + 1));
            const y = (rn(i + 2) - 0.5) * H + R * 0.2 * wv(t2 + rn(i + 3));
            l.globalAlpha = 0.12 + 0.3 * rn(i + 4);
            l.beginPath();
            l.arc(x, y, R * (0.12 + rn(i + 5) * 0.25), 0, TAU);
            l.fill();
          }
          break;
      }
      l.restore();

      /* --- mapas de color --- */
      const im = l.getImageData(0, 0, W, H);
      const d = im.data;
      const gn = c.grain * 0.6;
      const lut = lutRef.current;
      const zones = c.zones;
      for (let i = 0; i < d.length; i += 4) {
        const n = Math.max(0, Math.min(255, d[i] + (Math.random() - 0.5) * gn)) | 0;
        const j = n * 4;
        if (zones) {
          const q =
            ((i / 4) % W) / W + Math.floor(i / 4 / W) / H * 0.5 + p;
          const k = ((8 + 248 * Math.abs((q % 1) * 2 - 1)) | 0) * 4;
          const b = n / 255;
          d[i] = lut[k] * b;
          d[i + 1] = lut[k + 1] * b;
          d[i + 2] = lut[k + 2] * b;
        } else {
          d[i] = lut[j];
          d[i + 1] = lut[j + 1];
          d[i + 2] = lut[j + 2];
        }
      }
      l.putImageData(im, 0, 0);
      g.drawImage(lc, 0, 0, cv.width, cv.height);

      /* --- texto (letras) --- */
      const CW = cv.width,
        CH = cv.height;
      if (c.textStyle !== "no") {
        const words = c.words
          .split("\n")
          .map((x) => (c.caps ? x.trim().toUpperCase() : x.trim()))
          .filter(Boolean);
        if (words.length) {
          g.textBaseline = "middle";
          g.fillStyle = g.strokeStyle = "#fff";
          if (c.textStyle === "fila") {
            const q = p * words.length;
            const i = Math.floor(q) % words.length;
            let n = Math.min(CW, CH) * 0.16;
            g.font = `800 ${n}px Inter, sans-serif`;
            n *= Math.min(1, (CW * 0.9) / g.measureText(words[i]).width);
            g.font = `800 ${n}px Inter, sans-serif`;
            g.textAlign = "center";
            g.globalAlpha = Math.min(1, Math.sin((q % 1) * Math.PI) * 2.5);
            g.fillText(words[i], CW / 2, CH / 2);
            g.globalAlpha = 1;
          } else {
            const h = Math.min(CW, CH) / 20;
            g.font = `700 ${h * 0.85}px Inter, sans-serif`;
            g.textAlign = "left";
            g.lineWidth = 2;
            for (let r = 0, y = h / 2; y < CH; r++, y += h) {
              const unit = words[r % words.length] + "  ";
              const u = g.measureText(unit).width;
              const off = (((p * c.textSpeed * (r % 2 ? -1 : 1)) % 1) + 1) % 1 * u;
              g.globalAlpha =
                0.12 + 0.85 * Math.max(0, 1 - Math.abs(y - CH / 2) / (CH / 2)) ** 1.5;
              for (let x = off - u * 2; x < CW; x += u)
                c.textStyle === "hueco"
                  ? g.strokeText(unit, x, y)
                  : g.fillText(unit, x, y);
            }
            g.globalAlpha = 1;
          }
        }
      }

      /* --- viñeta --- */
      const vgr = g.createRadialGradient(
        CW / 2, CH / 2, Math.min(CW, CH) * 0.3,
        CW / 2, CH / 2, Math.hypot(CW, CH) / 2
      );
      vgr.addColorStop(0, "#0000");
      vgr.addColorStop(1, `rgba(0,0,0,${c.vig / 100})`);
      g.fillStyle = vgr;
      g.fillRect(0, 0, CW, CH);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ---------------------------------------------------------------- */

  const surprise = () => {
    const palNames = Object.keys(PALETTES);
    const pal = PALETTES[palNames[(Math.random() * palNames.length) | 0]];
    setCfg((c) => ({
      ...c,
      look: LOOKS[(Math.random() * LOOKS.length) | 0].id,
      colors: pal,
      speed: 1 + ((Math.random() * 4) | 0),
      scale: 80 + ((Math.random() * 80) | 0),
      mix: Math.random() < 0.4 ? 30 : 0,
    }));
  };

  const exportLoop = useCallback(() => {
    if (recRef.current) return;
    const cv = cvRef.current!;
    const type = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find((x) =>
      MediaRecorder.isTypeSupported(x)
    );
    if (!type) {
      setStatus("Tu navegador no soporta grabación de video.");
      return;
    }
    const parts: Blob[] = [];
    t0Ref.current = performance.now();
    const rec = new MediaRecorder(cv.captureStream(30), {
      mimeType: type,
      videoBitsPerSecond: 12e6,
    });
    recRef.current = rec;
    setRecording(true);
    setStatus("Grabando un loop completo… no cambies de pestaña.");
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(parts, { type }));
      a.download = `loop4churches-${cfgRef.current.w}x${cfgRef.current.h}${
        type.includes("mp4") ? ".mp4" : ".webm"
      }`;
      a.click();
      recRef.current = null;
      setRecording(false);
      setStatus("Loop descargado.");
    };
    rec.start();
    setTimeout(() => recRef.current?.stop(), Math.max(4, cfgRef.current.dur) * 1000);
  }, []);

  const card = (key: string, title: string, children: React.ReactNode) =>
    tab === key && (
      <div className="panel" role="tabpanel" aria-label={title}>{children}</div>
    );

  const slider = (
    label: string,
    key: keyof Cfg,
    min: number,
    max: number,
    unit = ""
  ) => (
    <div className="field">
      <label>
        {label}
        <span className="val">
          {cfg[key] as number}
          {unit}
        </span>
      </label>
      <input
        type="range"
        min={min}
        max={max}
        value={cfg[key] as number}
        disabled={recording}
        onChange={(e) => set(key, +e.target.value as never)}
      />
    </div>
  );

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span>Loop4Churches</span>
        </div>
        <div className="topbar-spacer" />
        <button
          className="icon-btn"
          title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
          onClick={toggleTheme}
        >
          {theme === "dark" ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
            </svg>
          )}
        </button>
      </header>

      <main className="workspace">
        <section className="stage">
          <div className="stage-head">
            <div className="dim-tabs">
              {DIMS.map((d) => (
                <button
                  key={d.label}
                  title={d.name}
                  className={`dim-tab ${cfg.w === d.w && cfg.h === d.h ? "active" : ""}`}
                  disabled={recording}
                  onClick={() => {
                    set("w", d.w);
                    set("h", d.h);
                  }}
                >
                  {d.name} {d.label}
                </button>
              ))}
            </div>
            <div className="custom-dim">
              <span>px</span>
              <input
                type="number"
                value={cfg.w}
                min={200}
                max={3840}
                disabled={recording}
                onChange={(e) => set("w", Math.max(200, Math.min(3840, +e.target.value || 200)))}
              />
              <span>×</span>
              <input
                type="number"
                value={cfg.h}
                min={200}
                max={3840}
                disabled={recording}
                onChange={(e) => set("h", Math.max(200, Math.min(3840, +e.target.value || 200)))}
              />
            </div>
            
          </div>

          <div className="canvas-well">
            <canvas ref={cvRef} id="cv" />
          </div>

          <div className="actions">
            <button className="btn" onClick={surprise} disabled={recording}>
              Sorpréndeme
            </button>
            <button
              className="btn"
              onClick={() => setCfg(DEFAULT_CFG)}
              disabled={recording}
            >
              Restablecer
            </button>
            <button className="btn btn-primary" onClick={exportLoop} disabled={recording}>
              Exportar loop
            </button>
            <span className="status">
              {recording && <span className="rec-dot" />}
              {status}
            </span>
          </div>
        </section>

        <aside className="sidebar">
          <div className="tabs" role="tablist">
            {[["luz", "Forma"], ["color", "Color"], ["mov", "Movimiento"], ["texto", "Letras"]].map(([k, n]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>
            ))}
          </div>
          {card(
            "luz",
            "Forma de luz",
            <div
              className="preset-grid"
              style={{
                "--c1": cfg.colors[0],
                "--c2": cfg.colors[Math.floor(cfg.colors.length / 2)],
                "--c3": cfg.colors[cfg.colors.length - 1],
              } as React.CSSProperties}
            >
              {LOOKS.map((lk) => (
                <button
                  key={lk.id}
                  className={`preset ${cfg.look === lk.id ? "active" : ""}`}
                  disabled={recording}
                  aria-pressed={cfg.look === lk.id}
                  onClick={() => set("look", lk.id)}
                >
                  <span className="thumb" data-look={lk.id} aria-hidden="true" />
                  <span>{lk.name}</span>
                </button>
              ))}
            </div>
          )}

          {card(
            "color",
            "Color",
            <>
              <div className="field">
                <label>Paleta</label>
                <select
                  className="select"
                  value={
                    Object.entries(PALETTES).find(
                      ([, v]) => v.join() === cfg.colors.join()
                    )?.[0] ?? ""
                  }
                  disabled={recording}
                  onChange={(e) => set("colors", PALETTES[e.target.value])}
                >
                  <option value="" disabled>
                    Personalizada
                  </option>
                  {Object.keys(PALETTES).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Colores ({cfg.colors.length})</label>
                <div className="swatch-row">
                  {cfg.colors.map((col, i) => (
                    <input
                      key={i}
                      type="color"
                      value={col}
                      disabled={recording}
                      onChange={(e) => {
                        const next = [...cfg.colors];
                        next[i] = e.target.value;
                        set("colors", next);
                      }}
                    />
                  ))}
                </div>
              </div>
              <button
                className="mini-btn"
                disabled={recording || cfg.colors.length >= 8}
                onClick={() => set("colors", [...cfg.colors, "#ffffff"])}
              >
                + Color
              </button>{" "}
              <button
                className="mini-btn"
                disabled={recording || cfg.colors.length <= 2}
                onClick={() => set("colors", cfg.colors.slice(0, -1))}
              >
                − Color
              </button>
              <div className="field">
                <label>Mezclar con</label>
                <select
                  className="select"
                  value={cfg.mixWith}
                  disabled={recording}
                  onChange={(e) => set("mixWith", e.target.value)}
                >
                  {Object.keys(PALETTES).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </div>
              {slider("Cantidad de mezcla", "mix", 0, 100, "%")}
              <div className="field">
                <label>Reparto del color</label>
                <select
                  className="select"
                  value={cfg.zones ? "zonas" : "brillo"}
                  disabled={recording}
                  onChange={(e) => set("zones", e.target.value === "zonas")}
                >
                  <option value="brillo">Según el brillo</option>
                  <option value="zonas">Varios colores en movimiento</option>
                </select>
              </div>
            </>
          )}

          {card(
            "mov",
            "Movimiento y acabado",
            <>
              <div className="field">
                <label>
                  Duración del loop <span className="val">{cfg.dur} s</span>
                </label>
                <input
                  type="number"
                  className="select"
                  min={4}
                  max={120}
                  value={cfg.dur}
                  disabled={recording}
                  onChange={(e) =>
                    set("dur", Math.max(4, Math.min(120, +e.target.value || 20)))
                  }
                />
              </div>
              {slider("Velocidad", "speed", 1, 8)}
              {slider("Amplitud", "amp", 0, 200, "%")}
              {slider("Tamaño", "scale", 50, 200, "%")}
              {slider("Posición horizontal", "sx", -50, 50)}
              {slider("Posición vertical", "sy", -50, 50)}
              {slider("Grano", "grain", 0, 100)}
              {slider("Viñeta", "vig", 0, 100, "%")}
            </>
          )}

          {card(
            "texto",
            "Letras (vista previa)",
            <>
              <div className="field">
                <label>Letras de ensayo</label>
                <textarea
                  className="textarea"
                  rows={5}
                  value={cfg.words}
                  disabled={recording}
                  onChange={(e) => set("words", e.target.value)}
                />
              </div>
              <div className="field">
                <label>Estilo</label>
                <select
                  className="select"
                  value={cfg.textStyle}
                  disabled={recording}
                  onChange={(e) => set("textStyle", e.target.value)}
                >
                  <option value="muro">Muro con brillo central</option>
                  <option value="fila">Palabra por palabra</option>
                  <option value="hueco">Muro en contorno</option>
                  <option value="no">Sin texto</option>
                </select>
              </div>
              {slider("Velocidad del texto", "textSpeed", 0, 5)}
              <label className="check">
                <input
                  type="checkbox"
                  checked={cfg.caps}
                  disabled={recording}
                  onChange={(e) => set("caps", e.target.checked)}
                />
                Todo en mayúsculas
              </label>
              <p className="footer-note">
                El texto es solo para previsualizar: expórtalo sin texto y
                pon las letras desde ProPresenter u OBS.
              </p>
            </>
          )}
        </aside>
      </main>

      <canvas ref={lcRef} style={{ display: "none" }} />
    </div>
  );
}
