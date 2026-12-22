# Beats de la casa — Freestyle Lab

Aquí van los beats originales del Freestyle Lab. Se desbloquean cuando el usuario califica 5 raperos.

## Formato
- **M4A (AAC) 256 kbps** o **MP3 320 kbps**, 44.1 kHz, estéreo (guarda el WAV como máster; no se sube).
- Pon un golpe claro (kick) en el tiempo 1: el reproductor usa el primer golpe para saber dónde empieza el loop.
- **Loop exacto de 8 compases en 4/4** (o 16 si quieres más variación).
- **Arranca justo en el tiempo 1**, sin silencio ni intro, y **termina justo al final del último compás**.
- Groove parejo: sin breaks largos, drops ni tags de voz.
- Mezcla con aire: techo -1 dB, alrededor de -12 LUFS, bajos en mono.

## Nombre del archivo
`estilo-bpm-compases.m4a` (o `.mp3`) → por ejemplo `boombap-90-8c.m4a`, `trap-140-8c.m4a`

## Primer paquete (6)
| Estilo | BPM sugerido |
|---|---|
| Boom bap | 85–95 |
| Trap (medio tiempo) | 130–150 |
| Lo-fi | 75–85 |
| Old school | 95–105 |
| Cumbia rap / mexa | 90–100 |
| Libre (oscuro, drill o consciente) | el que quieras |

## Para registrarlos
Copia los archivos en esta carpeta y avisa a Claude con: nombre de cada beat, BPM exacto, compases y estilo.
Se agregan en `HOUSE_BEATS` de `freestyle.js` (y el crédito en `HOUSE_PRODUCER`).

**Después de agregar o cambiar un beat:** corre `node beats/ligero/generar.js`. El sitio usa las copias MP3 de `beats/ligero/`, no los originales de esta carpeta: los `.m4a` actuales traen audio Opus y muchos iPhone no lo abren dentro de los juegos.
