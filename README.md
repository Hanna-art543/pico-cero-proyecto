# Mapa de carga académica · EPIS UNSA (React + Vite)

Migración del prototipo HTML a React, con el algoritmo separado en `src/core/` (JavaScript puro, sin React).

## Uso
```bash
npm install
npm run dev      # servidor de desarrollo
npm test         # pruebas del núcleo (caso IHC del PDF 2: 42/41/76/45/122 → martes)
npm run build
```

## Estructura
```
src/
  core/        algoritmo: fechas, modelo de carga, costo, Dijkstra, recomendación, encuestas, lectores .txt/.csv (+ pruebas)
  state/       reducer puro, permisos por rol (un solo punto de control), proveedor con persistencia en localStorage
  components/  Layout, Login, gráficos SVG (barras, grafo, mapa de calor), calendario, piezas de UI
  features/    una pantalla por función: Resumen, Registrar (Dijkstra), Encuestas, Carga, Cronograma, Semestres, ...
  data/        archivos .txt de ejemplo (semestre 2026-B, caso del documento, etc.)
```
Usuarios de demostración: elegir rol y usuario en la pantalla de inicio (sin contraseña).
