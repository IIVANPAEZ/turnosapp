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
- **Mensual / Anual** (`components/plan/billing-switch.tsx`, landing y Elegí tu plan): el mismo control segmentado (`h-9`), alineado a la izquierda como el título; Anual lleva el chip verde `bg-success-soft text-success` **2 meses gratis** (el ahorro es plata: verde, no azul). Arranca en Mensual. En `/plan` cambia la URL (`?pago=anual`); en la landing, estado del cliente.
- **Precio de plan** (`components/plan/plan-price.tsx`): `text-3xl` + por mes/por año, y debajo **siempre dos renglones** (`min-h-10`) para que las tarjetas no salten al cambiar: mensual = o Gs. 790.000 por año, / con 2 meses gratis; anual = Sale Gs. 65.833 por mes / **Ahorrás Gs. 158.000** en `text-success`. Las tarjetas sin plan (Empresa, Prueba) también reservan los dos renglones.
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

`src/components/today/today-panel.tsx` (rediseño dic 2026, "más limpio", inspirado en una tabla de clientes que mostró el usuario). La tarjeta es un `@container` sin padding interno:
- **Encabezado:** "Hoy · vie 18 dic" + pastilla "Abierto ahora" (verde) / "Cerrado ahora" y "Atendés 08:00–12:00 · 14:00–19:00" (sans `tabular-nums`). Sin link "Abrir agenda".
- **Pestañas En curso · Próximos · Atendidos: centradas**, texto con contador redondo y **subrayado azul que se desliza** (`TabsPrimitive.Indicator h-0.5 bg-primary`), `gap-8`. Nada de bandeja gris ni recuadros. Punto azul que late en "En curso" si hay alguien; contador naranja en Atendidos si hay sin cerrar.
- **Tabla** (desde `@2xl`): fila de títulos `text-[11px] font-semibold uppercase` sobre `bg-inset/60` con `border-y`, separada de las pestañas (`mt-3`; en `@2xl` las pestañas no llevan borde abajo para no duplicar la línea). Columnas `[5.5rem | cliente 1.3fr | servicio 1fr | 8.5rem estado | 15rem acciones]` (`COLS`); filas `divide-y` con `grid-cols-subgrid`. Hora en negrita y debajo "en 40 min" (azul si falta < 1 h). Acciones rápidas siempre en la última columna, a la derecha (`h-9`).
- **Celular:** hora | cliente y servicio | estado; acciones abajo a lo ancho (`h-11`).
- En curso: fila `bg-primary-soft/50` + barra de progreso; sin cerrar: fila `bg-warning-soft/60` con chip "¿Vino?". Vacío: ícono en círculo azul suave, sin borde punteado.
- **Rechazado por el usuario ("feo"):** pestañas como recuadros grandes con número y línea de ayuda, un turno "SIGUE" destacado, y la bandeja gris de pestañas.
- En la landing y el login va como muestra con `demo` (hora fija).
- **Animaciones de la landing (Motion, `motion/react`, en `src/components/landing/motion.tsx`):** pocas y con sentido, curva `EASE = [0.22, 1, 0.36, 1]`, `MotionConfig reducedMotion="user"` envolviendo la landing. (1) Portada: entra en orden al cargar (etiqueta → "Tu agenda," → "siempre en orden." → texto → botones → beneficios, 80 ms entre cada uno) y la muestra del panel sube y se asienta después. (2) Antes y después (el momento firma): el chat llega mensaje por mensaje y termina en "Nunca confirmó"; los turnos de "Con TurnoPy" llegan desordenados y se acomodan solos por hora (`layout`), después se marcan las tildes. (3) Cómo funciona: los pasos aparecen 1 → 2 → 3 y la línea entre ellos se dibuja. (4) Menos mensajes, menos turnos perdidos (`feature-samples.tsx`): cada muestra actúa lo que promete su texto, una vez, al entrar en pantalla (`usePlay`): la reserva elige servicio → día → horario; el recordatorio llega, se lee (tildes azules), "escribiendo…" y la respuesta; en Mi turno se toca "Confirmo que voy" y pasa a Confirmado; la ficha muestra "Para tener en cuenta" y las visitas en orden. El resto de las secciones mantiene el fundido CSS `.aparece`; no sumar animaciones a cada tarjeta.
- **Portada de la landing: muestra animada** (`HeroDemo`, `src/components/landing/hero-demo.tsx`): un rato del día en bucle (corre la hora, entra una reserva online, el cliente confirma, Diego termina, empieza Daniela); las pestañas cambian solas (`demo.tab`) y los avisos flotantes entran/salen (opacidad + `translate-y-2`, 300 ms, ease-out). Si la persona toca una pestaña, se queda quieta (`demo.onTabChange`). Se pausa fuera de pantalla; con "reducir movimiento" queda quieta con el día completo y los dos avisos. Día propio de la muestra (`DAY`): cada pestaña que se muestra tiene 2–4 turnos, sin huecos en blanco. Alto mínimo fijo (`min-h-[32.5rem] lg:min-h-[31rem]`, el del paso más alto) para que la página no salte entre pasos.
- **El cliente en su celular** (dic 2026; `components/landing/booking-mock.tsx` + `phone-booking.tsx`): la página de reservas y Mi turno **en miniatura y con el diseño real** (encabezado compacto, pasos, servicios con radio, semana con "N libres", `SlotGrid`, "¡Listo!" con el resumen) dentro de `PhoneFrame` (marco `bg-foreground`, isla, pantalla `bg-background text-foreground`). Si cambia la página de reservas, cambiar también estas piezas.
  - Portada: el celular junto al panel (pantalla grande: a la izquierda, `lg:pl-48` para no tapar la columna de horas; celular: abajo a la derecha, `scale-[0.64]`). Carlos reserva Barba → hoy → 17:00 → sus datos → ¡Listo!, y **recién ahí** le entra al panel "Nueva reserva online · Carlos Duarte · Barba · hoy 17:00" (`onDone` → paso 1 de `HeroDemo`).
  - "Tus clientes reservan solos" y "Confirman, cambian o cancelan" usan el mismo celular (la reserva corre una vez al verse; Mi turno pasa de Por confirmar azul a Confirmado verde).
  - Cierre azul: el celular en "¡Listo!", girado 4° y cortado por el borde de abajo.
