@AGENTS.md

# AMD Service — SAV App · Instrucciones de Desarrollo

## Contexto del proyecto

Aplicación web para la gestión de incidencias (SAV) de AMD Service, empresa de alquiler de equipos de impresión en Dakar, Senegal. Este repositorio contiene tanto el sitio web público de AMD como la aplicación SAV completa.

**Documentación completa de arquitectura:** `./docs/architecture.md`  
**Guía comercial AMD:** `../docs/amd-service-guide.md`  
**Tareas pendientes / backlog:** `./docs/pendientes.md`  
**⚠️ Cambios en producción (app en uso real desde 2026-10-01):** `./docs/cambios-en-produccion.md` — leer ANTES de cualquier cambio

---

## Estado actual del desarrollo

La app SAV está **completa y en producción** (`https://amd-service.vercel.app`). Último merge: PR #217 (2026-12-07).

**Hitos recientes (septiembre–octubre 2026):**
- **Técnicos y Atelier crean averías** (2026-10-30, PR #213, en prod; plan en `docs/superpowers/plans/2026-10-29-tecnicos-atelier-crean-averias.md`, tanda 6 del pulido): casilla «Peut signaler des pannes» por técnico en `/admin/team/[id]` (`profiles.can_create_incidents`) → botón «Signaler une panne» en `/tech/scan/[serie]` (entra `nouveau` sin asignar); **burbuja roja «+»** en el kiosko (Carte y Kanban) para crear una panne o una **recogida** (categoría nueva `recuperation`, motivo en el título: no manda encuesta, no se ve en el portal y no saca la máquina del contrato). Lo que crea el kiosko no hace sonar la campana. Núcleo en `src/lib/staffIncident(.server).ts`. Migración `20261029100000`, reversión en `docs/rollback-2026-10-29-crear-averias.md`. Issa Ba y Modu Dieme activados y kiosko probado en la TV (2026-10-30); «Signaler une panne» confirmado en uso (2026-11-03).
- **Ficha de avería en 3 pasos para los técnicos de campo** (2026-10-29, PR #211, en prod; plan en `docs/superpowers/plans/2026-10-29-pasos-escaneo-tecnicos.md`): los técnicos se liaban con el doble escaneo, así que la ficha `/tech/incidents/[id]` va ahora en **1. Démarrer → 2. Rapport → 3. Clôturer**; se escanea desde una hoja sobre la propia ficha (`QrCamera`/`ScanSheet`), el **2º escaneo cierra** la avería (informe obligatorio antes), escanear otra máquina avisa y no sella nada, el botón flotante se oculta en la ficha y las averías `fermé` se ven en solo lectura. Atelier/admin sin cambios. Sin cambios de BD. Los E2E en local corren ahora sobre `build + start`. Pendiente: prueba en el iPhone y aviso a los técnicos.
- **Etiquetas QR en PDF arregladas + contrato AXA cargado** (2026-10-27): «Imprimer toutes les étiquettes» daba **500 en todos los contratos** porque la librería nativa de `sharp` no viajaba a la función de Vercel; la ruta lee ahora un logo PNG ya rasterizado (PR #209, en prod y probado). Contrato **AXA `064-007`** creado con 18 máquinas cotejadas con la lista del cliente (solo datos, sin cambios de esquema; deshacer en `../backups/2026-10-27-antes-axa-064-007/deshacer.sql`). Tarifa y contadores iniciales de AXA, aplazados hasta encender la facturación.
- **Pulido tras la 1ª semana de uso real** (2026-10-23, PRs #196–#207, todo en prod; plan y decisiones en `docs/plan-pulido-uso-real-2026-10-23.md`, fila 16 de `docs/pendientes.md`): las **máquinas no se borran nunca** (sin DELETE para la app; «hors service» con motivo y «Remplacer» en su ficha, migración `20261023180000`); **teléfono móvil + fijo** del cliente con `+221` (`20261023140000`); una máquina que entra en un contrato con plan **recibe su primera visita** (`20261023160000`); sección Maintenance en la ficha del cliente; ventana para las máquinas del contrato; precios de tarifa visibles con separador de miles; cliente en las tarjetas; los formularios **ya no se vacían tras un error** (`src/lib/useSubmitKeepingValues.ts`); tipografías servidas desde `src/app/fonts` (el build ya no depende de Google). Inversas en `docs/rollback-2026-10-23-*.md`. Tanda 6 en prod el 2026-10-30 (hito de arriba).
- **Doble escaneo obligatorio para los técnicos** (2026-10-21, en prod: PRs #191 y #192, las dos migraciones aplicadas; detalles menores en `docs/pendientes.md` fila 15): un técnico de campo empieza una avería escaneando el QR de la máquina (abrir la ficha ya no la pasa a `en_cours`) y solo la cierra tras un 2º escaneo, con 60 min para el informe; tabla `incident_scans`, regla en `src/lib/scanGate.ts` y trigger `trg_guard_tech_scan_required` en la BD. El Atelier, los admins y los mantenimientos quedan igual. Reversión en `docs/rollback-2026-10-21-doble-escaneo.md`. Ver `docs/architecture.md` §Verrou de résolution.
- **Arreglos del SAV en uso real** (2026-10-19, #187–#189, en prod): las incidencias del QR muestran cliente y contrato (se cuelgan de la línea de contrato abierta); el cuadro «Incidents récents» de `/admin` cargaba siempre vacío; una avería ya no se queda en `résolu` si la encuesta ya había salido. Correcciones de datos y su inverso en `docs/rollback-2026-10-19-incidencias-qr.md`.
- **Seguridad cerrada** (2026-10-09, #179–#184, todo en prod): los E2E en local ya no pueden tocar producción (`tests/e2e/local-only.ts`); F2 (el técnico no cambia máquina, asignación ni número de su avería/visita: trigger `trg_guard_tech_scope_columns`), F8 (piezas y planes de mantenimiento aislados por técnico), F3 (el cliente solo crea averías como el portal) y numeración SAV (nadie puede bloquear las altas). Reversiones en `docs/rollback-2026-10-09-*.md`; mejoras menores en `docs/pendientes.md` §Escaneo de seguridad.
- **Auditoría de estilo `/apple-design` del panel `/admin`** (2026-10-06, #174–#177, solo presentación): tres ventanas salían transparentes porque usaban clases que no existen en el `@theme` (`bg-surface`, `rounded-btn`) — **en Tailwind v4 solo generan CSS los tokens de `globals.css`** (#174). PR B (#175): botones que se hunden al pulsar, cabeceras de 10 px legibles (AA), Kanban sin tarjeta fantasma y con aviso si falla el cambio de estado, ventanas con fundido (`src/components/ui/dialogTransitions.ts`), Agenda deslizante. Mismo arreglo del fantasma en la TV del taller (#176). La suite E2E fallaba desde el limitador de login; arreglada en los tests (#177). Pendiente: PR C (títulos, colores antiguos, Agenda con teclado). Ver `docs/pendientes.md` filas 11–12.
- **Escaneo de seguridad** (2026-09-29, #163): 14 hallazgos. El crítico (F1: cualquiera podía vaciar la BD de prod llamando a `princity-sync` en modo `initial`) está **cerrado y verificado en prod**, igual que F13/F14 (crons lanzables desde fuera, #165), F5 (formulario QR colgable, #167), F4+F6 (fotos de otros clientes, #168), F7 (historial de averías falsificable, #170) y F9 (enlaces colados en el email de la encuesta, #171). F10–F12 (sello QR falsificable por un técnico) aceptados como riesgo interno. F2, F3 y F8 cerrados el 2026-10-09 (ver hito de arriba); informe completo en `CLAUDE-SECURITY-20260929-132506/` (fuera de git).
- **PWA de técnicos «AMD SAV»** (#154–#157, 2026-09-23): `/tech` se instala en el iPhone desde Safari (icono, pantalla completa); el escáner abre cualquier máquina y deja el sello QR; **notificaciones push** al asignar/retirar averías y mantenimientos (cola `push_notifications` + Edge Function `send-push` + Vault); **geolocalización**: ubicación por máquina, «Itinéraire», «Plus proche», y la oficina ve si el técnico estaba en el sitio (tabla admin-only `field_presence`). Fases 1–2 validadas en iPhone real; Fase 3 pendiente de prueba en iPhone; Fase 4 (sin cobertura) sin empezar. Ver `docs/architecture.md` §3b–§3d.
- **Verrou de résolution** (#143–#147): ninguna avería se cierra sin decir cómo se resolvió — informe obligatorio para el técnico, motivo + explicación en las cuatro puertas de oficina, rastro visible en el listado y la ficha, y un trigger en la BD que lo hace imposible de saltar. Probado en uso real, TV del taller incluida. Ver `docs/architecture.md` §Verrou de résolution.
- **CSAT vivo** (#141, #149): la encuesta de satisfacción **nunca se había enviado** en toda la vida de la app; ahora sale al email del formulario del QR y está verificada de punta a punta.
- **Kiosko del taller** (#125–#137): dashboard en TV con mapa de Dakar, campana y Raspberry en el taller, cerrado y verificado.
- **Facturación APAGADA a propósito** (#122): candado en BD hasta validar el SAV en uso real. Encenderla es un `UPDATE`.

**Lo que NO funciona ahora mismo** (detalle en `docs/pendientes.md`): de Princity, las **alertas** (`princity-alerts`) siguen sin crear averías y los **contadores** (`princity-counters`) están corregidos en código pero sin publicar por decisión del usuario (la sincronización de máquinas y clientes sí funciona desde el 2026-12-07, PR #217); y el aviso de mantenimientos atrasados **nunca se envía**.

Detalle en `docs/architecture.md` y en las memorias del proyecto.

> **Core de facturación reconstruido, desplegado y validado (2026-06-09).** Tras la auditoría preproducción (Codex, NO-GO), se rediseñó el core completo en 9 PRs (#39–#49): modelo parque/stock (estado alquilada/stock derivado, RPCs `assign/return_machine_from/to_stock`), cálculo de consumo por línea/cliente, ciclo de facturación por **aniversario del contrato** (`billing_day`→día anterior del mes siguiente, clamp día 31), facturas **inmutables** en BD (trigger), coherencia contable en emisión, y **vigencia temporal de tarifas**. Las 11 migraciones se desplegaron a prod (con reconciliación previa del historial git↔BD vía `migration repair`). **Gate final E2E PASADO (GO):** suite completa sobre datos sintéticos + inmutabilidad probada por SQL directo + limpieza verificada. Detalle: `docs/gate-final-facturacion-2026-06-08.md` y `docs/architecture.md`. ⚠️ **Pendiente operativo (no código):** el contrato real de **2AS** (`099-28`, 40 líneas) ya está cargado y su primera factura calculada en preview (~3,76 M FCFA, **sin emitir**); la facturación sigue APAGADA por el candado del PR #122. Axa (`064-007`, 18 líneas) cargado el 2026-10-27 **sin tarifa ni contadores iniciales** (se añaden al encender la facturación).

### ✅ Completado
- Sitio web público AMD + página `/location` (SEO Dakar)
- Back-office admin (`/admin`): clientes, máquinas, contratos, incidencias (Kanban), compteurs, maintenance, calendrier, équipe, Princity
- Portal cliente (`/portal`) y PWA técnico (`/tech`) con escáner QR
- Auth por rol, RLS, integraciones (Resend/CSAT, Princity API) · rate limiting de las puertas públicas en Supabase (`check_rate_limit`, ver `docs/architecture.md` §Seguridad)
- Búsqueda + filtros admin · `numero_incident` (SAV-YYYY-NNNN)
- **Dashboard Atelier** (`/atelier`): kiosko de taller para TV 32" — cuenta «Atelier» (rol técnico + flag `is_dispatcher`) que asigna incidencias y mantenimientos a los técnicos
- **Importador CSV de máquinas** (PR #22)
- **Refactor contratos N máquinas** (PR #23): tabla `contract_machines` con date_debut/date_fin/statut por línea + overrides billing_day/maintenance_frequency. Una máquina solo puede tener una línea abierta (date_fin NULL) a la vez. Incidencias internas vía `contract_machine_id`; públicas mantienen `machine_id` directo (desde 2026-10-19, PR #187, las públicas de una máquina en contrato también van por `contract_machine_id`; `machine_id` solo si no tiene línea abierta). CHECK XOR en `incidents`. Edge functions Princity (alerts + counters) actualizadas y redeployed a v6.

### ✅ PR-cleanup del refactor N-máquinas — completado (2026-06-11)
- ✅ **Columnas legacy eliminadas en prod** (`contracts.machine_id`, `contracts.lieu_installation`, `incidents.contract_id`) — verificado 2026-06-11: ya no existen (cleanup de la Fase 4, PR #30).
- ✅ **EN USO, no tocar:** `auth_tech_incident_ids()` (policies `tech_incident_history_select`, `tech_incident_parts_select/insert/delete`) y `auth_tech_incident_contract_ids()` (policy `tech_contracts_select`) — verificado vía `pg_depend` 2026-06-11.
- ✅ **`auth_tech_incident_machine_ids()` (huérfana) ELIMINADA** — migración `20260611110000`. Era residuo legacy sin uso (su policy `tech_machines_select` se reescribió a `auth_tech_assigned_machine_ids()` en `20260603170237`).

Historial en `docs/superpowers/specs/2026-06-03-contracts-n-machines-design.md` §6 y memoria `project_contracts_refactor.md`.

### ✅ Rediseño UI "Híbrido" — completado
Refresco visual de la app interna (presentación pura, sin cambios de lógica ni rutas).
- Fase 0 (sistema de diseño) ✅ · `/admin` bloques 1a (chrome) ✅, 1b (Dashboard) ✅, 1c (Listados) ✅, 1d (Detalles/formularios) ✅, 1e (Secundarias) ✅
- Fase 2 `/portal` + `/login` + `/csat` ✅ · Fase 3 `/tech` ✅
- Las 3 superficies internas migradas; solo la web pública (`/`) conserva el estilo antiguo (a propósito).
- Specs y planes en `docs/superpowers/`. Detalle en `docs/architecture.md`.

---

## Entorno de desarrollo

**Producción:** la app está desplegada en **Vercel** (`https://amd-service.vercel.app`), con Supabase cloud para BD y Edge Functions. El desarrollo se hace en local con `npm run dev`.

### Variables de entorno
Crear archivo `.env.local` en la raíz del proyecto `web-amd` con:

```
NEXT_PUBLIC_SUPABASE_URL=https://myyejbviunyvywfukysj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key del proyecto AMD en Supabase>
SUPABASE_SECRET_KEY=<sb_secret_... — usada por createAdminClient y como Bearer hacia send-email>
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<clave pública VAPID — notificaciones push de la PWA técnico, ver docs/architecture.md §Notificaciones push>
```

> Las claves se encuentran en el panel de Supabase → proyecto AMD → Settings → API.
> El archivo `.env.local` nunca se sube a git (está en .gitignore por defecto en Next.js).

### Para producción (Vercel)
Las mismas variables se configuran en Vercel → Settings → Environment Variables (entorno *Production*).
Google OAuth necesita la URL de producción añadida en el panel de Google Cloud Console.

---

## Estructura de rutas

```
/                    → sitio web público AMD (ya existe)
/login               → auth compartida (todos los roles)
/mot-de-passe-oublie → pedir el correo para cambiar la contraseña (público)
/nouveau-mot-de-passe → fijar la contraseña nueva desde el enlace del correo (público)
/admin/*             → back-office AMD (rol: admin)
/portal/*            → portal cliente (rol: client)
/tech/*              → PWA técnico (rol: technician)
/csat/[token]        → encuesta satisfacción (pública, sin auth)
```

## Protección de rutas
El proxy de Next.js (`src/proxy.ts`, antes `middleware.ts` — renombrado en Next 16) redirige según el rol del usuario:
- Sin sesión → `/login`
- `admin` → `/admin`
- `technician` → `/tech`
- `client` → `/portal`

---

## Stack

- **Next.js 16** con App Router y TypeScript
- **Tailwind CSS v4**
- **Supabase** (auth + base de datos + storage)
- **`@supabase/supabase-js`** + **`@supabase/ssr`** para la integración con Next.js
- **framer-motion** + **lucide-react** (ya instalados)
- **Colores corporativos AMD:** rojo `#BF0D0D`

---

## Supabase — Referencia rápida

| Dato | Valor |
|---|---|
| Project ID | `myyejbviunyvywfukysj` |
| Host | `db.myyejbviunyvywfukysj.supabase.co` |
| Región | us-east-2 |
| URL | `https://myyejbviunyvywfukysj.supabase.co` |

### Tablas principales
`profiles` · `clients` · `machines` · `contracts` · `contract_machines` · `client_profiles` · `incidents` · `parts` · `incident_parts` · `incident_photos` · `incident_history` · `csat_responses` · `princity_alerts`

### Roles de usuario
- `admin` — administrador AMD, acceso total
- `technician` — técnico AMD, acceso a su PWA de campo
- `client` — cliente externo, acceso solo a su portal

---

## Flujo de trabajo con Git y GitHub

**Regla:** Nunca trabajar directamente en `main`. Siempre usar ramas.

```bash
# 1. Antes de empezar cualquier tarea
git checkout main && git pull

# 2. Crear rama (usar prefijos: feat/, fix/, docs/, refactor/)
git checkout -b feat/nombre-descriptivo

# 3. Commits frecuentes mientras trabajas
git add <archivos>
git commit -m "feat: descripción del cambio"

# 4. Subir y abrir PR
git push origin feat/nombre-descriptivo
gh pr create --title "Título" --body "Qué hace y por qué"

# 5. Revisar con Claude antes de mergear
# /code-review <número-PR>

# 6. Mergear cuando esté aprobado
gh pr merge <número> --merge --delete-branch
```

**CI (GitHub Actions):** cada PR y push a `main` ejecuta `.github/workflows/ci.yml` →
`npm run typecheck` + `npm test` (vitest) + `npm run build`. Antes de abrir PR, correr
esos tres en local para no romper el check. El `build` en CI usa env placeholder (las
rutas son dinámicas, no conecta a Supabase).

**Nomenclatura de ramas:**
- `feat/` — nueva funcionalidad
- `fix/` — corrección de bug
- `docs/` — solo documentación
- `refactor/` — cambios sin nueva funcionalidad

---

## Decisiones de diseño importantes

- **Variables de entorno siempre**, nunca hardcodear URLs ni claves
- **`send-email` Edge Function** encapsula el proveedor de email (Resend ahora, intercambiable después; soporta adjuntos vía `attachments`)
- **`service_role`** solo en servidor (Edge Functions, Server Actions) — nunca en el cliente
- **QR por máquina** codifica la URL de la pasarela `/m/[numero_serie]` (helper `machineReportUrl` en `src/lib/qr.ts`), que redirige según el rol de quien escanea; sin sesión va al formulario público `/signaler`. Los QR antiguos apuntaban a `/tech/maquina/` o `/tech/scan/` y `extractSerie` los sigue tolerando
- **RLS** bloqueado hasta que se añadan políticas módulo a módulo
