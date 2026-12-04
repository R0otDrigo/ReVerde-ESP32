# ReVerde Amazonía · presentación 3D (v2)

Abrir: doble clic en `index.html` (funciona sin internet; mejor en Chrome o Edge, con la ventana a pantalla completa F11).

## Teclas
- → ↓ rueda o clic en ›: siguiente escena · ← ↑: anterior
- Espacio o ▶: reproducir / pausar (modo automático, ~5 min 04 s)
- Inicio: volver al título · Fin: última escena
- N: notas del presentador (guion con tiempos) · M: lista de escenas
- Durante la intro, cualquier tecla o clic la salta.

## Qué completar
- Logos: los cuatro SVG de `assets/` (`novita-logo.svg`, `novita-logo-dark.svg`, `technovita-icon.svg`, `technovita-logo-tagline.svg`) son provisionales. Reemplázalos por los archivos reales con el mismo nombre.
- Contacto: llena `const CONTACTO = ''` al inicio de `src/main.js` y ejecuta `npm run build`. Si queda vacío, no se muestra.
- Piloto Terreno Semilla: falta la familia que se sume.
- Las notas del presentador (tecla N) están en los `<template class="note">` de cada escena y dicen quién habla.

## Editar el 3D
Código en `src/` (chacra.js, device.js, screens.js, main.js). Después de editar:
```
npm install
npm run build
```
Créditos y licencias: `assets/CREDITOS.txt`.