- **Para cualquier negocio** (`audience-showcase.tsx`): rubros a la izquierda (pantalla grande: lista con ejemplos; celular: chips redondos que se acomodan en renglones, todos a la vista, nunca desplazamiento de costado) y a la derecha la página de reservas de un negocio de ejemplo de ese rubro (link, encabezado, paso 1 con 3 servicios y el primero elegido). Pasan solos cada 3,2 s mientras se ven; si tocan uno, se queda.
- **Y además:** lista liviana sin tarjetas: título a la izquierda y 6 ítems en 3 columnas (ícono de línea azul, título, texto), separada por una línea arriba. Nada de tarjetas iguales con ícono relleno.
- **Pie de la landing** (`SiteFooter`): arriba, marca + una frase corta a la izquierda y dos columnas de links a la derecha (TURNOPY: Funciones, Precios, Preguntas · EMPEZÁ: Probá gratis, Ingresar, WhatsApp), títulos `text-xs uppercase`; abajo de todo, separado por una línea, TurnoPy · Hecho en Paraguay y **Desarrollado por Iván Páez** (siempre al final). En el celular, todo apilado y los links en dos columnas.
- **Celular:** la franja de beneficios en 2 columnas con textos cortos (Feriados ya cargados, Se instala como app); "Ya tengo cuenta" solo desde `sm` (Ingresar está en el encabezado); en 320 px se esconde Ingresar del encabezado.

## Agenda (`/dashboard/agenda`)

- **Vista por defecto: Semana** (desde dic 2026; "Día" solo con `vista=dia`, p. ej. al tocar un día o un aviso).
- **Con aire, no apretada** (pedido del usuario): celdas `min-h-16 p-1.5 gap-1.5`, columna de horas `4.75rem` (`text-[13px]` en punto), encabezado de días `py-3`; en semana, columnas `minmax(9.5rem, 1fr)` y los días cerrados sin turnos angostos (`minmax(4.5rem, 0.55fr)`). Turno en semana en 3 líneas: nombre · punto + `inicio–fin` · servicio (y quién atiende); en día, hora `text-[13px]`, nombre `text-[15px]`, servicio `text-sm`, `gap-x-4`.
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

