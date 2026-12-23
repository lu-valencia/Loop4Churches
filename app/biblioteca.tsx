"use client";

import { useEffect, useState } from "react";

export type Fondo = { id: string; nombre: string; fecha: string; paleta: string; mini: string; cfg: any };
type Paletas = Record<string, string[]>;

const leer = <T,>(k: string, vacio: T): T => {
  try { return JSON.parse(localStorage.getItem(k) ?? "") as T; } catch { return vacio; }
};

export function useBiblioteca() {
  const [fondos, setFondos] = useState<Fondo[]>([]);
  const [propias, setPropias] = useState<Paletas>({});
  const [error, setError] = useState("");
  useEffect(() => {
    setFondos(leer("l4c-fondos", []));
    setPropias(leer("l4c-paletas", {}));
  }, []);
  const escribir = (k: string, v: unknown) => {
    try { localStorage.setItem(k, JSON.stringify(v)); setError(""); }
    catch { setError("No hay espacio para guardar. Descarga una copia y borra fondos antiguos."); }
  };
  return {
    fondos, propias, error,
    guardarFondos(f: (a: Fondo[]) => Fondo[]) {
      setFondos((a) => { const n = f(a); escribir("l4c-fondos", n); return n; });
    },
    guardarPaletas(f: (a: Paletas) => Paletas) {
      setPropias((a) => { const n = f(a); escribir("l4c-paletas", n); return n; });
    },
  };
}

export default function Biblioteca({ lib, colores, onGuardar, onAbrir, onPaleta }: {
  lib: ReturnType<typeof useBiblioteca>; colores: string[];
  onGuardar: () => void; onAbrir: (f: Fondo) => void; onPaleta: (c: string[]) => void;
}) {
  const [nombre, setNombre] = useState("");
  const grupos = [...new Set(lib.fondos.map((f) => f.paleta))];
  const muestra = (c: string[]) => <span className="muestra" style={{ background: `linear-gradient(90deg, ${c.join(",")})` }} />;

  const respaldar = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ fondos: lib.fondos, paletas: lib.propias })], { type: "application/json" }));
    a.download = "biblioteca-loop4churches.json";
    a.click();
  };
  const restaurar = async (file?: File) => {
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      lib.guardarPaletas((a) => ({ ...a, ...d.paletas }));
      lib.guardarFondos((a) => [...a, ...(d.fondos as Fondo[]).filter((f) => !a.some((x) => x.id === f.id))]);
    } catch { alert("Ese archivo no es una copia de la biblioteca."); }
  };

  return (
    <>
      <button className="btn ancho" onClick={onGuardar}>Guardar el fondo actual</button>
      {lib.error && <p role="alert">{lib.error}</p>}

      <h3>Mis paletas</h3>
      <div className="fila">
        <input className="select" aria-label="Nombre de la paleta" placeholder="Nombre, ej. Fin de año" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button className="btn" disabled={!nombre.trim()} onClick={() => { lib.guardarPaletas((a) => ({ ...a, [nombre.trim()]: colores })); setNombre(""); }}>Guardar colores</button>
      </div>
      {Object.entries(lib.propias).map(([n, c]) => (
        <div className="fila" key={n}>
          <button className="paleta" onClick={() => onPaleta(c)}>{muestra(c)}{n}</button>
          <button className="mini-btn" onClick={() => confirm(`¿Borrar la paleta ${n}?`) && lib.guardarPaletas((a) => { const { [n]: _, ...resto } = a; return resto; })}>Borrar</button>
        </div>
      ))}

      <h3>Mis fondos ({lib.fondos.length})</h3>
      {!lib.fondos.length && <p className="footer-note">Aquí aparecerán los fondos que exportes o guardes.</p>}
      {grupos.map((g) => {
        const lista = lib.fondos.filter((f) => f.paleta === g);
        return (
          <section key={g}>
            <h4>{muestra(lista[0].cfg.colors)}{g} ({lista.length})</h4>
            <div className="preset-grid">
              {lista.map((f) => (
                <div key={f.id}>
                  <button className="preset" onClick={() => onAbrir(f)} title="Abrir en el editor">
                    <img className="thumb" src={f.mini} alt="" />
                    <span>{f.nombre}</span>
                  </button>
                  <div className="val">{f.fecha}</div>
                  <button className="mini-btn" onClick={() => confirm(`¿Borrar ${f.nombre}?`) && lib.guardarFondos((a) => a.filter((x) => x.id !== f.id))}>Borrar</button>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <h3>Copia de seguridad</h3>
      <button className="mini-btn" onClick={respaldar}>Descargar copia</button>
      <label className="field">Restaurar copia<input type="file" accept=".json" onChange={(e) => restaurar(e.target.files?.[0])} /></label>
    </>
  );
}
