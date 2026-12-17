import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { BookOpen, Eye, EyeOff, Trash2, PenLine } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { courseScene } from '../../lib/courseScene'
import StaticObject from '../../components/three/StaticObject'
import { Skeleton } from '../../components/Skeleton'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { PageHeader } from '../../components/ui/PageHeader'
import { LoadError } from '../../components/ui/LoadError'
import { refreshCourses } from '../../lib/queries'
import { TableShell, Table, THead, TH, TBody, TR, TD, MobileCards } from '../../components/ui/Table'

export default function AdminCourses() {
  const queryClient = useQueryClient()
  const confirm = useConfirm()
  const toast = useToast()

  const { data: courses, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select(`
          id, title, description, published, created_at,
          profiles:instructor_id (name),
          lessons (id)
        `)
        .order('created_at', { ascending: true })
      if (error) throw error
      return data
    },
  })

  const togglePublished = useMutation({
    mutationFn: async ({ id, published }) => {
      const { error } = await supabase
        .from('courses')
        .update({ published: !published })
        .eq('id', id)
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

  const handleDelete = async (id, title) => {
    const ok = await confirm({
      title: 'Supprimer ce cours ?',
      description: `"${title}" et toutes ses leçons seront définitivement supprimés. Cette action est irréversible.`,
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (ok) deleteCourse.mutate(id)
  }

  const published = courses?.filter((c) => c.published).length ?? 0

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Cours"
        scene="folder"
        description={courses ? `${courses.length} cours · ${published} publié${published > 1 ? 's' : ''}` : '—'}
      />

      {deleteCourse.isError && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          Erreur : {deleteCourse.error?.message}
        </p>
      )}

      {isError && !courses && <LoadError what="les cours" onRetry={refetch} retrying={isFetching} />}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      )}

      {!isLoading && courses?.length === 0 && (
        <EmptyState
          icon={BookOpen}
          title="Aucun cours"
          description="Créez le premier cours depuis l’éditeur."
        />
      )}

      {!isLoading && courses?.length > 0 && (
        <div className="panel overflow-hidden">
          {/* Table desktop */}
          <TableShell stickyHeader>
            <Table>
              <THead sticky>
                <TH>Cours</TH>
                <TH>Formateur</TH>
                <TH align="center">Leçons</TH>
                <TH>Statut</TH>
                <TH align="right"><span className="sr-only">Actions</span></TH>
              </THead>
              <TBody>
                {courses.map((course) => (
                  <TR key={course.id}>
                    <TD className="max-w-md">
                      <div className="flex items-center gap-4">
                      <StaticObject name={courseScene(course.title)} className="-my-2 w-16" />
                      <div className="min-w-0">
                      <Link
                        to={`/admin/editeur/${course.id}`}
                        className="-my-1.5 inline-flex min-h-11 items-center text-base font-medium text-foreground transition-colors hover:text-primary"
                      >
                        {course.title}
                      </Link>
                      {course.description && (
                        <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{course.description}</p>
                      )}
                      </div>
                      </div>
                    </TD>
                    <TD className="text-sm text-muted-foreground">
                      {course.profiles?.name ?? '—'}
                    </TD>
                    <TD align="center" className="text-sm tabular-nums text-muted-foreground">
                      {course.lessons?.length ?? 0}
                    </TD>
                    <TD>
                      <button
                        type="button"
                        onClick={() => togglePublished.mutate({ id: course.id, published: course.published })}
                        aria-label={
                          course.published
                            ? `Dépublier le cours ${course.title}`
                            : `Publier le cours ${course.title}`
                        }
                        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {course.published
                          ? <><Eye className="h-4 w-4" aria-hidden="true" /> Publié</>
                          : <><EyeOff className="h-4 w-4" aria-hidden="true" /> Brouillon</>
                        }
                      </button>
                    </TD>
                    <TD align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/editeur/${course.id}`}
                          aria-label={`Modifier le cours ${course.title}`}
                          title="Modifier"
                          className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <PenLine className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(course.id, course.title)}
                          aria-label={`Supprimer le cours ${course.title}`}
                          title="Supprimer"
                          className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableShell>

          {/* Cartes mobile */}
          <MobileCards>
            {courses.map((course) => {
              const lessonCount = course.lessons?.length ?? 0
              return (
                <div key={course.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/admin/editeur/${course.id}`}
                        className="inline-flex min-h-11 items-center text-base font-medium leading-snug text-foreground transition-colors hover:text-primary"
                      >
                        {course.title}
                      </Link>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {course.profiles?.name ? `${course.profiles.name} · ` : ''}
                        {lessonCount} leçon{lessonCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Link
                        to={`/admin/editeur/${course.id}`}
                        aria-label={`Modifier le cours ${course.title}`}
                        className="-m-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <PenLine className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(course.id, course.title)}
                        aria-label={`Supprimer le cours ${course.title}`}
                        className="-m-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePublished.mutate({ id: course.id, published: course.published })}
                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {course.published
                      ? <><Eye className="h-4 w-4" aria-hidden="true" /> Publié</>
                      : <><EyeOff className="h-4 w-4" aria-hidden="true" /> Brouillon</>
                    }
                  </button>
                </div>
              )
            })}
          </MobileCards>
        </div>
      )}
    </div>
  )
}
