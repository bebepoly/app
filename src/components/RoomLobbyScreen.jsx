import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Play,
  Share2,
  Tv,
  Users,
} from 'lucide-react';
import {
  DRINK_PRESETS,
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
} from '../data/boardData';
import { buildScreenShareUrl } from '../lib/convexClient';
import ConfirmDialog from './ConfirmDialog';
import GameConfigSelectors, { DICE_MODES, TokenColorPicker } from './GameConfigSelectors';
import QrCodeCard from './QrCodeCard';

function getColorMeta(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex) || { hex, name: 'Ficha', textColor: '#12100B' };
}

export default function RoomLobbyScreen({ online, haptics }) {
  const room = online?.room;
  const lobbyPlayers = room?.lobbyPlayers || [];
  const myPlayer = useMemo(
    () => lobbyPlayers.find((p) => p.id === room?.myPlayerId) || null,
    [lobbyPlayers, room?.myPlayerId]
  );

  const [nameDraft, setNameDraft] = useState(myPlayer?.nombre || '');
  const [nameDirty, setNameDirty] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [tvLinkCopied, setTvLinkCopied] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!nameDirty && myPlayer?.nombre !== undefined) {
      setNameDraft(myPlayer.nombre);
    }
  }, [myPlayer?.nombre, nameDirty]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = window.setTimeout(() => setFeedback(''), 2200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!tvLinkCopied) return undefined;
    const timer = window.setTimeout(() => setTvLinkCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [tvLinkCopied]);

  if (!room) {
    const isNotFound = room === null;
    return (
      <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col items-center justify-center px-4 py-8 pt-safe pb-safe">
        <div className="w-full max-w-md rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] p-6 space-y-4 text-center">
          <h1 className="font-display text-2xl font-extrabold text-[#F5F1E6]">
            {isNotFound ? 'Sala no disponible' : 'Conectando a la sala...'}
          </h1>
          <p className="text-sm text-[#B5B1A4]">
            {isNotFound
              ? 'La sala ha caducado o se ha cerrado.'
              : 'Sincronizando jugadores y reglas en tiempo real.'}
          </p>
          <button
            type="button"
            onClick={() => {
              haptics?.tap();
              online?.clearLocalRoomSession?.();
            }}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] font-bold text-sm transition cursor-pointer"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${room.code}`
      : `?room=${room.code}`;

  const occupiedColorsByOthers = new Set(
    lobbyPlayers.filter((p) => p.id !== room.myPlayerId).map((p) => p.colorFicha)
  );

  const trimmedDraft = nameDraft.trim();
  const canSaveName =
    Boolean(myPlayer) &&
    trimmedDraft.length > 0 &&
    trimmedDraft !== myPlayer.nombre &&
    !online.busy;

  const handleCopyCode = async () => {
    haptics?.tap();
    try {
      await navigator.clipboard.writeText(room.code);
      setFeedback('Código copiado');
    } catch {
      setFeedback('No se pudo copiar el código');
    }
  };

  const handleShare = async () => {
    haptics?.tap();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `El Bebepoly · Sala ${room.code}`,
          text: `Únete a la sala ${room.code} en El Bebepoly`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setFeedback('Enlace copiado');
    } catch {
      setFeedback('No se pudo copiar el enlace');
    }
  };

  const handleCopyScreenUrl = async () => {
    haptics?.tap();
    const tvUrl = buildScreenShareUrl(room.code);
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(tvUrl);
      } else {
        throw new Error('Clipboard unavailable');
      }
      setTvLinkCopied(true);
    } catch {
      try {
        const temp = document.createElement('textarea');
        temp.value = tvUrl;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        setTvLinkCopied(true);
      } catch {
        setFeedback('No se pudo copiar el enlace TV');
      }
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!canSaveName) return;
    haptics?.tap();
    const res = await online.updateLobbyPlayer({ nombre: trimmedDraft });
    if (res?.ok) {
      setNameDirty(false);
      setFeedback('Nombre actualizado');
    }
  };

  const handleSelectColor = async (hex) => {
    if (!myPlayer || hex === myPlayer.colorFicha || online.busy) return;
    haptics?.tap();
    await online.updateLobbyPlayer({ colorFicha: hex });
  };

  const handleConfigPatch = (patch) => {
    if (!room.isHost || online.busy) return;
    haptics?.tap();
    online.updateRoomConfig({ ...room.config, ...patch });
  };

  const handleStart = async () => {
    if (!room.isHost || lobbyPlayers.length < 2 || online.busy) return;
    haptics?.confirm();
    await online.startGame();
  };

  const config = room.config || {
    diceMode: 'physical',
    drinkPreset: 'clasico',
    modoIntensidad: 'normal',
    endMode: 'rondas',
    maxRounds: 10,
  };

  const diceModeMeta = DICE_MODES.find((m) => m.id === config.diceMode) || DICE_MODES[0];
  const presetMeta = DRINK_PRESETS[config.drinkPreset] || DRINK_PRESETS.clasico;
  const intensityMeta = INTENSITY_MODES[config.modoIntensidad] || INTENSITY_MODES.normal;
  const endModeMeta = END_GAME_MODES[config.endMode] || END_GAME_MODES.rondas;

  const canStart = room.isHost && lobbyPlayers.length >= 2 && !online.busy;

  return (
    <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col items-center px-4 py-6 pt-safe pb-safe">
      <div className="w-full max-w-md space-y-6 pb-8">
        {/* Header */}
        <header className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                haptics?.tap();
                setConfirmLeaveOpen(true);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#151B17] hover:bg-[#1E2621] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Salir</span>
            </button>

            <span className="text-xs font-bold uppercase tracking-wider text-[#939083] tabular-nums">
              {lobbyPlayers.length}/8 jugadores
            </span>
          </div>

          <div className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] p-5 text-center space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F1E6]">
              Sala de espera
            </h1>
            <p
              aria-label={`Código de sala ${room.code}`}
              className="font-display text-4xl sm:text-5xl font-extrabold text-[#E5A93C] tabular-nums tracking-[0.2em] pl-[0.2em]"
            >
              {room.code}
            </p>
          </div>
        </header>

        {/* Error banner */}
        {online.error && (
          <div
            role="alert"
            className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 p-3.5 flex items-start justify-between gap-3 text-xs text-[#F5F1E6]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{online.error}</p>
            </div>
            <button
              type="button"
              onClick={() => online.clearError?.()}
              className="min-h-[44px] min-w-[44px] -my-2 -mr-1.5 rounded-xl text-[#B5B1A4] hover:text-[#F5F1E6] text-xs font-bold cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Invitation Card */}
        <section
          aria-label="Invitación a la sala"
          className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-5 flex flex-col items-center gap-4"
        >
          <QrCodeCard url={shareUrl} roomCode={room.code} />

          <div className="w-full grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Copy className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
              <span>Copiar código</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
              <span>Compartir</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyScreenUrl}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {tvLinkCopied ? (
              <>
                <Check className="w-4 h-4 text-[#2D8A56]" aria-hidden="true" />
                <span className="text-[#2D8A56]">¡Enlace TV copiado!</span>
              </>
            ) : (
              <>
                <Tv className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                <span>Enlace para PC / TV</span>
              </>
            )}
          </button>

          {feedback && (
            <p
              role="status"
              className="text-xs font-bold text-[#2D8A56] inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{feedback}</span>
            </p>
          )}
        </section>

        {/* Tu ficha */}
        {myPlayer && (
          <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-4 space-y-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
              Tu ficha
            </h2>

            <form onSubmit={handleSaveName} className="flex items-center gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  setNameDirty(true);
                }}
                maxLength={18}
                aria-label="Tu nombre en la sala"
                placeholder="Tu nombre"
                className="flex-1 min-w-0 min-h-[44px] bg-[#1E2621] border border-[rgba(236,231,218,0.12)] focus:border-[#E5A93C] focus:outline-none rounded-xl px-3.5 py-2 text-base font-semibold text-[#F5F1E6] placeholder:text-[#939083]"
              />
              <button
                type="submit"
                disabled={!canSaveName}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#12100B] font-bold text-sm transition cursor-pointer disabled:cursor-not-allowed shrink-0"
              >
                Guardar
              </button>
            </form>

            <TokenColorPicker
              selectedColor={myPlayer.colorFicha}
              occupiedColors={occupiedColorsByOthers}
              onSelect={handleSelectColor}
              disabled={online.busy}
            />
          </section>
        )}

        {/* Jugadores */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
            <Users className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
            <span className="tabular-nums">Jugadores ({lobbyPlayers.length}/8)</span>
          </div>

          <ul className="space-y-2">
            {lobbyPlayers.map((player) => {
              const colorMeta = getColorMeta(player.colorFicha);
              const isMe = player.id === room.myPlayerId;
              const isOnline = now - (player.lastSeenAt || 0) < 70000;

              return (
                <li
                  key={player.id}
                  className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center font-display font-extrabold text-sm shrink-0"
                      style={{
                        backgroundColor: player.colorFicha,
                        color: colorMeta.textColor,
                      }}
                    >
                      {player.nombre.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#F5F1E6] truncate">{player.nombre}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {player.isHost && (
                          <span className="px-2 py-0.5 rounded-md bg-[#E5A93C]/15 border border-[#E5A93C]/35 text-[11px] font-bold text-[#E5A93C]">
                            Anfitrión
                          </span>
                        )}
                        {isMe && (
                          <span className="px-2 py-0.5 rounded-md bg-[#2D8A56]/20 border border-[#2D8A56]/40 text-[11px] font-bold text-[#F5F1E6]">
                            Tú
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    title={isOnline ? 'Conectado' : 'Sin señal reciente'}
                    aria-label={isOnline ? 'Conectado' : 'Sin señal reciente'}
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      isOnline ? 'bg-[#2D8A56]' : 'bg-[#939083]/45'
                    }`}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        {/* Reglas de la sala */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
              Reglas de la sala
            </h2>
            {!room.isHost && (
              <span className="text-xs text-[#939083]">Configurado por el anfitrión</span>
            )}
          </div>

          {room.isHost ? (
            <GameConfigSelectors
              diceMode={config.diceMode}
              drinkPreset={config.drinkPreset}
              modoIntensidad={config.modoIntensidad}
              endMode={config.endMode}
              maxRounds={config.maxRounds}
              disabled={online.busy}
              onChangeDiceMode={(diceMode) => handleConfigPatch({ diceMode })}
              onChangeDrinkPreset={(drinkPreset) => handleConfigPatch({ drinkPreset })}
              onChangeIntensity={(modoIntensidad) => handleConfigPatch({ modoIntensidad })}
              onChangeEndMode={(endMode) => handleConfigPatch({ endMode })}
              onChangeMaxRounds={(maxRounds) => handleConfigPatch({ maxRounds })}
            />
          ) : (
            <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] divide-y divide-[rgba(236,231,218,0.08)] text-sm">
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-[#939083]">Modo de dados</span>
                <span className="font-bold text-[#F5F1E6]">{diceModeMeta.label}</span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-[#939083]">Estilo de bebidas</span>
                <span className="font-bold text-[#F5F1E6]">{presetMeta.label}</span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-[#939083]">Intensidad</span>
                <span className="font-bold text-[#F5F1E6]">{intensityMeta.label}</span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-[#939083]">Fin de partida</span>
                <span className="font-bold text-[#F5F1E6] tabular-nums">
                  {config.endMode === 'rondas'
                    ? `${endModeMeta.shortLabel} (${config.maxRounds})`
                    : endModeMeta.label}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Footer CTA */}
        <footer className="pt-1 pb-safe space-y-2.5">
          {room.isHost ? (
            <>
              <button
                type="button"
                disabled={!canStart}
                onClick={handleStart}
                className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>Empezar partida</span>
              </button>
              {lobbyPlayers.length < 2 && (
                <p className="text-xs text-[#939083] text-center">
                  Se necesitan al menos 2 jugadores en la sala para empezar.
                </p>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] px-4 py-4 text-center">
              <p className="text-sm font-semibold text-[#B5B1A4]">
                Esperando a que el anfitrión inicie la partida...
              </p>
            </div>
          )}
        </footer>
      </div>

      <ConfirmDialog
        isOpen={confirmLeaveOpen}
        onClose={() => setConfirmLeaveOpen(false)}
        onConfirm={() => online.leaveRoom?.()}
        title="¿Salir de la sala?"
        description={
          room.isHost
            ? 'Si sales ahora, otro jugador pasará a ser anfitrión o la sala se cerrará si no queda nadie.'
            : 'Podrás volver a entrar antes de que empiece la partida usando el código.'
        }
        confirmLabel="Salir de la sala"
        cancelLabel="Quedarme"
        tone="danger"
      />
    </div>
  );
}
