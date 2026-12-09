import { cn } from '@/lib/utils'

/**
 * Primitives de tableau — harmonisent les trois tables admin/formateur
 * (en-tête, zébrage subtil, survol, version mobile en cartes).
 */

/** Zone desktop scrollable ; stickyHeader borne la hauteur pour l'en-tête collant. */
export function TableShell({ stickyHeader = false, className, children }) {
  return (
    <div
      className={cn(
        'hidden sm:block overflow-x-auto',
        stickyHeader && 'max-h-[70vh] overflow-y-auto',
        className
      )}
    >
      {children}
    </div>
  )
}

export function Table({ className, children }) {
  return <table className={cn('w-full text-sm', className)}>{children}</table>
}

export function THead({ sticky = false, children }) {
  return (
    <thead className={cn(sticky && 'sticky top-0 z-10 bg-card')}>
      <tr className="bg-muted/60 border-b border-border">{children}</tr>
    </thead>
  )
}

export function TH({ align = 'left', className, children }) {
  return (
    <th
      className={cn(
        'px-6 py-3 text-sm font-medium text-muted-foreground',
        align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left',
        className
      )}
    >
      {children}
    </th>
  )
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-border/60">{children}</tbody>
}

export function TR({ highlight = false, className, children }) {
  return (
    <tr
      className={cn(
        'hover:bg-muted/40 transition-colors',
        highlight && 'bg-primary/5',
        className
      )}
    >
      {children}
    </tr>
  )
}

export function TD({ align, className, children }) {
  return (
    <td
      className={cn(
        'px-6 py-4',
        align === 'center' && 'text-center',
        align === 'right' && 'text-right',
        className
      )}
    >
      {children}
    </td>
  )
}

/** Version mobile : liste de cartes empilées (le tableau est masqué en mobile). */
export function MobileCards({ className, children }) {
  return <div className={cn('sm:hidden divide-y divide-border/60', className)}>{children}</div>
}
