# Desarrollo
- `app/page.tsx`: interfaz y exportación.
- `app/globals.css`: estilos y temas.
- `lib/motor.js`: dibujo. Para añadir una forma, agrega una entrada en `X` y su nombre en `LOOKS`. El parámetro `t` debe usarse con periodo 1 para que el loop no salte.
- `.github/workflows/deploy.yml`: compila y publica en cada push a `main`.
