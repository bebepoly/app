import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  rooms: defineTable({
    code: v.string(),
    status: v.union(v.literal('lobby'), v.literal('playing'), v.literal('finished')),
    hostToken: v.string(),
    screenHostToken: v.optional(v.string()),
    config: v.object({
      modoIntensidad: v.union(v.literal('suave'), v.literal('normal'), v.literal('hardcore')),
      endMode: v.union(v.literal('rondas'), v.literal('muerte_subita'), v.literal('infinita')),
      maxRounds: v.number(),
      drinkPreset: v.union(v.literal('clasico'), v.literal('cerveza')),
      diceMode: v.union(v.literal('physical'), v.literal('digital')),
    }),
    lobbyPlayers: v.array(
      v.object({
        id: v.string(),
        token: v.string(),
        nombre: v.string(),
        colorFicha: v.string(),
        isHost: v.boolean(),
        joinedAt: v.number(),
        lastSeenAt: v.number(),
      })
    ),
    gameState: v.optional(v.any()),
    version: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
    expiresAt: v.number(),
  })
    .index('by_code', ['code'])
    .index('by_expiresAt', ['expiresAt']),
});
