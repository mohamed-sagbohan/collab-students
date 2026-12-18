import { Link, useSearchParams } from 'react-router'
import { ArrowRight, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { InfoPage, ArticleSection } from '../../components/public/InfoPage'
import { buttonVariants } from '../../components/ui/Button'
import { Confetti } from '../../components/ui/Confetti'
import { Skeleton } from '../../components/Skeleton'
import { useAuth } from '../../contexts/AuthContext'
import { formatFcfa, useDonationStatus } from '../../hooks/useDonations'

/** Retour de la page de paiement SasPay : le statut est relu chez SasPay
    par le serveur, jamais déduit de l'adresse de la page. */
export default function DonateThanks() {
  const [params] = useSearchParams()
  const id = params.get('don')
  const { user } = useAuth()
  const { data, isLoading, isError } = useDonationStatus(id)

  const home = user ? '/dashboard' : '/'
  const status = !id || isError ? 'UNKNOWN' : data?.status

  return (
    <InfoPage scene="trophy" title="Votre don">
      <Confetti active={status === 'SUCCESS'} />
      <ArticleSection title={TITLES[status] ?? 'Vérification du paiement…'}>
        <div role="status" aria-live="polite" data-tour="message" className="space-y-4">
          {id && isLoading && <Skeleton className="h-20" />}

          {status === 'SUCCESS' && (
            <p className="flex gap-3">
              <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <span>
                Merci {data.firstName} ! Votre don de {formatFcfa(data.amount)} est bien reçu. Il aide
                LearnIT à rester gratuit pour tous.
              </span>
            </p>
          )}

          {status === 'PENDING' && (
            <>
              <p className="flex gap-3">
                <Clock className="mt-1 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
                <span>
                  Le paiement n’est pas encore confirmé. Si vous venez de valider sur votre téléphone,
                  patientez quelques secondes : cette page se met à jour toute seule.
                </span>
              </p>
              {data.checkoutUrl && (
                <a href={data.checkoutUrl} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                  Revenir à la page de paiement
                </a>
              )}
            </>
          )}

          {['FAILED', 'CANCELLED', 'EXPIRED', 'UNKNOWN'].includes(status) && (
            <p className="flex gap-3">
              <XCircle className="mt-1 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
              <span>
                {status === 'EXPIRED'
                  ? 'La page de paiement a expiré. Aucun montant n’a été prélevé.'
                  : status === 'UNKNOWN'
                    ? 'Nous ne retrouvons pas ce don. Si un montant a été prélevé, écrivez-nous depuis la messagerie.'
                    : 'Le paiement n’a pas abouti. Aucun montant n’a été prélevé.'}
              </span>
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            {status !== 'SUCCESS' && status !== undefined && (
              <Link to="/dons" className={buttonVariants({ size: 'sm' })}>
                Réessayer
              </Link>
            )}
            <Link to={home} className={buttonVariants({ variant: status === 'SUCCESS' ? 'primary' : 'secondary', size: 'sm' })}>
              {user ? 'Retour à mon espace' : 'Retour à l’accueil'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </ArticleSection>
    </InfoPage>
  )
}

const TITLES = {
  SUCCESS: 'Merci pour votre soutien',
  PENDING: 'Paiement en attente',
  FAILED: 'Paiement non abouti',
  CANCELLED: 'Paiement annulé',
  EXPIRED: 'Paiement expiré',
  UNKNOWN: 'Don introuvable',
}
