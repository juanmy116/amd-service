# Tareas pendientes — AMD Service

> Backlog vivo. Cada entrada: qué, por qué, y pasos concretos. Al cerrar una, moverla a `docs/architecture.md` o borrarla.

> 📋 **Auditoría del sistema de incidencias (2026-06-10):** `docs/auditoria-incidentes-2026-06-10.md` — valoración de escala, aislamiento RLS y mejoras priorizadas.

---

## 📍 Por dónde seguir (al 2026-12-08)

> **2026-12-08:** sesión **solo de consulta** (sin cambios de código ni de producción). Se contrastó el
> parque de **2AS** (`099-28`) con el listado del cliente (`2AS 2026-11.xlsx`, fuera de git) y se revisó
> el estado de Princity. **Tareas pendientes que deja:**
>
> 1. **Registrar 8 sustituciones de máquinas de 2AS** (la app tiene la antigua, el cliente ya tiene la
>    nueva; las 8 nuevas no existen en `machines`). Hacerlo con «Remplacer la machine»
>    (`replace_contract_machine`), que **exige fecha y 4 contadores** por cambio (salida y entrada,
>    B/N y color). **Falta que el usuario decida:** contadores reales del día del cambio (hojas de
>    intervención) o estimados (última lectura de la app para la que sale, lectura del 29/10/2026 del
>    Excel para la que entra, anotando «contador estimado»); y la **fecha de instalación de COMPTA**.
>    Al ser datos de prod: copia previa, ensayo en local y `deshacer.sql` (`docs/cambios-en-produccion.md`).
>
>    | Emplazamiento | Sale (en la app) | Entra (lista del cliente) | Instalada |
>    |---|---|---|---|
>    | QUALITE | `E155MB33790` | `E153MC31250` (Ricoh MP C3003) | 2026-10-12 |
>    | OPERATION 1 | `V9314701501` | `E165M430045` (Ricoh MP C3503) | 2026-09-24 |
>    | OPERATION 2 | `V9313700901` | `E155M333928` (Ricoh MP C3003) | 2026-09-24 |
>    | OPERATION BACKUPS | `V9323802320` | `V9613000904` (Ricoh MP C4501) | 2026-09-22 |
>    | CARGO TRANING / MME NDIAYE | `V9314300528` | `V9323701658` (Ricoh MP C3001) | 2026-09-02 |
>    | FRET IMPORT 2 | `W512J701832` | `V9323070904` (Ricoh MP C3001) | 2026-07-31 |
>    | SOUS SOL 1 | `CH3A000736` | `CH3A000752` (Pantum M7105DW) | 2026-07-03 |
>    | COMPTA | `W503K500477` | `E153M930277` (Ricoh MP C3003) | sin fecha |
>
> 2. **Retoques menores del parque de 2AS**, en la misma operación: emplazamientos cruzados
>    (`CH3A000745` es DUTY y `V9314300515` es CALL CENTER según el cliente; la app los tiene al revés) y
>    dos modelos que no coinciden (`V9603500312`: C4501 cliente / C5501 app; `W542J500806`: C5503
>    cliente / C5502 app; confirmar cuál es el bueno antes de tocar).
> 3. **Contadores de Princity — APLAZADO por el usuario** («en el futuro»). Cuando se retome: publicar
>    `princity-counters` y enlazar con Princity las máquinas de 2AS que no tienen `princity_device_id`
>    (25 de 40 hoy; `E214JB00014` lleva `6-1`, que no es el prefijo de 2AS). En `machine_counters` 2AS
>    solo tiene lecturas de marzo y abril de 2026 (OCR por email, última 2026-04-29).
> 4. **Avisos técnicos de Princity — APLAZADO por el usuario** («en el futuro»). `princity-alerts` sigue
>    leyendo `entry['Alert.*']`: tabla `princity_alerts` vacía; en 30 días, 641 ejecuciones «success»
>    con 0 guardadas y 79 cortadas por «The signal has been aborted». Al retomarlo: filtro por fecha
>    (unas 330 alertas activas, algunas de 2024) y un modo simulación para ver alertas reales sin
>    guardar ni avisar. Detalle en la sección de Princity.
> 5. **14 máquinas sin contrato ni cliente** (de 118; las otras 104 tienen los dos). Incluyen las 3 ya
>    apuntadas abajo (`W512J900206`, `E175M330058`, `CH3A000734`); el resto, por decidir: `E153M631549`
>    y `E155M131075` (Princity: DELTA MEDICAL), `E155MB21121` (VISIBLE SUARL), `E205R162019` (AFRICA
>    GREENTEC-SENEGAL), `E206R160828` (EMS2 INTEGRAL SENEGAL SAS), `V9314071330` (2AS TECHNCS),
>    `W492K900649` y `W493K503429` (MICROSEN), `W493K204103` (SACOM SUARL), `W493K302489` (ENERGECO
>    AFRIQUE), `W493K302507` (ENERGECIO AFRIQUE).
> 6. **`E165M830046` no cuadra:** está en el contrato `086-033` (TECTRA SENEGAL) pero su id de Princity
>    (`16-16`) es de CLINIQUE DE L'AMITIE. Preguntar dónde está de verdad.
>
> Listado completo del parque a 2026-12-07 (máquina, contrato, cliente): `../maquinas-contratos-clientes-2026-12-07.xlsx` (fuera de git).

> **2026-12-07:** **sincronización de Princity arreglada y en prod, y base limpiada** (PR #217, merge
> `28c03fe`). `princity-sync` solo da de alta máquinas que han comunicado en los últimos 30 días y
> clientes que tengan alguna, y tiene modo simulación. Borradas 36 máquinas y 34 clientes sin contrato
> ni actividad (quedan **118 máquinas y 38 clientes**; copia y `deshacer.sql` en
> `../backups/2026-12-07-antes-limpieza-princity/`). **Decisiones del usuario:** los contadores de
> Princity quedan fuera de la app por ahora (`princity-counters` corregida pero sin publicar); las
> alertas se abordan después; «2AS» y «2AS TECHNCS» son empresas distintas. **Queda:** añadir a su
> contrato `W512J900206` (NEW MARITIME), `E175M330058` (SOGEST) y `CH3A000734` (CLINIQUE DE L'AMITIE).
> Detalle en la sección de Princity, «Estado del arreglo (2026-12-07)».

> **2026-10-30:** **técnicos y Atelier crean averías** (tanda 6 del pulido, fila 16) **en prod** desde
> las ~09:50 GMT (PR #213, merge `4ff6f69`, migración `20261029100000` aplicada; copia previa en
> `../backups/2026-10-30-antes-crear-averias/`). Se publicó a media mañana por decisión del usuario.
> Casilla «Peut signaler des pannes» en `/admin/team/[id]` → botón «Signaler une panne» en la ficha de
> máquina; burbuja roja «+» en el kiosko para **pannes y recogidas** (categoría `recuperation`: sin
> encuesta, ocultas en el portal del cliente; lo que crea el kiosko no hace sonar la campana).
> **Hecho por el usuario:** Issa Ba y Modu Dieme activados en `/admin/team` y kiosko probado en la TV
> (2026-10-30, avería de prueba borrada); «Signaler une panne» confirmado tras escanear el QR
> (2026-11-03). Ideas que salieron en la revisión, sin hacer: avisar si la máquina ya tiene una avería
> abierta (evitar duplicados con el QR) y que la campana diga «récupération» y no «panne» para las
> recogidas creadas desde `/admin`.
> - **E2E inestables en CI:** tras el merge del #213 fallaron `form-keeps-values.spec` (relevé
>   manuel) y `geo.spec` (corriger/effacer la position) y pasaron al relanzarlos; en local, 27/27. Si
>   vuelve a pasar, mirar esperas tras la Server Action (como el `networkidle` del de contadores).

