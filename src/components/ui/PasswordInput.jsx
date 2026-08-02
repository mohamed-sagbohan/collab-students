import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from './Input'

/**
 * Champ mot de passe avec bascule afficher/masquer.
 *
 * Le bouton fait 44×44 px (recommandation tactile) et non la taille de son
 * icône : au doigt, une cible de 16 px est pratiquement inatteignable — c'est
 * précisément là que la saisie mobile échouait.
 *
 * Deux modes :
 *  - non contrôlé (défaut) : chaque champ gère sa propre bascule ;
 *  - contrôlé (`show` + `onToggleShow`) : un seul œil pilote plusieurs champs,
 *    utilisé par « nouveau mot de passe » + « confirmation », où basculer les
 *    deux séparément n'aurait aucun sens.
 */
export function PasswordInput({ show, onToggleShow, className, ...props }) {
  const [selfShow, setSelfShow] = useState(false)
  const controlled = show !== undefined
  const visible = controlled ? show : selfShow
  const toggle = controlled ? onToggleShow : () => setSelfShow((v) => !v)

  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        className={cn('pr-11', className)}
        {...props}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        aria-pressed={visible}
        className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 transition-colors"
      >
        {visible
          ? <EyeOff className="w-4 h-4" aria-hidden="true" />
          : <Eye className="w-4 h-4" aria-hidden="true" />}
      </button>
    </div>
  )
}
