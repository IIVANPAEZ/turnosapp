# TurnoPy · Sistema de diseño

> Fuente de verdad para pantallas nuevas. Los valores viven en `src/app/globals.css`;
> este archivo explica **por qué** y **cómo usarlos**.

## Dirección

- **Quién lo usa:** cualquier negocio o profesional que trabaja con turnos en Paraguay (barbería, consultorio, estudio de tatuajes, taller, profesor particular, etc.). Los textos de la interfaz son **generales**: nunca "para belleza y salud". Abren la app **en el celular**, entre un cliente y otro, para ver *cómo viene el día*. Viven en WhatsApp.
- **Cómo se siente:** moderno, claro y **unisex**. **Un solo tema: blanco + azul rey** (desde dic 2026; antes había oscuro grafito + ámbar y claro + azul, con selector: se sacaron). Referencia que eligió el usuario: un diseño de Google Stitch (barra lateral blanca agrupada, tarjetas de resumen, "Hoy" con pestañas). Nada de rosa ni ciruela: el usuario los descartó por "muy de mujer".
- **No hay modo oscuro:** ni selector ni `.dark`; el celular en modo oscuro ve lo mismo. Los `dark:` de los componentes base de shadcn quedan sin efecto.

## Colores (tokens)

Un solo juego de tokens en `:root` (`src/app/globals.css`). Ningún componente usa hex ni las variables de la paleta base (`--azul-rey`, `--fondo`…): solo tokens. Usar **siempre** las clases de Tailwind de los tokens; nunca hex sueltos ni `slate-*`, `white`, `emerald-*` (excepción: `global-error.tsx`, que no tiene los estilos globales).

| Rol | Token / clase | Valor |
|---|---|---|
| Fondo de la app | `bg-background` | `#f6f8fb` |
| Tarjetas, barra lateral, encabezado, menús, campos | `bg-card`, `bg-sidebar`, `bg-popover` | `#ffffff` |
| Hundido (pestañas, chips, filas de dato, barras) | `bg-inset` | `#f1f4f9` |
| Hover / chip neutro | `bg-raised` | `#eaeff6` |
| Texto principal | `text-foreground` | `#0f172a` |
| Texto secundario fuerte | `text-secondary-foreground` | `#1e293b` |
| Texto de apoyo | `text-muted-foreground` | `#3d4859` |
| Metadatos, placeholders | `text-faint` | `#566175` |
| **Acento único** | `bg-primary` / `text-primary` | azul rey `#1e40af` (texto encima blanco) |
| Acento suave (ítem activo, seleccionado, íconos) | `bg-primary-soft` | `#eef2fd` |
| Marca de "ahora" (agenda, horarios) | `bg-now` | `#0891b2` |
| Éxito / Confirmado / Activa | `text-success`, `bg-success-soft` | `#15803d` / `#e7f6ec` |
| Atención / sin cerrar / pausada | `text-warning`, `bg-warning-soft` | `#b45309` / `#fdf3e4` |
| Error | `text-destructive` | `#dc2626` |
| Borde estándar (tarjetas: `ring-1 ring-border`) | `border` | `#cbd4e0` |
| Borde de campos | `border-input` | `#aab6c7` |
| Borde de énfasis / botones secundarios | `border-line-strong` | `#a9b5c6` |

**Reglas**
- Un solo acento. El azul significa *acción, selección o estado activo*, no decoración.
- Superficies: fondo gris azulado muy claro, todo lo demás blanco con borde suave (`ring-1 ring-border`). Sin sombras salvo la de la opción elegida en controles segmentados y una muy leve en botones primarios.
- **Estados de un turno:** Por confirmar = azul suave (`bg-primary-soft text-primary`), Confirmado = verde, En curso = azul sólido, Finalizado = gris (`bg-raised`), No vino / sin cerrar = naranja, Cancelado = rojo.
- Los colores de los profesionales (`MEMBER_COLORS` en `src/lib/business/members.ts`) son datos del usuario: solo en avatares y en el borde izquierdo de los turnos de la agenda.
- Tramas y resplandores también son tokens: `--hatch`, `--hatch-warning`, `--glow-1/2` (`.glow-marca`, solo pantallas de marca), `--selection`.
- **Opción elegida en controles segmentados** (Día/Semana, pestañas En curso/Próximos/Atendidos, períodos, orden): `bg-segment shadow-[var(--segment-shadow)]` (blanco con sombra suave) sobre una bandeja `bg-inset`.
- Ícono de la app instalada, favicon y `apple-icon`: el logo (T + tilde) blanco sobre azul rey. Barra del navegador blanca (`themeColor #ffffff`).

