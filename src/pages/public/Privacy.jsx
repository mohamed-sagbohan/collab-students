import { Link } from 'react-router'
import { InfoPage, ArticleSection } from '../../components/public/InfoPage'

export default function Privacy() {
  return (
    <InfoPage
      scene="shield"
      title="Politique de confidentialité"
      intro="Ce document décrit les données collectées par LearnIT, leur utilisation et les moyens dont vous disposez pour les consulter ou les supprimer."
      updated="9 décembre 2026"
    >
      <ArticleSection title="Responsable du traitement">
        <p>
          Le responsable du traitement est LearnIT, projet pédagogique gratuit. Les demandes
          relatives aux données personnelles se font depuis la messagerie du site, une fois
          connecté, ou via la{' '}
          <Link to="/contact" className="doc-link">
            page Contact
          </Link>
          .
        </p>
      </ArticleSection>

      <ArticleSection title="Données collectées">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-medium">Compte :</strong> nom, adresse e-mail et mot de passe.
            Le mot de passe est stocké sous forme hachée par le service d’authentification ; il
            n’est jamais lisible par l’équipe.
          </li>
          <li>
            <strong className="font-medium">Apprentissage :</strong> leçons terminées, progression,
            résultats d’exercices, vitesse de frappe et badges obtenus.
          </li>
          <li>
            <strong className="font-medium">Échanges :</strong> messages envoyés dans la messagerie
            et commentaires publiés sous les leçons.
          </li>
          <li>
            <strong className="font-medium">Dons :</strong> nom, adresse e-mail, montant, message
            facultatif et statut du paiement. Le paiement lui-même (numéro de téléphone, opérateur)
            est traité par SasPay ; LearnIT ne voit jamais votre code secret Mobile Money. Votre
            prénom n’apparaît dans la liste publique des donateurs que si vous l’acceptez.
          </li>
          <li>
            <strong className="font-medium">Préférences :</strong> choix du thème clair ou sombre,
            mémorisation de l’aide affichée lors de la première visite.
          </li>
          <li>
            <strong className="font-medium">Technique :</strong> journaux de connexion et adresse IP
            traités par l’hébergeur pour la sécurité et le diagnostic des incidents.
          </li>
        </ul>
      </ArticleSection>

      <ArticleSection title="Pourquoi ces données sont utilisées">
        <p>
          Les données servent à créer et sécuriser votre compte, enregistrer votre progression,
          afficher vos résultats, permettre les échanges avec l’équipe et corriger les problèmes
          techniques. Elles ne servent ni à de la publicité, ni à du profilage commercial, ni à
          une revente à des tiers.
        </p>
      </ArticleSection>

      <ArticleSection title="Base légale">
        <p>
          Le traitement repose sur l’exécution du service demandé lors de la création du compte
          (accès aux cours et suivi de la progression), sur l’intérêt légitime à assurer la
          sécurité du site et sur le consentement lorsque vous publiez volontairement un message
          ou un commentaire.
        </p>
      </ArticleSection>

      <ArticleSection title="Qui peut voir ces données">
        <ul className="list-disc space-y-2 pl-5">
          <li>Vous, depuis votre espace personnel.</li>
          <li>
            Les formateurs et administrateurs, pour suivre la progression et répondre aux
            questions. Ils n’ont pas accès à votre mot de passe.
          </li>
          <li>
            Les autres personnes connectées, pour les commentaires et les messages publiés dans
            un espace partagé. Les messages privés restent limités à leurs participants.
          </li>
          <li>
            Les prestataires techniques : Supabase (base de données, authentification, stockage),
            Vercel (hébergement) et, pour les dons, SasPay (paiement).
          </li>
        </ul>
      </ArticleSection>

      <ArticleSection title="Durée de conservation">
        <p>
          Les données du compte et de progression sont conservées tant que le compte existe. La
          suppression du compte entraîne la suppression des données qui lui sont associées, sous
          réserve des obligations légales de conservation. Les journaux techniques de
          l’hébergeur sont conservés pour une durée limitée, selon sa politique.
        </p>
      </ArticleSection>

      <ArticleSection title="Transferts hors Union européenne">
        <p>
          Certains prestataires peuvent traiter des données en dehors de l’Union européenne. Ils
          s’appuient sur les garanties contractuelles prévues par la réglementation, notamment les
          clauses contractuelles types de la Commission européenne.
        </p>
      </ArticleSection>

      <ArticleSection title="Cookies et stockage local">
        <p>
          LearnIT n’utilise pas de cookie publicitaire et ne mesure pas l’audience. Le navigateur
          stocke uniquement :
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>la session d’authentification, pour rester connecté ;</li>
          <li>la préférence de thème clair ou sombre ;</li>
          <li>l’indication que l’aide de première visite a déjà été affichée.</li>
        </ul>
        <p>
          Ces éléments sont nécessaires au fonctionnement du site. Vous pouvez les supprimer à
          tout moment via les réglages de votre navigateur ; la session sera alors fermée.
        </p>
      </ArticleSection>

      <ArticleSection title="Vos droits">
        <p>
          Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation,
          d’opposition et de portabilité sur vos données. Pour l’exercer, écrivez depuis la
          messagerie du site ou via la page Contact. Une réponse est apportée dans un délai d’un
          mois.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une
          réclamation à la Commission nationale de l’informatique et des libertés (CNIL),
          cnil.fr.
        </p>
      </ArticleSection>

      <ArticleSection title="Sécurité">
        <p>
          Le site utilise HTTPS, une authentification gérée par Supabase et des règles d’accès
          appliquées au niveau de la base de données. Chaque personne n’accède qu’aux données
          auxquelles son rôle l’autorise. Les mots de passe ne sont jamais stockés en clair.
        </p>
      </ArticleSection>

      <ArticleSection title="Modification de cette politique">
        <p>
          Cette politique peut évoluer avec le site. La date de dernière mise à jour figure en
          bas de page. Les changements importants sont signalés dans l’application.
        </p>
      </ArticleSection>
    </InfoPage>
  )
}
