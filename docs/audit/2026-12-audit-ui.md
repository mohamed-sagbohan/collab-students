# Audit UI/UX — LearnIT

**Date :** 8 décembre 2026
**Périmètre :** production `https://collab-students.vercel.app` + code source `src/`
**Statut :** étape 1 terminée — en attente de validation avant les fondations.

---

## 1. Méthode et limites

- Parcours des routes publiques en production (1440 px et 390 px), extraction du DOM,
  des styles calculés, des tailles de police, des cibles tactiles et des contrastes.
- Lighthouse sur l'accueil : **accessibilité 96/100, bonnes pratiques 100/100, SEO 100/100**.
- Lecture du code des 29 routes (layouts, pages apprenant, formateur, admin).
- Les écrans connectés n'ont pas pu être re-capturés : les mots de passe des comptes
  de test ont été régénérés (le script SQL les tire au hasard à chaque exécution).
  Les captures du guide intégré font foi en attendant.
- **Figma :** aucun outil Figma n'est disponible dans cet environnement
  (`generate_figma_design` n'existe pas ici). Une galerie HTML de l'existant a été
  produite et ouverte dans le navigateur ; les PNG sont prêts à être importés dans
  une page Figma « Existant ».
- Le modèle ne « voit » pas les images : l'analyse visuelle s'appuie sur la structure,
  les styles calculés, les mesures et le code, pas sur une lecture pixel des captures.

---

## 2. Inventaire des écrans

### Public (7)

| Route | Écran | Rôle |
|---|---|---|
| `/` | Accueil marketing | Comprendre l'offre, s'inscrire |
| `/guide` | Guide d'utilisation (8 étapes, 8 captures) | Rassurer, expliquer le parcours |
| `/login` | Connexion | Entrer |
| `/register` | Inscription | Créer un compte |
| `/forgot-password` | Mot de passe oublié | Récupérer l'accès |
| `/reset-password` | Nouveau mot de passe | Finaliser la récupération |
| `/auth/callback` | Confirmation email | Activer le compte |

### Apprenant (5)

| Route | Écran |
|---|---|
| `/dashboard` | Tableau de bord : reprise, progression, série, WPM, badges |
| `/cours` | Catalogue + filtres (tous / en cours / terminés / nouveaux) |
| `/cours/:id` | Fiche cours : progression, ressources, programme des leçons |
| `/cours/:courseId/lecons/:lessonId` | Leçon : contenu, quiz, dactylographie, verrouillage séquentiel |
| `/resultats` | Résultats : quiz, à retravailler, frappe |

### Formateur (6)

`/formateur` (tableau de bord), `/formateur/suivi` (temps réel), `/formateur/messagerie`,
`/formateur/appels`, `/formateur/editeur`, `/formateur/editeur/:courseId` et
`.../lecons/:lessonId` (éditeur de cours et de leçons).

### Admin (8)

`/admin`, `/admin/utilisateurs`, `/admin/cours`, `/admin/suivi`, `/admin/messagerie`,
`/admin/appels`, `/admin/analytics`, `/admin/editeur` (+ cours et leçons).

### Transverse

Navbar apprenant, bottom-nav mobile, chat support (texte, images, vocal, réactions),
appels audio/vidéo, notifications, changement de mot de passe, thème clair/sombre,
onboarding, certificat PDF, fiches PDF, PWA.

---

## 3. Constats mesurés

| Indicateur | Valeur constatée | Seuil / intention |
|---|---|---|
| Familles typographiques | **2** (Sora + Inter) | 1 famille |
| Tailles distinctes sur l'accueil | **9** (10, 12, 14, 16, 18, 30, 36, 48, 60 px) | 5 à 6 |
| Graisses | 400, 500, 600, 700, 800 | 2 à 3 |
| Rayon de base | **1 rem (16 px)**, `rounded-3xl` × 43, `rounded-full` × 120 | rayon court et constant |
| Ombres | `shadow-card` × 39, `shadow-lg` × 20 | ombres rares |
| Animations d'entrée | `animate-in` × 51 | quasi aucune |
| Dégradés de marque | `bg-gradient` × 17, `text-gradient` × 6 | aucun |
| Halos / flous | `blur-3xl` × 8, `bg-aurora` × 7 | aucun |
| Verre dépoli | `backdrop-blur` × 10 | aucun |
| Couleurs décoratives de cartes | **6** (orange, ambre, émeraude, violet, rose, bleu) | 1 accent |
| Hauteur des boutons `md` | **40 px** | 44 px minimum |
| Cibles < 44 px sur l'accueil | **13** (liens de 17 à 28 px) | 0 |
| Contraste bouton primaire | **3,68:1** (blanc sur `#ef4c00`) | 4,5:1 |
| Contraste accent sur fond clair | **3,37:1** | 4,5:1 |
| Contraste badge accent | **2,98 à 3,11:1** | 4,5:1 |
| Contraste texte courant | 6,55:1 | conforme |
| Thème par défaut | **système** (donc sombre si l'OS est sombre) | clair par défaut |
| `theme-color` navigateur | `#0d0f17` (nuit) même en clair | couleur du thème actif |
| Titre de page | identique sur `/login`, `/register`, `/dashboard`… | titre par écran |
| Pages légales / à propos | **aucune** | 3 pages minimales |
| Catalogue accessible avant inscription | **non** (`/cours` protégé) | oui |

---

## 4. Problèmes, par axe

### 4.1 Hiérarchie

1. **L'accueil ne dit pas ce qu'on apprend.** « Apprenez l'informatique à votre rythme »
   est un slogan : aucun nom de cours, aucun exemple de leçon, aucun résultat concret
   (« savoir envoyer un email avec une pièce jointe »). Un débutant ne peut pas se
   projeter en 10 secondes.
2. **Trois appels à l'action concurrents** dans le hero (S'inscrire, Commencer
   gratuitement, J'ai déjà un compte), puis un quatrième dans les stats, puis un
   cinquième dans le bandeau final. La décision est diluée.
3. **Le tableau de bord met le prénom en `h1`** (« Marie Dupont 👋 ») au lieu de la
   tâche suivante. L'action utile (reprendre la leçon) est une carte secondaire.
4. **Cinq sections marketing empilées** (hero, chiffres, 6 fonctionnalités,
   4 étapes, 3 témoignages, CTA) toutes construites sur le même rythme
   « badge + titre centré + grille de cartes ».

### 4.2 Lisibilité et typographie

5. **Tout est en gras.** `font-extrabold` sur les titres de section, de carte et de
   chiffres ; l'œil ne distingue plus les niveaux.
6. **Neuf tailles** sur une seule page, dont 10 px (`text-[10px]`) pour des
   informations réelles (« Ancienne → Récente · mots/min »).
7. **Deux familles** (Sora pour les titres, Inter pour le texte) sans règle stable :
   certaines pages utilisent `font-display`, d'autres non (`CourseForm`, `LessonEditor`,
   `LessonReader`).
8. **Orange sur fond orangé clair** pour les badges : 2,98:1, illisible en basse vision
   ou en plein soleil.

### 4.3 Cohérence

9. **Six couleurs décoratives tournent** sur les cartes de cours (`accentFor(i)`), alors
   que les états ont déjà leurs propres couleurs. La couleur ne veut rien dire.
10. **Composants non alignés :** boutons en pilule glossy, cartes et dialogues à 24 px
    de rayon, inputs à 12 px, six rayons différents au total, titres tantôt `font-display`
    tantôt hérités.
11. **Emojis décoratifs** dans les conseils de frappe (🎯 👀 ✅ ⌨️ 🖐️ 🔁 🏆 📅), les
    drapeaux de clavier (🪟 🍎) et les titres (« Marie Dupont 👋 »), alors que le reste
    utilise lucide. Les réactions de chat, elles, sont du contenu utilisateur : à garder.
12. **Deux navigations mobiles** (barre haute à icônes sans libellés + dock bas) qui se
    chevauchent fonctionnellement.

### 4.4 Parcours

13. **Le catalogue est derrière l'inscription.** Impossible de voir les 9 cours, leur
    niveau ou leur programme avant de créer un compte — le principal frein à la
    confiance pour une formation gratuite.
14. **Aucune fiche cours publique** : rien à indexer, rien à partager, rien à montrer
    à un proche pour rassurer.
15. **Le guide est un tunnel de 8 371 px** avec des captures de 1200 × 750 non
    cliquables ; utile, mais pas consultable sur un téléphone en 3G.
16. **Pas d'état « progression » lisible sur la fiche cours** : anneau + pourcentage,
    mais pas de prochaine action explicite (« Reprendre la leçon 3 »).
17. **Inscription minimale** : prénom seul, mot de passe de 6 caractères, aucune
    mention des conditions ni de la politique de confidentialité.

### 4.5 Accessibilité

18. **Contraste insuffisant** (Lighthouse) : badges, liens accentués et boutons pleins.
    Le dégradé du bouton masque le problème à l'audit automatique, mais le ratio réel
    est de 3,68:1.
19. **Cibles tactiles < 44 px** : liens du header et du footer, bascule de thème,
    boutons `sm` (32 px) et `md` (40 px).
20. **Aucun lien d'évitement sur l'accueil** (présent dans les layouts connectés).
21. **Titre de page identique** sur toutes les routes non indexables : mauvaise
    identification pour les lecteurs d'écran et les onglets.
22. **`theme-color` sombre** en mode clair : barre de navigateur incohérente.
23. **`prefers-reduced-motion` respecté** (point positif), **focus visible** global
    (point positif), **`aria-current`** fourni par `NavLink` (point positif).

### 4.6 Signaux de confiance

24. **Faux chiffres** : « 1 200+ apprenants », « 4,9/5 », « 9 cours », « 36+ leçons »
    sans source. Un visiteur peut le vérifier en s'inscrivant : écart immédiat.
25. **Faux témoignages** explicitement étiquetés « données de démonstration » : la
    mention honnête décrédibilise tout le bloc.
26. **Aucune présentation des formateurs** alors que l'argument différenciant est
    « de vrais formateurs » (chat et appels).
27. **Aucune page « À propos », mentions légales, confidentialité, contact.**
28. **Gratuité non expliquée** : « 100 % gratuit » répété quatre fois, sans dire qui
    finance, ce qui est inclus, ni ce qui ne l'est pas.
29. **Aucun programme détaillé** : ni durée estimée, ni niveau, ni objectifs par cours.
    La base ne contient d'ailleurs pas ces champs (`title`, `description`,
    `fiche_content`, `youtube_videos`, `sequential`).