## Tipografía

Las tres fuentes del diseño de Stitch que eligió el usuario (dic 2026):

| Uso | Fuente | Detalle |
|---|---|---|
| Títulos y encabezados (`h1`–`h4`, marca) | **Plus Jakarta Sans** (`font-heading`) | Se aplica sola a `h1`–`h4` (globals.css) |
| Textos, botones, pestañas, navegación | **Instrument Sans** (`font-sans`) | Fuente base del `html` |
| Horarios, contadores, montos, links, códigos | **Spline Sans Mono** (`font-mono`) + `.tabular` | Números alineados |

El usuario descartó Space Grotesk + JetBrains Mono ("no se ve profesional"): no volver a ellas.

Escala usada: título de página `text-2xl`–`text-3xl` · título de tarjeta `text-[15px]`–`text-base font-semibold` · cuerpo `text-sm` · metadatos `text-xs` · etiquetas de grupo de la barra lateral `text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground`.

## Profundidad, radios y espaciado

- **Profundidad:** tarjetas blancas con borde suave sobre el fondo gris azulado. Sin sombras fuertes.
- **Radios:** `rounded-lg` (10px) controles · `rounded-xl` tarjetas · `rounded-2xl` contenedores destacados · `rounded-full` avatares y chips.
- **Espaciado:** base 4px. Tarjetas con padding 20px (`--card-spacing: 5`). Separación entre bloques de una página: `gap-5`/`gap-6`. Contenido del panel: `max-w-5xl mx-auto` (Inicio y Agenda: `max-w-6xl`), padding `px-4 py-6 md:px-8 md:py-8`.
- **Tamaños táctiles:** campos `h-10`; botones `h-9` (default), `h-10` (lg), `h-8` (sm). Acciones rápidas de la tarjeta Hoy: `h-11` a lo ancho en el celular.

## Elemento propio: "la tira del día"

`src/components/day-strip.tsx` — el día de trabajo (8–20 h por defecto) como franja horizontal hundida; los turnos son bloques del color de cada profesional; la marca celeste de "ahora" se mueve sola (hora de Asunción, solo en el navegador).

- Usarla donde se hable de **cuándo se atiende**: Horarios (vista semanal) y Agenda (vista día). En el **Inicio y el login NO**: ahí va la tarjeta "Hoy" con pestañas (ver abajo). El usuario la encontró poco clara para "qué tengo hoy".
- En franjas angostas (`@container` < md) los bloques ocultan el texto.
- No reemplazarla por un gráfico de barras ni una lista: es la firma visual del producto.
- **Abierto / cerrado:** `openRanges` pinta las horas de atención en azul suave sólido y deja las cerradas rayadas. Con `rangeLabels` se escribe el horario dentro de cada tramo (`08–12`). El usuario pidió que se entienda sin interpretar colores: siempre que se muestre un horario, acompañarlo de texto (horas escritas, total del día).
- `size="sm"` (compacta) existe, pero para pilas de días se prefiere el tamaño normal con `hourScale={false}` y una sola escala de horas abajo.
- Vocabulario para el usuario: "horario", "pausa", "cerrado", "bloqueo". Evitar "franja" en la interfaz (resultó confuso).

## Inicio (`/dashboard`)

