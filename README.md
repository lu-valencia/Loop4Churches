# Loop4Churches

Fondos animados en loop con letras para proyectar. Todo ocurre en el navegador.

- 29 formas de luz, 4 acabados y 11 paletas editables con mezcla
- Letras incluidas o propias, logo o marco encima
- Exportación en 16:9 (1920×1080) o 9:16 (1080×1920)

## Usar en local
Necesitas Node.js 20 o superior.
```bash
npm ci
npm run dev
```
Abre http://localhost:3000.

## Publicar en GitHub Pages
1. Crea un repositorio público vacío en GitHub.
2. Con GitHub Desktop (**File → Add local repository**) o por terminal, dentro de esta carpeta:
```bash
git init
git add .
git commit -m "Primera versión"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/loop4churches.git
git push -u origin main
```
3. En el repositorio: **Settings → Pages → Source: GitHub Actions**.
4. En **Actions**, ejecuta «Publicar en GitHub Pages» (o vuelve a lanzarlo si falló antes del paso 3).

Quedará en `https://TU-USUARIO.github.io/loop4churches/`.

Más información: [guía de uso](docs/GUIA.md) y [desarrollo](docs/DESARROLLO.md).