> **2026-10-29:** la **ficha de avería del técnico de campo va en 3 pasos** (1. Démarrer → 2. Rapport →
> 3. Clôturer): se escanea el QR desde una hoja a pantalla completa sobre la propia ficha, ya no hay
> radios «En cours / Résolu» y el botón flotante del escáner se oculta en esa ficha. Sin cambios de BD.
> **En prod** desde el 2026-10-29 (~16:47 GMT, PR #211, merge `147880d`). Pendiente probar en el iPhone (lista en `docs/superpowers/plans/2026-10-29-pasos-escaneo-tecnicos.md`, §«Prueba en el iPhone tras publicar»).
> Cabos sueltos que dejó la revisión, todos menores:
> - El escaneo de inicio no tiene tiempo máximo en el cliente (si la red se cuelga, la hoja espera).
> - El mensaje de «sin conexión» está duplicado entre la ficha de avería y la ficha de máquina.
> - **E2E en local, solo valen una vez:** `facturation.spec` emite una factura como `admin@e2e.test`
>   y las facturas no se pueden borrar (`invoices_issued_by_fkey`), así que la limpieza no puede
>   quitar ese usuario y la siguiente ejecución falla al crearlo («already registered»). Hoy hay que
>   hacer `supabase db reset` (local) entre ejecuciones; el CI no lo nota porque arranca de cero.
>   Arreglo: que `global-setup` reutilice el usuario si ya existe, o que el cleanup no dependa de borrarlo.

> **2026-10-27:** contrato **AXA `064-007`** creado en prod con 18 máquinas, cotejadas con la lista
> del cliente (`AXA ASSURANCE 2026-09.xlsx`): modelos Ricoh corregidos, ubicaciones nuevas, 6 altas y
> 2 retiradas a stock (W493K302507, CL9W000316). Solo datos; deshacer en
> `../backups/2026-10-27-antes-axa-064-007/deshacer.sql`. **Al encender la facturación:** cargar la
> tarifa de AXA (pedírsela al usuario) y leer los contadores de las 18 como punto de partida. Y las
> **etiquetas QR en PDF** daban 500 en todos los contratos (`sharp` sin su librería nativa en Vercel):
> arreglado y probado en prod (PR #209). El resto de la tabla sigue igual.

> **2026-10-23 (cierre):** tras una semana de uso real, 9 detalles a pulir → **fila 16**, plan por
> tandas en `docs/plan-pulido-uso-real-2026-10-23.md` (con las decisiones del usuario). **Tandas 1–5
> en prod** (PRs #196–#207, 3 migraciones aplicadas: teléfonos, primera visita automática, hors
> service) + dos arreglos que salieron por el camino (máquinas sin visita de mantenimiento,
> formularios que se vaciaban tras un error). **Tanda 6:** en prod el 2026-10-30 (PR #213). **Siguiente:**
> preguntar al usuario si el «Supprimer» del cliente desaparece también. Tareas de oficina, no de
> código: **crear los planes de mantenimiento** (hoy 0 activos en prod) y completar el teléfono de
> los 51 de 70 clientes que no tienen.

> **2026-10-23:** «Mot de passe oublié» **funcionando en prod** — configurado el panel de Supabase
> (Site URL, que seguía en `http://localhost:3000`, y la plantilla en francés) y probado con una
> cuenta real. Fila 11 cerrada. El resto de la tabla sigue igual.

> **2026-10-21:** doble escaneo obligatorio para los técnicos — **en prod** (PRs #191 y #192, las dos
> migraciones aplicadas): empezar una avería = escanear el QR (abrir la ficha ya no la pasa a
> `en_cours`) y cerrarla = un 2º escaneo, con 60 min para el informe; tabla `incident_scans` + trigger
> en la BD. Cierra la parte a de la fila 7; el Atelier, los admins y los mantenimientos no cambian.
> Falta comprobarlo con la primera avería real. Deshacer: ver
> `docs/rollback-2026-10-21-doble-escaneo.md` (trigger primero, luego app, luego tabla). Detalles
> menores que quedaron de la revisión: fila 15.

> **2026-10-19:** SAV en uso real — tres arreglos en prod (PRs #187–#189): las incidencias del QR se
> cuelgan de la línea de contrato (salen cliente y contrato en admin y técnico; las 5 antiguas
> corregidas en BD, inverso en `docs/rollback-2026-10-19-incidencias-qr.md`); el cuadro «Incidents
> récents» de `/admin` cargaba siempre vacío (consulta rota); y una avería ya no se queda atascada
> en `résolu` si su encuesta ya salió (SAV-2026-0004, devuelta a «Résolu» desde la TV; cerrada a
> mano). Fila 14 nueva. El resto de la tabla sigue igual.

> **2026-10-09:** seguridad — **fila 0 cerrada** (F2, F8, F3 y la numeración SAV, PRs #180–#184,
> todo en prod) y **fila 8 cerrada** (los E2E en local ya no pueden tocar producción, #179). Ver
> «Cerrado el 2026-10-09» bajo la tabla. **Siguiente recomendado:** Supabase Pro (copias diarias) y
> un entorno de ensayo (segundo proyecto Supabase para las previews de Vercel) antes de seguir
> cambiando la app; después filas 1 y 11.

> **2026-10-06:** auditoría de estilo `/apple-design` de `/admin` — PRs #174–#177 en prod (ver
> «Cerrado el 2026-10-06» bajo la tabla). Nuevas filas 11 y 12. Fila 13: ideas de la plantilla
> shadcnstore, para más adelante.

> **🚀 2026-10-01: empieza el uso real** — piloto con 2AS (40 máquinas): etiquetas QR en las
> máquinas y la app en los iPhone de los técnicos. Prod limpia de datos de prueba (fila 5) y
> numeración reiniciada (la 1ª avería real será `SAV-2026-0001`). **Desde hoy, todo cambio sigue
> `docs/cambios-en-produccion.md`**; sus preparativos (§1: Supabase Pro, fila 8, cuenta y máquina
> de prueba) van antes del primer cambio.

| Prioridad | Qué | Por qué duele |
|---|---|---|
| ✅ **0** | **Escaneo de seguridad** | CERRADO (2026-10-09): los 14 hallazgos están cerrados en prod (F2 #180, F8 #181, F3 #182 los últimos) o aceptados (F10–F12, riesgo interno), más la numeración SAV bloqueable que salió en la revisión de F3 (#183, #184). Quedan mejoras menores, sin riesgo de ampliar permisos: ver §«Escaneo de seguridad» abajo. |
| 🔴🔴 **1** | **Princity no trae nada** | Tres procesos diarios, meses ejecutándose, **cero datos**. 321 alertas sin convertirse en incidencias y ni una lectura de contador — y los contadores son la materia prima de la facturación. |
| ✅ **2** | **Limitador de intentos** | CERRADO (2026-09-25): rehecho en Supabase y en prod (PR #159), probado en la web real, variables de Upstash borradas, y franja roja en `/admin` si deja de funcionar. |
| 🔴 **3** | **El aviso de mantenimientos atrasados no se envía** | Si un técnico no hace el mantenimiento, no se entera nadie. |
| 🔴 **4** | **Confirmación antes de emitir factura** | «Forcer» emite al instante y las facturas son inmutables. Hace falta antes de encender la facturación. |
| ✅ **5** | **Borrar los datos de prueba** | HECHO (2026-10-01): sistema limpio para el piloto con 2AS. Ver §«Datos de prueba borrados». |
| 🔎 **5b** | **Comprobar el 2026-10-02 que el cron borró las 7 fotos huérfanas** | `select count(*) from storage.objects where bucket_id='incident-photos'` debe dar **0**. Si siguen 7, el borrado físico de `cleanup-orphan-incident-photos` falla (nunca se ha visto funcionar en prod: hasta hoy no había huérfanas). No bloquea el piloto. |
| ⚠️ **6** | **40 visitas el mismo día / sin válvula de escape** | Afecta al uso real del mantenimiento, no bloquea. |
| ⚠️ **7** | **Escaneo de técnicos: queda un cabo suelto del PR #155** | ~~«En cours» automático al ABRIR la ficha~~ — cerrado el 2026-10-21 (doble escaneo: se pasa a «En cours» al escanear de verdad). Queda: sello QR falsificable por un técnico logueado tecleando `/m/<serie>` (F10–F12); ahora cuesta dos escaneos separados ≥ 1 min, no es imposible. Aceptado por ahora. |
| ✅ **8** | **Los tests E2E en local apuntaban a PRODUCCIÓN** | CERRADO (2026-10-09, #179): `playwright.config.ts` se niega a arrancar si los tests no apuntan a un Supabase local, y la app que arranca para los tests usa esa base local en vez del `.env.local`. Cómo correrlos: `docs/cambios-en-produccion.md` §1. |
| ⚠️ **9** | **Ubicación de una máquina fijable sin escanear** | `recordMachineLocationAction` (Fase 3) no exige un escaneo previo: un técnico podría, llamando a la acción, fijar una máquina sin ubicación en cualquier punto y luego salir 🟢 ahí. Mismo nivel de confianza que el sello QR (el serie y la posición vienen del cliente). Mitiga: el admin ve «Premier scan de X» y puede corregir. Aceptado por ahora. |
| 📱 **10** | **PWA técnicos: probar la Fase 3 en iPhone y seguir** | Geolocalización en prod (PR #157) sin probar aún en un iPhone real: permiso de ubicación, «Itinéraire», «Plus proche», 🟢 en la ficha tras resolver. Después: Fase 4 (uso con mala cobertura, solo lectura) del spec `docs/superpowers/specs/2026-09-22-pwa-tecnicos-design.md`. Al instalar la app a cada técnico: que pulse «Activer les notifications» (se ve en Équipe) y escanee siempre desde la app. |
| ✅ **11** | **«Mot de passe oublié»** | CERRADO (2026-10-23): código en prod desde #186 y panel de Supabase configurado (Site URL `https://amd-service.vercel.app`, asunto «Réinitialisation de votre mot de passe» y plantilla `supabase/templates/recovery.html`, aplicados por la API de gestión). SMTP ya era Resend y las reglas de Supabase (mín. 6) son más laxas que las nuestras (mín. 8): nada que igualar. Probado en prod con una cuenta real: llega el correo, se cambia la contraseña y se entra con la nueva. Detalle en `docs/architecture.md` §Seguridad → Recuperación de contraseña. |
| 🎨 **12** | **PR C de la auditoría `/apple-design` de `/admin`** | Unificar los títulos de página (hoy 6 combinaciones), limpiar ~150 `gray-*`/`red-*` sueltos y las variables heredadas de `:root` en `globals.css` (`--bg-surface`… — de ahí salió el fallo de #174), Agenda flotante con Escape y foco (convertirla en `Dialog` de Headless UI), `active:` en los botones sueltos y quitar la dependencia `@dnd-kit/utilities` (sin uso desde #176). Sin prisa: es pulido. |
| 💡 **13** | **Ideas rescatables de la plantilla shadcnstore** (`silicondeck/shadcn-dashboard-landing-template`, MIT) | No duele: es para más adelante, detrás de las filas 0, 1 y 11. **Solo como inspiración, rehaciéndolo con nuestras piezas** (`Card`, `Badge`, `Button`…): copiar su código metería Radix al lado de Headless UI, dos librerías para lo mismo. Con valor real: **(a)** página «Mon compte» para cambiar la contraseña (los usuarios `juansav`/`josesav`/`amarsav` la tienen pendiente de cambiar); hacerla junto a la fila 11; **(b)** listados con ordenar por columna, paginar y elegir columnas, para cuando estén cargados los 1.200+ equipos (antes, comprobar si los listados ya paginan). Detalles menores: página «En maintenance», tarjetas KPI con tendencia («+12 % vs mois dernier») para `DashboardCharts`, menú lateral de `/admin` plegable a iconos. Descartado: mail, chat, tareas, calendario (maquetas sin datos; ya hay Kanban y FullCalendar), landing, precios, «billing» de SaaS y el personalizador de temas. |
| 🔎 **14** | **Comprobar con la próxima incidencia real del QR** (tras #187) | En su ficha de `/admin` y en el listado deben salir el cliente y el contrato, y el cuadro «Incidents récents» del inicio debe mostrarla. No se ha podido probar en prod sin crear una avería de verdad (no hay aún «máquina de prueba», `docs/cambios-en-produccion.md` §1). De paso: el email de contacto de SAV-2026-0003 (WOORADVICE) tiene una errata (`wooradvicesebegal.com`); si hay que escribirle, usar el de SAV-2026-0006. |
| 🧹 **15** | **Doble escaneo: cinco detalles menores de la revisión** (PRs #191/#192) | Ninguno impide trabajar; salieron en la revisión final del 2026-10-21. **(a)** El borrador del informe (`sessionStorage`, ficha `/tech/incidents/[id]`) se borra al pulsar enviar: si la red se corta justo entonces o la sesión ha caducado, se pierde — borrarlo solo tras guardar con éxito. **(b)** El borrador no va ligado al técnico ni se limpia al cerrar sesión: en un móvil compartido uno vería el informe sin enviar del otro, y un borrador viejo pisa lo guardado en la BD al abrir la ficha — clave por usuario + limpiar al salir + no restaurarlo si la avería ya está resuelta. ~~**(c)** La pista «scannez à nouveau à partir de HH:MM» puede mostrar una hora ya pasada (y sin fecha) — si ya pasó, decir solo «scannez à nouveau».~~ ✅ sustituida por la cuenta atrás de la ficha en 3 pasos (2026-10-29). **(d)** Si falla la BD al guardar un escaneo dentro de `stampQrScan`, el técnico no se entera (solo los fallos de red o tiempo muestran «Scan non enregistré») — que `stampQrScan` diga si escribió la fila. **(e)** `?scan=echec` se queda en la URL y el aviso vuelve a salir al recargar — desde la ficha en 3 pasos solo afecta a la ficha de máquina (`/tech/scan/[serie]`). |
| 🛠️ **16** | **Pulido tras la 1ª semana de uso real** (9 puntos) | **Tandas 1–5 en prod** (2026-10-23, PRs #196–#207): precios de tarifa visibles y con separador de miles, cliente en las tarjetas, contrato tras reemplazo, ventana para las máquinas del contrato, sección Maintenance en la ficha del cliente, teléfono móvil + fijo, máquinas que nunca se borran («Remplacer» / «Hors service»). **Tanda 6 en prod** (2026-10-30, PR #213, merge `4ff6f69`): técnicos con permiso por persona declaran pannes (entran `nouveau` sin asignar) y el kiosko crea pannes y **recogidas** (categoría `recuperation`) con una burbuja «+»; migración `20261029100000` aplicada, reversión en `docs/rollback-2026-10-29-crear-averias.md`. Recogidas sin encuesta y ocultas en el portal. Permiso activado a Issa Ba y Modu Dieme (2026-10-30) y «Signaler une panne» confirmado en uso (2026-11-03). **Queda:** decidir el «Supprimer» del cliente. Plan y decisiones: `docs/plan-pulido-uso-real-2026-10-23.md`. |

**Cerrado el 2026-10-09 (seguridad, todo en prod y comprobado):** E2E en local solo contra un
Supabase local (#179). F2 — un técnico ya no puede cambiar la máquina, la asignación ni el número
de su avería o visita para ampliar lo que ve (trigger `trg_guard_tech_scope_columns`, #180 y #184).
F8 — piezas de mantenimiento y planes aislados por técnico (#181). F3 — un cliente solo crea
averías como el portal: nuevas, sin técnico y firmadas por él (#182). Numeración SAV — el cliente no
elige el número y el contador se salta los ocupados, así que nadie puede bloquear las altas
(#183). Cada cambio: prueba del ataque que falla sin el arreglo, ensayo en local (RLS + E2E con la
app compilada), revisión independiente, copia manual de prod (`../backups/2026-10-09-*`, fuera de
git, con datos de clientes) y simulación en prod dentro de una transacción que se deshace.
Reversiones en `docs/rollback-2026-10-09-*.md`.

**Cerrado el 2026-10-06 (auditoría `/apple-design` de `/admin`, solo presentación):** ventanas
transparentes por clases inexistentes (#174); PR B — pulsación, contraste AA, Kanban sin tarjeta
fantasma y con aviso de error, ventanas con fundido, Agenda deslizante (#175, plan en
`docs/superpowers/plans/2026-10-06-pr-b-apple-design-admin.md`); el mismo fantasma en la TV del
taller (#176, probado en la TV); y la suite **E2E en rojo desde el 2026-09-25**: el limitador de
login (5 / 15 min por `ip:email`) bloqueaba al técnico de prueba a partir del 6º login — `loginAs`
vacía ahora el cupo de ese email `@e2e.test` (#177, 16/16 en verde). No se había visto porque e2e
solo corre si cambian ciertas rutas.

**Cerrado el 2026-09-22:** el verrou de résolution (ninguna avería se cierra sin rastro, probado en
uso real) y el CSAT (probado de punta a punta; era el pendiente más antiguo). Ese día también se
corrigieron tres fallos que solo se ven usando la app: la lista de motivos en blanco sobre blanco en
la TV, las estrellas de la encuesta que se encendían de una en una, y el 404 de la ficha de
mantenimiento que llevaba cuatro meses.

**Cerrado el 2026-09-25 (Fase 3 de la PWA de técnicos — geolocalización):** el falso «QR vérifié»
de los mantenimientos (punto 8 de esta lista). `close_maintenance_visit` ya no pone
`qr_verified = true` a ciegas; el sello solo lo pone el escaneo real (`stampQrScan`), igual que en
las averías. Las visitas cerradas **antes** del 25/09/2026 siguen mostrando su ✓ antiguo, que no
probaba nada — la ficha de `/admin/maintenance/[id]` lo anota para que no se lea como una prueba
real. Detalle en `docs/architecture.md` §3d.

---

## 🔒 Escaneo de seguridad (2026-09-29): lo que queda

Escaneo Claude Security de todo el repo sobre `6c54462`. Informe y parches en
`CLAUDE-SECURITY-20260929-132506/` (**fuera de git**: `CLAUDE-SECURITY-RESULTS.md` y
`patches/PATCHES.md` como índice; cada `F<n>.md` explica el hallazgo y cómo aplicar su parche).
Resumen en `architecture.md` §Seguridad.

**✅ Cerrados:**
- F1 (CRÍTICO) — `princity-sync` exige la secret key en modo `initial` (PR #163, en prod).
- F13 + F14 (LEVES) — las 3 funciones de Princity y `maintenance-cron` exigen `x-cron-secret`; sus
  crons lo envían desde Vault (PR #165, en prod 2026-09-30). Verificado: sin clave → 401;
  `invoke_princity_cron('princity-watchdog')` → 200. Queda confirmar el primer
  `maintenance-daily-check` (08:00 UTC del 2026-10-01) en `net._http_response`.
- F5 (MEDIO) — el formulario público del QR recorta la entrada antes de la regex de etiquetas
  (2 × maxLen); ya no se puede colgar con un texto enorme. 40 000 `<`: 2,99 s → 0,1 ms.
- F4 + F6 (MEDIOS) — fotos: la RLS de `incident_photos` exige la ruta exacta del propio cliente
  (migración `20260930180000`) y toda ruta se filtra con `isIncidentPhotoPath` antes de firmarla con
  service_role (galería, kiosko, `incidentPhotoExists`). Combinados en un solo arreglo (los parches
  chocaban) y revisado de nuevo; las 7 fotos de prod pasan el filtro y son de su dueño.
- F7 (LEVE) — `tech_incident_history_insert` exige además que la avería esté asignada a quien
  escribe y que sea técnico (migración `20260930190000`, renombrada desde el `20260930100000` del
  parche para ir detrás de las ya aplicadas). Test `tests/rls/incident-history-isolation.test.ts`
  corrido en local: pasa con la regla nueva y falla (3 ataques) con la antigua.
- F9 (LEVE) — las plantillas de `send-email` escapan todo valor y solo aceptan URLs http(s); en la
  encuesta solo se saluda a lo que claramente es un nombre (lista de lo permitido, no de dominios:
  la 1ª versión con lista de TLD la tumbó el `/code-review` con `amd.tv/avis`, IDN, puntos Unicode).
  Módulo `_shared/email-templates.ts` + 14 tests (6 fallan sin la protección).
  Fuera de F9, vistos en la revisión: los correos `raw` de facturas (`inv.client_name`) y de
  `parse-counter-document` (`uploadedBy`) meten datos sin escapar (datos que escribe la oficina, no
  anónimos); `escapeHtml` está copiado en 3 sitios; `TemplateName` de `src/lib/email.ts` va por
  detrás del de `_shared`.
- Cabo suelto visto de paso: el cron `princity-sync-daily` sigue llevando una clave en texto plano
  en `cron.job.command` (los otros 4 ya no). Moverlo a Vault cuando se arregle Princity (fila 1).
- **F2 (MEDIO), 2026-10-09** — trigger `BEFORE UPDATE` `trg_guard_tech_scope_columns` en `incidents` y
  `maintenance_visits`: un técnico o cliente ya no cambia `contract_machine_id`, `assigned_to` ni
  (en incidents) `machine_id`, `opened_by`, `source` y `numero_incident` (#180, #184).
- **F8 (LEVE), 2026-10-09** — `tech_read_parts`, `tech_insert_parts` y `tech_read_plans` limitadas a
  `auth_tech_visit_ids()` (#181).
- **F3 (MEDIO), 2026-10-09** — `client_create_incidents` exige la fila del portal: `nouveau`, sin
  técnico, `opened_by` vacío o propio, sin resolución (#182). No había asignaciones a clientes que
  limpiar (0 cuentas de cliente).
- **Numeración SAV (visto en la revisión de F3), 2026-10-09** — un cliente podía ocupar el número que
  tocaba al contador y bloquear todas las altas. `set_incident_numero` fuerza el contador para
  cliente/técnico/anónimo y `next_incident_number` se salta los números ocupados (#183).

**Mejoras menores que quedan (ninguna amplía permisos):**
- `tech_update_visits` deja al técnico cambiar `status`, `scheduled_date`, `notes`, `done_by` o
  `plan_id` de las visitas de sus máquinas (también de otro técnico). Se cerraría como F2: añadir
  esas columnas al trigger, o quitar la política (la app cierra las visitas por RPC con service_role).
- `tech_insert_parts` no la usa la app (las piezas entran por la RPC `close_maintenance_visit`):
  podría borrarse.
- Las políticas `tech_*` y las funciones `auth_tech_*` siguen sin mirar `profiles.role`; hoy no hay
  ninguna vía para que un no técnico sea `assigned_to`, pero un admin o el taller podrían asignar
  por error una avería a una cuenta de cliente (nada en la BD lo impide).

**Sin parche (decisión tomada):**
- **F10–F12 (LEVE) — ACEPTADOS (2026-09-30)** — el sello QR «estuve ahí» es falsificable (amplía el
  punto b) de la sección siguiente): basta con que un técnico con sesión abra `/m/<serie>` o escanee
  una foto de la etiqueta, sin saber programar. Solo lo puede hacer alguien de dentro; el sello se
  toma como pista, no como prueba. Si AMD necesita que valga como prueba: reimprimir etiquetas con
  token HMAC por máquina.
- De paso, los revisores vieron que `cleanup-orphan-incident-photos` tampoco autentica al llamante
  (mismo patrón que F14; sin hallazgo propio).

---

## ⚠️ Escaneo de técnicos: dos cabos sueltos (detectados en el code-review del PR #155, 2026-09-23)

Ninguno bloquea; se dejan anotados para no olvidarlos.

**a) La ficha marca «en cours» al ABRIRLA, no al escanear.** La auto-transición
`assigné → en_cours` (historial: «Mise en cours automatique — scan QR») vive en el render de
`/tech/scan/[serie]` (`src/app/tech/scan/[serie]/page.tsx`). Esa página también se abre desde la
agenda y desde `/tech/planning` sin escanear nada, así que basta con mirar la ficha desde la
oficina para poner en curso las averías del técnico en esa máquina. **Propuesta:** moverla a
`stampQrScan` / `recordQrScanAction` (los dos sitios que sí prueban el escaneo).
⚠️ `tests/e2e/sav-workflow.spec.ts` depende del comportamiento actual (abre la ficha con
`page.goto` y espera `en_cours`): habrá que adaptarlo en el mismo PR.

**b) El sello QR lo puede fingir un técnico logueado** (= hallazgos F10–F12 del escaneo de
seguridad del 2026-09-29), tecleando `/m/<serie>` o llamando a `recordQrScanAction` a mano. Es inherente mientras las etiquetas no lleven una firma (el QR solo
codifica el número de serie). Aceptable por ahora: el sello es un indicio para el semáforo 🟢/🟡,
no un control de seguridad.

---

## ✅ Mantenimiento: «QR vérifié» ahora es real — RESUELTO (2026-09-25, Fase 3 geolocalización)

> **Resuelto tal como proponía esta entrada:** `close_maintenance_visit` ya no escribe
> `qr_verified = true` a ciegas; el sello lo pone solo el escaneo real (`stampQrScan`), igual que
> en las averías (migración `20260925100000`, trigger `guard_field_evidence` de paso impide que un
> usuario logueado se lo escriba a mano), y solo sella la visita que toca (la pendiente más
> antigua con fecha ≤ hoy + 14 días). Las visitas cerradas **antes** del 25/09/2026 conservan
> su ✓ antiguo (no se reescribe el histórico) — la ficha de `/admin/maintenance/[id]` lo anota para
> que no se lea como una prueba real. Detalle en `docs/architecture.md` §3d.

Problema **anterior** a los avisos push (no lo introduce el PR #156; se vio al revisar a dónde
debía llevar el aviso de un mantenimiento asignado). Se deja el análisis original como historial:

- La RPC `close_maintenance_visit` (`supabase/migrations/20260604140000_close_maintenance_visit_rpc.sql`)
  escribe **siempre** `qr_verified = true`, pase lo que pase.
- La ficha de máquina `/tech/scan/[serie]` se abre también desde la agenda y desde `/tech/planning`
  **sin escanear nada**, y enlaza con el formulario de cierre
  `/tech/scan/[serie]/maintenance/[visitId]`.
- Resultado: un técnico puede cerrar una visita desde la oficina (o desde casa) y queda como
  «verificada por QR».

Por eso el aviso push de un mantenimiento asignado abre `/tech/planning` y **nunca** el formulario de
cierre (PR #156).

**Propuesta:** sellar `qr_verified` del mantenimiento solo desde el escaneo real — igual que las
averías con `stampQrScan` — y pasar ese valor a la RPC (`p_qr_verified`) en vez de fijarlo a `true`.
Relacionado con el punto b) de la sección anterior (el sello QR sigue siendo falsificable por un
técnico logueado mientras la etiqueta no lleve firma).

---

## 🔴🔴 Princity: los tres procesos automáticos funcionan «bien» pero NO TRAEN NADA

> **Descubierto el 2026-09-15**, de rebote, haciendo una consulta ad-hoc de contadores a la API de
> Princity. Es el hallazgo más grave abierto ahora mismo: **llevamos meses creyendo que Princity
> alimentaba el sistema solo, y no ha entrado ni un dato.**
>
> ### Qué está pasando, en cristiano
>
> Cada noche se ejecutan tres procesos que hablan con Princity. Los tres terminan sin error y se
> apuntan a sí mismos como «correcto», así que el vigilante (`princity-watchdog`) nunca ha avisado.
> Pero no traen nada: es como un cartero que sale, hace la ronda y vuelve con la saca llena porque
> no sabe leer los sobres.
>
> ### Los números (prod, tabla `princity_api_logs`, 2026-09-15)
>
> | Proceso | Veces ejecutado | Registros creados |
> |---|---|---|
> | `princity-alerts` (averías) | **3.019** | **0 incidencias** — y `/v3/alerts` tiene **321 alertas activas** |
> | `princity-counters` (contadores) | **248** | **0 lecturas** importadas, nunca |
> | `princity-sync` (clientes/equipos) | 139 | Solo clientes (1-6/día). **0 máquinas** |
>
> Comprobación cruzada: en `machine_counters` hay **0 filas** con
> `notes = 'Importé automatiquement depuis Princity API'`. Las 74 que existen vienen todas del OCR
> por email. Y no es por falta de contratos: **2AS (`099-28`) tiene 40 líneas activas, 16 de ellas
> con `princity_device_id`, y `billing_day = 1`** — el día 1 de cada mes debería haber importado.
>
> ### Causa 1 — hablamos de usted y nos responden de tú (afecta a contadores y alertas)
>
> En la petición pedimos los campos por su **nombre largo** (`BillingCounter.date`,
> `Alert.description`) —y eso es correcto, la API lo exige así en `fieldIds`—. Pero **la respuesta
> viene con el nombre corto**:
>
> ```jsonc
> // lo que devuelve /v3/billingCounters de verdad (verificado contra la API real)
> { "date": "2026-09-15", "deviceId": "17-0", "endMono": 42497, "endColor": 28210 }
> // lo que devuelve /v3/alerts
> { "severityLevel": "WARNING", "companyId": "34", "code": 801,
>   "description": "Non détecté(e)…", "activationDate": "2024-10-09T10:11:08.847+00:00",
>   "deviceId": "34-0" }
> ```
>
> El código lee `entry['BillingCounter.date']` → `undefined` → `continue`. Sale del bucle sin
> procesar nada y termina «con éxito».
>
> - `supabase/functions/princity-counters/index.ts` — líneas del bloque `entry['BillingCounter.*']`
> - `supabase/functions/princity-alerts/index.ts` — líneas del bloque `entry['Alert.*']`
>
> ### Causa 2 — a `/v1/devices` le falta un parámetro obligatorio (afecta a la sincronización)
>
> `fetchAllDevices()` (`supabase/functions/princity-sync/index.ts:36`) llama con
> `{ contract: c.prefix }`. Falta **`status`**, que la documentación marca como *required*. Sin él,
> Princity responde **HTTP 400 «Provided contract doesn't exist»** — un mensaje que despista, porque
> el contrato sí existe. El `.catch(() => [])` se lo traga y devuelve lista vacía.
>
> Valores válidos: `ACTIVE | INACTIVE | DELETED`. Hay que pedir **los tres** para tener el catálogo
> completo (comprobado: 58 activos + 6 inactivos + 118 dados de baja = **182 equipos**).
>
> ```bash
> GET /v1/devices?contract=16&status=ACTIVE     # ✅ 200
> GET /v1/devices?contract=16                   # ❌ 400 "Provided contract doesn't exist"
> ```
>
> ### Estado del arreglo (2026-12-07)
>
> - ✅ **Corregidas en código** (PR #217, merge `28c03fe`): `princity-counters` (clave corta) y `princity-sync` (`status` `ACTIVE`+`INACTIVE`, errores visibles, un solo aviso resumen).
> - ✅ **`princity-sync` (modo normal) solo trae máquinas con comunicación en los últimos 30 días y clientes que tengan alguna**, y tiene **modo simulación** (`POST {"mode":"dry-run"}` + `Authorization: Bearer <secret key>`, no escribe nada; con `"assumeCleanup":true` simula el estado tras borrar máquinas/clientes sin contrato). ⚠️ El campo de fecha (`currentCounter.date` de `/v1/deviceDetails`; `lastUpdate` no está en esa respuesta según la doc) **no está verificado contra la API real**: pendiente de comprobar con la primera simulación (si viene vacío todo saldrá `sin_fecha` y no se crearía nada).
> - ✅ **`princity-sync` publicada el 2026-12-07** desde la rama (PR #217, antes del merge) y simulación verificada contra la API real: la fecha `currentCounter.date` llega bien. Ese día se **limpió la BD**: borradas 36 máquinas y 34 clientes sin contrato y sin actividad en Princity (quedan 118 máquinas y 38 clientes); copia y `deshacer.sql` en `../backups/2026-12-07-antes-limpieza-princity/`.
> - ⏸️ **`princity-counters`: corregida en código pero NO publicada, por decisión del usuario (2026-12-07): de momento los contadores de Princity se quedan fuera de la app.** Cuando se retome: publicarla (`docs/cambios-en-produccion.md` apartado C) y verificar con datos (filas nuevas en `machine_counters`).
> - ⏳ **Queda:** añadir a su contrato tres máquinas que comunican con Princity y son de clientes con contrato: `W512J900206` (NEW MARITIME), `E175M330058` (SOGEST) y `CH3A000734` (CLINIQUE DE L'AMITIE). «2AS TECHNCS» y «2AS» son empresas distintas (confirmado por el usuario).
> - 🔴 **`princity-alerts` sigue sin arreglar** (pasos 1 y 3 para esa función, y el aviso de la avalancha de alertas, más abajo).
>
> ### Pasos para arreglarlo
>
> 1. **Corregir la lectura de la respuesta v3** en `princity-counters` y `princity-alerts`: leer la
>    clave corta. Mejor: un helper que acepte las dos formas
>    (`entry[k.split('.').pop()] ?? entry[k]`), por si Princity vuelve a cambiar.
> 2. **Añadir `status` a `/v1/devices`** en `princity-sync`, recorriendo los tres estados, y **dejar
>    de tragarse el error**: que un 400 quede registrado en `princity_api_logs` con su mensaje.
> 3. **Que el «éxito» signifique algo.** Hoy las tres se marcan `success` aunque no procesen nada.
>    Propuesta: si `records_processed > 0` y `records_created == 0` durante N ejecuciones seguidas,
>    que el watchdog avise. Un verde que no distingue «no había nada» de «no entendí nada» es peor
>    que no tener semáforo.
> 4. **Verificar con datos, no con el estado:** contar filas creadas en `princity_api_logs` después
>    de encender. El `princity_health` en verde no vale como prueba.
>
> ### ⚠️ Cuidado al encender las alertas
>
> Hay **321 alertas activas acumuladas** desde 2024 esperando en Princity. Si se arregla
> `princity-alerts` sin más, entrarán **todas de golpe** como incidencias nuevas. Antes de encender:
> filtrar por `Alert.activationDate` (solo las recientes) o marcar las antiguas como ya vistas.
>
> ### Consecuencias que conviene tener presentes
>
> - Los contadores de 2AS **nunca han llegado solos**; todo lo que hay vino del OCR por email.
> - Las averías que detecta Princity **no han creado ni una incidencia** en el SAV.
> - El catálogo de máquinas **no se actualiza** desde la carga inicial de mayo de 2026.
>
> Ver también la memoria `project_princity_crons_silenciosos.md`.

---

## ✅ Limitador de intentos — EN PROD EN SUPABASE (2026-09-25), CERRADO

> **Qué pasó (2026-09-14):** la base gratuita de Upstash que limitaba los intentos se borró por
> inactividad y **nadie podía entrar en la aplicación** (500, «ERROR 3227098399»). Se arregló para
> que un limitador caído deje pasar (PR #128), pero desde entonces las 8 puertas públicas (login,
> signup, verify, csat, contacto, formulario del QR y su foto) estaban **sin freno**.
>
> **Hecho (2026-09-25):** el limitador vive ahora en nuestra propia base: tabla `rate_limit_hits` +
> función `check_rate_limit` (solo `service_role`) + limpieza horaria con `pg_cron`. Migración
> `20260925110000`. Upstash retirado del código. Detalle en `architecture.md` §Seguridad.
>
> **En producción (2026-09-25):** PR #159 (`7529bfc`) + `db push` de la migración. Probado en la
> web real: 4 POST vacíos a `/api/contact` → `400, 400, 400, 429` (cupo de 3/h). El login usa el
> mismo camino (5 cada 15 min por IP+email).
>
> **Cerrado (2026-09-25):** variables de Upstash borradas de Vercel y `.env.local`. **Aviso:** cada
> carga de `/admin` hace una prueba en seco del limitador; si falla, franja roja «Limiteur de
> tentatives hors service» (`isRateLimiterHealthy()` en `src/lib/rate-limit.ts`).

---

## ✅ Encuesta de satisfacción — PROBADA DE PUNTA A PUNTA (2026-09-22)

> **Estado: PROBADA Y FUNCIONANDO.** La cadena entera se verificó con un correo real el
> 2026-09-22 (y antes, el 2026-09-18, con el código anterior al verrou).
>
> **`SAV-2026-0014`, la prueba buena:** un técnico (`testsav`) resolvió desde `/tech` con su
> informe («Bourrage bac 1») a las 21:22:42 → el correo salió **un segundo después** y la avería
> se cerró sola → a las 21:24:40 llegó la respuesta **⭐5 «Nice»**. Dos minutos de punta a punta,
> visible en `/admin/avis`.
>
> **Y la contraprueba, el mismo día:** `SAV-2026-0011`, resuelta desde la **oficina**
> (`bureau` · «Résolu par le client»), **no generó ninguna encuesta** — que es justo lo que
> introdujo el verrou (PR #145). Preguntarle al cliente qué tal le atendió el técnico, cuando no
> fue ninguno, no tenía sentido.
>
> **De la prueba salió un fallo, ya corregido** (PR #149, `0b62e1a`): en la página de la encuesta
> las estrellas **se encendían de una en una** — elegir 5 iluminaba solo la quinta. Llevaba ahí
> desde que se creó la página; no se había visto porque hasta el 17 de septiembre **nunca había
> llegado una encuesta a nadie**. La nota guardada siempre fue la correcta: era un fallo de
> pintado.
>
> **Contexto de por qué importaba:** hasta ese día no se había enviado ni una sola encuesta en
> toda la vida de la app. Los pasos de abajo se conservan como guión por si hay que repetir la
> prueba tras un cambio grande.
>
> **Los pasos:**
> 1. Escanear el QR de una máquina (o ir a `/signaler/<nº de serie>`) y comprobar que **el email es
>    obligatorio**. Poner uno propio, de verdad.
> 2. Enviar la avería de prueba.
> 3. Resolverla **desde la app del técnico, con su informe**. ⚠️ **Ya no da igual desde dónde:**
>    desde el 2026-09-22 (verrou de résolution) una resolución de **oficina** —kanban, ficha admin o
>    kiosko— **no manda encuesta a propósito** y archiva la avería directamente. Preguntar «¿qué tal
>    le atendió el técnico?» por algo cerrado por teléfono no tenía sentido. Para esta prueba hace
>    falta la vía `intervention`.
> 4. Comprobar que **llega el correo**, con el nombre, la referencia `SAV-AAAA-NNNN` y el equipo — y
>    **sin** la jerga interna «Incident QR».
> 5. Responder con **2 estrellas** y un comentario.
> 6. Verificar los tres sitios: `/admin/avis`, el bloque «Avis du client» de la ficha, y la **franja
>    roja** del tablero de `/admin`.
> 7. **Borrar la avería de prueba** al terminar.
>
> **Si no llega:** mirar el historial de la propia avería. Ahora, cuando el envío falla, queda escrita
> ahí la razón (sin destinatario / fallo del email / fallo al crear la encuesta) — justo lo que antes
> no existía y por eso el problema tardó meses en verse.

---

## ✅ Verrou de résolution — CERRADO Y VERIFICADO EN USO REAL (2026-09-22)

> **Estado: las cuatro entregas en producción y PROBADAS POR EL USUARIO el 2026-09-22.** Plan:
> `docs/plan-cierre-averias-2026-09-18.md` (PRs #143, #144, #145 y #146). Migración
> `20260922100000` aplicada y trigger verificado en prod (`tgenabled = 'O'`). Documentado en
> `docs/architecture.md` §Verrou de résolution.
>
> **Prueba real, con la TV del taller incluida:** la ventana pide motivo y explicación al arrastrar
> a «Résolu» **y** a «Fermé» desde una columna abierta; escribir más de dos minutos en la TV no
> borra el texto; el técnico no puede resolver con el informe vacío; y la resolución de oficina
> acaba en «Fermé» sin mandar encuesta. Verificado además en la base: `SAV-2026-0011` quedó
> `fermé` / `bureau` / `client`, con su explicación y `resolved_at = closed_at` — archivada en el
> mismo gesto, como se diseñó.
>
> **Un fallo encontrado y corregido durante la prueba** (PR #147, `2817929`): en la TV, la lista de
> motivos salía **en blanco sobre blanco**. El menú desplegable lo pinta el sistema, no la página, y
> las `<option>` heredaban el texto blanco del kiosko sobre el fondo blanco del menú. Ahora llevan
> color y fondo propios. Salió justo donde el plan avisaba de que saldría.
>
> **Lo que queda de esta línea de trabajo:** nada bloqueante. Los pasos de abajo se conservan como
> guión por si hay que repetir la prueba tras un cambio grande.
>
> **Los pasos:**
> 1. En `/admin/incidents`, arrastrar una avería a **«Résolu»**: debe abrirse la ventana pidiendo
>    motivo y explicación. Cancelar → la tarjeta **no** se mueve.
> 2. Repetirlo arrastrando a **«Fermé»** desde una columna abierta: debe pedir lo mismo (era el
>    atajo barato).
> 3. Confirmar con un motivo: la tarjeta acaba en **«Fermé»**, no en «Résolu», y **el cliente no
>    recibe encuesta**.
> 4. En la ficha, comprobar la tarjeta **«Résolution»** (vía, motivo, explicación y el semáforo del
>    QR) y que el historial explica el salto a «Fermé».
> 5. En la lista, comprobar la columna **Résolution** (verde/ámbar) y el filtro por vía.
> 6. **En el kiosko**: resolver desde la TV y comprobar que (a) escribir más de dos minutos **no**
>    borra el texto, y (b) al confirmar aparece el aviso verde «résolue au bureau et archivée» — la
>    tarjeta desaparece del tablero y sin ese aviso parecería que no funcionó.
> 7. Como técnico, intentar resolver **con el informe vacío**: debe negarse.
> 8. Reabrir una avería ya resuelta y volver a abrirla como técnico: el informe anterior **ya no
>    aparece** en el formulario (aparece archivado en el historial). La segunda visita tiene que
>    traer su propio informe.
>
> **Borrar las averías de prueba al terminar.**

---

## 🔴 Mantenimientos: el aviso de «EN RETARD» no se envía NUNCA

> **Descubierto el 2026-09-22**, al preguntarse lo más básico: *«¿cómo sabemos si los técnicos han
> hecho los mantenimientos?»*. La respuesta incómoda es que, si **no** los hacen, no se entera nadie.
>
> ### Qué pasa
>
> El cron diario (`maintenance-daily-check`, 8:00, activo y sin fallos en 134 ejecuciones) hace dos
> cosas: marca como `en_retard` las visitas cuya fecha ya pasó, y avisa por Matrix de las que vienen.
> Pero el aviso busca visitas que cumplan **las dos** condiciones:
>
> ```ts
> .gte('scheduled_date', todayStr)      // de hoy en adelante
> .eq('matrix_notified', false)         // que no se hayan avisado ya
> ```
>
> Una visita atrasada falla las dos: su fecha es **anterior** a hoy, y ya se avisó cuando estaba
> próxima (el cron la marcó `matrix_notified = true` entonces). El mensaje
> `⚠️ MAINTENANCE EN RETARD` existe en `supabase/functions/maintenance-cron/index.ts` pero **es
> inalcanzable**: para que `isOverdue` sea true haría falta una visita `en_retard` con fecha futura,
> y el estado `en_retard` se pone justamente cuando la fecha ya pasó.
>
> **Consecuencia:** un mantenimiento sin hacer no genera ninguna alerta. Solo se ve entrando a
> `/admin/maintenance`. Es el mismo patrón que los crons de Princity: algo que parece vigilar y no
> vigila.
>
> ### Cómo arreglarlo
>
> Un segundo bloque en el cron, independiente del de «próximas»: buscar `status = 'en_retard'` sin
> filtrar por fecha y avisar con una cadencia propia (¿cada mañana? ¿solo lunes?), con un contador
> aparte —`matrix_notified` ya está gastado por el aviso de «planificada»— o simplemente reenviando
> un resumen: «3 mantenimientos atrasados: …». Un resumen diario evita 40 mensajes sueltos.
>
> ### De paso, comprobar que Matrix está configurado
>
> `notifyMatrix()` **se calla si faltan las variables** (`MATRIX_HOMESERVER_URL`,
> `MATRIX_ACCESS_TOKEN`, `MATRIX_MAINTENANCE_ROOM_ID`): no lanza, no registra nada. Nunca se ha
> verificado que los avisos lleguen de verdad. **Ocasión inmediata:** las 40 visitas creadas el
> 2026-09-22 a las 21:34 están fechadas el **23/09**, así que el cron de mañana a las 8:00 debería
> mandar 40 avisos. Si no llega ninguno, es que Matrix no está configurado.
>
> **Actualización 2026-10-01:** fallo confirmado en prod — el cron de las 8:00 del 2026-10-01
> respondió `«Aucune visite à notifier»` con las 40 visitas en `en_retard`. Esas 40 visitas (y su
> plan) eran de prueba y se borraron ese mismo día; Matrix sigue sin verificarse.

---

## ⚠️ Mantenimientos: 40 visitas el mismo día, y ninguna forma de corregir a mano

> **Dos cosas vistas el 2026-09-22 al mirar los datos reales del primer plan de mantenimiento
> (contrato 2AS, 40 máquinas).** Ninguna es urgente; las dos afectan al uso real.
>
> ### 1. Todas las visitas nacen el mismo día
>
> Al crear el plan se generaron **40 visitas con la misma fecha** (23/09). Un técnico tendría
> cuarenta mantenimientos en un día por todo Dakar, y el aviso diario mandaría cuarenta mensajes de
> golpe. Conviene repartir la generación inicial (por zona, por semana, por técnico) o al menos
> avisar en resumen en vez de uno por uno.
>
> ### 2. Un mantenimiento hecho sin escanear no se puede registrar
>
> Cerrar una visita exige escanear el QR de esa máquina: la RPC `close_maintenance_visit` compara la
> serie escaneada con la de la visita y rechaza si no coinciden. Es una garantía sólida —nadie puede
> inventarse un mantenimiento— pero **no tiene válvula de escape**: si la etiqueta está despegada o
> el móvil sin batería, esa visita se queda `en_retard` para siempre.
>
> En las **averías** se decidió lo contrario a propósito (el QR es semáforo 🟢/🟡, nunca bloqueo,
> ver §Verrou de résolution en `architecture.md`): un técnico sin salida busca un atajo. Merece la
> pena decidir si los mantenimientos deben seguir el mismo criterio —por ejemplo, permitir cerrar
> sin escaneo dejándolo marcado como «sin verificar»— o si aquí el bloqueo duro compensa.

---

## ✅ Datos de prueba borrados — HECHO (2026-10-01), antes del piloto con 2AS

Borrado en prod en una sola transacción (con comprobación de cifras; si algo no cuadraba, se
deshacía entero):

- **Las 7 averías** que había (`SAV-2026-0008` a `0014`): todas eran pruebas (QR abierto por el
  usuario, `test@test.com` o asignadas a `testsav`). Con ellas, en cascada, su historial, piezas y
  filas de fotos. Antes, sus **3 filas de encuesta** (`csat_responses` es `NO ACTION`).
- **El plan de mantenimiento mensual de 2AS** (`c057b685…`, creado el 22-09 como prueba) y sus
  **40 visitas** (todas `en_retard`, fechadas el 23-09, ninguna hecha ni asignada).
- **Numeración reiniciada:** `incident_counters` 2026 → 0; la primera avería real será
  `SAV-2026-0001`.
- **Cuenta `testsav@amd-service.com`** (técnico con contraseña conocida): borrada de `auth.users`
  (perfil y suscripción push en cascada). Se borró **después** de las averías para que el
  `SET NULL` de `assigned_to` no disparara avisos push. Verificado: 0 avisos generados.
- Los **7 archivos de foto** siguen en el bucket `incident-photos`, ya sin fila: los borra solo el
  cron diario `cleanup-orphan-incident-photos` (huérfanas de más de 24 h).
  Comprobado el 2026-10-01: el cron (jobid 8, `30 2 * * *` UTC) está activo y se lanzó esa noche,
  y `orphan_incident_photo_paths()` devuelve las 7. **No verificado:** que la llamada a la API de
  Storage las borre de verdad (la respuesta de pg_net solo dura ~6 h y `get_logs` del MCP no
  funciona). Verificar el 2026-10-02 (fila 5b de la tabla).

⚠️ Sigue pendiente lo de abajo (§«40 visitas el mismo día»): el diseño que crea todas las visitas
del plan el mismo día no ha cambiado. Al crear el plan **real** de 2AS, repartir las fechas.
El botón «Supprimer» de la ficha de avería (`deleteIncidentAction`) sigue sin comprobar el error
del borrado.

---

## 🟡 Deuda menor heredada, detectada al revisar el CSAT (no urgente)

> Dos cosas **anteriores** a ese trabajo, que salieron en su revisión de código y se dejaron a
> propósito fuera para no inflar el PR:
>
> 1. **Ninguna plantilla de `send-email` escapa el HTML que interpola** (las 6: `ticket_open`,
>    `ticket_assigned`, `ticket_resolved`, `csat`, `counter_batch_processed`, `raw`). El dato más
>    expuesto es el nombre que cualquiera escribe en el formulario público del QR. El riesgo real hoy
>    es bajo — la Server Action ya quita las etiquetas `<...>` antes de guardar —, pero el arreglo
>    correcto es añadir un `escapeHtml` a **las seis a la vez**, no parchear una y dejar las otras.
> 2. **La vista `v_machine_parts_history` concede permisos a `anon`** (privilegios por defecto de
>    Supabase; su migración no lleva `REVOKE`). **No hay fuga de datos**: es `security_invoker`, así
>    que la RLS de las tablas base corta igualmente. Pero el grant sobra y conviene alinearla con
>    `v_machine_park` y `v_csat_feedback`, que sí lo revocan.

---

## ✅ Audio de la Raspberry del kiosko — CERRADO Y VERIFICADO EN LA TV (2026-09-17)

> El sonido **sale por la TV del taller** y la cadena entera está verificada: se abrió una
> incidencia de prueba, **sin tocar el kiosko**, y la campana **sonó sola**. Ya no hace falta el
> botón del altavoz de la cabecera (ese nunca probó nada: al nacer de un clic, Chromium siempre
> lo deja sonar). Con esto, el montaje del kiosko del taller queda **completo**.
>
> **De paso apareció otra cosa**, y conviene recordarla: `ssh root@192.168.2.106` daba
> `Connection refused`. La Pi no estaba apagada — **esa IP ya era el móvil de alguien**. La
> Raspberry está ahora en **`192.168.2.114`**. Volverá a pasar mientras no se reserve la IP en el
> router; cómo encontrarla: «Encontrar la Raspberry en la red» en `docs/kiosque-atelier-raspberry.md`.
>
> ⏰ **Único cabo suelto** (menor): comprobar el reloj de la Pi (`timedatectl`, zona
> `Africa/Dakar`). De él depende el silencio nocturno de 19:00 a 07:00 — si la zona horaria está
> mal, el kiosko callará (o sonará) a horas equivocadas.

---

## ✋ Capa 2 del candado de facturación — confirmación antes de emitir «Émettre»/«Forcer»

> **Qué:** hoy los botones **«Émettre la facture»** y **«Forcer la facturation»** (`src/components/admin/ContractInvoicePreview.tsx`) emiten una factura **real, definitiva e inmutable en un solo clic**, sin diálogo de confirmación. El único freno actual es la **Capa 1** (candado global `billing_settings`, 2026-09-04) que mantiene la facturación APAGADA durante la fase de prueba del SAV.
>
> **Cuándo retomar:** **antes de ENCENDER la facturación** (antes de `UPDATE public.billing_settings SET billing_enabled = true`). Una vez encendida, un clic accidental de un admin emite una factura de verdad → hay que interponer una confirmación.
>
> **Cómo (propuesta):** modal de confirmación (usar `@headlessui/react`, ya es dependencia) al pulsar «Émettre»/«Forcer», que:
> 1. Recuerde que la factura es **irreversible** (solo se puede anular, no borrar) e indique cliente, contrato, mes y total.
> 2. Exija una acción deliberada extra (p. ej. escribir `EMETTRE`, o un segundo clic explícito «Confirmer l'émission»).
> 3. Para «Forcer», remarque además que hay **máquinas sin relevé** que se facturarán al forfait (estimadas).
>
> **Por qué pendiente:** decisión consciente (2026-09-04). Con la Capa 1 apagando la facturación durante la prueba, la confirmación no es urgente; se implementa como paso previo a encender. Ver memoria del candado y `docs/architecture.md` (§Sistema de Facturación → Candado de facturación).

---

## ⏰ Verificar el agente de anomalías cuando empiecen a entrar datos reales

> **Qué:** las Fases 0-3 del *historial de piezas + agente de anomalías* (spec `docs/superpowers/specs/2026-06-15-historial-piezas-anomalias-design.md`) están en prod, pero el agente **no produce alertas hasta que haya datos**: hoy (2026-06-16) hay **0 lecturas de contador** cargadas y casi ningún cambio de pieza registrado.
>
> **Cuándo retomar:** en cuanto se empiece a cargar contadores con regularidad (vía el agente OCR / importación). Entonces:
> 1. Verificar que `v_part_yield_baseline` empieza a producir rendimientos aprendidos coherentes (revisar `samples`; exigir un mínimo antes de fiarse).
> 2. Ejecutar el recálculo del agente (`/admin/anomalies`) y revisar que los semáforos 🟢🟡🔴 tienen sentido con los datos reales; ajustar los umbrales con AMD.
> 3. Confirmar que el cálculo respeta los reemplazos de máquina (ya cubierto por `repl_epoch`, pero validar con un caso real).
> 4. **Cargar las fichas del fabricante** (`part_yield_specs`) de los modelos principales (Ricoh MP C3002/C3003, etc.) por SQL — da la referencia preventiva desde el día 1, sin esperar al histórico. Se puede hacer en cualquier momento; la vista `v_part_yield_effective` las prioriza automáticamente.
>    - ⚠️ **`marque`/`modele` EXACTOS:** el enlace ficha↔máquina es por igualdad de texto. Copiar los valores de `SELECT DISTINCT marque, modele FROM machines` (sin espacios de borde ni variaciones de mayúsculas) — si no casan, la anomalía NO salta y NO da error. Detectado en el review holístico (2026-06-16); hoy `machines` está limpia, pero al cargar fichas a mano es el fallo más probable.
>    - ⚠️ **Unidad:** la vista efectiva solo usa `unit='copies_total'`. Las fichas de tóner color suelen venir del fabricante en *copias color*; conviértelas a copias totales (o decide el mapeo pieza→unidad como ampliación) antes de cargarlas, o no producirán señal.
>
> **Por qué pendiente:** decisión consciente (2026-06-16) de construir el armazón completo ahora y verificarlo con datos cuando lleguen, en vez de bloquear la feature esperando a los contadores.

---

## 1. ✅ Tests de los flujos críticos — Fases 1 y 2 COMPLETADAS (2026-06-11)

- ✅ **Fase 1** (PR #77): `extractSerie()` → `src/lib/qr.ts` + tests; `getIncidentDisplayName` + `TECH_INCIDENT_SELECT` en `src/lib/incident.ts` + tests.
- ✅ **Fase 2 — aislamiento RLS** (PR #82): `tests/rls/` corre contra Supabase local efímero (Docker) en el job de CI `.github/workflows/rls.yml` (`npm run test:rls`). 6 tests: técnico ve solo lo suyo (no lo de otro técnico), cliente sus contratos, admin todo, anon nada, técnico no edita incidencia ajena. **Verificado en CI sobre base reconstruida desde cero.**
- ✅ **Fase 3 — E2E Playwright** (PR #84): `tests/e2e/` corre en el job de CI `.github/workflows/e2e.yml` (Supabase local + build/start de la app + Chromium). 4 tests: login por rol (admin/técnico/cliente aterrizan en su sección) + recorrido SAV completo (admin asigna → auto `assigné` → técnico la ve en /tech → abre /tech/scan/<serie> → auto `en_cours` + `incident_history`). **Verificado en CI (4 passed, estable).** Gotcha extra: sin `GRANT SELECT` table-level a `authenticated` en local, los **embeddings** de PostgREST (`/tech/incidents`) fallan → el workflow otorga las default privileges a los 3 roles.

> ⚠️ **Hallazgo del montaje (P0-1 parcialmente reabierto y vuelto a cerrar):** la reconstrucción limpia de migraciones fallaba por un `REVOKE` sobre funciones legacy inexistentes (`20260508182457`) — arreglado con `to_regprocedure` condicional. Además, el Postgres local del CLI no reproduce las default privileges de Supabase para `service_role` → el job de CI las otorga explícitamente (solo `service_role`, backend). La cadena de migraciones **ahora sí se reconstruye desde cero** (verificado en CI).

<details><summary>Contexto original (histórico)</summary>

### Por qué
La cobertura de tests actual (`billing.test.ts`, `invoicing.test.ts` = 67 tests) cubre **solo el núcleo financiero**. Toda la experiencia de usuario —flujo de incidencias, queries dependientes de RLS, escáner QR, Server Actions— **no tiene tests**. Los 4 bugs de incidencias arreglados el 2026-06-09/10 (técnico veía 0 incidencias por un `select` roto; RLS de `machines` que ignoraba incidencias públicas; escáner que parseaba mal el QR; pantalla en blanco) vivían justo en esa zona y llegaron a producción sin que nada saltara. Esta tarea cierra ese hueco.

### Setup actual a respetar
`vitest` (entorno `node`, `include: src/**/*.test.ts`), tests unitarios de lógica pura en `src/lib`. Sin Supabase ni testing de React/DOM hoy. El plan crece por fases para no romper ese setup de golpe.

---

### Fase 1 — Unit tests de lógica pura ya extraíble (esfuerzo: bajo · empezar por aquí)

Encaja con el setup actual sin tocar infraestructura. Alto retorno inmediato.

- [ ] **`extractSerie()` del escáner** (`src/app/tech/scan/qr-scanner.tsx`).
  - Ya es función pura. Moverla a `src/lib/qr.ts` y testear `src/lib/qr.test.ts`:
    - URL completa del gateway → `…/m/CN88THY0CK` ⇒ `CN88THY0CK`
    - `/m/<serie>` relativo ⇒ `<serie>`
    - rutas antiguas `/maquina/<serie>` y `/tech/scan/<serie>` ⇒ `<serie>`
    - nº de serie suelto ⇒ él mismo
    - serie con caracteres especiales (URL-encoded) ⇒ decodificado correcto
  - *Habría cazado el bug #3 directamente.*

- [ ] **Mapeo incidencia → nombre a mostrar** (lista del técnico).
  - Extraer a `src/lib/incidents.ts` la función que, dada una fila de incidencia, devuelve el nombre (`cliente ?? machine_id ?? título`). Testear los 3 caminos (interna con cliente, pública con machine_id, sin nada).
  - Centralizar el **string del `select`** de la lista del técnico como constante exportada y testeada (que mencione `contract_machines(contracts(clients(nom_client)))`, `machine_id`). Evita que vuelva a colarse un `select` apuntando a una columna inexistente.

- [ ] *(Stretch)* **Test de "contrato de esquema"**: un test que lea `src/lib/supabase/types.ts` (tipos generados) y verifique que las columnas referenciadas en los `select` críticos existen. Cazaría bugs tipo `clients!client_id` en CI. Avanzado; opcional.

---

### Fase 2 — Integración de RLS contra Supabase local (esfuerzo: medio-alto · MÁXIMO valor)

Es la capa que cubre los bugs #1 y #2 de verdad: visibilidad por rol. Requiere stack local para no tocar producción.

- [ ] **Infra:** `supabase start` (stack local) + `supabase db reset` (aplica las 62 migraciones). Script `test:rls` aparte del `test` unitario (no correrlo en el CI normal hasta que sea estable; o job separado con servicio Supabase).
- [ ] **Helpers de fixtures** (vía `service_role`/admin client): crear usuarios auth de prueba (`auth.admin.createUser`) para cada rol, un cliente, un contrato con línea, máquinas, y dos incidencias (una **pública** `machine_id`, una **interna** `contract_machine_id`).
- [ ] **Casos (firmando como cada rol, ejecutando las queries reales de las páginas):**
  - Técnico A ve **su** incidencia (pública **y** de contrato); **no** ve la de Técnico B.
  - Técnico A ve **su máquina** vía RLS (`auth_tech_assigned_machine_ids`), tanto si la incidencia es pública como de contrato. *(Cubre el bug #2.)*
  - Cliente ve solo las incidencias de **sus** contratos; no las de otros.
  - Admin ve todo. Anónimo no ve nada.
  - Inmutabilidad/permisos ya cubiertos por billing — no duplicar.
- [ ] **Teardown** limpio entre tests (borrar usuarios y datos sintéticos).

---

### Fase 3 — E2E del recorrido completo (esfuerzo: alto · opcional)

Solo si se quiere blindar el camino entero de punta a punta. Playwright.

- [ ] Recorrido: admin asigna incidencia → técnico la ve en `/tech` → escanea/abre `/tech/scan/<serie>` → la incidencia pasa a `en_cours`.
- [ ] 1-2 smoke tests, no suite exhaustiva.

---

### Orden recomendado
**Fase 1 primero** (rápida, ya cierra el bug del escáner y fija el `select`). Luego **Fase 2** (la que más vale). Fase 3 solo si sobra tiempo. Cada fase es un PR propio.

</details>

---

## 2. ✅ RLS de `maintenance_visits` — COMPLETADO (2026-06-11, PR #79)

Antes `tech_read_visits`/`tech_update_visits` filtraban solo por rol → cualquier técnico veía/editaba las visitas de otro. Ahora un técnico ve "las suyas + las de sus máquinas" vía la función `auth_tech_visit_ids()` (`assigned_to = él` OR la visita es de una máquina en `auth_tech_assigned_machine_ids()`). `admin_all_visits` intacta. Migración `20260611150000`. Verificado en prod (advisor `auth_rls_initplan` = 0 en toda la BD; smoke test) y por los tests RLS de la Fase 2.

---

## 3. ✅ Cierre de líneas al terminar un contrato — COMPLETADO (2026-06-11)

Implementado en PR #80: acción "Terminer le contrat" + RPC `terminate_contract` (migración `20260611160000`). Cierra todas las líneas abiertas exigiendo la lectura final del contador de cada máquina, marca el contrato `terminé`, devuelve las máquinas al stock y borra las visitas futuras no realizadas. Decisión tomada: **se exige lectura final** (coherente con `return_machine_to_stock`). Verificado E2E en prod sobre datos sintéticos con rollback. Detalle abajo (histórico).

<details><summary>Especificación original (histórico)</summary>

### Por qué
Marcar un contrato como `terminé` (vía `update_contract_with_lines`, `supabase/migrations/20260610101000_update_contract_lines_counter_guards.sql:107-114`) **NO cierra** sus líneas `contract_machines` abiertas (`date_fin IS NULL`). Consecuencias:
- La factura está protegida — `isLineBillable` (`src/lib/invoicing.ts:107-116`) excluye la línea huérfana de un contrato `terminé` — así que **no se factura mal**.
- Pero la máquina sigue figurando como **alquilada** en `v_machine_park` (que considera alquilada toda línea con `date_fin IS NULL`) → inventario parque/stock incoherente: una máquina que ya no está en servicio aparece como ocupada y no vuelve al stock.

Hoy el único cierre desde UI es el array `retire` manual del formulario (`ContractForm.tsx`), que el admin debe usar a mano máquina por máquina.

### Decisiones de negocio a resolver antes de implementar
1. **¿Exigir lectura final del contador (`end_counter`) al cerrar?** `return_machine_to_stock` la exige (`20260608120000:81-82`, `end_counter_required`); el array `retire` la permite opcional. Afecta a la última factura del tramo.
2. **¿Qué `date_fin`?** hoy / `date_renouvellement` / editable por el admin.
3. **¿Cerrar TODAS las líneas abiertas** del contrato automáticamente al pasar a `terminé`, o seguir permitiendo mezcla actif/terminé?
4. **Transaccionalidad:** ¿nueva RPC `close_contract_lines(p_contract_id, …)` o extender `update_contract_with_lines` para auto-cerrar cuando `statut → terminé`?
5. **Mantenimiento:** ¿cancelar/migrar las visitas futuras de las líneas cerradas? (referencia: `replace_contract_machine` ya migra visitas, `20260608140000:104-110`).

### Restricción de BD a respetar
El CHECK `contract_machines_termine_has_date_fin` (`statut <> 'terminé' OR date_fin IS NOT NULL`) obliga a que toda línea `terminé` tenga `date_fin`. El índice único `contract_machines_one_open_per_machine` garantiza una sola línea abierta por máquina.

> Origen: nota operativa del triaje de la auditoría de facturación (2026-06-11), hallazgo asociado a P1-6. No bloquea facturar, pero conviene cerrarlo para mantener el parque coherente. PR propio.

**Decisiones tomadas al implementar:** (1) se exige lectura final; (3) se cierran todas las líneas abiertas; (4) RPC nueva `terminate_contract`; (5) se borran las visitas futuras no realizadas (la máquina sale del parque). `date_fin` = fecha indicada por el admin en el modal.

</details>

---

## 4. ✅ PR-cleanup del refactor N-máquinas — COMPLETADO (2026-06-11)

- ✅ Columnas legacy eliminadas en prod (`contracts.machine_id`, `contracts.lieu_installation`, `incidents.contract_id`) — Fase 4, PR #30.
- ✅ NO tocar: `auth_tech_incident_ids()` y `auth_tech_incident_contract_ids()` están EN USO por policies RLS del técnico (verificado vía `pg_depend`).
- ✅ `auth_tech_incident_machine_ids()` (huérfana) ELIMINADA — migración `20260611110000`.

Nada pendiente. (Historial: `docs/superpowers/specs/2026-06-03-contracts-n-machines-design.md` §6.)

---

## 5. 🔴 Confirmación antes de emitir una factura (evitar emisión accidental) — PRIORITARIO

> **Qué:** añadir un **diálogo de confirmación** antes de emitir una factura en `/admin/facturation`. Al pulsar "Émettre la facture" o "Forcer la facturation", mostrar un modal con cliente, total, periodo y nº de líneas estimadas, y la advertencia **"acción irreversible"**, que exija un segundo clic de confirmación.
>
> **Por qué:** el 2026-06-18, durante la primera prueba real con 2AS, se emitió la factura `FACT-2026-0001` **por accidente** — bastó un Enter/toque con el foco en el botón "Forcer la facturation" para emitir una factura real. Las facturas son **inmutables** (solo se pueden anular, no borrar), así que un disparo accidental deja huella permanente (factura anulada + número quemado). Hoy el botón emite **al instante, sin confirmación** → demasiado fácil de activar sin querer.
>
> **Pasos:** en `src/components/admin/ContractInvoicePreview.tsx`, interceptar el submit del `<form action={emitAction}>` con un diálogo de confirmación (estado `useState` + modal, o `onSubmit` con `confirm()` como mínimo viable). Mostrar el resumen (total, `has_estimated`, nº líneas). Aplica a **ambos** botones (normal y "Forcer"). Bajo esfuerzo, alto valor de seguridad.

---

## 6. ✅ Subir los contadores directamente desde la app (ingesta sin depender de CloudMailin) — INGESTA DIRECTA + TROCEO PDF HECHOS

> **Qué:** una forma de **subir las fotos/PDF de contadores directamente desde la app** (panel admin y/o PWA del técnico), sin pasar por email → CloudMailin. Las imágenes irían directas a storage + `pending_counter_imports` + `parse-counter-image` (el lector OCR ya existe).
>
> **Por qué:** la ingesta actual (email a `admin@test-sav.site` → CloudMailin free → OCR) tiene un tope de **512 KB por correo** (plan gratuito de CloudMailin). Inviable para clientes con muchas máquinas: 2AS tiene **40** y sus lecturas no caben (en la prueba del 2026-06-18 hubo que comprimir y mandar de a pocas). Es un cuello de botella duro de un tercero.
>
> **✅ Hecho (PR `feat/subida-directa-contadores`):** botón **"Ajouter une photo / un PDF"** en `/admin/contadores/pendientes`. Server Action `uploadCounterImageAction` (`actions.ts`) + lógica pura testeada `src/lib/counterUpload.ts` (tipos JPG/PNG/WEBP/PDF, tope **10 MB**, hash SHA-256 → reutiliza la dedup `register_counter_duplicate`). Sube a `counter-images`, inserta en `pending_counter_imports` (`source='manual'`) y dispara `parse-counter-image`. `next.config.ts` `bodySizeLimit` subido a **12 MB**. Reutiliza cola/semáforos/confirmación. → **resuelve el tope de 512 KB.**
>
> **✅ Troceo de PDF multipágina (mismo PR):** el PDF se trocea **en el navegador** con `pdfjs-dist` (`src/lib/pdfToImages.ts`) — 1 página = 1 JPEG (~1654px, q0.85) — y cada página se sube por el mismo flujo de imagen → N relevés a la cola. Se hace en cliente a propósito: en Vercel/serverless renderizar PDF es frágil y choca con el límite de 4,5 MB/petición (el PDF de 2AS son 46 págs / 5 MB). `worker-src 'self' blob:` añadido al CSP; el worker se emite como asset propio. **Formato real verificado (PDF `2AS - mars.pdf`): cada página es un "Page Counter" autocontenido con N° série + 6 contadores → 1 página = 1 máquina.** Las Pantum de 2 páginas / páginas dudosas las absorbe la **revisión humana** de la cola (semáforos): la buena se confirma, la sobrante se rechaza. ⚠️ **Verificación en runtime pendiente**: el render en navegador + calidad de imagen se prueban subiendo el PDF real en el preview de Vercel (build y worker-asset OK, pero canvas/render solo se ejercita en navegador).
>
> **Pendiente opcional:** misma subida desde la **PWA del técnico** (`/tech`) para que suban en campo (hoy es admin-only).
>
> Encaja con la ampliación del "agente de contadores" (capacidades 2-4 sin empezar, ver `project_agente_supervisor_contadores`).

---

### 6-bis. ✅ REDISEÑO IMPLEMENTADO (2026-06-19): troceo en navegador → **PDF entero a la IA**

> **Estado:** implementado en rama `feat/ingesta-pdf-ia`. Edge Function `parse-counter-document` desplegada (v1). Andamiaje viejo EXTIRPADO (cero rastros: sin `pdfToImages.ts`, sin `pdfjs-dist`, sin scripts wasm, sin `/public/pdfjs/`, sin `worker-src` en CSP, sin `maxDuration`, `buildImagePath` podado). ⏰ Pendiente: gate en prod con el PDF real de 2AS.


> **Por qué cambiamos:** el método foto-a-foto (trocear el PDF en 46 imágenes en el navegador + 1 llamada OCR por imagen) dio una cadena larga de problemas en pruebas reales (PRs #106–#111): páginas CCITT en blanco (wasm de pdf.js), saturación/cuelgues del OCR, y el **límite por minuto del servicio de IA** al disparar ~46 llamadas. Además **no podía con los formatos especiales** (Pantum a 2 páginas, HP PageWide en francés).
>
> **Prueba decisiva (2026-06-19):** se leyó el PDF `2AS - mars.pdf` ENTERO con el mismo modelo (Claude) → **las ~40 máquinas legibles**, incluidas las CCITT, las Pantum (2 págs) y la HP. El método foto-a-foto se quedaba en 27 y fallaba en los formatos raros.
>
> **Nuevo enfoque a implementar:** subir el **PDF entero** → enviarlo a la IA (en 2-3 trozos por el límite por minuto) → devuelve la **lista** de todas las lecturas → entran a la MISMA cola/semáforos/validación. Coste ≈ **$0,30/PDF mensual** (≈ igual que ahora). **Extirpación limpia** del andamiaje viejo: `src/lib/pdfToImages.ts`, dependencia `pdfjs-dist`, script `copy:pdf-wasm` + hooks, `/public/pdfjs/`, `worker-src 'self' blob:` del CSP, y el bucle de subida 1-a-1.
>
> ### ⚠️ DECISIÓN EXPLÍCITA — el buzón por EMAIL se queda con el método antiguo (POR AHORA)
> La ingesta por **email** (CloudMailin → `receive-counter-email` → `parse-counter-image`, **1 foto = 1 lectura**) **NO se toca** en este rediseño: sigue funcionando con el OCR de imagen actual. El rediseño afecta **solo a la subida manual desde la app** (PDF entero).
>
> **🔴 PENDIENTE FUTURO (a abordar): el email NO es fiable a largo plazo.** Hereda las mismas debilidades que estamos eliminando en la app: tope de 512 KB de CloudMailin free, 1 foto por correo (inviable para clientes con muchas máquinas), y depende de un tercero. Cuando se estabilice la subida por app, **hay que rediseñar también la ingesta por email** hacia algo más robusto (idealmente el mismo motor "documento entero → IA", o un canal distinto). Mientras tanto, el email queda como vía secundaria/legacy. **No darlo por bueno como solución definitiva.**
