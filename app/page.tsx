"use client";

import { useEffect, useRef, useState } from "react";
import { createMotor, LOOKS, PALETTES } from "../lib/motor";
import Biblioteca, { Fondo, useBiblioteca } from "./biblioteca";

const pals = PALETTES as Record<string, string[]>;
const looks = LOOKS as string[][];
const FONTS = ["Montserrat", "Oswald", "Playfair Display", "Bebas Neue", "Anton", "Cinzel", "Lora", "Pacifico", "Dancing Script"];
const START = {
  look: "Rayos", fin: "no", colors: pals["Océano"], mixWith: "Violeta", mix: 0, zones: false,
  dur: 20, speed: 2, amp: 100, scale: 110, sx: 0, sy: 0, post: 0, grain: 20, vig: 50,
  words: "Santo\nPríncipe de paz\nRey de reyes\nAlfa y Omega\nEmmanuel",
  textStyle: "muro", font: "Montserrat", textSpeed: 1, caps: true, fill: false, vertical: false,
};
type Cfg = typeof START;

const longHex = (h: string) => (h.length === 4 ? "#" + [...h.slice(1)].map((d) => d + d).join("") : h);

function table(cfg: Cfg, all: Record<string, string[]> = pals) {
  const row = (list: string[]) => {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 1;
    const x = c.getContext("2d")!;
    const gr = x.createLinearGradient(0, 0, 256, 0);
    list.forEach((k, i) => gr.addColorStop(i / (list.length - 1), k));
    x.fillStyle = gr; x.fillRect(0, 0, 256, 1);
    return Array.from(x.getImageData(0, 0, 256, 1).data);
  };
  const b = row(all[cfg.mixWith] ?? cfg.colors);
  return row(cfg.colors).map((n, i) => n + (b[i] - n) * (cfg.mix / 100));
}

const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

