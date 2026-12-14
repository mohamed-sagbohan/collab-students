import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Keyboard, Lock, Check, Play, RotateCcw, Trophy, X, Award } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { WORKSHOP_LEVELS, isMissingDifficulty } from '../../lib/workshop'
import { TARGET_ACCURACY } from '../../lib/keyboardLayout'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { ProgressBar } from '../ui/ProgressBar'
import { useKeyboardType, KeyboardPicker, KeyboardCheatSheet } from '../KeyboardSetup'
import ExerciseRunner from './ExerciseRunner'

/* ══════════════════════════════════════════════════════════════
   Atelier de frappe du cours : 3 niveaux de difficulté croissante.
   Un niveau se débloque quand le précédent a été terminé au moins
   une fois. Les résultats s'enregistrent comme ceux des leçons.
══════════════════════════════════════════════════════════════ */

function DifficultyBars({ level }) {
  return (
    <span className="inline-flex items-end gap-0.5" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn('w-1.5 rounded-sm', i <= level ? 'bg-primary' : 'bg-border')}
          style={{ height: `${6 + i * 4}px` }}
        />
      ))}
    </span>
  )
}

export default function TypingWorkshop({ courseId }) {
  const { user } = useAuth()
  const [kbType, selectKb, resetKb] = useKeyboardType()
  const [openId, setOpenId] = useState(null)
  const sectionRef = useRef(null)
  const panelRef = useRef(null)

  const { data: levels = [] } = useQuery({
    queryKey: ['course-workshop', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercises')
        .select('id, title, difficulty, duration_seconds, lessons!inner(course_id)')
        .eq('lessons.course_id', courseId)
        .not('difficulty', 'is', null)
        .order('difficulty')
      // Base sans la migration 046 : pas d'atelier, la page reste intacte.
      if (isMissingDifficulty(error)) return []
      if (error) throw error
      return data ?? []
    },
    enabled: !!courseId,
  })

  const ids = levels.map((l) => l.id)
  // Clé préfixée par 'my-exercise-results' : ExerciseRunner l'invalide
  // après chaque frappe enregistrée, les cartes se mettent donc à jour.
  const { data: results = [] } = useQuery({
    queryKey: ['my-exercise-results', 'workshop', courseId, user?.id, ids.join(',')],
    queryFn: async () => {
      const { data } = await supabase
        .from('exercise_results')
        .select('exercise_id, wpm, accuracy')
        .eq('user_id', user.id)
        .eq('result_type', 'dactylographie')
        .in('exercise_id', ids)
      return data ?? []
    },
    enabled: !!user && ids.length > 0,
  })

  // Badge « Atelier terminé » déjà obtenu pour ce cours (migration 047)
  const { data: hasBadge = false } = useQuery({
    queryKey: ['user-badges', 'workshop', courseId, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('user_badges')
        .select('id, badges!inner(slug)')
        .eq('user_id', user.id)
        .eq('course_id', courseId)
        .eq('badges.slug', 'workshop_complete')
        .limit(1)
      return (data?.length ?? 0) > 0
    },
    enabled: !!user && levels.length > 0,
  })

  // Lien direct (/cours/:id#atelier) depuis la page Résultats
  useEffect(() => {
    if (levels.length && window.location.hash === '#atelier') {
      sectionRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [levels.length])

  if (!levels.length) return null

  const stats = Object.fromEntries(
    levels.map((lv) => {
      const mine = results.filter((r) => r.exercise_id === lv.id)
      return [
        lv.id,
        {
          done: mine.length > 0,
          sessions: mine.length,
          bestWpm: Math.max(0, ...mine.map((r) => r.wpm ?? 0)),
          bestAcc: Math.max(0, ...mine.map((r) => r.accuracy ?? 0)),
        },
      ]
    })
  )
  const doneCount = levels.filter((lv) => stats[lv.id].done).length
  const passedCount = levels.filter((lv) => stats[lv.id].bestAcc >= TARGET_ACCURACY).length
  const unlocked = (index) => index === 0 || stats[levels[index - 1].id].done

  const open = (id) => {
    setOpenId(id)
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      panelRef.current?.querySelector('[data-panel-title]')?.focus({ preventScroll: true })
    })
  }

  const openIndex = levels.findIndex((l) => l.id === openId)
  const current = levels[openIndex]
  const next = openIndex >= 0 ? levels[openIndex + 1] : null

  return (
    <section ref={sectionRef} id="atelier" aria-labelledby="atelier-titre" className="mt-10 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        <h2 id="atelier-titre" className="type-h2">Atelier de frappe</h2>
        <p className="text-sm text-muted-foreground">
          {doneCount} niveau{doneCount > 1 ? 'x' : ''} sur {levels.length} terminé{doneCount > 1 ? 's' : ''}
        </p>
      </div>

      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
        Entraînez-vous au clavier avec le vocabulaire de ce cours, du plus simple au plus exigeant.
        Chaque niveau terminé débloque le suivant. L’atelier est facultatif : il ne compte pas dans la
        validation des leçons.
      </p>
      <ProgressBar className="mt-4" value={doneCount} max={levels.length} label="Progression dans l’atelier de frappe" size="sm" />

      {/* Objectif du badge */}
      <div
        className={cn(
          'mt-4 flex items-start gap-3 rounded-lg border p-4',
          hasBadge ? 'border-success/40 bg-success/5' : 'border-border bg-card'
        )}
        role="status"
      >
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-md border',
            hasBadge ? 'border-success/40 text-success' : 'border-border bg-muted text-muted-foreground'
          )}
          aria-hidden="true"
        >
          <Award className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          {hasBadge ? (
            <>
              <p className="text-sm font-medium text-foreground">Badge « Atelier terminé » obtenu</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Bravo, vous avez réussi les {levels.length} niveaux de cet atelier. Retrouvez-le dans « Mes badges ».
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-foreground">
                Badge « Atelier terminé » · {passedCount} niveau{passedCount > 1 ? 'x' : ''} réussi{passedCount > 1 ? 's' : ''} sur {levels.length}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Réussissez chaque niveau avec au moins {TARGET_ACCURACY} % de précision pour l’obtenir.
              </p>
            </>
          )}
        </div>
      </div>

      <ol className="mt-5 grid gap-3 md:grid-cols-3">
        {levels.map((lv, i) => {
          const meta = WORKSHOP_LEVELS[lv.difficulty] ?? { label: `Niveau ${lv.difficulty}`, desc: '' }
          const st = stats[lv.id]
          const isOpen = lv.id === openId
          const canPlay = unlocked(i)
          return (
            <li
              key={lv.id}
              className={cn(
                'flex flex-col rounded-lg border bg-card p-5 transition-colors',
                isOpen ? 'border-primary' : st.done ? 'border-success/40' : 'border-border',
                !canPlay && 'opacity-70'
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="eyebrow">Niveau {lv.difficulty}</p>
                <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <DifficultyBars level={lv.difficulty} />
                  <span className="sr-only">Difficulté {lv.difficulty} sur 3</span>
                </span>
              </div>
              <h3 className="type-h3 mt-1">{meta.label}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{meta.desc}</p>

              <div className="mt-4 min-h-11 text-sm">
                {st.done ? (
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 font-medium text-success">
                      <Check className="h-4 w-4" aria-hidden="true" /> Terminé
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
                      {st.bestWpm} mots/min · {st.bestAcc} %
                    </span>
                    {st.bestAcc < TARGET_ACCURACY && (
                      <span className="text-muted-foreground">Visez {TARGET_ACCURACY} % de précision.</span>
                    )}
                  </p>
                ) : canPlay ? (
                  <p className="text-muted-foreground">Pas encore commencé.</p>
                ) : (
                  <p className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Terminez le niveau {levels[i - 1].difficulty} pour débloquer.
                  </p>
                )}
              </div>

              <div className="mt-auto pt-3">
                <Button
                  variant={isOpen ? 'secondary' : st.done ? 'secondary' : 'primary'}
                  disabled={!canPlay}
                  onClick={() => (isOpen ? setOpenId(null) : open(lv.id))}
                  aria-expanded={isOpen}
                  aria-controls="atelier-panneau"
                  className="w-full"
                >
                  {isOpen ? (
                    <><X className="h-4 w-4" aria-hidden="true" /> Fermer</>
                  ) : !canPlay ? (
                    <><Lock className="h-4 w-4" aria-hidden="true" /> Verrouillé</>
                  ) : st.done ? (
                    <><RotateCcw className="h-4 w-4" aria-hidden="true" /> Rejouer</>
                  ) : (
                    <><Play className="h-4 w-4" aria-hidden="true" /> Commencer</>
                  )}
                </Button>
              </div>
            </li>
          )
        })}
      </ol>

      {current && (
        <div
          ref={panelRef}
          id="atelier-panneau"
          className="mt-5 scroll-mt-24 rounded-lg border border-primary/50 bg-card p-5 sm:p-6"
        >
          <div className="mb-5 flex items-start gap-4 border-b border-border pb-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary bg-primary text-primary-foreground" aria-hidden="true">
              <Keyboard className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Atelier de frappe · Niveau {current.difficulty}</p>
              <h3 data-panel-title tabIndex={-1} className="type-h3 mt-1 outline-none">
                {WORKSHOP_LEVELS[current.difficulty]?.label ?? current.title}
              </h3>
            </div>
          </div>

          {!kbType ? (
            <KeyboardPicker onSelect={selectKb} />
          ) : (
            <>
              <ExerciseRunner
                key={current.id}
                exerciseId={current.id}
                hideTitle
                kbType={kbType}
                typingIntro={WORKSHOP_LEVELS[current.difficulty]?.desc}
                onContinue={next ? () => open(next.id) : undefined}
                continueLabel={next ? `niveau ${next.difficulty}` : undefined}
              />
              <div className="mt-6">
                <KeyboardCheatSheet type={kbType} onReset={resetKb} defaultOpen={false} />
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
