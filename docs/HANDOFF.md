# Documentación de traspaso

Este documento sirve para que otro agente (o persona) pueda continuar el trabajo sin el contexto de la conversación. Describe qué es el proyecto, cómo está construido, qué está verificado, qué está pendiente y qué decisiones ya se tomaron.

Léelo junto con `CLAUDE.md` (convenciones y reglas de cuidado) y `README.md`. Si algo de aquí contradice el código, manda el código y corrige este documento.

---

## 1. Qué es

**Stella** (en el repo: `pf1e-tracker`, PWA "Que si quesito que si") es una aplicación móvil para jugar a Pathfinder 1e. Gestiona el personaje y el grupo: hechizos y slots, inventario, efectos activos, dinero, bestiario, referencias de reglas, mapas y hojas de personaje en PDF.

Hay tres modos, decididos por la URL en `src/stores/app.js`:

| Modo | URL | Quién lo usa | Puede escribir |
|---|---|---|---|
| `dev` (por defecto) | `/` | Administrador (DEV) | Sí, con sesión de Supabase |
| `dm` | `/?mode=dm` | Director de juego, en escritorio | No. Lee la campaña con un PIN |
| `player` | `/?view=1` (o `?src=`) | Jugadores, en móvil | No. Vista pública de solo lectura |

El modo `dm` y el `player` bloquean las escrituras en `app.S` con un Proxy en el cliente. Ese bloqueo **no** es una barrera de seguridad: la seguridad real está en la base de datos (ver §5).

Es un proyecto de fan, no oficial. Los textos de reglas y los catálogos pueden venir de terceros: no añadas texto de reglas sin indicar su origen.

---

## 2. Estado actual (diciembre 2026)

- Rama de trabajo: `fix/auditoria-fase-2`, pendiente de fusionar en `main`. Base: `120997c`.
- Auditoría de la Fase 1 completada: diagnóstico priorizado en el historial de la conversación (no está en el repo).
- Fase 2 (correcciones) en curso. Hecho: ver §8.
- Fase 3 (arquitectura y permisos) parcialmente hecha: endurecimiento de la base de datos, fase A aplicada.
- **Pendiente crítico:** desplegar el build de esta rama. La fase B de la migración ya está aplicada en producción (desde el 10/12 a las 10:15), así que **la vista de jugador con la versión antigua no carga los ítems** hasta el despliegue.

Verificación en la última revisión (rama `fix/auditoria-fase-2`, commit `a5bc58d`):

| Comprobación | Resultado |
|---|---|
| `npx vitest run` | 74 pruebas, todas pasan |
| `npx eslint .` | Sin errores |
| `npx vite build` | Correcto. Aviso de chunk vendor de ~970 kB (ya conocido) |

---

## 3. Stack y estructura

**Stack:** Vue 3 + Vite 5, Pinia, JavaScript (ES modules). Sin Vue Router: la navegación es por estado (`app.ui.tab`). Supabase por REST sin SDK (`src/lib/supabase.js`). `vite-plugin-pwa` para el service worker. Cloudflare Worker (`worker/index.js`) que sirve la app y expone `/api/translate`. Tests con Vitest + jsdom.

Comandos:

```bash
npm ci               # instalar (Node 20 recomendado; funciona con 22)
npm run dev          # desarrollo
npm test             # vitest run
npx vitest run src/lib/merge.test.js   # un fichero
npm run build        # genera dist/ y el service worker
npx eslint .         # lint (no hay script "lint" en package.json)
npm run preview
```

Prettier (`.prettierrc`) existe, pero **no está en `devDependencies`**: se ejecuta con `npx` y se descarga cada vez. Conviene añadirlo como dependencia de desarrollo.

Estructura:

- `src/main.js`, `src/App.vue`: arranque y shell.
- `src/views/`: pantallas (`FxView` = efectos activos, `CastView` = hechizos, `PartyView`, `PlayerView`, `DmLoginView`, `SetupView`, etc.).
- `src/components/`: componentes por dominio (`Active/`, `Cast/`, `Combat/`, `Equipment/`, `MagicCatalog/`, `Maps/`, `Sheets/`…).
- `src/stores/`: Pinia. `app.js` (estado global, undo, toast, modos), `cloud.js` (guardado en la nube), `effects.js`, `spells.js`, `sheets.js`, `inventory.js`, `initiative.js`…
- `src/lib/`: lógica pura de reglas y utilidades. **Aquí va la lógica de reglas, con tests.** Destacados: `effects.js` (duraciones en rondas), `mapping.js` (estado ↔ tablas), `merge.js` (fusión de guardado), `viewer.js` (vista de jugador), `supabase.js` (cliente REST), `sheetCalc.js`, `attacks.js`, `grapple.js`.
- `src/composables/`: `useSpellSearch.js` (buscador de hechizos para formularios).
- `worker/`: Worker de Cloudflare (`index.js`) y su test.
- `schema.sql`: esquema inicial. **Incompleto**: ver §6.
- `migrations/`: migraciones posteriores. Solo existe `20261210_endurecimiento_permisos.sql`.
- `public/_headers`: cabeceras y CSP (en modo solo informe).
- `.patch` en la raíz: históricos, no tocar sin preguntar.

---

## 4. Modelo de datos

Estado en la app: un objeto `S` (reactivo) con `name`, `cl` (clases de lanzador con su lista de hechizos por nivel), `items`, `db` (hechizos propios), `rate`, `fx` (efectos activos), `money`, `log` (historial), `cond` (condiciones), y `party` (nombres de personajes) fuera de `S`.

En la nube, cada entidad es una fila (`src/lib/mapping.js` tiene el contrato, compartido con la versión de un solo fichero):

| Tabla | Clave | Contenido | Lectura anónima |
|---|---|---|---|
| `characters` | `name` | Nombres de personajes y orden | Sí (todo) |
| `wallets` | `owner` | Monedero: `''` = bote del grupo; otros = personajes | Solo el bote (`owner = ''`) |
| `items` | `id` | Inventario. Tiene `owner`, `notes` y `extra` | Solo columnas públicas (sin `notes` ni `extra`) |
| `effects` | `id` | Efectos activos. `note` y `extra` privados | Solo columnas públicas |
| `caster_classes` | `id` | Clases de lanzador | No |
| `class_spells` | `id` | Hechizos preparados/conocidos por clase y nivel | No |
| `spells` | `id` | Hechizos propios (`custom = true`) y catálogo (`custom = false`) | Sí |
| `settings` | `key` | `name`, `rate`, `history`, `conditions`, `funds_done` | Solo `name`, `history`, `conditions` |
| `sync_state` | `id = 'main'` | Número de revisión (`rev`) para detectar conflictos | Sí |
| `magic_items`, `catalog_ver` | — | Catálogo de objetos mágicos | Sí |
| `dm_access` | `id = 1` | Hash bcrypt del PIN del DM, contador de fallos y bloqueo | No |
| `app_admins` | `user_id` | UUID de los administradores (la fuente de verdad del admin) | No |
| `sheets` | `id` | Valores de hojas PDF (el PDF va a Storage, bucket privado) | No |
| `party_state`, `admin_state`, `monsters`, `feats`, `source_file`, `item*`, `translate_usage` | — | Existen en producción, no en el repo | Ver §6 |

Hay un campo `extra` (jsonb) en casi todas las tablas: guarda las claves de la app que no tienen columna. Así no se pierde nada al guardar.

---

## 5. Permisos y seguridad

**Principio:** la seguridad está en la base de datos (RLS y grants), no en el cliente. El cliente de Supabase usa la clave anónima, que es pública por diseño.

Roles:

- **`anon`** (jugadores con enlace, y cualquiera con la clave pública): lectura de las tablas públicas y de las columnas indicadas. Puede ejecutar `dm_read(pin)`, que es la única vía para leer la campaña completa desde el panel DM.
- **`authenticated`** con `is_admin()` verdadero (UUID en `app_admins`): lectura y escritura completas. Es el modo `dev`.
- **Panel DM**: no tiene sesión. Llama a `dm_read` con el PIN. `dm_read` comprueba el PIN con bcrypt (`pgcrypto`) y bloquea tras 5 fallos con penalización creciente. **El bloqueo es global**: cualquiera puede bloquear al DM durante hasta 16 horas con cinco PIN erróneos.
- El PIN del DM tiene **4 dígitos** (lo fuerza `dm_set_pin`). Cualquier comentario que diga 6 dígitos está desfasado.

