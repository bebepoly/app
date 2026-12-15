---
name: elbebepoly-rules
description: Reglas oficiales, tablero de 40 casillas, mazos de cartas y mecánica de dados físicos manuales para desarrollar la app elbebepoly.
---

# ESPECIFICACIÓN DEL PROYECTO: DRINKOPOLY (40 CASILLAS)

Actúa como un desarrollador Senior Full-Stack / Mobile especializado en juegos casuales. Toda implementación, cambio o nueva función en este repositorio debe respetar estrictamente las siguientes reglas, estructura de tablero y mecánica de dados.

## 1. ARQUITECTURA Y STACK
- **Stack:** React + Vite + Tailwind CSS + Lucide Icons (Mobile-First, diseño tipo PWA instalable).
- **Persistencia:** Guarda automáticamente el `gameState` completo en `localStorage` en cada cambio de turno o acción.
- **Diseño Visual (UI/UX para fiestas):**
  - Modo oscuro (Dark Mode) de alto contraste para ambientes con poca luz.
  - Botones táctiles grandes (pensados para usarse con una mano en una fiesta).
  - Iconografía clara: `🥃` (Chupito), `🥤` (Medio vaso / cubata), `🍺` (Trago / sorbo).

## 2. MECÁNICA DE DADOS FÍSICOS (INPUT MANUAL)
No uses dados aleatorios virtuales. Los jugadores tiran dos dados físicos en la mesa e introducen el resultado:
1. **Panel Central de Tirada:**
   - Botonera táctil grande con los números del **2 al 12**.
   - Interruptor/checkbox grande: **`🎲 ¿Has sacado DOBLES?`**.
   - **Validación automática:** Si se selecciona un número **IMPAR** (`3, 5, 7, 9, 11`), desmarca y deshabilita automáticamente "Dobles". Solo habilítalo en números **PARES** (`2, 4, 6, 8, 10, 12`).
   - Botón principal: **`MOVER FICHA`**.
2. **Regla de Dobles Consecutivos:**
   - Contador `doblesConsecutivos` por turno.
   - Si `esDobles === true`: incrementa `doblesConsecutivos++`. Si llega a `3`, cancela el avance, manda al jugador directo a la Cárcel (`posicion = 10`, `enCarcel = true`), resetea `doblesConsecutivos = 0` y pasa turno. Si es `< 3`, mueve la ficha, resuelve la casilla y mantiene el turno en el mismo jugador con aviso *"¡DOBLES! Vuelve a tirar"*.
   - Si `esDobles === false`: resetea `doblesConsecutivos = 0` y pasa turno al cerrar el modal de resolución.

## 3. REGLAS DEL JUEGO Y ECONOMÍA DE ALCOHOL
- **Jugadores:** De 2 a 8 jugadores (`nombre`, `colorFicha`, `posicion`, `enCarcel`, `turnosEnCarcel`, `propiedades`, `cartasSalirCarcel`, `estadisticas`).
- **Modos de Intensidad:**
  - *Suave:* Convierte todos los "Chupitos" en "Medio vaso".
  - *Normal:* Reglas estándar del JSON.
  - *Hardcore:* Multiplica x2 los tragos de alquileres y cartas.
- **Transacciones (Pagar = Beber | Cobrar = Repartir):**
  - **Comprar:** Si cae en propiedad libre (`ownerId === null`), puede comprarla bebiendo `costeCompra`. Si rechaza, no hay subasta.
  - **Alquileres:** Si tiene dueño (`ownerId !== null` y `ownerId !== jugadorActual` y dueño NO en cárcel):
    - *Calles:* Bebe según nivel (`0`: base, `1`: Garito, `2`: Discoteca). Si el dueño tiene todo el grupo de color en nivel `0`, el alquiler base se duplica.
    - *Estaciones (4):* 1 = `1 trago`, 2 = `2 tragos`, 3 = `4 tragos`, 4 = `1 chupito`.
    - *Compañías (2):* Usa la misma tirada (`valorTirada`) con la que cayó: 1 compañía = `Math.max(1, Math.floor(valorTirada / 2))` tragos; 2 compañías = `valorTirada` tragos exactos.
  - **Mejoras:** No requiere monopolio de color. Si cae en una calle suya con nivel `< 2`, puede mejorarla bebiendo `upgradeCost` (Nivel 1 = Garito, Nivel 2 = Discoteca).
  - **Intercambios:** Botón accesible en el turno para regalar o intercambiar propiedades entre jugadores.
