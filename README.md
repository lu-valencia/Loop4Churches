# Loop4Churches

Fondos animados en loop para proyectar letras en pantallas de cualquier dimensión.
Interfaz en español, tipografía Archivo, tema claro/oscuro.

## Requisitos
- Node.js 18 o superior

## Uso en local
```bash
npm install
npm run dev
```
Abre http://localhost:3000 en Chrome o Edge.

## Compilar para producción
```bash
npm run build
npm start
```

## Funciones
- 10 formas de luz (rayos divinos, haces diagonales, cortina, marco, niebla, óculo, vidrio, barrido, horizonte, bokeh)
- 10 paletas editables (2 a 8 colores) y mezcla entre paletas
- Controles de movimiento y acabado: duración del loop, velocidad, amplitud, tamaño, posición, grano, viñeta
- Dimensiones: presets 16:9, 4:3, 9:16, 1:1 y personalizado (ancho × alto en px)
- Vista previa de letras (muro, palabra por palabra, contorno) con botón de mayúsculas
- Exportación del loop como WebM (o MP4 según el navegador) a la resolución elegida
- Tema claro/oscuro conmutables; se recuerda la preferencia

## Estructura
```
app/
  layout.tsx    — raíz, carga la fuente Inter y el tema inicial
  page.tsx      — editor completo (motor de canvas + interfaz)
  globals.css   — estilos claro/oscuro
```
