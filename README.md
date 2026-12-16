# El Bebepoly

Juego de fiesta para móvil inspirado en Monopoly con 40 casillas, gestión de propiedades, tarjetas de Suerte y Caja de Comunidad, contador de bebidas e historial de partida.

## Modos de juego

1. **En este móvil (Local offline):** Todos los jugadores comparten un único dispositivo, con guardado automático en `localStorage` y soporte para tablero físico o dados digitales.
2. **Sala online · Tablero físico (Híbrido):** Cada jugador se une desde su móvil mediante código de 4 letras o QR. Se juega sobre un tablero físico real e introducís las tiradas de dados en la app sincronizada en tiempo real.
3. **Sala online · 100 % Digital:** Partida multijugador sincronizada sin tablero físico ni dados físicos; el servidor genera las tiradas virtuales y cada jugador gestiona sus turnos e intercambios desde su móvil.

## Desarrollo en local

Instala dependencias y arranca la aplicación en modo local (funciona sin Convex en modo offline):

```bash
npm install
npm run dev
```

Tests y build de producción:

```bash
npm test
npm run build
```

## Activar Salas Online con Convex

### En local

1. Inicia el backend de Convex y genera `.env.local` con `VITE_CONVEX_URL`:
   ```bash
   npx convex dev
   ```
2. En otra terminal, arranca Vite:
   ```bash
   npm run dev
   ```

### En Vercel

1. Despliega el backend de Convex a producción:
   ```bash
   npx convex deploy
   ```
2. Copia la URL de producción de Convex y añádela como variable de entorno `VITE_CONVEX_URL` en la configuración del proyecto en Vercel (Preview y Production).
3. Redespliega la app en Vercel para que Vite compile con `VITE_CONVEX_URL`.
