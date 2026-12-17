import { useToast } from '../ui/Toast'
import { useCallContext } from './callContext'

export const NOBODY_ONLINE = 'Personne de l’équipe n’est en ligne pour le moment. Écrivez votre question : nous vous répondrons dans la discussion.'

/** Appel de l'apprenant vers l'équipe. Personne en ligne : on le dit tout de
    suite, plutôt que de laisser sonner dans le vide. `onNobody` remplace le
    toast là où celui-ci recouvrirait le champ de saisie. */
export function useCallSupport({ conversationId, staffOnline, onNobody }) {
  const { startCall } = useCallContext()
  const toast = useToast()

  return (callType) => {
    if (!staffOnline) {
      if (onNobody) onNobody()
      else toast.info(NOBODY_ONLINE, { duration: 7000 })
    } else if (!conversationId) {
      toast.info('La discussion s’ouvre. Réessayez dans un instant.')
    } else {
      startCall({ conversationId, callType, peerName: 'Support LearnIT' })
    }
  }
}