Rediseño dic 2026 (Calendly/Linear): **una decisión a la vez**, el paso actual es lo primero que se ve, el negocio informa sin estorbar y el mapa aparece recién al confirmar.

- Fondo `bg-background`; el negocio en una **franja blanca** `border-b bg-card`; contenido `max-w-2xl` (celular) / `lg:max-w-6xl`.
- **Encabezado compacto** (`BusinessHeader` en `page.tsx`): logo `size-16 sm:size-20` + nombre `text-xl sm:text-2xl lg:text-[1.75rem]` + "rubro · `OpenBadge`" (en el celular el estado va en su renglón, sin el punto) + dirección en una línea con `MapPin` (link a Maps subrayado `decoration-line-strong`). WhatsApp a la derecha solo en `lg`.
  - Con portada: `BusinessCover` `aspect-[3/1]` / `lg:aspect-[6/1]`, logo montado (`-mt-8 sm:-mt-10`, `ring-4 ring-card`). Sin portada: ninguna franja, logo `ring-1 ring-border` sin sombra, centrado con el nombre.
- **Tarjeta del negocio** (`BusinessInfo`): una tarjeta `rounded-2xl ring-1 shadow-[var(--card-shadow)] divide-y` con bloques titulados en versalitas `text-xs uppercase text-muted-foreground`: Sobre el negocio · Horario de atención · Ubicación · Contacto y redes. Computadora: columna izquierda (sticky). Celular: **debajo** del paso actual (lo primero en pantalla es elegir).
  - **Horario** (`HoursList`): lista lunes→domingo, día a la izquierda y horas `tabular` a la derecha; hoy con fondo `bg-primary-soft/60`, negrita y "Hoy" azul; cerrados en `text-faint`. Reemplazó a la semana en botones (`WeekStrip`).
  - **Ubicación sin mapa**: fila con ícono `MapPin` en `bg-primary-soft` (`size-10 rounded-xl`), dirección + ciudad y "Cómo llegar ›" en azul; toda la fila abre Maps.
  - WhatsApp verde a lo ancho solo en el celular (en `lg` está en el encabezado); redes `SocialLinks` debajo.
- **Columnas (`lg`)** — `PublicColumns`: `5fr | 7fr`; izquierda sticky con **"Tu reserva"** arriba (aparece desde el paso 2: ícono reloj + servicio con duración y precio, ícono calendario —azul al tener hora— + "Hoy · 14:30") y la tarjeta del negocio.
- **Indicador de pasos** (`Stepper` en `booking-parts.tsx`): 1 Servicio — 2 Día y horario — 3 Tus datos, unidos por una línea `h-px` (azul `primary/40` tras un paso hecho).
  - actual: círculo `bg-primary` con sombra azul suave + nombre en negrita (`aria-current="step"`);
  - hecho: ✓ en `bg-primary-soft text-primary`; es botón para volver (hover `bg-primary-soft/60`);
  - pendiente: círculo blanco `ring-1 ring-border`, número `text-faint`.
  - Celular: solo se lee el nombre del paso actual (los demás, número o ✓; el nombre queda `sr-only`).
