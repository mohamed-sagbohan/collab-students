import { cn } from '../../lib/utils'
import { layoutData, locateChar, describeNextKey } from '../../lib/keyboardLayout'

/* ══════════════════════════════════════════════════════════════
   Clavier visuel — montre la touche suivante et le doigt à utiliser.
   Décoratif pour les lecteurs d'écran (aria-hidden) : l'information
   utile est reprise en texte sous le clavier.
══════════════════════════════════════════════════════════════ */

function Key({ label, sub, active, soft, bump, className }) {
  return (
    <span
      className={cn(
        'relative flex h-10 min-w-10 flex-col items-center justify-center rounded-md border text-sm leading-none transition-colors duration-100 motion-reduce:transition-none',
        active
          ? 'border-primary bg-primary font-semibold text-primary-foreground'
          : soft
            ? 'border-primary/60 bg-primary/10 text-foreground'
            : 'border-border bg-card text-muted-foreground',
        className
      )}
    >
      {sub && <span className="mb-0.5 text-[0.7rem] opacity-70">{sub}</span>}
      <span>{label}</span>
      {bump && (
        <span
          className={cn(
            'absolute bottom-1.5 h-0.5 w-2.5 rounded-full',
            active ? 'bg-primary-foreground' : 'bg-muted-foreground/60'
          )}
        />
      )}
    </span>
  )
}

export default function VirtualKeyboard({ nextChar, layout = 'azerty' }) {
  const data = layoutData(layout)
  const pos = locateChar(nextChar, layout)
  const shiftLeft = pos?.shift && !pos.finger.startsWith('l')
  const shiftRight = pos?.shift && pos.finger.startsWith('l')
  const info = describeNextKey(nextChar, layout)

  return (
    <div>
      <div aria-hidden="true" className="mx-auto w-fit select-none space-y-1.5">
        {data.rows.map((row, r) => (
          <div key={r} className="flex gap-1.5" style={{ paddingLeft: `${row.indent * 0.75}rem` }}>
            {r === 3 && <Key label="Maj" soft={shiftLeft} className="min-w-14" />}
            {row.keys.map(([base, shifted], c) => {
              const isLetter = /\p{L}/u.test(base) && shifted === base.toUpperCase()
              return (
                <Key
                  key={c}
                  label={isLetter ? base.toUpperCase() : base}
                  sub={!isLetter && shifted ? shifted : null}
                  active={pos && !pos.space && pos.row === r && pos.col === c}
                  bump={row.bumps?.includes(base)}
                />
              )
            })}
            {r === 3 && <Key label="Maj" soft={shiftRight} className="min-w-14" />}
          </div>
        ))}
        <div className="flex justify-center gap-1.5 pt-0.5">
          {pos?.altGr && <Key label="AltGr" soft className="min-w-14" />}
          <Key label="Espace" active={pos?.space} className="w-64" />
        </div>
      </div>

      <p className="mt-3 min-h-6 text-center text-sm text-muted-foreground">
        {info ? (
          <>
            Touche suivante{' '}
            <kbd className="mx-1 inline-flex min-w-7 items-center justify-center rounded-md border border-border bg-muted px-1.5 font-mono text-sm font-medium text-foreground">
              {info.keyName}
            </kbd>
            {info.hint}
          </>
        ) : nextChar ? (
          'Caractère spécial : consultez le guide de frappe sous l’exercice.'
        ) : null}
      </p>
    </div>
  )
}