- **Casillas Especiales:**
  - *Salida (0):* Pasar reparte **3 tragos**; caer exacto reparte **4 tragos** (modal selector `+ / -` por jugador).
  - *Parking Gratuito (20):* Acumula tragos de impuestos y multas (`boteParking`). Caer exacto reparte todo el bote y lo reinicia a `0`.
  - *Cárcel (10) y ¡Ve a la Cárcel! (30):* Caer en 30 mueve directo a 10 (`enCarcel = true`) sin pasar por Salida. Estando detenido puede usar carta de salida o pagar fianza (**3 tragos**) antes de tirar. Si intenta salir tirando dados físicos: si marca `esDobles === true`, sale libre, avanza esa tirada y **termina su turno** (sin repetición por dobles). Si falla 3 turnos, bebe **medio vaso**, sale y avanza la última tirada. Mientras está detenido no cobra alquileres.

## 4. TABLERO DE 40 CASILLAS (ARRAY `BOARD_TILES`)
```json
[
  { "id": 0, "name": "SALIDA: Barra Libre", "type": "salida", "color": "#FFFFFF", "actionText": "Pasar: Repartes 3 tragos | Caer exacto: Repartes 4 tragos" },
  { "id": 1, "name": "Calle Botellón", "type": "calle", "group": "marron", "color": "#8B4513", "buyCost": "1 trago", "upgradeCost": "1 trago", "rent": ["1 trago", "2 tragos", "3 tragos"] },
  { "id": 2, "name": "Caja de Comunidad", "type": "comunidad", "color": "#87CEEB", "actionText": "Roba una tarjeta de Caja de Comunidad" },
  { "id": 3, "name": "Plaza del Banco", "type": "calle", "group": "marron", "color": "#8B4513", "buyCost": "1 trago", "upgradeCost": "1 trago", "rent": ["1 trago", "2 tragos", "3 tragos"] },
  { "id": 4, "name": "Impuesto: Hielo y Vasos", "type": "impuesto", "color": "#CCCCCC", "drinkPenalty": "Medio vaso", "potAdd": 3, "actionText": "Bebes medio vaso (+3 tragos al bote del Parking)" },
  { "id": 5, "name": "Estación Línea Nocturna", "type": "estacion", "group": "estacion", "color": "#333333", "buyCost": "2 tragos", "rent": ["1 trago", "2 tragos", "4 tragos", "1 Chupito"] },
  { "id": 6, "name": "Calle de las Tapas", "type": "calle", "group": "celeste", "color": "#00BFFF", "buyCost": "1 trago", "upgradeCost": "1 trago", "rent": ["1 trago", "2 tragos", "3 tragos"] },
  { "id": 7, "name": "Suerte", "type": "suerte", "color": "#FFA500", "actionText": "Roba una tarjeta de Suerte" },
  { "id": 8, "name": "Avenida Caña y Tapa", "type": "calle", "group": "celeste", "color": "#00BFFF", "buyCost": "1 trago", "upgradeCost": "1 trago", "rent": ["1 trago", "2 tragos", "3 tragos"] },
  { "id": 9, "name": "Paseo de la Terraza", "type": "calle", "group": "celeste", "color": "#00BFFF", "buyCost": "2 tragos", "upgradeCost": "1 trago", "rent": ["2 tragos", "3 tragos", "Medio vaso"] },
  { "id": 10, "name": "CÁRCEL / Calabozo", "type": "carcel", "color": "#FF4500", "actionText": "Solo de visita (si no estás detenido)" },
  { "id": 11, "name": "Calle del Chupito", "type": "calle", "group": "rosa", "color": "#FF69B4", "buyCost": "2 tragos", "upgradeCost": "2 tragos", "rent": ["2 tragos", "3 tragos", "Medio vaso"] },
  { "id": 12, "name": "Compañía Eléctrica (DJ)", "type": "servicio", "group": "servicio", "color": "#FFD700", "buyCost": "2 tragos", "actionText": "1 compañía: bebes mitad de tu tirada | 2 compañías: bebes tirada completa" },
  { "id": 13, "name": "Plaza de la Previa", "type": "calle", "group": "rosa", "color": "#FF69B4", "buyCost": "2 tragos", "upgradeCost": "2 tragos", "rent": ["2 tragos", "3 tragos", "Medio vaso"] },
  { "id": 14, "name": "Avenida del Cóctel", "type": "calle", "group": "rosa", "color": "#FF69B4", "buyCost": "2 tragos", "upgradeCost": "2 tragos", "rent": ["2 tragos", "3 tragos", "Medio vaso"] },
  { "id": 15, "name": "Estación Taxi Madrugada", "type": "estacion", "group": "estacion", "color": "#333333", "buyCost": "2 tragos", "rent": ["1 trago", "2 tragos", "4 tragos", "1 Chupito"] },
  { "id": 16, "name": "Calle del Garito", "type": "calle", "group": "naranja", "color": "#FF8C00", "buyCost": "2 tragos", "upgradeCost": "2 tragos", "rent": ["2 tragos", "3 tragos", "Medio vaso"] },
  { "id": 17, "name": "Caja de Comunidad", "type": "comunidad", "color": "#87CEEB", "actionText": "Roba una tarjeta de Caja de Comunidad" },
  { "id": 18, "name": "Paseo del Pub", "type": "calle", "group": "naranja", "color": "#FF8C00", "buyCost": "2 tragos", "upgradeCost": "2 tragos", "rent": ["2 tragos", "3 tragos", "Medio vaso"] },
  { "id": 19, "name": "Ronda de la Jarra", "type": "calle", "group": "naranja", "color": "#FF8C00", "buyCost": "3 tragos", "upgradeCost": "2 tragos", "rent": ["3 tragos", "Medio vaso", "Medio vaso + 1 trago"] },
  { "id": 20, "name": "PARKING GRATUITO", "type": "parking", "color": "#32CD32", "actionText": "Repartes todo el bote de tragos acumulado en el centro" },
  { "id": 21, "name": "Avenida del Karaoke", "type": "calle", "group": "rojo", "color": "#DC143C", "buyCost": "3 tragos", "upgradeCost": "3 tragos", "rent": ["3 tragos", "Medio vaso", "Medio vaso + 1 trago"] },
  { "id": 22, "name": "Suerte", "type": "suerte", "color": "#FFA500", "actionText": "Roba una tarjeta de Suerte" },
  { "id": 23, "name": "Calle Pelea de Gallos", "type": "calle", "group": "rojo", "color": "#DC143C", "buyCost": "3 tragos", "upgradeCost": "3 tragos", "rent": ["3 tragos", "Medio vaso", "Medio vaso + 1 trago"] },
  { "id": 24, "name": "Plaza de la Fiesta", "type": "calle", "group": "rojo", "color": "#DC143C", "buyCost": "3 tragos", "upgradeCost": "3 tragos", "rent": ["3 tragos", "Medio vaso", "Medio vaso + 2 tragos"] },
  { "id": 25, "name": "Estación Último Bus", "type": "estacion", "group": "estacion", "color": "#333333", "buyCost": "2 tragos", "rent": ["1 trago", "2 tragos", "4 tragos", "1 Chupito"] },
  { "id": 26, "name": "Calle de la Resaca", "type": "calle", "group": "amarillo", "color": "#FFD700", "buyCost": "3 tragos", "upgradeCost": "3 tragos", "rent": ["3 tragos", "Medio vaso", "Medio vaso + 2 tragos"] },
  { "id": 27, "name": "Paseo de los Reservados", "type": "calle", "group": "amarillo", "color": "#FFD700", "buyCost": "3 tragos", "upgradeCost": "3 tragos", "rent": ["3 tragos", "Medio vaso", "Medio vaso + 2 tragos"] },
  { "id": 28, "name": "Compañía de Aguas (Hielo)", "type": "servicio", "group": "servicio", "color": "#00CED1", "buyCost": "2 tragos", "actionText": "1 compañía: bebes mitad de tu tirada | 2 compañías: bebes tirada completa" },
  { "id": 29, "name": "Avenida del After", "type": "calle", "group": "amarillo", "color": "#FFD700", "buyCost": "Medio vaso", "upgradeCost": "3 tragos", "rent": ["4 tragos", "Medio vaso + 2 tragos", "1 Chupito"] },
  { "id": 30, "name": "¡VE A LA CÁRCEL!", "type": "ir_carcel", "color": "#B22222", "actionText": "Vas directo al Calabozo (casilla 10) sin pasar por Salida" },
  { "id": 31, "name": "Calle Sala VIP", "type": "calle", "group": "verde", "color": "#228B22", "buyCost": "Medio vaso", "upgradeCost": "4 tragos", "rent": ["Medio vaso", "Medio vaso + 2 tragos", "1 Chupito"] },
  { "id": 32, "name": "Avenida Reservado Oro", "type": "calle", "group": "verde", "color": "#228B22", "buyCost": "Medio vaso", "upgradeCost": "4 tragos", "rent": ["Medio vaso", "Medio vaso + 2 tragos", "1 Chupito"] },
  { "id": 33, "name": "Caja de Comunidad", "type": "comunidad", "color": "#87CEEB", "actionText": "Roba una tarjeta de Caja de Comunidad" },
  { "id": 34, "name": "Paseo de la Discoteca", "type": "calle", "group": "verde", "color": "#228B22", "buyCost": "Medio vaso", "upgradeCost": "4 tragos", "rent": ["Medio vaso + 1 trago", "Medio vaso + 3 tragos", "1 Chupito"] },
  { "id": 35, "name": "Estación Uber Black", "type": "estacion", "group": "estacion", "color": "#333333", "buyCost": "2 tragos", "rent": ["1 trago", "2 tragos", "4 tragos", "1 Chupito"] },
  { "id": 36, "name": "Suerte", "type": "suerte", "color": "#FFA500", "actionText": "Roba una tarjeta de Suerte" },
  { "id": 37, "name": "Avenida del Champagne", "type": "calle", "group": "azul_marino", "color": "#00008B", "buyCost": "Medio vaso", "upgradeCost": "Medio vaso", "rent": ["Medio vaso + 2 tragos", "1 Chupito", "1 Chupito + 2 tragos"] },
  { "id": 38, "name": "Impuesto de Lujo: Botella", "type": "impuesto", "color": "#CCCCCC", "drinkPenalty": "1 Chupito", "potAdd": 5, "actionText": "Bebes 1 Chupito (+5 tragos al bote del Parking)" },
  { "id": 39, "name": "Paseo del Coma Etílico", "type": "calle", "group": "azul_marino", "color": "#00008B", "buyCost": "1 Chupito", "upgradeCost": "Medio vaso", "rent": ["Medio vaso + 3 tragos", "1 Chupito", "1 Chupito + medio vaso"] }
]
{
  "suerte": [
    { "id": "S1", "title": "Avanza hasta la Salida", "text": "Ve directo a la casilla 0 y reparte 4 tragos.", "effect": "MOVE_TO", "target": 0, "rewardDrinks": 4 },
    { "id": "S2", "title": "¡Redada policial!", "text": "Ve directo a la Cárcel (casilla 10) sin pasar por la Salida.", "effect": "GO_TO_JAIL" },
    { "id": "S3", "title": "Invitas a la ronda", "text": "Bebe 1 trago por cada propiedad que tengas en tu poder.", "effect": "DRINK_PER_PROPERTY", "amount": 1 },
    { "id": "S4", "title": "Error del camarero a tu favor", "text": "Te ponen doble copa gratis. Reparte medio vaso entre quien elijas.", "effect": "DISTRIBUTE_DRINK", "drinkType": "medio_vaso", "amount": 1 },
    { "id": "S5", "title": "Te saltas la cola del VIP", "text": "Avanza hasta Paseo del Coma Etílico (casilla 39).", "effect": "MOVE_TO", "target": 39 },
    { "id": "S6", "title": "Multa por tirar el vaso", "text": "Bebes 2 tragos y se suman 2 tragos al bote del Parking.", "effect": "DRINK_AND_POT", "drinkAmount": 2, "potAdd": 2 },
    { "id": "S7", "title": "Viaje exprés", "text": "Avanza hasta la estación más cercana. Si tiene dueño, bebes el doble.", "effect": "MOVE_NEAREST_STATION", "multiplier": 2 },
    { "id": "S8", "title": "Rey de la pista", "text": "Elige a dos jugadores; ambos beben 2 tragos cada uno.", "effect": "DISTRIBUTE_TRAGOS", "amount": 4 },
    { "id": "S9", "title": "Retrocede 3 casillas", "text": "Vuelve 3 casillas hacia atrás y ejecuta la casilla.", "effect": "MOVE_RELATIVE", "steps": -3 },
    { "id": "S10", "title": "Te has olvidado el DNI", "text": "Pierdes tu próximo turno o bebes 3 tragos para librarte.", "effect": "CHOICE_SKIP_OR_DRINK", "drinkAmount": 3 },
    { "id": "S11", "title": "Patrocinio de la casa", "text": "Todos los jugadores menos tú beben 1 trago.", "effect": "ALL_OTHERS_DRINK", "amount": 1 },
    { "id": "S12", "title": "Sales de la Cárcel Gratis", "text": "Guárdala en tu inventario para evitar la cárcel una vez.", "effect": "GET_JAIL_FREE_CARD" }
  ],
  "comunidad": [
    { "id": "C1", "title": "Es tu cumpleaños", "text": "Todos brindan por ti. Reparte un total de 5 tragos como quieras.", "effect": "DISTRIBUTE_TRAGOS", "amount": 5 },
    { "id": "C2", "title": "Gastos médicos por la resaca", "text": "Bebes medio vaso y se suman 3 tragos al bote del Parking.", "effect": "DRINK_MEDIO_VASO_AND_POT", "potAdd": 3 },
    { "id": "C3", "title": "Hacienda te devuelve", "text": "Cobras de la banca: reparte 3 tragos a un solo jugador.", "effect": "DISTRIBUTE_TRAGOS", "amount": 3 },
    { "id": "C4", "title": "Te toca hacer de Uber", "text": "Durante 1 ronda, cada vez que alguien beba tú bebes 1 trago (o paga 4 tragos ahora).", "effect": "INFO_RULE_OR_DRINK", "drinkAmount": 4 },
    { "id": "C5", "title": "Concurso de chupitos", "text": "Manda a un jugador a beberse 1 chupito (si se niega, te cede una propiedad).", "effect": "TARGET_CHUPITO_OR_PROPERTY" },
    { "id": "C6", "title": "Derrama en la comunidad", "text": "Bebe 2 tragos por cada Garito y 4 por cada Discoteca que tengas.", "effect": "DRINK_PER_UPGRADE", "garito": 2, "discoteca": 4 },
    { "id": "C7", "title": "Billete de 50€ en el suelo", "text": "Elige a un jugador para que se beba medio vaso.", "effect": "DISTRIBUTE_DRINK", "drinkType": "medio_vaso", "amount": 1 },
    { "id": "C8", "title": "Control de alcoholemia", "text": "El jugador que menos haya bebido en la partida bebe 3 tragos.", "effect": "LEAST_DRUNK_PLAYER_DRINKS", "amount": 3 },
    { "id": "C9", "title": "Bote de propinas", "text": "Suma 4 tragos al bote del Parking Gratuito.", "effect": "ADD_POT", "potAdd": 4 },
    { "id": "C10", "title": "Inspección de Sanidad", "text": "Pierdes tu propiedad más barata a menos que te bebas medio vaso.", "effect": "CHOICE_LOSE_PROP_OR_MEDIO_VASO" },
    { "id": "C11", "title": "Brindis grupal", "text": "Todos beben 1 trago. El último en apoyar el vaso bebe otro más.", "effect": "ALL_DRINK", "amount": 1 },
    { "id": "C12", "title": "Herencia del tío lejano", "text": "Te llevas una propiedad libre aleatoria del tablero gratis.", "effect": "CLAIM_RANDOM_FREE_PROPERTY" }
  ]
}