- **Paso actual** (`StepPanel`): una sola tarjeta blanca; "Paso N de 3" `text-xs` + título `text-lg sm:text-xl`; debajo, lo ya elegido en `StepContext` (`bg-inset/70 rounded-xl`, "Barba · 30 min · ₲ 40.000" + "Cambiar" azul). Entra con `animate-in fade-in slide-in-from-bottom-1` (300 ms) al cambiar de paso. Al avanzar, scroll a `#reserva`.
- **Servicios** (`ServiceOption`, `role="radio"`): fila `rounded-xl border px-4 py-4`; nombre `text-base font-semibold`, descripción `line-clamp-2`, duración con reloj; precio a la derecha (`desde` arriba en `text-xs`); radio circular a la derecha. Elegido: `border-primary ring-1 ring-primary bg-primary-soft/50` + radio relleno con ✓. Hover: `border-primary/50 bg-primary-soft/40`.
- **Semana:** flechas `size-9 border`; 7 celdas con día / número / "N libres" verde (**naranja si quedan 3 o menos**) o "lleno"; sin lugar: número tachado `text-faint`; elegido relleno azul con sombra azul suave; bordes `border-border` (no `line-strong`).
- **Horarios** (`SlotGrid` + `dayTitle` en `booking-parts.tsx`, los mismos en la reserva y en Cambiar horario de Mi turno): fecha "Hoy 22 de diciembre" `text-[15px] font-semibold`, grupos MAÑANA / TARDE con "N horarios"; grilla `grid-cols-4 sm:grid-cols-5`, botones `h-11 rounded-xl border-border text-[15px] font-semibold tabular`; el elegido relleno azul con sombra.
- **El botón de cada paso va al final de ese paso** (`StepAction`, solo `lg`); en el celular, la **barra fija de abajo** (`BottomBar`, `lg:hidden`) con resumen y `BarButton` que dice lo que falta: "Elegí un horario" (apagado) → "Continuar" → "Confirmar reserva". Nunca se ven las dos. Botones distintos (`key`) para que el toque en Continuar no envíe el formulario.
- **Precios y horas** siempre en letra normal `tabular` (también la hora grande `text-5xl` de Mi turno; la mono se sacó en dic 2026 por desentonar).
- **Tarjetas de la parte pública:** todas `rounded-2xl bg-card ring-1 ring-border shadow-[var(--card-shadow)]`, relleno `p-5 sm:p-6`. Botones secundarios `h-11 rounded-xl border bg-card text-sm font-medium` (hover `border-line-strong bg-inset`); WhatsApp verde `border-success/30 bg-success-soft` con el texto "Escribir por WhatsApp" (turno hecho) o "Consultar por WhatsApp" (antes de reservar).
- **Confirmación** (`SuccessScreen`, `#reserva-lista`; solo con la respuesta ok de `bookAppointment`): entra con fundido. Computadora: dos columnas `7fr | 5fr`; celular: una debajo de la otra.
  - Tarjeta del turno: ✓ verde sólido dentro de un halo `bg-success-soft`, "¡Listo, tu turno está reservado!" `text-2xl`, "Gracias, Rosa…" y la etiqueta Confirmado (verde) / Por confirmar (azul). Debajo, en `bg-inset/40 border-t`, un `dl` de datos: Servicio, Fecha, Horario ("14:00 a 14:30"), Duración, Precio, Dónde. Abajo: **Ver mi turno** (azul a lo ancho) + qué se puede hacer ahí, y "Agregar a mi calendario" | "Escribir por WhatsApp" (verde) lado a lado.
  - Tarjeta **Dónde queda** (`PlaceCard` en `components/public/place-card.tsx`, la misma en Mi turno): el mapa (`BusinessMap` con `aspect-[16/10] rounded-none ring-0`, armado en el servidor y pasado como prop) a sangre arriba; ícono, "Dónde te atienden", nombre y dirección; "Abrir en Google Maps" (borde, texto azul). Sin link de Maps: sin mapa ni botón, solo la dirección. Sin dirección ni link: no hay tarjeta (una sola columna). **Nunca se inventa una ubicación.**
  - "Hacer otra reserva" como texto gris debajo.
