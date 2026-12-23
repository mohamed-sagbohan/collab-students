# LearnIT — collab-students

Plateforme **gratuite d'initiation à l'informatique** pour grands débutants :
cours structurés, quiz corrigés, exercices de dactylographie, badges, certificat
PDF, messagerie d'aide et appels audio/vidéo avec de vrais formateurs.

Application **SPA React installable en PWA**, déployée sur Vercel, adossée à
Supabase (Auth, Postgres, Realtime, Storage, Edge Functions).

- Site : <https://collab-students.vercel.app>
- Guide utilisateur intégré : `/guide`

---

## Sommaire

- [Stack](#stack)
- [Fonctionnalités](#fonctionnalités)
- [Démarrage rapide](#démarrage-rapide)
- [Variables d'environnement](#variables-denvironnement)
- [Base de données](#base-de-données)
- [Edge Functions](#edge-functions)
- [Scripts](#scripts)
- [Tests E2E](#tests-e2e)
- [Déploiement](#déploiement)
- [Sécurité](#sécurité)
- [Structure du projet](#structure-du-projet)
- [Dépannage](#dépannage)

---

## Stack

| Couche | Technologies |
|---|---|
| UI | React 19, Vite 8, Tailwind CSS 4, lucide-react |
| Routage | React Router 8 (routes lazy par rôle) |
| Données | TanStack Query 5, `@supabase/supabase-js` |
| Back-end | Supabase : Postgres + RLS, Auth, Realtime, Storage, Edge Functions (Deno) |
| Médias | WebRTC + TURN Cloudflare, MediaRecorder (notes vocales) |
| Documents | jsPDF (chargé au clic) |
| Sécurité HTML | DOMPurify (liste blanche) |
| PWA | `vite-plugin-pwa` / Workbox |
| Qualité | Oxlint, Playwright |

---

## Fonctionnalités

**Public** — accueil marketing, guide d'utilisation illustré (SEO), inscription,
connexion, mot de passe oublié, confirmation email, CAPTCHA Cloudflare Turnstile
optionnel.

**Apprenante** — tableau de bord (progression, série d'activité, reprise de
cours, WPM, badges), catalogue, leçons avec sommaire et verrouillage séquentiel
optionnel, exercices QCM / vrai-faux / dactylographie, résultats, certificat PDF,
notifications, chat support (texte, images, notes vocales, réactions, réponses),
appels audio/vidéo, thème clair/sombre, PWA.

**Formateur** — tableau de bord, suivi en direct (résultats temps réel, présence,
export CSV), messagerie, historique d'appels, éditeur de cours et de leçons.

**Admin** — tout le staff + utilisateurs (dont suppression de compte), cours,
analytics et export CSV.

---

## Démarrage rapide

Prérequis : **Node.js 20.19+** (ou 22.12+), npm 10+ et un projet Supabase.

```bash
npm install
cp .env.example .env      # puis renseigner les variables (voir ci-dessous)
npm run dev               # http://localhost:5173
```

Sous Windows PowerShell :

```powershell
Copy-Item .env.example .env
```

Sans fichier `.env` valide, `createClient` échoue au démarrage (écran blanc).

---

## Variables d'environnement

### Client (exposées au navigateur)

| Variable | Obligatoire | Rôle |
|---|---|---|
| `VITE_SUPABASE_URL` | oui | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | oui | Clé publique `anon` |
| `VITE_TURNSTILE_SITE_KEY` | non | Active le CAPTCHA Cloudflare Turnstile |

> Ne jamais mettre `service_role` dans une variable `VITE_*` : tout ce qui est
> préfixé `VITE_` finit dans le bundle public.

### Secrets des Edge Functions

Ces valeurs ne vont **pas** dans le `.env` du front. Elles se configurent côté
Supabase (Project Settings → Edge Functions → Secrets, ou `supabase secrets set`
— voir [Edge Functions](#edge-functions)) :

| Secret | Fonction | Rôle |
|---|---|---|
| `CLOUDFLARE_TURN_APP_ID` | `get-turn-credentials` | App Cloudflare Realtime |
| `CLOUDFLARE_TURN_APP_SECRET` | `get-turn-credentials` | Secret TURN (jamais exposé) |
| `GMAIL_USER` | `reengagement-emails` | Compte SMTP d'envoi |
| `GMAIL_APP_PASSWORD` | `reengagement-emails` | Mot de passe d'application Gmail |
| `CRON_SECRET` | `reengagement-emails` | En-tête `x-cron-secret` exigé par le cron |
| `UNSUBSCRIBE_SECRET` | `reengagement-emails` | Clé HMAC des liens de désinscription |
| `SASPAY_SECRET_KEY` | `donations` | Clé secrète SasPay (`sk_test_…` en test, `sk_live_…` en production) |
| `SASPAY_WEBHOOK_SECRET` | `donations` | Secret de signature du webhook SasPay |
| `SASPAY_API_BASE` | `donations` | Facultatif. Bac à sable par défaut ; `https://api.saspay.me/api/v1` pour les vrais paiements |
| `APP_URL` | toutes les Edge Functions | URL publique de l'app : liens des emails **et** liste blanche CORS |

`SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont fournis automatiquement aux
Edge Functions par Supabase.

---

## Base de données

Le schéma s'applique **dans l'éditeur SQL de Supabase**, dans cet ordre :

1. `supabase/schema.sql` — socle : `profiles`, `courses`, `lessons`,
   `exercises`, `questions`, `progress`, policies RLS de base, trigger de
   création de profil.
2. `supabase/seed.sql` — compte admin + 9 cours de démonstration. À lancer
   **avant** les migrations : `005`, `015` et `016` ont besoin d'un admin et de
   ces leçons, et échouent sans eux. Remplacez d'abord l'email admin par le
   vôtre, puis notez le mot de passe affiché dans l'onglet « Results ».
3. `supabase/migrations/002_*` → `049_*` — migrations **dans l'ordre numérique**
   (badges, résultats, chat, appels, présence, relances email, durcissement
   sécurité, dons…).
4. `supabase/create_test_users.sql` — **staging uniquement** (voir
   [Sécurité](#sécurité)).

> Il n'y a pas de migration `001` : le socle est `schema.sql`. Les migrations sont
> écrites pour être collées manuellement ; elles ne sont pas gérées par
> `supabase migration up` en l'état.

La migration `041_reengagement_cron.sql` planifie un job `pg_cron` quotidien.
Avant de l'exécuter : déployer `reengagement-emails`, poser ses secrets, puis
créer le secret Vault `reengagement_cron_secret` avec la même valeur que
`CRON_SECRET` (instruction en tête du fichier, à exécuter à la main). L'extension
`pg_net` doit être active.

---

## Edge Functions

Chaque fonction est **autonome** : le helper CORS est recopié en tête de
chaque `index.ts` (il n'y a plus de dossier `_shared`). C'est volontaire —
le déploiement peut ainsi se faire depuis l'éditeur du dashboard, qui ne
sait pas résoudre d'import relatif hors du fichier.

### Méthode 1 — Dashboard (aucun outil à installer)

1. Dashboard → **Edge Functions** → cliquer sur la fonction.
2. Onglet **Code** → remplacer tout le contenu par le fichier local
   (`supabase/functions/<nom>/index.ts`).
3. **Deploy**.
4. Pour `reengagement-emails` et `donations` **uniquement** : onglet
   **Settings** → désactiver **Enforce JWT verification** (équivalent de
   `verify_jwt = false`). Les autres fonctions gardent la vérification JWT
   active.

### Dons (SasPay)

1. Exécuter `supabase/migrations/049_dons.sql` dans l'éditeur SQL.
2. Créer la fonction `donations` (code : `supabase/functions/donations/index.ts`),
   vérification JWT **désactivée**.
3. Poser les secrets `SASPAY_SECRET_KEY` et `SASPAY_WEBHOOK_SECRET`.
   Sans `SASPAY_API_BASE`, tout passe par le **bac à sable** : aucun argent réel.
4. Dans le tableau de bord SasPay (app.saspay.me → Webhooks), ajouter l'adresse
   `https://<project-ref>.supabase.co/functions/v1/donations` et l'abonner à
   `transaction.success`, `transaction.failed` et `transaction.cancelled`.
5. En bac à sable, le dernier chiffre du numéro de téléphone décide du résultat :
   `0` réussi, `1` échec, `2` solde insuffisant, `9` reste en attente.
6. Passage aux vrais paiements (compte SasPay vérifié) : clé `sk_live_…`,
   `SASPAY_API_BASE=https://api.saspay.me/api/v1`, et un webhook « Live ».
   La fonction refuse une clé de test sur l'API de production, et l'inverse.
7. Captures du parcours de don (page `/dons`, `public/dons/*.webp`) : à refaire
   si le formulaire ou la page SasPay change, avec `scripts/capture-dons.mjs`
   (mode d'emploi en tête du fichier). Supprimer ensuite le don d'exemple créé.

### Méthode 2 — CLI

```bash
# Lier le dépôt au projet Supabase
supabase link --project-ref <project-ref>

# Déployer les 3 fonctions (--use-api : pas besoin de Docker)
supabase functions deploy --use-api
```

Les secrets se posent dans **Project Settings → Edge Functions → Secrets**
(ou `supabase secrets set NOM=valeur`, une seule ligne sous PowerShell) :

```bash
supabase secrets set APP_URL=https://collab-students.vercel.app

# Les autres secrets, sur une seule ligne (PowerShell n'aime pas \ en fin de ligne)
supabase secrets set CLOUDFLARE_TURN_APP_ID=... CLOUDFLARE_TURN_APP_SECRET=... GMAIL_USER=... GMAIL_APP_PASSWORD=... CRON_SECRET=... UNSUBSCRIBE_SECRET=...
```

| Fonction | Authentification | Rôle |
|---|---|---|
| `delete-user` | JWT + rôle `admin` vérifié côté serveur | Suppression de compte via `auth.admin.deleteUser` |
| `get-turn-credentials` | JWT (tout utilisateur connecté) | Identifiants TURN à durée de vie limitée |
| `reengagement-emails` | `x-cron-secret` (POST) ou HMAC (GET désinscription) | Relances J+3 / J+7 / J+14 |

`reengagement-emails` doit avoir `verify_jwt = false` car elle gère elle-même son
authentification (cron et lien de désinscription). Avec la CLI, c'est appliqué
automatiquement depuis `supabase/config.toml` ; avec le dashboard, il faut
désactiver **Enforce JWT verification** dans l'onglet *Settings* de la fonction.

---

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur Vite (http://localhost:5173) |
| `npm run build` | Build de production dans `dist/` (inclut le service worker) |
| `npm run preview` | Sert `dist/` (http://localhost:4173) |
| `npm run lint` | Oxlint |
| `npm run test:e2e` | Tests Playwright (headless) |
| `npm run test:e2e:ui` | Playwright en mode interactif |

---

## Tests E2E

Les specs couvrent les parcours critiques (auth, apprenante, staff, guide) et
sont conçues pour être **quasi exclusivement en lecture** (pas de message, de
quiz ni de validation de leçon envoyés).

```bash
# 1. Créer / rotationner les comptes de test (staging uniquement)
#    Exécuter supabase/create_test_users.sql dans le SQL Editor Supabase,
#    puis copier les mots de passe affichés dans les NOTICE.
# 2. Renseigner les identifiants hors dépôt
cp .env.e2e.example .env.e2e   # puis éditer .env.e2e
# 3. Lancer
npx playwright install chromium   # première fois
npm run test:e2e
```

Points d'attention :

- Les tests utilisent le `.env` courant : **pointez-le vers un projet de
  staging**, jamais vers la production.
- `playwright.config.js` charge `.env.e2e` (ignoré par Git) : aucun mot de
  passe n'est versionné. Les comptes viennent de
  `supabase/create_test_users.sql`.
- La protection CAPTCHA de Supabase s'applique **au niveau du projet**, pas du
  front : si elle est active sur le projet visé par `.env`, toute connexion
  renvoie `captcha_failed`, même en local et même quand
  `VITE_TURNSTILE_SITE_KEY` n'est pas défini (vérifié en pratique). Pour lancer
  les e2e : utiliser un projet de staging sans CAPTCHA, ou désactiver
  temporairement *Authentication → Attack Protection*, puis la réactiver.
- `fullyParallel: false` et `workers: 1` : les sessions sont partagées, les tests
  sont sérialisés volontairement.

---

## Déploiement

1. Build : `npm run build` (sortie `dist/`).
2. Vercel : framework Vite détecté automatiquement ; ajouter
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` et éventuellement
   `VITE_TURNSTILE_SITE_KEY` dans *Project Settings → Environment Variables*.
3. `vercel.json` fournit déjà :
   - le fallback SPA (`/* → /index.html`) ;
   - la CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`,
     `Referrer-Policy`, `Permissions-Policy` (micro/caméra autorisés),
     `Cross-Origin-Opener-Policy`, `X-Permitted-Cross-Domain-Policies` ;
   - `X-Robots-Tag: noindex` sur les routes d'authentification.
4. Les en-têtes de `vercel.json` ne sont **pas** appliqués par `vite preview` :
   les valider en production après déploiement.
5. CI GitHub Actions (`.github/workflows/ci.yml`) : `npm ci`, `npm run lint` et
   `npm run build` sur chaque push et pull request vers `main`.

---

## Sécurité

- RLS activée sur toutes les tables ; rôles `apprenante`, `formateur`, `admin`.
- Trigger anti auto-élévation de rôle sur `profiles` (migration `011`).
- Réponses QCM cachées avant soumission et score calculé côté serveur
  (`get_exercise_attempt`, `submit_qcm_result`). Depuis la migration `043`,
  `correct_answer` et `explanation` sont aussi masqués au niveau **colonnes** :
  un `SELECT` direct sur `questions` ne les expose plus.
- Toutes les fonctions `SECURITY DEFINER` figent leur `search_path`, et les RPC
  réservées aux connectés sont révoquées de `PUBLIC`/`anon` (migration `043`).
  `award_badge` n'est plus appelable via l'API REST.
- Contenu des leçons assaini avec DOMPurify (iframes limitées à
  `youtube-nocookie.com`, liens `_blank` en `noopener noreferrer`).
- `service_role` utilisé uniquement dans les Edge Functions ; le bundle client
  refuse une clé qui ne serait pas `anon`/`publishable`.
- CORS des Edge Functions limité à l'origine de `APP_URL` (plusieurs valeurs
  possibles, séparées par des virgules). Tant que `APP_URL` n'est pas défini
  côté Supabase, le repli reste `*` avec un avertissement dans les logs.
- Le service worker ne met **pas** en cache les réponses REST ni les fichiers
  privés Supabase (pas de fuite de données après déconnexion) ; les anciens
  caches `supabase-api` / `supabase-storage` sont purgés au chargement.
- Secrets jamais commités ; `.env`, `.env.e2e` et `e2e/.auth/` ignorés par Git.
  `.claude/settings.local.json` est également ignoré et retiré du suivi.

> ⚠️ **Rotation des comptes de test.** Les anciens mots de passe
> figurent encore dans l'historique Git.
> `create_test_users.sql` génère désormais des mots de passe aléatoires à chaque
> exécution : lancez-le sur le staging et reportez les valeurs dans `.env.e2e`.
> Sur la production, créez les comptes manuellement ou via des secrets CI.
>
> La clé `VITE_SUPABASE_ANON_KEY` est publique par nature (elle est dans le
> bundle) : sa présence dans l'historique n'expose pas la base tant que la RLS
> et les policies sont correctes. En revanche, si une clé `service_role` a pu
> être partagée, rotatez-la immédiatement dans *Project Settings → API*.

---

## Structure du projet

```
src/
  components/        UI (ui/, chat/, calls/, exercises/, landing/)
  contexts/          AuthContext, ThemeContext
  hooks/             useChat, useCalls, useVoiceRecorder, useCountUp
  layouts/           AppLayout, AdminLayout, AuthLayout
  lib/               supabase, realtimeChannel, webrtc, sanitizeHtml,
                     certificate (jsPDF), fichePdf, imageCompression…
  pages/             auth/, student/, instructor/, admin/, staff/, shared/
  routes/            routeur + ProtectedRoute
supabase/
  schema.sql         socle de la base
  migrations/        002 → 049, à appliquer dans l'ordre, après seed.sql
  seed.sql           admin + cours de démonstration, avant les migrations
  create_test_users.sql
  functions/         delete-user, donations, get-turn-credentials, reengagement-emails
e2e/                 specs Playwright + setup d'authentification
public/              assets statiques, captures du guide, robots/sitemap
```

---

## Dépannage

| Symptôme | Cause probable |
|---|---|
| Écran blanc au démarrage | `.env` absent ou variables `VITE_SUPABASE_*` manquantes |
| Bouton « Se connecter » grisé / widget invisible | `VITE_TURNSTILE_SITE_KEY` invalide, widget supprimé ou domaine absent : recopier la site key du widget actif (dont le secret est dans Supabase) puis redéployer |
| Connexion impossible en local | `VITE_TURNSTILE_SITE_KEY` défini sans secret Supabase, ou protection CAPTCHA activée côté Supabase |
| Timeout Playwright avec `networkidle` | Le widget Turnstile maintient le réseau actif : utiliser `load` |
| `EBUSY` / watcher qui crashe (Windows) | Ne pas écrire de fichiers à la racine pendant `npm run dev` |
| `npm ci` échoue (lock désynchronisé) | Lancer `npm install --package-lock-only` pour resynchroniser |
| NB : les devtools React Query ne s'affichent qu'en développement (`import.meta.env.DEV`) |

---

Projet privé — tous droits réservés.
