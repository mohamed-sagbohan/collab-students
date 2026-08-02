import { createContext, useContext } from 'react'

/**
 * Contexte des appels, isolé du provider.
 *
 * CallProvider rend CallOverlay, et CallOverlay a besoin du contexte : les
 * garder dans le même fichier créait un cycle d'imports
 * (CallProvider → CallOverlay → CallProvider). Le contexte vit donc ici, et
 * les deux fichiers en dépendent sans se référencer l'un l'autre.
 */
export const CallContext = createContext(null)

export function useCallContext() {
  return useContext(CallContext)
}
