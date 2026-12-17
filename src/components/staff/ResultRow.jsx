import { Clock, Keyboard, CheckCircle, Target, Zap } from 'lucide-react'
import { timeAgo } from '../../lib/results'
import { Avatar } from '../ui/Avatar'
import { StatusBadge } from '../ui/StatusBadge'

function ScoreBadge({ result }) {
  if (result.result_type === 'dactylographie') {
    const wpm = result.wpm ?? 0
    const variant = wpm >= 50 ? 'success' : wpm >= 30 ? 'primary' : wpm >= 15 ? 'warning' : 'destructive'
    return (
      <div className="flex shrink-0 items-center gap-2">
        <StatusBadge variant={variant} icon={Zap}>{wpm} mots/min</StatusBadge>
        <span className="hidden text-sm tabular-nums text-muted-foreground sm:inline">{result.accuracy ?? 0} %</span>
      </div>
    )
  }
  const score = result.score_pct ?? 0
  const variant = score >= 80 ? 'success' : score >= 50 ? 'warning' : 'destructive'
  return <StatusBadge variant={variant} icon={Target} className="shrink-0">{score} %</StatusBadge>
}

/** Un résultat d'exercice : qui, quoi, score, quand. À placer dans un `panel-list`. */
export function ResultRow({ result, isNew = false, compact = false }) {
  const courseName = result.exercises?.lessons?.courses?.title
  const exerciseName = result.exercises?.title
  const typing = result.result_type === 'dactylographie'
  const TypeIcon = typing ? Keyboard : CheckCircle
  return (
    <li className={`flex items-center gap-3 py-4 transition-colors ${isNew ? 'bg-muted' : ''}`}>
      <Avatar name={result.profiles?.name} />
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">{result.profiles?.name ?? 'Apprenant'}</span>
          {isNew && <span className="shrink-0 text-xs font-medium text-foreground">Nouveau</span>}
        </div>
        <p className="truncate text-sm text-muted-foreground">
          <TypeIcon className="mr-1 inline h-4 w-4" aria-hidden="true" />
          {typing ? 'Dactylo' : 'Quiz'}
          {exerciseName && <> · <span className="text-foreground">{exerciseName}</span></>}
          {courseName && !compact && <span className="hidden sm:inline"> · {courseName}</span>}
        </p>
        {compact && <p className="mt-0.5 text-xs text-muted-foreground">{timeAgo(result.created_at)}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <ScoreBadge result={result} />
        {!compact && (
          <span className="hidden items-center gap-1 text-sm text-muted-foreground sm:inline-flex">
            <Clock className="h-4 w-4" aria-hidden="true" /> {timeAgo(result.created_at)}
          </span>
        )}
      </div>
    </li>
  )
}