- **Mapa del local** (`components/public/business-map.tsx`, servidor): solo si el negocio cargó su link de Google Maps; el punto sale del link (los cortos se siguen en el servidor, con caché) y se inserta el mapa de Google sin clave, cargado aparte (esqueleto `bg-inset`). En la reserva aparece **solo en la confirmación**; en Mi turno, `PlaceCard` a la izquierda (computadora) o debajo de todo (celular); en el celular es vista previa que abre Google Maps al tocarla.
- **Configuración → "Logo y portada":** vista previa del encabezado + dos bloques `bg-inset/60` (Subir/Cambiar outline + Quitar rojo ghost). Se guarda al subir. Logo 400×400 y portada 1500×500 en WEBP, recortados al centro en el navegador.
- **Redes** (`SocialLinks`): botones redondos `size-10 rounded-full border bg-card` con íconos de línea neutros (sin colores de marca).
- "Mi turno" usa solo `BusinessLogo` (`size-14 sm:size-16 shadow-none ring-1 ring-border`, igual que el encabezado sin portada) junto al nombre.
- **Mi turno:** `StatusBanner` arriba (azul Por confirmar + qué hacer / verde Confirmado / rojo Cancelado / gris pasado), tarjeta con fecha larga y **hora `text-5xl` tabular**, debajo el mismo `dl` de datos que la confirmación (`bg-inset/40 border-t`: Servicio, Horario "08:00 a 08:30", Duración, Precio), luego "Confirmo que voy" (primario a lo ancho), "Cambiar horario" | "Cancelar turno" lado a lado (secundarios; cancelar en rojo) y el plazo en recuadro `bg-inset` con reloj azul. Abajo calendario | WhatsApp y, en el celular, `PlaceCard`.
  - Cambiar horario: "Tu turno actual" (gris, tachado) ↓ "Nuevo horario" (`bg-primary-soft/50 ring-1 ring-primary`, como el servicio elegido; o punteado vacío) y debajo el selector de semana + `SlotGrid`. "Cambiar turno" al final de la tarjeta en computadora y en la barra de abajo en el celular (como la reserva).
  - Cancelar: tarjeta blanca con ícono rojo, qué pasa al cancelar, motivo opcional en campo blanco, "Sí, cancelar turno" rojo + "No, mantener mi turno".
- Avisos: horario perdido = `bg-warning-soft text-warning` con scroll al horario; error = `bg-destructive/10`.

## Reservas online en el panel

- **Pastillas de opciones fijas** (Configuración → Reservas online): `h-9 rounded-lg border bg-inset`, elegida `border-primary/70 bg-primary-soft text-primary`. Interruptor con título y frase que explica el estado actual (`ToggleRow`).
- **Marca online:** ícono `Globe` en azul (`text-primary`): "Online" en la vista día, solo el ícono en semana, chip `bg-primary-soft` "Reservado online" en el detalle.
- **Aviso en Inicio:** tarjeta con borde `border-primary/25`, filas `divide-y` con fecha mono, cliente, servicio y botones `h-8` (WhatsApp verde cuadrado + Confirmar azul); al confirmar la fila queda "✓ Confirmado" + "Avisarle".
- **Tarjeta "Tu página de reservas":** chip de estado (Activa verde / Pausada naranja / Falta configurar neutro), link mono en `bg-inset` con "Copiar" (botón azul), y dos botones: "Ver mi página" (neutro) y "Compartir" (verde).

## Clientes, cobros e ingresos (Sprint 5)