Escritura: solo `apply_changes(expected, changes, full)`, una función atómica con control de revisión (`rev`). Devuelve error 409 si otro dispositivo guardó antes. Está como `SECURITY INVOKER`, así que aplican las políticas del administrador.

**Estado de endurecimiento** (migración `migrations/20261210_endurecimiento_permisos.sql`):

- **Fase A, aplicada y comprobada:**
  - `anon` no tiene `TRUNCATE`, `REFERENCES` ni `TRIGGER` sobre `party_state` ni `admin_state`.
  - `is_admin()` y `dm_set_pin()` no son ejecutables por `anon` ni `PUBLIC`. Solo por `authenticated`.
  - Las políticas de `admin_state` y `party_state` usan `is_admin()`, no el email del token.
- **Fase B, aplicada el 10/12 a las 10:15:** `anon` ya no tiene lectura de tabla sobre `items`. Solo puede leer las columnas de `VIEWER_ITEM_COLUMNS` (`src/lib/viewer.js`): sin `notes` ni `extra`. Comprobado con `set local role anon`. La vista de jugador nueva usa esa lista; la antigua falla hasta el despliegue.
- **Pendiente de decisión:** la política `todos pueden leer` de `party_state` (para `roles=public`) expone el blob completo de la campaña si la tabla vuelve a tener datos. Hoy está vacía y la función que la leía (`fetchPartyView`) no se usa.
- **Pendiente:** limitar intentos del PIN por IP en el Worker (hoy el bloqueo es global).
- **Pendiente:** activar la protección de contraseñas filtradas en Auth (está desactivada).
- Las funciones `translate_take` (cupo de traducción por IP y global) y la función `translate` (Edge Function, con DeepL) ya tienen límites diarios. El Worker `/api/translate` solo hace de paso y no tiene autenticación; el abuso queda acotado por esos cupos.

**Reglas de cuidado** (ver también `CLAUDE.md`):

- No metas datos reales de personajes ni de jugadores en el repo, ni en fixtures ni en tests.
- No pases la CSP de `public/_headers` a modo bloqueante sin revisar la consola.
- No hagas commit, push ni crees ramas sin que el usuario lo pida. (Esta documentación y la rama `fix/auditoria-fase-2` se crearon a petición expresa.)
- Las migraciones que cambian permisos se aplican solo tras confirmar el orden con el despliegue.

---

## 6. Esquema: drift entre el repo y la base de datos

`schema.sql` **no** describe la base de producción. En el proyecto `cummutyqxwalqeiahgtp` existen, y el código las usa, estos objetos que no están en el repo:

- Tablas: `party_state`, `admin_state`, `monsters`, `feats`, `source_file`, `item`, `item_source`, `item_alias`, `item_stat`, `item_effect`, `item_reference`, `dm_access`, `app_admins`, `translate_usage`.
- Funciones: `dm_read(pin)`, `dm_set_pin(new_pin)`, `translate_take(...)`, `magic_facets()`, `equipment_categories()`, `is_admin()` (esta sí está en el repo).
- Vista: `equipment_catalog` (usada por `EquipmentCatalogView` y la migración `002_equipment_catalog.sql`, que **no** está en el repo).
- Políticas: las de `party_state` y `admin_state` cambiaron con la fase A.

El `CLAUDE.md` y el `README.md` tienen otras discrepancias (nombre del Worker `gestor-de-quesitos` frente a `pf1e-tracker`, `index-original.html` inexistente, `.env.example` inexistente).

**Consecuencia:** no se puede reconstruir la base de datos desde el repo. Antes de cambiar permisos o estructura, inspecciona el estado real (en Supabase) y no te fíes solo de `schema.sql`.

Las extensiones instaladas son `pgcrypto`, `pg_trgm`, `uuid-ossp`, `pg_stat_statements` y `supabase_vault`.

---

## 7. Sincronización y guardado

Flujo (`src/stores/cloud.js`):

1. Un cambio local se compara con la **última copia sincronizada** (`snap`), fila a fila (`mapping.js` → `diff`).
2. Tras 1,5 s se envía con `apply_changes`, con la revisión conocida.
3. Si el servidor cambió (409), se hace una **fusión automática de tres vías** (`src/lib/merge.js`):
   - base = `snap`, local = este dispositivo, remota = servidor.
   - Lo que solo cambió en un lado se conserva; los borrados no pisan ediciones; el historial se une por entrada.
   - Si ambos cambiaron el mismo campo, gana la copia local y el valor remoto se guarda en la copia de seguridad del dispositivo (`pf1e-local-backups`, máximo 3 entradas, con el campo `conflicts`).
   - Las copias se ven y se restauran en More › Cloud save (`cloud.restoreBackup`).
