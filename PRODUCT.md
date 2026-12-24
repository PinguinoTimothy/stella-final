# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Jugadores y director de juego (DM) de Pathfinder 1e, ambos con la misma prioridad. Usan la app durante la partida para consultar o anotar algo sin frenar el juego.

## Product Purpose

Ayuda rápida en mitad de la sesión: llevar la cuenta de lo que cambia y consultar reglas. Complementa la ficha de papel, que sigue siendo la fuente de verdad; no la sustituye. Funciona bien si la respuesta llega antes de que la mesa tenga que esperar.

## Operating Context

- Se usa en la mesa, junto a la ficha de papel.
- Tiene un modo de edición con sesión iniciada, un modo DM con PIN y una vista de jugador de solo lectura (`?view=1`).

## Capabilities and Constraints

- Hechizos y slots, inventario, party y fondos, efectos activos, combate e iniciativa, bestiario, catálogos, referencias de reglas, fichas, historial y mapas/PDF.
- PWA instalable, configurada en vertical. Guarda en local; la sincronización con Supabase necesita red.
- Vue 3 y Vite, sin Vue Router ni librería de componentes. CSS heredado de la versión HTML original.
- La convención del repositorio (`CLAUDE.md`) es interfaz en español; quedan algunas etiquetas en inglés.
- Proyecto de fan, no oficial. No añadir texto de reglas sin indicar su origen.

## Brand Commitments

- Nombre: "Que si quesito que si". Debe conservarse.
- Mascota: debe conservarse (`src/components/MascotBar.vue`, `public/mascot-sheet.png`, `public/mascot-sheet-2.png`).

## Evidence on Hand

- No hay testimonios, métricas de uso ni estudios con usuarios. No inventarlos.
- No usar datos reales de personajes ni de jugadores como ejemplo.

## Product Principles

- La rapidez en la mesa va primero.
- Jugadores y DM importan por igual.
- Complementar la ficha de papel, no competir con ella.
- El nombre y la mascota se mantienen en cualquier rediseño.

## Accessibility & Inclusion

Sin requisitos definidos todavía.
