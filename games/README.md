# Juegos

Colección minimalista de **12 juegos** de lógica, cálculo y habilidad para navegador. Sin dependencias externas, sin anuncios y sin rastreadores.

**Live:** https://rgdlr.github.io/games/

## Catálogo

| Juego | Tipo | Progresión |
| --- | --- | --- |
| [2048](./2048/) | Fusión | Infinito |
| [Cateno](./cateno/) | Reacciones en cadena | Infinito |
| [Stack Merge](./stack-merge/) | Apilar y fusionar | Infinito |
| [Sort](./sort/) | Clasificación | Infinito (procedural con semilla) |
| [Tetris](./tetris/) | Encaje de piezas | Niveles cada 10 líneas |
| [Flow Free](./flow-free/) | Conectar parejas | Infinito (procedural, `5×5` → `7×7`) |
| [Connect](./connect/) | Un solo trazo | Infinito (procedural, euleriano) |
| [Cifras](./cifras/) | Cálculo exacto | Rondas infinitas (`Fácil` → `Difícil`) |
| [Maze](./maze/) | Laberintos | Infinito (procedural con semilla) |
| [Make 24](./make-24/) | Cálculo mental | Rondas infinitas sin repetición cercana |
| [KenKen](./kenken/) | Jaulas numéricas | Infinito (`3×3` → `5×5`) |
| [Futoshiki](./futoshiki/) | Desigualdades | Infinito (`4×4` → `6×6`) |

## Características

- HTML, CSS y módulos ES nativos (cero compilación).
- Diseño mobile-first con modo claro y oscuro OLED automático (`shared.css`).
- Persistencia local en `localStorage` para partidas en curso y récords.
- Accesibilidad con soporte de teclado, foco visible, `prefers-reduced-motion` y símbolos adicionales en juegos de color.
- Política de seguridad de contenido (CSP) estricta y `Referrer-Policy` en todas las páginas.

## Desarrollo local

```bash
python3 -m http.server 8080
```

Abre `http://localhost:8080` en el navegador.