4. Sin sesión, todo se guarda solo en el dispositivo (`localStorage`).

El modo `dm` no escribe nunca. Sondea `dm_read` cada 10 s con el PIN guardado en `sessionStorage`.

---

## 8. Cambios hechos en la Fase 2

En la rama `fix/auditoria-fase-2`:

- `ecfc40c` Fusión automática de tres vías al guardar (`merge.js`, `cloud.js`).
- `85a31d0` Buscador de hechizos: búsqueda por nombre primero, ranking por coincidencia, y aviso si falla la base de datos (`useSpellSearch.js`, `supabase.js`, `FxForm.vue`).
- `737b37f` Duplicados de efectos bloqueados en `track()`. Aviso al intentar escribir en modo solo lectura (`effects.js`, `app.js`).
- `35731a3` Corrección del mock de descarga en `sheets.test.js` (las cuatro pruebas que fallaban ahora pasan).
- `e74cf08` La vista de jugador pide columnas explícitas de `items` (`viewer.js`, con prueba).
- `a5bc58d` Migración de endurecimiento: fase A y fase B en `migrations/`. La fase B se aplicó en producción el 10/12 a las 10:15, aprobada por el usuario.
- `4a7f7e4` Documentación de traspaso (este fichero).
- `008c829` Ediciones de efectos (objetivo, notas, ajustes, buff/debuff) pasan por el store y se pueden deshacer. El formulario manual comprueba duplicados (`hasActive`, en `lib/effects.js`).
- `683c957` Ranking del buscador de hechizos en `lib/spellRank.js`, con pruebas.
- `7b24154` Copias de seguridad de conflictos visibles y restaurables en More › Cloud save.

---

## 9. Pendientes, por prioridad

1. **Desplegar** esta rama. Hasta entonces la vista de jugador con la versión antigua no carga los ítems. Y los jugadores ya no ven las notas de los ítems en ninguna versión.
3. **Límite de intentos del PIN del DM por IP** en el Worker.
4. **Política `todos pueden leer` de `party_state`:** decidir si se elimina.
5. **Protección de contraseñas filtradas** en Auth: activar.
6. **Pruebas que faltan:** no hay pruebas de interfaz ni de los stores (`cloud.restoreBackup`, `effects.track`). Tampoco se ha probado en navegador en móvil y escritorio.
7. **Prettier:** añadirlo a `devDependencies`. `src/stores/sheets.test.js` no cumple el formato.
8. **Rendimiento:** `loadForCast` descarga la lista de hechizos de una clase entera (hasta 20.000 filas) al abrir Lanzar. El bundle vendor pesa ~970 kB.
9. **Ruido:** siete llamadas a `console`, y el comentario de `dmRead` en `src/lib/supabase.js` dice "código de 6 dígitos" cuando el PIN tiene 4.
10. **Migraciones:** versionar en `migrations/` los objetos de §6 que existen en producción, para poder reconstruir la base.

---

## 10. Cómo trabajar aquí

- Trabaja por fases y por commits descriptivos, uno por tema. Mensajes en español.
- Antes de dar algo por terminado: tests, lint y build. Y prueba el flujo real, no solo que compile.
- Las decisiones de arquitectura que cambien permisos o esquema se proponen antes de ejecutarse, con alternativas.
- No uses datos ficticios en producción ni datos reales en el repo.
- Para tocar la base de datos, inspecciona primero (`list_tables`, políticas, grants) y prueba los permisos como `anon` (`set local role anon`).
- Los commits llevan la línea `Co-Authored-By` y `Claude-Session` cuando los hace un agente.

### Decisiones ya tomadas

- Los jugadores acceden con **enlace público y clave anónima**, no con cuentas. Un modelo con cuentas (Supabase Auth, fase 5) queda para más adelante.
- Los conflictos de guardado se **fusionan automáticamente** (no se pregunta al usuario).
- La vista de jugador **no muestra** las notas de los ítems ni los campos `extra`.
- El administrador se decide por **UUID en `app_admins`** (`is_admin()`), no por email.
