# 🎁 Secret Santa – BTS NDRC 2026

Site de Secret Santa pour la classe : **3 professeures** (Mathilde, Océane, Claire) et **3 élèves** (Max, Clém, Assou).
Chaque prof offre un cadeau à un·e élève, chaque élève offre un cadeau à une prof. Le tirage est fait une seule fois
côté serveur et enregistré dans Supabase. Chacun découvre sa mission sur son téléphone grâce à un code reçu par e-mail.

**Stack :** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Framer Motion · Supabase (Postgres) · Vercel.

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Installation locale](#1-installation-locale)
3. [Configurer Supabase](#2-configurer-supabase)
4. [Variables d'environnement](#3-variables-denvironnement)
5. [Déployer sur Vercel](#4-déployer-sur-vercel)
6. [Le jour J : mode d'emploi de l'organisateur](#5-mode-demploi-de-lorganisateur)
7. [Sécurité](#sécurité)
8. [Architecture](#architecture)
9. [Dépannage](#dépannage)

---

## Fonctionnalités

**Pour les participants** (aucun compte, rien à installer) :
- Page d'accueil « Secret Santa - BTS NDRC 2026 » avec les profs et les élèves dans deux catégories.
- Choix du prénom → saisie de **n'importe quelle adresse e-mail** → réception d'un code à 6 chiffres →
  « Découvrir ma mission ».
- Premier arrivé : la première adresse qui valide un code pour un prénom lui est associée. Ensuite, seule cette
  adresse fonctionne pour ce prénom, et une adresse ne peut servir qu'à un seul prénom.
- Cadeau 3D qui tremble puis s'ouvre, rayons de lumière, prénom révélé lettre par lettre et confettis.
- Message : « Ta mission : trouver le cadeau parfait pour [prénom]. Garde cette information secrète ! »
- Session mémorisée 60 jours sur le téléphone (cookie sécurisé) : on peut revenir voir sa mission sans ressaisir son code.
  Le code fonctionne aussi depuis un autre appareil.
- Compte à rebours jusqu'à l'échange, budget affiché, neige animée, guirlande lumineuse, bandeau d'humour NDRC.
- Responsive : conçu d'abord pour téléphone, puis tablette et ordinateur.

**Pour l'organisateur** (`/admin`, protégé par mot de passe) :
- Lancer le tirage (une seule fois, avec confirmation). S'il n'est pas lancé, il se fait automatiquement à la
  première connexion d'un participant.
- Modifier le budget (10 € par défaut) et la date de l'échange.
- Voir l'adresse associée à chaque prénom, la corriger ou la **libérer** (si quelqu'un s'est trompé de prénom).
- Générer des codes de secours (pour quelqu'un sans e-mail), avec boutons « Copier » et « WhatsApp ».
- Voir qui a découvert sa mission (rafraîchi toutes les 15 s).
- Réinitialiser exceptionnellement le tirage (il faut taper `REINITIALISER`).

> L'espace admin **ne montre jamais les attributions** : l'organisateur peut donc participer lui aussi sans connaître le tirage.

---

## 1. Installation locale

Prérequis : [Node.js 20.9 ou plus récent](https://nodejs.org) (LTS recommandé).

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs (voir étapes 2 et 3)
npm run dev
```

Ouvrir <http://localhost:3000> (site) et <http://localhost:3000/admin> (organisateur).

---

## 2. Configurer Supabase

1. Créer un compte gratuit sur <https://supabase.com> puis **New project**.
   - Nom : `secret-santa-ndrc` (au choix)
   - Mot de passe de la base : générez-le et gardez-le (il n'est pas utilisé par le site)
   - Région : **Europe (Paris / Frankfurt)** pour la rapidité
2. Une fois le projet prêt, ouvrir **SQL Editor → New query**.
3. Copier-coller **tout** le contenu de [`supabase/schema.sql`](supabase/schema.sql), puis cliquer sur **Run**.
   Le script crée :
   - `participants` : les 6 participants, déjà insérés (prénom + rôle), l'empreinte de leur code, la date de consultation ;
   - `assignments` : le résultat du tirage (qui offre à qui) ;
   - `settings` : budget (10 €), date d'échange (18/12/2026 à 10 h par défaut), date du tirage ;
   - les fonctions `save_draw` (tirage atomique, une seule fois) et `reset_draw`.
   Le script peut être relancé sans risque : il ne supprime rien.
4. Récupérer les clés dans **Project Settings → API Keys** (ou **Data API**) :
   - **Project URL** → `SUPABASE_URL` (ex. `https://abcd1234.supabase.co`)
   - **Secret key** (`sb_secret_…`) **ou**, dans l'onglet *Legacy API keys*, la clé **service_role** (`eyJ…`) →
     `SUPABASE_SERVICE_ROLE_KEY`

> ⚠️ La clé secrète donne un accès complet à la base. Elle reste **uniquement sur le serveur** (Vercel). Ne la mettez
> jamais dans une variable qui commence par `NEXT_PUBLIC_`, ni dans un message.

**Modifier les participants ?** Éditez la table `participants` dans **Table Editor** (prénom, rôle `prof` ou `eleve`),
avant le tirage. Il faut toujours autant de profs que d'élèves.

---

## 3. Variables d'environnement

| Variable | Rôle | Exemple |
|---|---|---|
| `SUPABASE_URL` | URL du projet Supabase | `https://abcd1234.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé secrète Supabase (serveur uniquement) | `sb_secret_…` |
| `ADMIN_PASSWORD` | Mot de passe de `/admin` (12 caractères min. conseillés) | `Sapin-Prospect-2026!` |
| `SESSION_SECRET` | Secret aléatoire de 32+ caractères (signe les sessions, chiffre les codes) | voir ci-dessous |
| `SMTP_HOST` | Serveur d'envoi d'e-mails | `smtp.gmail.com` |
| `SMTP_PORT` | Port SMTP (465 = SSL) | `465` |
| `SMTP_USER` | Compte qui envoie les e-mails | `ton.adresse@gmail.com` |
| `SMTP_PASS` | Mot de passe d'application (pas ton mot de passe Gmail !) | `abcd efgh ijkl mnop` |
| `MAIL_FROM` | Expéditeur affiché (optionnel) | `Secret Santa NDRC <ton.adresse@gmail.com>` |

Générer `SESSION_SECRET` dans un terminal :

```bash
openssl rand -base64 48
```

(Ou en ligne de commande Node : `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`.)

> Changer `SESSION_SECRET` rend tous les codes invalides : il faudra les régénérer depuis `/admin`.

### Configurer l'envoi d'e-mails avec Gmail (gratuit)

1. Utiliser un compte Gmail (idéalement un compte dédié, ex. `secretsanta.ndrc@gmail.com`).
2. Activer la **validation en deux étapes** : <https://myaccount.google.com/security>.
3. Créer un **mot de passe d'application** : <https://myaccount.google.com/apppasswords> (nom : « Secret Santa »).
   Google affiche 16 caractères : c'est la valeur de `SMTP_PASS`.
4. Renseigner `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=` l'adresse Gmail.

Gmail permet environ 500 envois par jour, largement assez. Tout autre fournisseur SMTP fonctionne aussi
(Outlook : `smtp-mail.outlook.com` port 587, Brevo, etc.).

> En local, si SMTP n'est pas configuré, le code s'affiche directement dans la fenêtre (mode démo).
> En production, l'envoi est obligatoire : sans SMTP, le site affiche « L'envoi d'e-mails n'est pas configuré ».

---

## 4. Déployer sur Vercel

1. Mettre le projet sur GitHub :
   ```bash
   git init && git add . && git commit -m "Secret Santa NDRC 2026"
   ```
   puis créer un dépôt **privé** sur GitHub et suivre les instructions « push an existing repository ».
   (`.env.local` est ignoré par git : vos secrets ne partent pas sur GitHub.)
2. Sur <https://vercel.com> (compte gratuit « Hobby », connexion avec GitHub) : **Add New → Project**, importer le dépôt.
3. Framework : **Next.js** (détecté automatiquement). Ne rien changer aux commandes.
4. Dans **Environment Variables**, ajouter les variables de l'étape 3 (mêmes noms, mêmes valeurs).
5. Cliquer sur **Deploy**. Après 1 à 2 minutes, Vercel donne l'URL publique, par exemple
   `https://secret-santa-ndrc.vercel.app`.
6. (Optionnel) Renommer l'URL : **Settings → Domains** → modifier le sous-domaine `*.vercel.app`.

C'est **ce lien unique** que vous partagez dans le groupe WhatsApp / Messenger. Il affiche un joli aperçu (image générée
automatiquement).

> Variables modifiées après le déploiement ? Il faut **Redeploy** (onglet *Deployments → ⋯ → Redeploy*) pour qu'elles
> soient prises en compte.

**Alternative sans GitHub :** `npm i -g vercel`, puis `vercel` dans le dossier, puis `vercel env add` pour chaque
variable et `vercel --prod`.

---

## 5. Mode d'emploi de l'organisateur

1. Aller sur `https://votre-site.vercel.app/admin` et se connecter avec `ADMIN_PASSWORD`.
2. Vérifier le **budget** et la **date de l'échange**, puis **Enregistrer**.
3. Rien à préparer pour les e-mails : chacun utilisera l'adresse de son choix. (Optionnel : pré-remplir les
   adresses pour empêcher quiconque de « prendre » un prénom avant son propriétaire.)
4. (Optionnel) Cliquer sur **Lancer le tirage au sort** puis confirmer. Sinon, le tirage est fait automatiquement
   à la première connexion d'un participant. Dans les deux cas, il est enregistré définitivement.
5. Partager le lien du site dans le groupe de classe. Chacun choisit son prénom, tape son e-mail, reçoit son code
   (valable 15 min, usage unique) et découvre sa mission.
6. Suivre dans le tableau qui a déjà découvert sa mission (« 👀 Vu le… »).

L'ordre 3/4 n'a pas d'importance.

**Quelqu'un s'est trompé de prénom ?** Effacer l'adresse sur la ligne concernée puis cliquer sur **Libérer** : le
prénom redevient libre et l'appareil connecté est déconnecté.

**Quelqu'un ne reçoit pas le mail ?** Vérifier ses spams et l'adresse saisie. En dernier recours, cliquer sur
**Code de secours** sur sa ligne : un code `ABC-123` s'affiche une seule fois, à lui envoyer en privé (il le saisit via
« J'ai déjà un code »).

**Réinitialiser (exceptionnel)** : en bas de l'espace admin, taper `REINITIALISER` puis valider. Les attributions et
les statuts « vu » sont effacés, les codes restent valables. Un nouveau tirage est fait au clic sur **Lancer le
tirage**, ou automatiquement à la prochaine connexion d'un participant.

---

## Sécurité

- **Tirage côté serveur** avec le générateur cryptographique de Node (`crypto.randomInt`, mélange de Fisher-Yates).
  Chaque prof offre à un·e élève différent·e, chaque élève à une prof différente ; tout le monde offre et reçoit
  exactement un cadeau. Les échanges « en miroir » (A → B et B → A) sont exclus, sinon recevoir son cadeau trahirait
  immédiatement son propre Secret Santa. Tous les tirages valides ont la même probabilité.
- **Une seule fois** : la fonction Postgres `save_draw` verrouille la ligne de réglages, refuse si un tirage existe déjà,
  vérifie les règles (tout le monde, prof ↔ élève) et annule tout en cas d'erreur.
- **Résultats jamais envoyés au navigateur** sauf la mission de la personne, après vérification de son code. Le code
  JavaScript de la page ne contient aucune attribution ; l'admin non plus ne les voit pas.
- **Base inaccessible depuis le navigateur** : RLS activé sans aucune policy et droits retirés aux rôles `anon` /
  `authenticated`. Seul le serveur (clé secrète) lit les données.
- **Codes par e-mail** : 6 chiffres, valables 15 minutes, usage unique, 1 envoi par minute maximum.
  L'organisateur ne les voit jamais. Pour un prénom libre, n'importe quelle adresse est acceptée ; dès qu'un code
  est validé, l'adresse est associée au prénom (index unique en base : une adresse = un prénom).
- **Codes de secours** : 6 caractères sans ambiguïté (pas de 0/O, 1/I/L), affichés une seule fois à l'admin.
- Tous les codes sont stockés uniquement sous forme d'empreinte HMAC-SHA256. 5 erreurs (code ou adresse) → blocage
  10 minutes. Les adresses e-mail ne sont jamais envoyées au navigateur des participants.
- **Sessions** : cookies `httpOnly`, `Secure`, `SameSite`, signés HMAC. Régénérer un code déconnecte la personne.
- **Admin** : mot de passe comparé en temps constant, 8 erreurs → blocage 5 minutes, session de 8 h. Vérification de
  l'origine des requêtes (anti-CSRF).
- En-têtes : `X-Frame-Options: DENY`, `noindex` (le site n'apparaît pas sur Google), `no-store` sur l'API.

**Limite à connaître (premier arrivé)** : tant qu'un prénom est libre, quelqu'un de malintentionné pourrait le choisir
avant son propriétaire et découvrir sa mission. Ça se voit tout de suite : le vrai propriétaire reçoit le message
« déjà associé·e à une autre adresse (ov•••@gmail.com) », et l'admin voit l'adresse utilisée. Dans ce cas, libérez le
prénom puis **réinitialisez le tirage**. Pour l'éviter complètement, pré-remplissez les adresses dans `/admin` avant de
partager le lien. L'organisateur peut lui aussi modifier une adresse ou utiliser un code de secours : confiez
l'admin à quelqu'un qui ne participe pas si vous voulez une confiance maximale.

---

## Architecture

```
├── supabase/schema.sql          # Tables, sécurité RLS, fonctions save_draw / reset_draw, participants
├── .env.example                 # Variables à renseigner
└── src/
    ├── app/
    │   ├── page.tsx             # Accueil (rendu serveur : prénoms, budget, date — rien de secret)
    │   ├── admin/page.tsx       # Espace organisateur (connexion ou tableau de bord)
    │   ├── layout.tsx           # Polices, métadonnées, aperçu de lien
    │   ├── opengraph-image.tsx  # Image d'aperçu WhatsApp / Messenger
    │   ├── globals.css          # Thème Tailwind, cadeau 3D CSS, effets
    │   └── api/
    │       ├── send-code/       # POST : vérifie l'e-mail et envoie un code à usage unique
    │       ├── reveal/          # POST : vérifie le code, ouvre la session, renvoie SA mission
    │       ├── me/              # GET  : mission de la personne connectée (retour sur le site)
    │       ├── logout/          # POST : déconnexion participant
    │       └── admin/           # login, logout, state, draw, settings, codes, participants, reset
    ├── components/
    │   ├── HomeClient.tsx       # Page d'accueil interactive
    │   ├── ParticipantPicker.tsx, CodeSheet.tsx, RevealOverlay.tsx
    │   ├── GiftBox.tsx          # Cadeau en 3D CSS (faces, couvercle, ruban, nœud)
    │   ├── Snowfall.tsx         # Neige (canvas, économe en batterie)
    │   ├── Garland.tsx, Countdown.tsx, Ticker.tsx
    │   └── admin/               # AdminLogin, AdminDashboard
    └── lib/                     # Serveur uniquement (sauf format.ts / types.ts)
        ├── supabase.ts          # Client Supabase avec clé secrète
        ├── draw.ts              # Algorithme de tirage
        ├── crypto.ts            # Codes, HMAC, jetons signés
        ├── mail.ts              # Envoi du code par e-mail (SMTP / nodemailer)
        ├── session.ts           # Cookies participant / admin
        ├── data.ts, mission.ts, http.ts
        └── format.ts, types.ts
```

Les fichiers de `src/lib` qui touchent aux secrets importent `server-only` : Next.js refuse de compiler si l'un d'eux
est importé par erreur dans du code navigateur.

---

## Dépannage

| Problème | Solution |
|---|---|
| Page blanche / « Erreur base de données » | Vérifier `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` dans Vercel, puis *Redeploy*. Vérifier que `schema.sql` a bien été exécuté. |
| « SESSION_SECRET doit contenir au moins 32 caractères » | Générer une valeur avec `openssl rand -base64 48`. |
| Impossible de se connecter à `/admin` | Vérifier `ADMIN_PASSWORD` dans Vercel (attention aux espaces), puis *Redeploy*. Après 8 erreurs, attendre 5 min. |
| « … déjà associé·e à une autre adresse » | Le prénom a été pris avec une autre adresse : vérifier dans `/admin`, puis **Libérer** si besoin. |
| « Cette adresse est déjà utilisée par un autre participant » | Cette adresse a déjà servi pour un autre prénom : utiliser une autre adresse, ou libérer l'autre prénom dans `/admin`. |
| « L'envoi d'e-mails n'est pas configuré » | Ajouter `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` dans Vercel puis *Redeploy*. |
| « L'e-mail n'a pas pu être envoyé » | Vérifier le mot de passe d'application Gmail (`SMTP_PASS`) et que la validation en 2 étapes est active. |
| Le mail n'arrive pas | Regarder dans les spams / « Promotions ». Vérifier l'adresse enregistrée. Sinon : code de secours. |
| Code perdu ou « Trop d'essais » | Bouton **Régénérer** sur la ligne de la personne (cela débloque aussi le compte). |
| Le projet Supabase est « paused » | Les projets gratuits se mettent en pause après 7 jours sans activité : cliquer sur **Restore** dans le tableau de bord Supabase. |
| Mauvaise heure dans le compte à rebours | La date saisie dans `/admin` utilise le fuseau horaire de l'appareil de l'organisateur ; l'affichage est en heure de Paris. |

Joyeux Noël et bonne prospection ! 🎄