Orden: saludo ("Resumen del día · negocio" en azul + "Buenas tardes, Ivan") con **Ver agenda** y **+ Nuevo turno** a la derecha (celular: "Nuevo turno" a lo ancho) → **la tarjeta Hoy a todo el ancho** (lo principal del inicio; el usuario pidió que ocupe todo el ancho y que lo demás quede abajo) → "Hoy cobraste" → avisos de clientes ("Tus clientes hicieron…") → reservas online por confirmar (fila ancha; en el celular, WhatsApp / Confirmar abajo a lo ancho) → grilla `lg:grid-cols-2`: Primeros pasos (si falta algo) | Tu página de reservas → las 3 tarjetas de resumen (`Kpi`). "Instalar app" NO va en el inicio: solo en el menú de la cuenta. "Nuevo turno" vive en `home-actions.tsx`.

## Tarjeta "Hoy" (Inicio y login)

`src/components/today/today-panel.tsx` — encabezado "Hoy · vie 11 dic" `text-xl` con pastilla "Abierto ahora" (verde) / "Cerrado ahora", horario de hoy y "Abrir agenda →". Pestañas **En curso · Próximos · Atendidos** en bandeja `h-14 bg-inset rounded-xl` (la elegida blanca con sombra), texto `text-base` y contador redondo `min-w-6` (azul en la elegida, naranja en Atendidos si hay sin cerrar); punto azul que late en "En curso" si hay alguien. **Rechazado por el usuario ("feo"): pestañas como recuadros grandes con número y línea de ayuda, y un turno "SIGUE" destacado.** Se abre sola la que importa. Filas: hora `text-lg` mono y debajo "en 32 min" (azul si falta < 1 h) o "hasta 16:30"; cliente `text-base font-semibold`; servicio `text-sm`; chip de estado. En la compu los botones rápidos (Iniciar, Vino / No vino) van a la derecha de la fila; en el celular, abajo a lo ancho (`h-11`). En curso: recuadro `bg-primary-soft/60`, barra de progreso `h-2` y "Finalizar cita". **Sin cerrar**: primero en Atendidos, recuadro naranja suave con chip "¿Vino?". Vacío: ícono en círculo azul suave + "Cargar turno". En el login va como muestra con `demo` (hora fija).

## Agenda (`/dashboard/agenda`)

- **Cuadrícula horas × días** (`agenda-view.tsx`): filas cada 30 min, columna de horas fija (`sticky left-0`). Cada celda lista **todos** los turnos que empiezan en esa media hora (se apilan; la celda crece). En las celdas siguientes de un turno largo: "↳ Nombre (sigue)" en `text-faint`. Celdas: abiertas `bg-card`, cerradas `bg-inset` + rayado, bloqueadas rayado naranja + "Bloqueado · motivo", media hora actual `ring-now/60`. El usuario rechazó la línea de tiempo con tarjetas posicionadas: no volver a ella.
- **Turno en la celda:** `bg-card` con borde suave y sombra mínima, borde izquierdo del color del profesional, chip de estado; en semana, puntito de estado. Con más de un profesional, se muestra quién atiende.
- **Celda vacía** = botón "Nuevo turno" con ese día/hora (aparece un "+" punteado al pasar el mouse). **Tocar un turno** abre su detalle (no la celda).
- **Panel derecho** (vista Día, `xl`): `agenda-side-panel.tsx` con el calendario del mes (saltar a un día) y "Horarios de hoy" (Mañana / Pausa / Tarde + total).
- Semana en el celular = lista por día (no cuadrícula). Cancelados / no vino / reprogramados no ocupan lugar: van en una lista desplegable debajo del día.

## Detalle y nuevo turno

- **Nuevo turno** (`new-appointment-form.tsx`): Cliente (buscar o "+ Nuevo cliente") → Servicio (radio con duración y precio, "Ajustar" duración) → Día (popover con calendario) y horarios libres en chips **Mañana / Tarde**, "Elegir otra hora" → Estado (Confirmado / Por confirmar) → Nota. Se pisa = error rojo y botón deshabilitado; fuera de horario/bloqueo/pasado = aviso naranja y botón **"Cargar igual"**.
- **Detalle** (`appointment-detail.tsx`): chip de estado, fecha y horario en mono, servicio y precio; tarjeta **Contacto** (celular, Llamar, botones de WhatsApp en verde `bg-success-soft`); nota editable; acciones fijas abajo según estado y hora. Cancelar y reprogramar abren un recuadro dentro del panel (no otro diálogo). Después: tarjeta verde "¿Le avisás? → Avisar por WhatsApp".
- Estados: **"Por confirmar"** (no "Pendiente"), Confirmado, Finalizado, No vino, Cancelado, "Reprogramado → Lun 23, 14:00". **"Sin cerrar"** = ya pasó y sigue abierto (chip naranja + botones Vino / No vino en el Inicio).

