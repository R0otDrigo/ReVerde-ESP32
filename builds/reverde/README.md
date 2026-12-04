# ReVerde Amazonía · pitch ISC 2027

Página de presentación con scroll (5 min). Todo funciona sin internet.

## Presentar

- **Doble clic en `index.html`** (Chrome o Edge). No necesita servidor ni internet.
- Si el navegador bloquea algo, usa el servidor local: `npm run serve` y abre http://localhost:4500
- Pantalla completa: F11.

| Tecla | Acción |
|---|---|
| `→` `↓` `Espacio` `AvPág` | siguiente paso |
| `←` `↑` `Shift+Espacio` `RePág` | paso anterior |
| `N` | notas del presentador (guion + tiempo por acto) |
| `P` o botón **Reproducir** | avanza solo por toda la página (~5 min). Otra vez = pausa |
| `Inicio` / `Fin` | ir al principio / al cierre |

Los nombres de los actos en la línea divisoria también se pueden clicar.

Video de respaldo: abre la página, pantalla completa, inicia la grabación en OBS y pulsa **Reproducir**.

## Completar antes del concurso

- Logo: guarda `assets/novita-logo.svg` (hasta entonces se ve un recuadro con "Novita Tech").
- Busca `[` en `index.html`: integrantes, entrevistas, evidencia, costos `[S/ __]`, piloto, contacto. Los corchetes quedan visibles a propósito.
- Las notas del presentador están en `index.html` dentro de cada `<template class="note">`.

## Editar

- Textos: `index.html`. Estilos: `style.css`.
- 3D y modo presentación: `src/app.js`; pantallas del celular: `src/screens.js`; terreno y zonas: `src/field.js`.
- Tras cambiar `src/`, recompila: `npm install` (una vez) y `npm run build` → genera `app.js`.
- `scrollcraft.js/.css` es el motor de scroll-craft: no se edita.