30. **Le footer dit « Projet pédagogique de démonstration »**, ce qui contredit la
    promesse d'un produit sérieux.

---

## 5. Ce que la référence Unidoc apporte

À reprendre :

- **Fond papier chaud** (`#F6F3EE`) et encre profonde : sensation éditoriale, pas « SaaS ».
- **Typographie très contrastée** : titres de 72 px, corps de 20 px, interlignage serré,
  une seule famille grotesque.
- **Blocs asymétriques** : texte à gauche, preuve visuelle à droite, sections qui
  changent de rythme au lieu de répéter une grille de cartes.
- **Copy concrète** : « Un CV taillé pour chaque offre […] prêts en quelques minutes ».
- **Preuves situées** : captures d'interface réelles, données nommées, pas de faux logos.
- **Rythme vertical généreux** : 80 px entre sections, largeur de lecture maîtrisée.

À ne pas reprendre :

- Le violet et les dégradés de marque.
- Les cartes flottantes en perspective et les badges « produit » partout.
- Les animations d'apparition et le ton marketing (« La prochaine grande opportunité »).

---

## 6. Direction proposée (à valider)

- **Papier & encre** : fond `#F6F3EE`, surface `#FFFFFF`, encre `#1C1A17`,
  texte secondaire `#5B564D`, filet `#E2DDD4`.