## Página pública de reservas (`/[slug]`) y "Mi turno" (`/t/[token]`)

- Fondo liso `bg-background` (sin resplandor). El negocio va en una **franja blanca** `border-b bg-card` arriba (inicial en cuadrado azul, nombre, rubro, dirección, "Consultar por WhatsApp"); debajo, columna `max-w-2xl`, pensada primero para el celular.
- **Un paso a la vez** (`StepCard` en `components/public/booking-parts.tsx`), cada paso en su tarjeta blanca `rounded-2xl ring-1`, con `StepProgress` arriba ("Paso 2 de 3" + barra de 3 tramos):
  - activo: abierto, número en círculo azul, `ring-primary/30` + sombra azul suave;
  - hecho: una línea con ✓ verde, lo elegido ("Barba · 30 min · ₲ 40.000") y "Cambiar" en azul;
  - pendiente: gris, cerrado.
  - Pasos: 1 Servicio · 2 Día y horario (semana + horarios en la misma tarjeta) · 3 Tus datos.
- **Semana:** flechas `size-10` a los lados del título; 7 celdas con día / número / "N libres" en verde o "lleno"; sin lugar o fuera de rango: número tachado en `text-faint`; elegido relleno azul.
- **Horarios:** grilla `grid-cols-4 sm:grid-cols-6`, botones `h-11` mono con borde `line-strong`, separados en MAÑANA / TARDE; el elegido relleno azul.
- **Barra fija abajo** sólida (`bg-card` + sombra hacia arriba): servicio + resumen, y `BarButton` que **dice lo que falta**: "Elegí un día" / "Elegí un horario" (apagado, `bg-raised`) → "Continuar" → "Confirmar reserva". Botones distintos (`key`) para que el toque en Continuar no envíe el formulario.
- **Precios** en letra normal `tabular` (la mono no tiene "₲"); horas en mono.
- **"¡Listo!":** tarjeta con ✓ verde sólido, turno con `DateBadge` y hora mono grande, etiqueta Confirmado / Por confirmar; tarjeta "¿Necesitás cambiar algo?" con botón azul **"Ver mi turno"** (`/t/{token}`); calendario y WhatsApp abajo.
- **Mi turno:** `StatusBanner` arriba (azul Por confirmar + qué hacer / verde Confirmado / rojo Cancelado / gris pasado), tarjeta con fecha larga y **hora `text-5xl` mono**, luego "Confirmo que voy" (primario a lo ancho), "Cambiar horario" | "Cancelar turno" lado a lado (secundarios; cancelar en rojo) y el plazo en recuadro `bg-inset` con reloj azul.
  - Cambiar horario: "Tu turno actual" (gris, tachado) ↓ "Nuevo horario" (`bg-primary-soft ring-2 ring-primary`, o punteado vacío) y debajo el selector de semana/horarios.
  - Cancelar: tarjeta blanca con ícono rojo, qué pasa al cancelar, motivo opcional en campo blanco, "Sí, cancelar turno" rojo + "No, mantener mi turno".
- Avisos: horario perdido = `bg-warning-soft text-warning` con scroll al horario; error = `bg-destructive/10`.

## Reservas online en el panel

- **Pastillas de opciones fijas** (Configuración → Reservas online): `h-9 rounded-lg border bg-inset`, elegida `border-primary/70 bg-primary-soft text-primary`. Interruptor con título y frase que explica el estado actual (`ToggleRow`).
- **Marca online:** ícono `Globe` en azul (`text-primary`): "Online" en la vista día, solo el ícono en semana, chip `bg-primary-soft` "Reservado online" en el detalle.
- **Aviso en Inicio:** tarjeta con borde `border-primary/25`, filas `divide-y` con fecha mono, cliente, servicio y botones `h-8` (WhatsApp verde cuadrado + Confirmar azul); al confirmar la fila queda "✓ Confirmado" + "Avisarle".
- **Tarjeta "Tu página de reservas":** chip de estado (Activa verde / Pausada naranja / Falta configurar neutro), link mono en `bg-inset` con "Copiar" (botón azul), y dos botones: "Ver mi página" (neutro) y "Compartir" (verde).

