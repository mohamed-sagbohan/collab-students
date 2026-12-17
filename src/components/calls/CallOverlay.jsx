import { useEffect, useRef } from 'react'
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff } from 'lucide-react'
import { useCallContext } from './callContext'
import { Avatar } from '../ui/Avatar'
import { StatusBadge } from '../ui/StatusBadge'
import { formatDuration } from '../../hooks/useCalls'

const CONTROL_BTN =
  'flex h-12 w-12 items-center justify-center rounded-lg transition-colors'
const CONTROL_OFF = 'bg-destructive text-destructive-foreground hover:opacity-90'
const CONTROL_ON = 'bg-muted text-foreground hover:bg-muted-foreground/10'

function AvatarFrame({ children }) {
  return <div className="mx-auto mb-5 w-fit">{children}</div>
}

/**
 * Overlay plein écran de l'appel en cours — monté une fois par
 * CallProvider, au-dessus de tout (widget de chat compris).
 * Rend `null` hors appel (status 'idle').
 */
export default function CallOverlay() {
  const {
    call, localStream, remoteStream, muted, cameraOff, duration,
    acceptCall, declineCall, cancelCall, hangUp, toggleMute, toggleCamera, dismissCall,
  } = useCallContext()

  // Le diagnostic technique ([diag] ICE=... local=... distant=...) est
  // concaténé au message convivial sur une seconde ligne — on les sépare
  // pour les afficher différemment (le diagnostic en petit).
  const [errorMessage, diagLine] = (call.error ?? '').split('\n')

  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const remoteAudioRef = useRef(null)

  // Dépend aussi du statut : les balises n'existent qu'une fois en
  // communication, alors que le flux local de l'appelant est prêt bien avant.
  useEffect(() => {
    const plug = (ref, stream) => {
      if (ref.current && ref.current.srcObject !== (stream ?? null)) ref.current.srcObject = stream ?? null
    }
    plug(localVideoRef, localStream)
    plug(remoteVideoRef, remoteStream)
    plug(remoteAudioRef, remoteStream)
  }, [localStream, remoteStream, call.status])

  if (call.status === 'idle') return null

  const isVideo = call.callType === 'video'
  const inCall = call.status === 'connecting' || call.status === 'active' || call.status === 'reconnecting'
  const connecting = call.status === 'connecting'
  const reconnecting = call.status === 'reconnecting'
  const videoInCall = isVideo && inCall

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Appel ${isVideo ? 'vidéo' : 'audio'}${call.peerName ? ` avec ${call.peerName}` : ''}`}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-background text-foreground"
    >
      {/* Piste audio distante : montée dès la connexion, même en visio
          (la vidéo <video> ne joue pas le son si on utilise <audio> à part
          — ici on laisse le son sur les balises vidéo, cet élément ne sert
          qu'à l'appel audio pur où aucune balise <video> n'est rendue). */}
      {inCall && !isVideo && <audio ref={remoteAudioRef} autoPlay className="hidden" />}

      {/* ── Sortant : ça sonne chez l'autre ── */}
      {call.status === 'outgoing' && (
        <>
          <div className="px-6 text-center">
            <AvatarFrame>
              <Avatar name={call.peerName} className="h-32 w-32 text-2xl" />
            </AvatarFrame>
            <p className="mb-1 text-lg font-semibold text-foreground">{call.peerName}</p>
            <p className="text-sm text-muted-foreground">Appel {isVideo ? 'vidéo' : 'audio'} en cours…</p>
          </div>
          <div className="absolute inset-x-0 bottom-10 flex justify-center sm:bottom-14">
            <button
              type="button"
              onClick={cancelCall}
              aria-label="Annuler l'appel"
              className="flex h-14 w-14 items-center justify-center rounded-lg bg-destructive text-destructive-foreground transition-colors hover:opacity-90"
            >
              <PhoneOff className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </>
      )}

      {/* ── Entrant : quelqu'un m'appelle ── */}
      {call.status === 'incoming' && (
        <>
          <div className="px-6 text-center">
            <AvatarFrame>
              <Avatar name={call.peerName} className="h-32 w-32 text-2xl" />
            </AvatarFrame>
            <p className="mb-1 text-lg font-semibold text-foreground">{call.peerName}</p>
            <p className="text-sm text-muted-foreground">Appel {isVideo ? 'vidéo' : 'audio'} entrant…</p>
          </div>
          <div className="absolute inset-x-0 bottom-10 flex items-center justify-center gap-8 sm:bottom-14">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={declineCall}
                aria-label="Refuser l'appel"
                className="flex h-14 w-14 items-center justify-center rounded-lg bg-destructive text-destructive-foreground transition-colors hover:opacity-90"
              >
                <PhoneOff className="h-6 w-6" aria-hidden="true" />
              </button>
              <span className="text-sm text-muted-foreground">Refuser</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={acceptCall}
                aria-label="Répondre"
                className="flex h-14 w-14 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <Phone className="h-6 w-6" aria-hidden="true" />
              </button>
              <span className="text-sm text-muted-foreground">Répondre</span>
            </div>
          </div>
        </>
      )}

      {/* ── En communication (audio) ── */}
      {inCall && !isVideo && (
        <>
          <div className="px-6 text-center">
            <AvatarFrame>
              <Avatar name={call.peerName} className="h-32 w-32 text-2xl" />
            </AvatarFrame>
            <p className="mb-1 text-lg font-semibold text-foreground">{call.peerName}</p>
            {reconnecting ? (
              <StatusBadge variant="warning">Connexion instable…</StatusBadge>
            ) : (
              <p className="text-sm tabular-nums text-muted-foreground">
                {connecting ? 'Connexion en cours…' : formatDuration(duration)}
              </p>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-10 flex items-center justify-center gap-4 sm:bottom-14">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Réactiver le micro' : 'Couper le micro'}
              aria-pressed={muted}
              className={`${CONTROL_BTN} ${muted ? CONTROL_OFF : CONTROL_ON}`}
            >
              {muted ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={hangUp}
              aria-label="Raccrocher"
              className="flex h-14 w-14 items-center justify-center rounded-lg bg-destructive text-destructive-foreground transition-colors hover:opacity-90"
            >
              <PhoneOff className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </>
      )}

      {/* ── En communication (vidéo) : plein écran, contrôles solides ── */}
      {videoInCall && (
        <div className="absolute inset-0 flex flex-col">
          <div className="relative min-h-0 flex-1 bg-muted">
            <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-contain" />
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute right-4 top-4 aspect-video w-28 rounded-lg border border-border bg-muted object-cover sm:w-36"
            />

            {(connecting || reconnecting) && (
              <div className="absolute inset-x-0 top-4 flex justify-center">
                {reconnecting ? (
                  <StatusBadge variant="warning">Connexion instable…</StatusBadge>
                ) : (
                  <StatusBadge variant="neutral">Connexion en cours…</StatusBadge>
                )}
              </div>
            )}

            {call.status === 'active' && (
              <div className="absolute left-4 top-4">
                <span className="rounded-md border border-border bg-card px-3 py-1 text-xs font-medium tabular-nums">
                  {formatDuration(duration)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 border-t border-border bg-card p-4">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Réactiver le micro' : 'Couper le micro'}
              aria-pressed={muted}
              className={`${CONTROL_BTN} ${muted ? CONTROL_OFF : CONTROL_ON}`}
            >
              {muted ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={toggleCamera}
              aria-label={cameraOff ? 'Réactiver la caméra' : 'Couper la caméra'}
              aria-pressed={cameraOff}
              className={`${CONTROL_BTN} ${cameraOff ? CONTROL_OFF : CONTROL_ON}`}
            >
              {cameraOff ? <VideoOff className="h-5 w-5" aria-hidden="true" /> : <Video className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={hangUp}
              aria-label="Raccrocher"
              className="flex h-14 w-14 items-center justify-center rounded-lg bg-destructive text-destructive-foreground transition-colors hover:opacity-90"
            >
              <PhoneOff className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* ── Fin d'appel (bref, se referme seul) ── */}
      {(call.status === 'ended' || call.status === 'failed') && (
        <div className="px-6 text-center">
          <PhoneOff className="mx-auto mb-4 h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="mb-1 font-semibold text-foreground">
            {call.status === 'failed' ? 'Appel échoué' : 'Appel terminé'}
          </p>
          {errorMessage && <p className="mx-auto max-w-xs text-sm text-muted-foreground">{errorMessage}</p>}
          {diagLine && (
            <p className="mx-auto mt-3 max-w-sm break-words text-xs text-muted-foreground select-text">
              {diagLine}
            </p>
          )}
          {call.status === 'failed' && (
            <button
              type="button"
              onClick={dismissCall}
              className="mt-6 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
            >
              Fermer
            </button>
          )}
        </div>
      )}
    </div>
  )
}