- **Lista de clientes** (`clients-screen.tsx`, dic 2026): arriba, en una línea en la compu, buscador `lg:w-80` · pastillas de filtro (Todos, Nuevos, Frecuentes, No volvieron, con contador) · orden segmentado. Tabla con el mismo estilo que la tarjeta Hoy: títulos `text-[11px] uppercase` sobre `bg-inset/60`; columnas **Cliente (nombre `font-semibold` + celular) · Etiqueta (chips en su propia columna) · Última visita · Próximo turno · Visitas · Cobrado · acciones**. Sin círculo con inicial y sin letra mono. Acciones a la derecha como íconos `size-8` (WhatsApp verde al pasar, Nuevo turno azul); **nada de tacho de basura en la fila**. Celular: nombre, celular y una línea "Próximo: 20 dic · 08:00 · 1 visita", etiqueta a la derecha.
- **Plan Básico en Clientes:** solo la tabla (Cliente · Etiqueta · Próximo turno). Tocar la fila muestra un aviso `bg-primary-soft` con candado ("La ficha del cliente… es del plan Profesional · Pasar a Profesional", se cierra con ✕). Cada fila suma el ícono **Editar** (abre solo el formulario) y los íconos también se ven en el celular, a la derecha de la fila.
- **Ficha del cliente en dos partes (Profesional):**
  - **Vista rápida** (`client-panel.tsx`, `Sheet` centrado; en el celular desde abajo con el alto de su contenido): nombre `text-xl` · "celular · Cliente desde …" · resumen en texto "5 visitas · no vino 1 · última 8 dic". Fila de botones `outline sm` con texto (**WhatsApp** en verde, **Llamar**, **Editar**). Secciones separadas por `border-t` con títulos `text-[11px] uppercase`: **Nota** (editable en el lugar: `ClientNote`) y **Próximos turnos** (lista simple `divide-y`, máx. 4). Pie: **Ver ficha completa →** (outline) + **Nuevo turno para …** (primario).
  - **Ficha completa** (`/dashboard/clientes/ficha?id=…`, ruta fija porque la barra del panel lee la dirección): "← Clientes"; tarjeta encabezado con nombre `text-2xl`, celular y desde cuándo, botones a la derecha (en el celular, "Nuevo turno" a lo ancho) y una **franja de datos** `border-t bg-inset/50` dividida (`divide-x`): Visitas · No vino · Cobrado · Última visita (rótulo `text-[11px] uppercase`, valor `text-lg font-semibold tabular-nums`). Debajo, todo a lo ancho y apilado: **Próximos turnos** (tarjeta con filas `divide-y`) y después el **Historial** (el usuario pidió sacar la columna lateral para que el historial use todo el ancho).
  - **Historial = línea de tiempo por mes** (elemento propio de la ficha): título del mes `text-[11px] uppercase`; cada visita con el **día grande** (`font-heading text-xl`) y el día de la semana abajo, una línea vertical `border-l` con un punto de color según cómo terminó (azul atendido, naranja no vino, rojo cancelado, celeste reprogramado, gris por venir) y a la derecha servicio · chip de estado, "12:00–12:45 · profesional" y la línea de cobro. Ahí va a ir la **nota de la visita** (paso 2).
  - **Dos notas distintas (dic 2026, pedido del usuario: "una nota al costado no se entiende de qué cita fue"):**
    - **"Para tener en cuenta"** (`clients.notes`): lo que vale siempre (preferencias, alergias). En la ficha completa va en una franja del encabezado, debajo del nombre; en la vista rápida, primera sección.
    - **"Qué se hizo"** (`appointments.visit_notes`, Profesional): dentro de cada visita de la línea de tiempo, en recuadro `bg-inset/70` con borde izquierdo `border-primary/40`, lápiz para editar en el lugar. Sin nota: link azul "+ Anotar qué se hizo". También se escribe al finalizar ("+ Anotar qué se hizo" dentro de "¿Cómo te pagó?"). La vista rápida muestra **Última visita** con su nota.
    - La nota al agendar (`appointments.notes`) se ve en itálica: "Al agendar: “…”" en el historial y entre comillas en los próximos.
    - Las tres se editan con `InlineNote` (texto → textarea + contador + Cancelar / Guardar).
  - Piezas compartidas en `clientes/client-bits.tsx` (`ClientNote`, `ContactActions`, `UpcomingItem`, `StatusChip`, `PaymentLine`).
  - **Rechazado por el usuario ("horrible, poco profesional"):** tres cajas con borde para Visitas / No vino / Cobrado, la tarjeta gris con celular + botón WhatsApp grande + nota, círculo con inicial y números en letra mono.
- **"¿Cómo te pagó?" (`FinishPanel`):** recuadro `border-primary/30 bg-card`: título + monto editable (₲ mono, en `bg-inset`) y dos botones grandes azules `min-h-16` con ícono (Efectivo / Transferencia o tarjeta); abajo "Volver" y "Finalizar sin cobrar". Se abre dentro del detalle o debajo de la fila (no otro diálogo). Es el único paso para cobrar.
- **En curso:** chip `bg-primary text-primary-foreground` "En curso · desde las 17:07"; en la tarjeta Hoy, barra de progreso y aviso naranja si se pasó de su horario. "Iniciar cita" con ícono `Play`.
- **Cobro en el turno:** línea verde "Cobrado ₲ … · Efectivo" + "Anular cobro" (confirmación en línea); o naranja "Sin cobrar" + "Registrar cobro".
- **Ingresos:** número principal grande (mono `text-3xl`, resplandor azul suave) con la comparación (flecha verde/naranja + %); tarjetas KPI (en el celular, de a dos); gráfico de una sola serie en azul: columnas `max-w-6` con punta redondeada de 4px, 3 líneas guía `foreground/7%`, eje con montos compactos ("₲ 100 mil"), tooltip al pasar/tocar y tabla oculta para lectores de pantalla. Desgloses como barras horizontales finas (`h-1.5 bg-primary` sobre `bg-inset`) con nombre, cantidad, monto y %.