## Clientes, cobros e ingresos (Sprint 5)

- **Lista de clientes:** una tarjeta con filas `divide-y`; en escritorio columnas Cliente / Última visita / Próximo turno / Visitas / Cobrado (montos mono a la derecha); en el celular, una línea de resumen `text-xs text-faint`. Inicial en círculo `bg-raised`. Etiquetas: Nuevo `bg-primary-soft text-primary`, Frecuente `bg-success-soft text-success`, No volvió `bg-warning-soft text-warning`. Filtros como pastillas redondas con contador mono; orden como control segmentado `bg-inset` (elegido `bg-raised`).
- **Ficha del cliente:** `Sheet`; arriba tres números (`grid-cols-[1fr_1fr_1.5fr]`, el cobrado más ancho), tarjeta `bg-inset` con celular, Llamar, Editar (lápiz), WhatsApp verde y nota; "Próximos turnos" como tarjetas, "Historial" como lista con borde. Pie fijo: "Nuevo turno para <nombre>".
- **"¿Cómo te pagó?" (`FinishPanel`):** recuadro `border-primary/30 bg-card`: título + monto editable (₲ mono, en `bg-inset`) y dos botones grandes azules `min-h-16` con ícono (Efectivo / Transferencia o tarjeta); abajo "Volver" y "Finalizar sin cobrar". Se abre dentro del detalle o debajo de la fila (no otro diálogo). Es el único paso para cobrar.
- **En curso:** chip `bg-primary text-primary-foreground` "En curso · desde las 17:07"; en la tarjeta Hoy, barra de progreso y aviso naranja si se pasó de su horario. "Iniciar cita" con ícono `Play`.
- **Cobro en el turno:** línea verde "Cobrado ₲ … · Efectivo" + "Anular cobro" (confirmación en línea); o naranja "Sin cobrar" + "Registrar cobro".
- **Ingresos:** número principal grande (mono `text-3xl`, resplandor azul suave) con la comparación (flecha verde/naranja + %); tarjetas KPI (en el celular, de a dos); gráfico de una sola serie en azul: columnas `max-w-6` con punta redondeada de 4px, 3 líneas guía `foreground/7%`, eje con montos compactos ("₲ 100 mil"), tooltip al pasar/tocar y tabla oculta para lectores de pantalla. Desgloses como barras horizontales finas (`h-1.5 bg-primary` sobre `bg-inset`) con nombre, cantidad, monto y %.

## App en el celular (Sprint 6)

- **Barra de secciones abajo** (`BottomNav`, solo `<md`): blanca (`bg-card`) con `border-t`, alto 64px + `env(safe-area-inset-bottom)`. 5 pestañas: ícono en una pastilla `h-7 w-12 rounded-full` (activa `bg-primary-soft` + ícono y etiqueta azules) y etiqueta `text-[11px]`. "Más" abre un `Sheet` desde abajo con las demás secciones (filas `h-12`) y Cerrar sesión. Es parte del flujo del layout (no flota): el contenido termina arriba; lo que flota (botón "+", aviso sin conexión) se sube con `bottom-[calc(…+env(safe-area-inset-bottom))]`.
- **Encabezado en el celular:** logo azul `size-8 rounded-lg` + título; sin menú de tres líneas.
- **Menú de la cuenta:** la inicial abre un `DropdownMenu` (nombre · rol · negocio, Instalar app, Configuración, Cerrar sesión; sin selector de tema).
- **Instalar la app:** solo desde el menú de la cuenta ("Instalar app"); la tarjeta "Instalá TurnoPy" del inicio se eliminó.
- **Sin conexión:** pastilla `bg-warning` con texto blanco, flotando abajo y centrada (no tapa el encabezado).
- **Error / No encontrada:** centrado, ícono en cuadrado (`bg-warning-soft` para error, `border bg-card` para no encontrada), título `text-xl`, acción principal azul ("Reintentar" / "Ir a mi panel") + secundaria ghost.
- **Elegir día en la página pública:** ver "Página pública de reservas" (WeekPicker).

