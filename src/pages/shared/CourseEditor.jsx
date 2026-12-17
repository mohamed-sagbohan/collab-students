import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Plus, Eye, EyeOff, Trash2, Pencil, PlusCircle } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { cn } from '../../lib/utils'
import { Skeleton } from '../../components/Skeleton'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { buttonVariants } from '../../components/ui/Button'
import { PublishBadge } from '../../components/ui/StatusBadge'
import { useToast } from '../../components/ui/Toast'
import { CourseCard } from '../../components/ui/CourseCard'
import { PageHeader } from '../../components/ui/PageHeader'
import { LoadError } from '../../components/ui/LoadError'
import { refreshCourses } from '../../lib/queries'

export default function CourseEditor() {
  const { user, profile } = useAuth()
  const queryClient = useQueryClient()
  const confirm = useConfirm()
  const toast = useToast()
  const isAdmin = profile?.role === 'admin'
  const base = isAdmin ? '/admin/editeur' : '/formateur/editeur'

  const { data: courses, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['editor-courses', user?.id],
    queryFn: async () => {
      let q = supabase
        .from('courses')
        .select('id, title, description, published, created_at, lessons(id)')
        .order('created_at', { ascending: false })

      if (!isAdmin) {
        q = q.eq('instructor_id', user.id)
      }

      const { data, error } = await q
      if (error) throw error
      return data ?? []
    },
    enabled: !!user,
  })

  const togglePublished = useMutation({
    mutationFn: async ({ id, published }) => {
      const { error } = await supabase.from('courses').update({ published: !published }).eq('id', id)
      if (error) throw error
    },
    onSuccess: (_data, variables) => {
      refreshCourses(queryClient)
      toast.success(variables.published ? 'Cours dépublié.' : 'Cours publié !')
    },
    onError: () => toast.error('Impossible de modifier la publication. Réessayez.'),
  })

  const deleteCourse = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('courses').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      refreshCourses(queryClient)
      toast.success('Cours supprimé.')
    },
    onError: () => toast.error('Impossible de supprimer le cours. Réessayez.'),
  })

  return (
    <div>
      <PageHeader
        eyebrow="Éditeur"
        title={isAdmin ? 'Tous les cours' : 'Mes cours'}
        scene="pencil"
        description="Rédigez les leçons, préparez les exercices, publiez quand tout est prêt."
        actions={
          <Link to={`${base}/nouveau`} className={cn(buttonVariants(), 'w-full sm:w-auto')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouveau cours
          </Link>
        }
      />

      {deleteCourse.isError && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          Erreur : {deleteCourse.error?.message}
        </p>
      )}

      {isError && !courses && <LoadError what="les cours" onRetry={refetch} retrying={isFetching} />}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      )}

      {!isLoading && courses?.length === 0 && (
        <EmptyState
          icon={PlusCircle}
          title="Aucun cours pour l’instant"
          description="Créez votre premier cours et ajoutez-y des leçons."
          action={
            <Link to={`${base}/nouveau`} className={buttonVariants()}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Créer un cours
            </Link>
          }
        />
      )}

      {!isLoading && courses?.length > 0 && (
        <ul className="grid gap-5 xl:grid-cols-2">
          {courses.map((course) => {
            const lessonCount = course.lessons?.length ?? 0
            return (
              <li key={course.id}>
                <CourseCard
                  titleTo={`${base}/${course.id}`}
                  title={course.title}
                  description={course.description}
                  meta={
                    <>
                      <PublishBadge published={course.published} />
                      <span>{lessonCount} leçon{lessonCount !== 1 ? 's' : ''}</span>
                    </>
                  }
                  footer={
                      <div className="mt-4 flex items-center justify-end gap-1 border-t border-border pt-4">
                        <button
                          type="button"
                          onClick={() => togglePublished.mutate({ id: course.id, published: course.published })}
                          title={course.published ? 'Dépublier' : 'Publier'}
                          aria-label={course.published ? `Dépublier le cours ${course.title}` : `Publier le cours ${course.title}`}
                          className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          {course.published
                            ? <EyeOff className="h-4 w-4" aria-hidden="true" />
                            : <Eye className="h-4 w-4" aria-hidden="true" />
                          }
                        </button>
                        <Link
                          to={`${base}/${course.id}`}
                          aria-label={`Modifier le cours ${course.title}`}
                          title="Modifier"
                          className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Supprimer ce cours ?',
                              description: `"${course.title}" et toutes ses leçons seront définitivement supprimés. Cette action est irréversible.`,
                              confirmLabel: 'Supprimer',
                              danger: true,
                            })
                            if (ok) deleteCourse.mutate(course.id)
                          }}
                          aria-label={`Supprimer le cours ${course.title}`}
                          title="Supprimer"
                          className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                  }
                />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