export default function Home() {
  const [cfg, setCfg] = useState<Cfg>(START);
  const [tab, setTab] = useState("Forma");
  const [fonts, setFonts] = useState(FONTS);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [recording, setRecording] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [status, setStatus] = useState("");
  const cvRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ cfg, lut: [] as number[], over: null as HTMLImageElement | null, t0: 0 });
  live.current.cfg = cfg;

  const lib = useBiblioteca();
  const all: Record<string, string[]> = { ...pals, ...lib.propias };
  const nameOf = (c: string[]) => Object.keys(all).find((n) => all[n].join() === c.join());

  const save = (c: Cfg) => {
    const cv = canvas(192, c.vertical ? 341 : 108);
    createMotor(cv, canvas(cv.width, cv.height))(0.13, { ...c, textStyle: "no", grain: 0 }, table(c, all), null);
    const look = looks.find(([id]) => id === c.look)?.[1] ?? c.look;
    const item: Fondo = {
      id: String(Date.now()), nombre: `${look} ${c.vertical ? "9:16" : "16:9"}`,
      fecha: new Date().toLocaleDateString("es-CO"), paleta: nameOf(c.colors) ?? "Sin nombre",
      mini: cv.toDataURL("image/jpeg", 0.7), cfg: c,
    };
    lib.guardarFondos((a) => [item, ...a]);
    setStatus("Guardado en la biblioteca.");
  };

  const set = <K extends keyof Cfg>(k: K, v: Cfg[K]) => setCfg((c) => ({ ...c, [k]: v }));

  useEffect(() => {
    live.current.lut = table(cfg, all);
  }, [cfg.colors, cfg.mixWith, cfg.mix, lib.propias]);

  // Miniaturas reales de cada forma con la paleta actual
  useEffect(() => {
    const id = setTimeout(() => {
      const cv = canvas(192, 108);
      const draw = createMotor(cv, canvas(192, 108));
      const lut = table(cfg, all);
      setThumbs(Object.fromEntries(looks.map(([look]) => {
        draw(0.13, { ...START, look, grain: 0, vig: 0, textStyle: "no" }, lut, null);
        return [look, cv.toDataURL("image/jpeg", 0.8)];
      })));
    }, 250);
    return () => clearTimeout(id);
  }, [cfg.colors, cfg.mixWith, cfg.mix, lib.propias]);

  useEffect(() => {
    const cv = cvRef.current!;
    const lc = canvas(640, 360);
    const draw = createMotor(cv, lc);
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const { cfg: c, lut, over, t0 } = live.current;
      const w = c.vertical ? 1080 : 1920, h = c.vertical ? 1920 : 1080;
      if (cv.width !== w || cv.height !== h) {
        cv.width = w; cv.height = h; lc.width = w / 3; lc.height = h / 3;
      }
      let t = (Math.max(0, now - t0) / 1000) % c.dur;
      if (c.post) t = Math.floor(t * c.post) / c.post;
      draw(t / c.dur, c, lut, over);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    document.fonts.load(`700 40px "${cfg.font}"`);
  }, [cfg.font]);

  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("l4c-theme", next); } catch {}
  };

  const record = (vertical: boolean) => {
    const type = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((x) => MediaRecorder.isTypeSupported(x));
    if (!type) return setStatus("Tu navegador no permite grabar video.");
    setChoosing(false); setRecording(true); set("vertical", vertical);
    setStatus("Grabando un loop completo. No cambies de pestaña.");
    const dur = cfg.dur * 1000;
    // espera a que el lienzo tome el formato elegido
    setTimeout(() => {
      const parts: Blob[] = [];
      const rec = new MediaRecorder(cvRef.current!.captureStream(30), { mimeType: type, videoBitsPerSecond: 12e6 });
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(parts, { type }));
        a.download = `loop4churches-${vertical ? "9x16" : "16x9"}.${type.includes("mp4") ? "mp4" : "webm"}`;
        a.click();
        setRecording(false); save({ ...cfg, vertical }); setStatus("Loop descargado y guardado en la biblioteca.");
      };
      live.current.t0 = performance.now();
      rec.start();
      setTimeout(() => rec.stop(), dur);
    }, 200);
  };

  const surprise = () => {
    const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
    setCfg((c) => ({ ...c, look: pick(looks)[0], colors: pick(Object.values(pals)), speed: 1 + ((Math.random() * 3) | 0), mix: 0 }));
  };

  const slider = (label: string, k: keyof Cfg, min: number, max: number) => (
    <div className="field">
      <label>{label}<span className="val">{cfg[k] as number}</span></label>
      <input type="range" aria-label={label} min={min} max={max} value={cfg[k] as number} onChange={(e) => set(k, +e.target.value)} />
    </div>
  );
  const select = (label: string, k: keyof Cfg, opts: string[][]) => (
    <div className="field">
      <label>{label}</label>
      <select className="select" aria-label={label} value={cfg[k] as string} onChange={(e) => set(k, e.target.value)}>
        {opts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
      </select>
    </div>
  );
  const check = (label: string, k: "caps" | "zones" | "fill") => (
    <label className="check field">
      <input type="checkbox" checked={cfg[k]} onChange={(e) => set(k, e.target.checked)} />{label}
    </label>
  );

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">Loop4Churches</div>
        <div className="topbar-spacer" />
        <button className="btn" onClick={toggleTheme}>Cambiar tema</button>
      </header>
      <main className="workspace">
        <section className="stage">
          <div className="stage-head">
            <div className="dim-tabs">
              {[false, true].map((v) => (
                <button key={String(v)} className={`dim-tab ${cfg.vertical === v ? "active" : ""}`} disabled={recording} onClick={() => set("vertical", v)}>
                  {v ? "Vertical 9:16" : "Horizontal 16:9"}
                </button>
              ))}
            </div>
          </div>
          <div className="canvas-well"><canvas ref={cvRef} id="cv" /></div>
          <div className="actions">
            <button className="btn" onClick={surprise} disabled={recording}>Sorpréndeme</button>
            <button className="btn" onClick={() => setCfg(START)} disabled={recording}>Restablecer</button>
            <span className="status" role="status">{recording && <span className="rec-dot" />}{status}</span>
            {choosing && (
              <>
                <button className="btn" onClick={() => record(false)}>Horizontal 16:9</button>
                <button className="btn" onClick={() => record(true)}>Vertical 9:16</button>
              </>
            )}
            <button className="btn btn-primary" disabled={recording} onClick={() => setChoosing((x) => !x)}>Exportar loop</button>
          </div>
        </section>
        <aside className="sidebar" inert={recording}>
          <div className="tabs" role="tablist">
            {["Forma", "Color", "Movimiento", "Letras", "Biblioteca"].map((n) => (
              <button key={n} role="tab" aria-selected={tab === n} onClick={() => setTab(n)}>{n}</button>
            ))}
          </div>
          <div className="panel" role="tabpanel">
            {tab === "Forma" && (
              <>
                {select("Acabado", "fin", [["no", "Limpio"], ["gotas", "Derretido"], ["lineas", "Líneas de pantalla"], ["espejo", "Reflejo"]])}
                <div className="preset-grid">
                  {looks.map(([id, name]) => (
                    <button key={id} className={`preset ${cfg.look === id ? "active" : ""}`} aria-pressed={cfg.look === id} onClick={() => set("look", id)}>
                      {thumbs[id] ? <img className="thumb" src={thumbs[id]} alt="" /> : <span className="thumb" />}
                      <span>{name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {tab === "Biblioteca" && (
              <Biblioteca lib={lib} colores={cfg.colors} onGuardar={() => save(cfg)}
                onPaleta={(c) => set("colors", c)}
                onAbrir={(f) => { setCfg({ ...START, ...f.cfg }); setStatus(`Abierto: ${f.nombre}`); }} />
            )}
            {tab === "Color" && (
              <>
                <div className="field">
                  <label>Paleta</label>
                  <select className="select" aria-label="Paleta" value={nameOf(cfg.colors) ?? ""} onChange={(e) => set("colors", all[e.target.value])}>
                    <option value="" disabled>Personalizada</option>
                    {Object.keys(all).map((n) => <option key={n}>{n}</option>)}
                  </select>
                </div>
                <div className="swatch-row field">
                  {cfg.colors.map((col, i) => (
                    <input key={i} type="color" aria-label={`Color ${i + 1}`} value={longHex(col)} onChange={(e) => set("colors", cfg.colors.map((c, j) => (j === i ? e.target.value : c)))} />
                  ))}
                </div>
                <button className="mini-btn" disabled={cfg.colors.length >= 8} onClick={() => set("colors", [...cfg.colors, "#ffffff"])}>Añadir color</button>{" "}
                <button className="mini-btn" disabled={cfg.colors.length <= 2} onClick={() => set("colors", cfg.colors.slice(0, -1))}>Quitar color</button>
                {select("Mezclar con", "mixWith", Object.keys(all).map((n) => [n, n]))}
                {slider("Cantidad de mezcla", "mix", 0, 100)}
                {check("Varios colores en movimiento", "zones")}
              </>
            )}
            {tab === "Movimiento" && (
              <>
                {slider("Duración del loop (s)", "dur", 4, 120)}
                {slider("Velocidad", "speed", 1, 8)}
                {slider("Amplitud", "amp", 0, 200)}
                {slider("Tamaño", "scale", 50, 200)}
                {slider("Posición horizontal", "sx", -50, 50)}
                {slider("Posición vertical", "sy", -50, 50)}
                {slider("Stop motion (0 = fluido)", "post", 0, 24)}
                {slider("Grano", "grain", 0, 100)}
                {slider("Viñeta", "vig", 0, 100)}
              </>
            )}
            {tab === "Letras" && (
              <>
                <div className="field">
                  <label>Una frase por línea</label>
                  <textarea className="textarea" aria-label="Frases" rows={5} value={cfg.words} onChange={(e) => set("words", e.target.value)} />
                </div>
                {select("Estilo", "textStyle", [["muro", "Muro con brillo central"], ["fila", "Palabra por palabra"], ["hueco", "Muro en contorno"], ["no", "Sin texto"]])}
                {select("Letra", "font", fonts.map((f) => [f, f]))}
                <div className="field">
                  <label>Sube tu letra (TTF, OTF, WOFF)</label>
                  <input type="file" accept=".ttf,.otf,.woff,.woff2" onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const name = "Mi letra: " + file.name.replace(/\.\w+$/, "").replace(/["\\]/g, "");
                    try {
                      const face = new FontFace(name, await file.arrayBuffer());
                      await face.load();
                      document.fonts.add(face);
                      setFonts((f) => [...new Set([...f, name])]);
                      set("font", name);
                    } catch { setStatus("No se pudo leer esa letra."); }
                  }} />
                </div>
                {slider("Velocidad del texto", "textSpeed", 0, 5)}
                {check("Todo en mayúsculas", "caps")}
                <div className="field">
                  <label>Logo o marco</label>
                  <input type="file" accept="image/*" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return void (live.current.over = null);
                    const img = new Image();
                    img.onload = () => (live.current.over = img);
                    img.src = URL.createObjectURL(file);
                  }} />
                </div>
                {check("Rellenar la pantalla con la imagen", "fill")}
              </>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