## Patrones de componentes

- **Pantallas públicas** (landing, login, registro, recuperar): `BrandHero` (resplandor `.glow-marca`, titular, tira del día de ejemplo) + formulario directo sobre el fondo con `AuthCard` (sin tarjeta). Celular: marca arriba; escritorio: lado a lado.
- **Encabezado de página del panel:** título en el `AppHeader` (desde `src/lib/navigation.ts`) + fecha; dentro de la página, `h2 text-2xl` y descripción `text-sm text-muted-foreground`.
- **Navegación:** barra lateral **blanca** con `border-r`, agrupada (Tu día · Negocio · Cuenta) y "Cerrar sesión" abajo; ítem activo `bg-primary-soft text-primary font-semibold` + puntito azul; hover `bg-inset`. Encabezado blanco (`bg-card border-b`) con título + fecha y usuario (nombre · rol · inicial).
- **Opciones elegibles (rubros, colores):** `label` con `input` `sr-only`; base `bg-card border`, hover `border-line-strong bg-inset`, seleccionado `border-primary/70 bg-primary-soft` con ícono en cuadradito `bg-primary`.
- **Chips de estado:** `rounded-full px-2.5 py-1 text-xs font-semibold` (en la agenda, más chicos) — azul suave, éxito `bg-success-soft text-success`, atención `bg-warning-soft text-warning`, neutro `bg-raised`.
- **Ícono destacado:** `size-10 rounded-xl bg-primary-soft text-primary`.
- **Esqueletos de carga:** `animate-pulse` con `bg-raised` / `bg-card` / `bg-inset` (con `ring-1 ring-border` en las tarjetas).
- **Módulos sin construir:** `PagePlaceholder` (borde punteado, ícono del módulo, "Llega en el Sprint X").
- **Datos que dependen de la sesión:** siempre dentro de `<Suspense>` con un esqueleto que imite el layout final (requisito de `cacheComponents`).
- **Formularios largos (Configuración, Horarios):** barra flotante `sticky bottom-4` (`bg-popover/95`, blur) con "Tenés cambios sin guardar" + **Descartar** / **Guardar**; al guardar muestra "✓ … guardado" 3 s.
- **Crear/editar un ítem (servicios, bloqueos):** `Sheet` a la derecha en escritorio (`sm:max-w-md`) y desde abajo en el celular (`useMediaQuery("(max-width: 639px)")`, `rounded-t-2xl`), con pie fijo Cancelar / acción principal.
- **Listas de ítems:** una sola tarjeta con filas `divide-y`; acciones secundarias en menú `⋯` (`DropdownMenu`); borrar siempre con `AlertDialog`.
- **Avisos de resultado:** línea `aria-live` arriba de la lista (`bg-success-soft` / `bg-destructive/10`) que se oculta a los 4 s.
- **Horas:** `TimeSelect` (select nativo estilizado, cada 15 min) — en el celular abre la ruedita del sistema. **Fechas:** `Calendar` (react-day-picker, `locale={es}`, `weekStartsOn={1}`, celdas `--cell-size: --spacing(10)`).
- **Montos y horas** siempre en `font-mono tabular` (`₲ 150.000`, `08:00`); formatear con `src/lib/format.ts` (no Intl, para que servidor y navegador coincidan).

## Evitar

- Hex sueltos, `slate-*`, `white` o `emerald-*` hardcodeados.
- Volver a agregar un tema oscuro o un selector de tema.
- Un segundo color de acento o degradés decorativos (el único degradé es `.glow-marca` en pantallas de marca).
- Rosa/ciruela como color de la interfaz.
- Bordes fuertes o sombras dramáticas.
- Botones o campos de menos de 32px de alto.
