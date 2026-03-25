# Triunfo — Lista de Mejoras Propuestas

## 🔴 Alta prioridad (afectan jugabilidad)

### Conectividad
- ✅ **Reconexión del host**: Si el host se desconecta, el juego queda bloqueado (nobody can call `next-round`). Necesita transferir el rol de host automáticamente al siguiente jugador conectado.
- **Timeout de desconexión**: Si un jugador no vuelve en X minutos, mostrar opción de "continuar sin él" o terminar la partida.
- **Sala sin host**: Si todos se desconectan y reconectan, la sala puede quedar sin `hostId` válido.
- **Reconexión por nombre**: Actualmente la reconexión busca por nombre (`playerName`). Si dos jugadores tienen nombres similares puede haber colisión. Considerar un token de sesión en `localStorage`.

### Lógica de juego
- **Bot con turno de jugador desconectado**: Si un jugador humano se desconecta en su turno, el juego queda trabado indefinidamente. Agregar un timeout que le asigne una carta aleatoria válida (o un bot temporal).
- **Validación de bid**: El último en pedir no puede pedir un valor que haga que la suma sea exactamente igual al número de cartas de la ronda. Actualmente no se valida en el servidor.
- **Cartas iguales en el mismo truco**: Las reglas dicen que la primera carta idéntica jugada gana, pero la lógica actual solo compara rango/palo sin considerar el `id` del duplicado.

---

## 🟡 Media prioridad (mejoran la experiencia)

### UI / UX
- ✅ **Overlay de desconexión del turno propio**: Banner pulsante al reconectar cuando es tu turno.
- ✅ **Orden de jugadores en pantalla de bidding**: Jugadores en orden de juego del truco con número de posición.
- ✅ **Animación de carta jugada propia**: Carta escala y vuela hacia arriba al ser jugada.
- ✅ **Indicador de "ultima ronda"**: Badge "▲ Pico" en rondas 10-11, "▼ Baja" en rondas 12-20.
- ✅ **Historial de rondas expandible**: Tabla de historial con cartas por ronda y fila resaltada de ronda actual.
- ✅ **Notificación de turno en pestaña**: `document.title` cambia a "🎯 Tu turno — Triunfo" cuando la pestaña está oculta.
- ✅ **Zoom en carta**: Hover en la mano agranda la carta al 1.9x con `transform-origin: bottom`.
- ✅ **Quick-join**: Botón para unirse a una partida aleatoria en el lobby.
- ✅ **5 nuevas barajas**: Animals, Nature, Astronomy, Architecture, Mythology con diseños únicos.
- ✅ **Compatibilidad mobile**: Mano con overlap de cartas, asientos compactos, layout responsivo mejorado.
- ✅ **Título dinámico con código de sala**: `[ABCD] Triunfo` en la pestaña durante la partida.
- ✅ **Tema claro para barajas oscuras**: Animated/Retro/Futuristic/Astronomy/Architecture/Mythology mantienen su fondo oscuro en tema claro.
- ✅ **Fix pips-9/10**: Tamaño y padding reducidos para cartas con 9 o 10 pipas.
- **Indicador de qué baraja usa cada jugador**: Si los jugadores tienen diferentes barajas, las cartas del rival se ven distintas — confuso. (Actualmente la baraja solo es visual del cliente propio.)

### Bidding
- **Sugerencia mejorada**: El análisis de mano no considera la posición en la ronda ni el palo de triunfo con suficiente peso. Mejorar el algoritmo de recomendación.
- ✅ **Ver pedidos anteriores mientras pides**: En mobile la lista de jugadores pasa a fila horizontal compacta; el panel de bid queda sticky al fondo.

### Sonido
- ✅ **Volumen independiente** para música y efectos de sonido — dos sliders en el panel de sonido del header.
- ✅ **Sonido cuando el rival gana un truco** con triunfo — sonido `rivalTrumpWin` (ominoso descendente) vs `trickLost` (sin triunfo).
- ✅ **Sonido de reconexión de jugador** — `playerReconnected` (campana ascendente cálida).

---

## 🟢 Baja prioridad (pulido)

### Performance
- **Re-render completo en cada estado**: `App.render()` redibuja toda la UI en cada evento. Con muchos jugadores y logs activos, esto puede generar layout thrashing. Considerar re-render parcial de las secciones que cambian.
- **Game log con virtualización**: Con 300 entradas en el log, el DOM puede volverse pesado. Renderizar solo las últimas N visibles.
- **Animación CSS en vez de re-render**: Efectos como `seat-just-played` dependen de agregar/quitar clases por re-render completo. Con el sistema actual, la transición CSS no siempre se dispara correctamente si el elemento ya existía.

### Diseño
- **Modo mobile/tablet**: La grilla de jugadores no se adapta bien en pantallas angostas. El sidebar colapsa pero la mesa queda apretada con muchos jugadores.
- **Diseño de baraja "clásica"**: Los números en el centro del naipe (pips) con 9 o 10 cartas quedan muy apretados. Revisar la grilla del `pips-9` / `pips-10`.
- **Tema claro**: El tema claro (`data-theme="light"`) no está ajustado para las barajas Retro y Futurista — los colores de fondo claro con texto oscuro chocan con el estilo oscuro de estas barajas.
- **Favicon y title dinámico**: El `document.title` podría mostrar el código de sala o estado del juego.

### Funcionalidades extra
- **Chat entre jugadores**: Complemento a los emotes — un chat simple de texto en el sidebar.
- **Espectadores**: Permitir unirse a una sala en modo espectador sin jugar.
- **Estadísticas de la partida actual**: Al finalizar, mostrar quién hizo el pedido más preciso, quién ganó más triunfos, etc.
- **Exportar historial**: Botón para copiar/descargar el log de la partida.
- **Sala persistente**: Opción de que la sala no se destruya al terminar la partida (actualmente se reinicia pero mantiene a los jugadores).
- **Opciones de sala**: El host podría configurar tiempo máximo por turno, número de rondas, etc.
