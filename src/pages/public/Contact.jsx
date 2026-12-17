import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { InfoPage, ArticleSection } from '../../components/public/InfoPage'
import { buttonVariants } from '../../components/ui/Button'
import { useAuth } from '../../contexts/AuthContext'

export default function Contact() {
  const { user } = useAuth()

  return (
    <InfoPage
      scene="envelope"
      title="Contact"
      intro="LearnIT n’a pas de service client téléphonique. Les échanges passent par la messagerie du site, pour garder une trace et protéger vos données."
    >
      <ArticleSection title="Une question sur les cours">
        <p>
          Connectez-vous, puis ouvrez la messagerie à l’aide du bouton situé en bas à droite de
          l’écran. Vous pouvez y poser une question sur une leçon, un exercice ou votre
          progression.
        </p>
        <p>
          La messagerie est accessible depuis votre espace personnel. Les réponses sont apportées
          par l’équipe pédagogique, dans la mesure de ses disponibilités.
        </p>
        <Link
          to={user ? '/dashboard' : '/login'}
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          {user ? 'Ouvrir mon espace' : 'Se connecter à la messagerie'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </ArticleSection>

      <ArticleSection title="Compte et données personnelles">
        <p>
          Pour consulter, corriger ou supprimer vos données, écrivez depuis la messagerie en
          précisant votre demande. Les demandes relatives aux données personnelles reçoivent une
          réponse dans un délai d’un mois.
        </p>
        <p>
          Vous pouvez aussi consulter la{' '}
          <Link to="/confidentialite" className="doc-link">
            politique de confidentialité
          </Link>{' '}
          pour connaître les données conservées et leurs destinataires.
        </p>
      </ArticleSection>

      <ArticleSection title="Signaler un problème technique ou un contenu">
        <p>
          Indiquez si possible la page concernée, ce que vous faisiez et le message affiché. Pour
          un contenu pédagogique, précisez le cours et le titre de la leçon : cela permet de
          corriger plus vite.
        </p>
      </ArticleSection>

      <ArticleSection title="Vous n’avez pas encore de compte">
        <p>
          La messagerie est réservée aux personnes connectées. La création d’un compte est
          gratuite et ne demande ni carte bancaire ni numéro de téléphone.
        </p>
        <Link to="/register" className={buttonVariants({ size: 'sm' })}>
          Créer un compte gratuit
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </ArticleSection>

      <ArticleSection title="Pourquoi aucune adresse e-mail publique">
        <p>
          Pour limiter le spam et les tentatives d’usurpation, aucune adresse e-mail publique
          n’est exposée sur le site. La messagerie authentifiée est le canal officiel : elle
          permet de vérifier l’identité de l’expéditeur et de conserver l’historique des échanges.
        </p>
      </ArticleSection>
    </InfoPage>
  )
}
