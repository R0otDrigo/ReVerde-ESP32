# BRIEF · ReVerde Amazonía (ISC 2027)

**Self-authored under explicit creative delegation.** The team (Novita Tech, UNSA) handed a complete brief in one message and said not to interview again. Everything below is either their words (marked "brief") or a decision I made inside that delegation (marked "decided").

## The eight topics

1. **Vibe, references.** Brief: "Render de producto estilizado: formas limpias con bordes suaves, materiales mate, luz de estudio suave, sombras de contacto, sin texturas fotográficas." Decided references: a field notebook from a soil lab, an industrial-design product sheet, a topographic map.
2. **Journey, in their words.** Brief: Parte A el problema en corto, Parte B el prototipo en uso ("el corazón de la página"), Parte C el pitch que pide la rúbrica. Acts A1 to C8 exactly as listed in the brief.
3. **Energy curve.** Decided: medium and tense in A, calm and close in B1 to B3, loudest at B4, steady and practical B5 to B9, warm in B10, calm and confident in C, one held resolve at C8.
4. **Feelings and the one moment.** Brief, see curve below. The moment: the scan line crossing the terrain and splitting grey soil into red, yellow and green zones.
5. **What no other site does.** Brief: "el barrido de escaneo", a line of light that sweeps the 3D terrain at the speed of your hand and paints zones that retreat if you scroll back.
6. **Distance from premium-minimal.** Decided: "Dense, field-practical". Paper text side with real data and sources, dark product stage. No luxury restraint, no AI gloss.
7. **One world or scenes?** Decided from the brief's split stage: one persistent 3D stage that never cuts, beside a paper column that advances in chapters. Not worldflight (no clip chain; the world is real-time).
8. **Assets.** Brief: none except the Novita Tech logo at `assets/novita-logo.svg` (placeholder until delivered). Everything 3D is procedural, so no generation spend.

## Step 1 answers

- **What is it, for whom.** A 5 minute pitch page for the ISC 2027 jury, presented on a projector, that shows the ReVerde prototype working.
- **What the visitor must believe.** Brief: "Si sabes usar WhatsApp, sabes usar ReVerde: clavas, presionas y la app te dice qué hacer en tu terreno esta semana."
- **What the visitor does next.** Support the pilot. One label, used on the close: "Apoyar el piloto" (the ask: mentoría, un laboratorio aliado, una comunidad).
- **What exists.** Logo (pending), palette, two fonts. No photos.
- **Art direction.** Brief overrides worlds.md's photographic default: stylized product render, real-time Three.js.

## Journey (beats)

1. Recognition: this is a real place in Madre de Dios, half forest, half sand.
2. Tension: the forest turns into pools; real numbers, real sources.
3. Turn: today recovery is slow and blind.
4. Substance: a probe and an app, used step by step (B1 to B10).
5. Proof: viability, team, evidence, costs (C1 to C7).
6. Commitment: the ask, at the satellite view (C8).

## Grammar

**Split stage** (uniqueness.md §2.7), stage/argument variant. Left: paper column with the argument (45%). Right: the 3D stage (55%) that never cuts. Both sides carry real content the whole way. The divider is the chrome: it holds the act names and progress. Close is the collapse: the paper column leaves, the stage takes the full width as the camera rises to the satellite view, and the ask lives on the stage. Why the others lost: filmic one-shot hides the product behind a film; chaptered editorial has no place for a live object; live surface would drop the terrain; continuous world needs a clip chain and has no room for rubric text; poster, gallery and cutlist cannot hold a 5 minute argument with a product demo.

## Signature move

**El barrido de escaneo.** A light wall crosses the terrain on the act's scroll progress. Behind it the grey soil splits into zones with drawn borders; in front it stays grey. Scrolling back pulls the colour back with the line. Pure function of scroll, coded in the page shader.

## Feeling curve (one line per act)

| Act | Feeling | What causes it |
|---|---|---|
| A1 Portada | Orientation | Satellite view drops to a parcel, half forest half sand |
| A2 El problema | Inquietud | Trees vanish in waves, turbid pools open; three sourced numbers |
| A3 Por qué falla | Frustración | Slow, blind, unprovable. Camera hovers over dead pools |
| B1 El dispositivo | Curiosidad | The probe appears, turns, opens into its parts, closes |
| B2 Conectar | Alivio | QR, Bluetooth rings, "Conectado". Nothing to configure |
| B3 Tu terreno | Pertenencia | Walking the edge draws your parcel; public data arrives by itself |
| B4 Escaneo (PEAK) | ASOMBRO | Silence, then the scan line paints the terrain |
| B5 Medir | Control | Stake, press, three pulses, a light, data to the phone |
| B6 Subir | Tranquilidad | Sync to the cloud, simple charts |
| B7 Mapa | Claridad | Three views of the same map; hatched gaps ask for one more point |
| B8 Qué hacer | Confianza | One card per zone: what, when, how sure |
| B9 Mercurio | Responsabilidad | A sample bag with a QR; a lab, not a promise |
| B10 El tiempo | Esperanza | Zones turn green, trees return, water clears |
| C1 a C7 | Convicción | Who exists, who pays, costs, impact, evidence, team, next steps |
| C8 Cierre | Resolución | The stage takes the page; the ask holds on the satellite view |

Adjacent acts never share a feeling inside A and B. C1 to C7 share "conviction" on purpose: the rubric section is one argument, so each act has a distinct sub-feeling (recognition of others, sustainability, accessibility, measurability, honesty, pride, readiness) and a short span.

## Peak

"The line passed over the land and it lit up in colours, and when I scrolled back the colours went away with it." Lives in B4. Largest span on the page (4.2 vh vs 3.0 next). The act before it ends with its text retiring and the camera rising in silence.

## Tell-someone sentence

"It's the site where you watch a farmer's phone scan a mined hectare and paint it red, yellow and green."

## Authored silence

- End of B3 into the first quarter of B4: no copy, the camera rises over a greyed terrain. Not dead scroll: the stage state changes (camera, grey level).

## Score

| Beat | Device | Why |
|---|---|---|
| A1 | stage descent + kinetic h1 (greet) | Orientation from orbit, copy already there |
| A2 | stage wave + cues per stat | Numbers arrive one by one with sources |
| A3 | cues, three lines | Short argument, three hits |
| B1 | exploded product + labels | Curiosity needs the inside |
| B2..B10 | phone CanvasTexture + world state | The prototype is the argument |
| B4 | signature sweep (shader) | Peak |
| C1..C7 | paper flow, `data-sc-in` lists | Reads like a document; the stage calms |
| C8 | collapse | Split stage ending |

## Honesty rules (from brief, enforced in copy)

Device does not measure mercury (lab, QR bag). Never "eliminamos el mercurio". Recommendations are expert rules; AI improves with data. Colour and nutrients are estimates. Public sources are references. App screens are a prototype; sample values in brackets. Never "somos los primeros". Blanks `[___]` stay visible for the team.