- **Un seul accent sobre**, utilisé pour l'action et l'état actif uniquement.
  Trois candidats conformes AA : vert forêt `#14532D`, brique `#8A3B12`,
  bleu encre `#1E3A5F`. *(Recommandation : brique, proche de l'identité actuelle
  mais assez sombre pour le texte.)*
- **Une famille** : *Instrument Sans* (ou *Public Sans*), 6 tailles
  (14, 16, 18, 24, 32, 48/56 px), 3 graisses (400, 500, 600).
- **Grille de 8 px**, gouttières 24 px, contenu 1120 px, rayon 6 px (cartes) / 8 px
  (panneaux), ombre unique très basse, aucun dégradé, aucun flou.
- **Un seul système d'icônes** : lucide, épaisseur 1,75, taille 16/20.
- **Mode clair par défaut**, sombre en option, mêmes tokens.
- **États explicites** : vide, chargement (squelettes non animés), erreur, succès.
- **Contenu de confiance** : page À propos, 3 formateurs présentés, programme par cours
  (durée, niveau, objectifs, prérequis), catalogue public, contact, mentions légales,
  confidentialité, gratuité expliquée.

---

## 7. Décisions attendues avant l'étape 2

1. **Figma** : pas d'outil Figma ici. Trois options :
   - a) je fournis les captures + un board HTML importable manuellement (le plus rapide) ;
   - b) tu connectes un serveur MCP Figma à OpenCode, je crée alors la page « Existant »
     et les composants directement dans Figma ;
   - c) on valide les maquettes en HTML 1440/390 dans le navigateur, puis on les porte
     dans Figma en fin de projet.
2. **Accent** : brique (recommandé), vert forêt ou bleu encre ?
3. **Police** : Instrument Sans (recommandé), Public Sans ou Bricolage Grotesque ?
4. **Périmètre de l'étape 3** : je propose l'ordre
   accueil → guide → connexion/inscription → tableau de bord → catalogue →
   fiche cours → leçon/quiz → résultats → staff. Un arrêt après chaque écran.
5. **Contenu** : autorises-tu l'ajout des champs `level`, `duration_min`, `objectives`
   et `instructor` aux cours (migration + formulaire formateur), et la création des
   pages À propos / Mentions légales / Confidentialité ?
6. **Comptes de test** : régénère les mots de passe via `supabase/create_test_users.sql`
   et colle-les dans `.env.e2e` (ne les écris pas ici) pour que je capture les écrans
   connectés avant de les redessiner.
