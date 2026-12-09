import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

/**
 * Champ de saisie standard — 44 px de haut, rayon 8 px, fond surface.
 * L'anneau de focus est géré globalement ; aria-invalid passe en rouge.
 */
export const inputClasses =
  'w-full h-11 px-3.5 border border-input rounded-lg text-sm bg-card text-foreground placeholder:text-muted-foreground transition-colors focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/20 disabled:opacity-50'

export const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return <input ref={ref} type={type} className={cn(inputClasses, className)} {...props} />
})
