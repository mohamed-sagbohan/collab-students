import { PageHeader } from '../../components/ui/PageHeader'
import { useState, useEffect, useId } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { Save, Plus, Pencil, Trash2, ChevronUp, ChevronDown, Eye, EyeOff, BookOpen } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { Button, buttonVariants } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { Breadcrumb } from '../../components/ui/Breadcrumb'
import { inputClasses } from '../../components/ui/Input'
import { cn } from '../../lib/utils'
import { FORM_QUERY, refreshCourses } from '../../lib/queries'
import { LoadError } from '../../components/ui/LoadError'

export default function CourseForm() {
  const { courseId } = useParams()
  const { user, profile } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const titleId = useId()
  const descId = useId()
  const levelId = useId()
  const durationId = useId()
  const durationHintId = `${durationId}-hint`
  const isNew = courseId === 'nouveau'
  const isAdmin = profile?.role === 'admin'
  const base = isAdmin ? '/admin/editeur' : '/formateur/editeur'

  const [title, setTitle]       = useState('')
  const [desc, setDesc]         = useState('')
  const [level, setLevel]       = useState('')
  const [durationMin, setDurationMin] = useState('')
  const [published, setPublished] = useState(false)
  const [sequential, setSequential] = useState(false)
  const [saved, setSaved]       = useState(false)

  // Chargement du cours existant
  const { data: course, isError: courseError, refetch, isFetching } = useQuery({
    ...FORM_QUERY,
    queryKey: ['editor-course', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title, description, published, sequential, level, duration_min')
        .eq('id', courseId)
        .single()
      if (error) throw error
      return data
    },
    enabled: !isNew,
  })

  useEffect(() => {
    if (course) {
      setTitle(course.title ?? '')
      setDesc(course.description ?? '')
      setLevel(course.level ?? '')
      setDurationMin(course.duration_min == null ? '' : String(course.duration_min))
      setPublished(course.published ?? false)
      setSequential(course.sequential ?? false)
    }
  }, [course])

  // Leçons du cours
  const { data: lessons = [], isLoading: loadingLessons } = useQuery({
    queryKey: ['editor-lessons', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lessons')
        .select('id, title, order_index')
        .eq('course_id', courseId)
        .order('order_index')
      if (error) throw error
      return data ?? []
    },
    enabled: !isNew,
  })

  // Sauvegarde cours
  const trimmedDurationMin = durationMin.trim()
  const parsedDurationMin = trimmedDurationMin === '' ? null : Number(trimmedDurationMin)
  const durationValid =
    parsedDurationMin === null || (Number.isInteger(parsedDurationMin) && parsedDurationMin > 0)

  const LEVEL_OPTIONS = ['Débutant', 'Intermédiaire', 'Avancé']

  const saveCourse = useMutation({
    mutationFn: async () => {
      if (!durationValid) throw new Error('Durée invalide')
      if (isNew) {
        const { data, error } = await supabase
          .from('courses')
          .insert({
            title: title.trim(),
            description: desc,
            level: level || null,
            duration_min: parsedDurationMin,
            published,
            sequential,
            instructor_id: user.id,
          })
          .select('id')
          .single()
        if (error) throw error
        return data.id
      }
      const { error } = await supabase
        .from('courses')
        .update({
          title: title.trim(),
          description: desc,
          level: level || null,
          duration_min: parsedDurationMin,
          published,
          sequential,
        })
        .eq('id', courseId)
      if (error) throw error
      return courseId
    },
    onSuccess: (newId) => {
      refreshCourses(queryClient)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      toast.success(isNew ? 'Cours créé.' : 'Cours enregistré.')
      if (isNew) navigate(`${base}/${newId}`, { replace: true })
    },
    onError: () => toast.error("Impossible d'enregistrer le cours. Réessayez."),
  })

  // Suppression leçon
  const deleteLesson = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('lessons').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      refreshCourses(queryClient)
      toast.success('Leçon supprimée.')
    },
    onError: () => toast.error('Impossible de supprimer la leçon. Réessayez.'),
  })

  // Réordonner : on renumérote la liste entière (1, 2, 3…). Un simple échange
  // resterait sans effet entre deux leçons qui portent le même numéro.
  const reorderLessons = useMutation({
    mutationFn: async (ordered) => {
      for (const [i, lesson] of ordered.entries()) {
        if (lesson.order_index === i + 1) continue
        const { error } = await supabase.from('lessons').update({ order_index: i + 1 }).eq('id', lesson.id)
        if (error) throw error
      }
    },
    onSettled: () => refreshCourses(queryClient),
    onError: () => toast.error("Impossible de réordonner les leçons. Réessayez."),
  })

  function moveLesson(index, direction) {
    const target = index + direction
    if (target < 0 || target >= lessons.length) return
    const ordered = [...lessons]
    ;[ordered[index], ordered[target]] = [ordered[target], ordered[index]]
    reorderLessons.mutate(ordered)
  }

  const switchClass = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg'
  const switchTrackClass = (on) =>
    cn(
      'relative h-[22px] w-10 rounded-full border transition-colors',
      on ? 'border-foreground bg-foreground' : 'border-border bg-muted'
    )

  // Sans les données du cours, un formulaire vide écraserait l'existant.
  if (!isNew && !course) {
    return (
      <div className="max-w-2xl">
        {courseError
          ? <LoadError what="ce cours" onRetry={refetch} retrying={isFetching} />
          : <Skeleton className="h-96" />}
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <Breadcrumb
        items={[
          { label: isAdmin ? 'Tous les cours' : 'Mes cours', to: base },
          { label: isNew ? 'Nouveau cours' : title || 'Cours' },
        ]}
      />

      <PageHeader title={isNew ? 'Nouveau cours' : 'Modifier le cours'} scene="folder" />

      {/* Formulaire cours */}
      <div className="panel mb-10 space-y-5 p-4 sm:p-6">
        <div>
          <label htmlFor={titleId} className="mb-1.5 block text-sm font-medium text-foreground">
            Titre du cours *
          </label>
          <input
            id={titleId}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ex : Introduction à l’informatique"
            className={inputClasses}
          />
        </div>

        <div>
          <label htmlFor={descId} className="mb-1.5 block text-sm font-medium text-foreground">
            Description
          </label>
          <textarea
            id={descId}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Brève description du contenu et des objectifs du cours…"
            rows={3}
            className={cn(inputClasses, 'h-auto min-h-24 resize-none py-2.5')}
          />
        </div>

        {/* Niveau + durée (migration 044 ; champs optionnels) */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={levelId} className="mb-1.5 block text-sm font-medium text-foreground">
              Niveau
            </label>
            <select
              id={levelId}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className={cn(inputClasses, 'cursor-pointer')}
            >
              <option value="">Non précisé</option>
              {LEVEL_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={durationId} className="mb-1.5 block text-sm font-medium text-foreground">
              Durée estimée (minutes)
            </label>
            <input
              id={durationId}
              type="number"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              placeholder="ex : 45"
              min={1}
              step={1}
              inputMode="numeric"
              aria-invalid={!durationValid}
              aria-describedby={durationHintId}
              className={inputClasses}
            />
            <p id={durationHintId} className={cn('mt-1.5 text-sm', durationValid ? 'text-muted-foreground' : 'text-destructive')}>
              {durationValid ? 'Optionnel. Entier strictement positif.' : 'Saisissez un nombre entier supérieur à 0.'}
            </p>
          </div>
        </div>

        {/* Publication */}
        <div className="flex items-start gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={published}
            aria-label={published ? 'Dépublier le cours' : 'Publier le cours'}
            onClick={() => setPublished((p) => !p)}
            className={switchClass}
          >
            <span aria-hidden="true" className={switchTrackClass(published)}>
              <span
                className={cn(
                  'absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform motion-reduce:transition-none',
                  published ? 'translate-x-5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>
          <span className="text-sm text-foreground">
            {published ? (
              <span className="flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Publié — visible par les apprenants
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Brouillon — non visible
              </span>
            )}
          </span>
        </div>

        {/* Parcours séquentiel */}
        <div className="flex items-start gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={sequential}
            aria-label={sequential ? 'Désactiver le parcours séquentiel' : 'Activer le parcours séquentiel'}
            onClick={() => setSequential((s) => !s)}
            className={switchClass}
          >
            <span aria-hidden="true" className={switchTrackClass(sequential)}>
              <span
                className={cn(
                  'absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform motion-reduce:transition-none',
                  sequential ? 'translate-x-5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>
          <span className="text-sm text-foreground">
            {sequential
              ? 'Parcours séquentiel — les leçons se débloquent dans l’ordre'
              : <span className="text-muted-foreground">Parcours libre — les leçons sont accessibles dans n’importe quel ordre</span>
            }
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => saveCourse.mutate()}
            disabled={!title.trim() || !durationValid}
            loading={saveCourse.isPending}
          >
            {!saveCourse.isPending && <Save className="h-4 w-4" aria-hidden="true" />}
            {saveCourse.isPending ? 'Enregistrement…' : saved ? 'Enregistré' : 'Enregistrer le cours'}
          </Button>
          {saved && <span className="text-sm text-muted-foreground" role="status">Modifications enregistrées.</span>}
        </div>
      </div>

      {/* Section leçons (uniquement si le cours existe déjà) */}
      {!isNew && (
        <section aria-labelledby="lecons">
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4">
            <h2 id="lecons" className="type-h3">
              Leçons {lessons.length > 0 && <span className="text-muted-foreground">({lessons.length})</span>}
            </h2>
            <Link
              to={`${base}/${courseId}/lecons/nouveau`}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ajouter une leçon
            </Link>
          </div>

          {loadingLessons ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : lessons.length === 0 ? (
            <div className="mt-4 py-8 text-center">
              <BookOpen className="mx-auto mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">Aucune leçon. Commencez par en ajouter une.</p>
            </div>
          ) : (
            <ul className="panel-list">
              {lessons.map((lesson, i) => (
                <li key={lesson.id} className="flex items-center gap-3 py-3">
                  <div className="-my-1 flex shrink-0 flex-col">
                    <button
                      type="button"
                      onClick={() => moveLesson(i, -1)}
                      disabled={i === 0 || reorderLessons.isPending}
                      title="Monter"
                      aria-label={`Monter la leçon ${lesson.title}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                    >
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLesson(i, 1)}
                      disabled={i === lessons.length - 1 || reorderLessons.isPending}
                      title="Descendre"
                      aria-label={`Descendre la leçon ${lesson.title}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="w-6 shrink-0 text-sm tabular-nums text-muted-foreground">{i + 1}.</span>
                  <span className="min-w-0 flex-1 truncate text-base text-foreground">{lesson.title}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      to={`${base}/${courseId}/lecons/${lesson.id}`}
                      aria-label={`Modifier la leçon ${lesson.title}`}
                      title="Modifier"
                      className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Supprimer cette leçon ?',
                          description: `"${lesson.title}" sera définitivement supprimée. Cette action est irréversible.`,
                          confirmLabel: 'Supprimer',
                          danger: true,
                        })
                        if (ok) deleteLesson.mutate(lesson.id)
                      }}
                      aria-label={`Supprimer la leçon ${lesson.title}`}
                      title="Supprimer"
                      className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