- **Descargar (Ingresos):** botón `outline lg` "Descargar" con ícono `Download` al lado de "Elegir fechas" (mismo alto, borde y peso de letra: `h-10 border-border font-normal`); abre un `DropdownMenu` con Excel y PDF (filas `py-2`, cada una con para qué sirve). Baja el período que se está viendo. Es secundario: no va en azul.
- **Archivo Excel** (`src/lib/income/export-excel.ts`): negocio y período arriba, encabezado azul rey fijo, un turno por fila con línea fina, estado con fondo suave (Finalizado verde, Confirmado amarillo, Por confirmar azul, No vino naranja, Cancelado rojo), "Falta cobrar" en naranja y totales abajo a la derecha.
- **Archivo PDF** (`src/lib/income/export-pdf.ts`): A4 apaisado, mismas columnas, colores y totales que el Excel (compartidos en `export.ts`); los títulos se repiten en cada hoja y abajo va "Página 1 de N". Montos en "Gs." (la letra del PDF no tiene ₲).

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
- **Montos y horas:** en tablas, listas y fichas, letra normal con `tabular-nums` (desde dic 2026; la mono en tablas se veía "de código"). La mono queda para números grandes sueltos (hora de "Mi turno", total de Ingresos) y la agenda. Formatear con `src/lib/format.ts` (no Intl, para que servidor y navegador coincidan).

## Evitar

- Hex sueltos, `slate-*`, `white` o `emerald-*` hardcodeados.
- Volver a agregar un tema oscuro o un selector de tema.
- Un segundo color de acento o degradés decorativos (el único degradé es `.glow-marca` en pantallas de marca).
- Rosa/ciruela como color de la interfaz.
- Bordes fuertes o sombras dramáticas.
- Botones o campos de menos de 32px de alto.
- Cajas con borde para mostrar 2–3 números sueltos: van en una línea de texto ("5 visitas · última 8 dic") o en una franja con divisores.
- Tarjetas dentro de tarjetas para agrupar: separar con `border-t` y un título chico en mayúscula.

## /admin · lista de negocios

Una fila por negocio en columnas con títulos (`ROW_GRID` en `admin-list.tsx`): **Negocio** (nombre + /dirección) · **Dueño** (nombre, correo y WhatsApp como botón redondo `bg-success-soft`) · **Plan** (`11rem`: plan + chip de estado, sin cortar) · **Uso** (lista rótulo → valor: Turnos en 30 días en negrita, Turnos en total, Servicios, Última entrada; Ninguno/Nunca en `text-warning`) · **Acciones** (`13rem` fijo, con título; apiladas: +7 días de prueba, Pagó 1 mes · monto, Pagó 1 año · monto, Editar plan). Cada dato dice qué es: nada de números sueltos. Ancho fijo en Plan y Acciones para que los títulos queden alineados. En el celular las columnas se apilan y cada dato lleva su rótulo (`CellLabel`). Editor de plan: `bg-inset` con borde suave, arriba Cambiar el plan a mano + para qué sirve (regalar días, corregir, dar plan sin cobrar; no es un pago), Plan y Vence el lado a lado, Sin vencimiento debajo de la fecha con su explicación, recuadro ¿Te pagó? → Registrar pago, y Cancelar / Guardar cambios abajo a la derecha tras un separador.

**Tarjeta de pago pendiente:** nombre + /dirección y chip Pidió el dd/mm arriba; un bloque `bg-inset/70` con tres datos rotulados (Pide · A cobrar · Ahora / Vencimiento / Cuándo según el caso); el dueño (`Owner`, el mismo de la lista); acciones abajo tras un separador.

**Acceso a /admin:** solo para quien administra TurnoPy: en el menú lateral, sección Cuenta, debajo de Configuración (ícono ShieldCheck, mismo estilo que el resto), y en el menú de la cuenta (la inicial arriba a la derecha, útil en el celular). En /admin, Ir a mi panel vuelve al panel sin salir de la sesión.
