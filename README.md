# BlindBattle_HoriaFilip_Oumnia_Fatma

[![CI](https://github.com/horiaphilip/projet-blindbattle-horia-oumnia-fatma/actions/workflows/ci.yml/badge.svg)](https://github.com/horiaphilip/projet-blindbattle-horia-oumnia-fatma/actions/workflows/ci.yml)

**Application en ligne : https://blindbattle.onrender.com**

BlindBattle est un blind test multijoueur en direct. L'animateur lance une partie sur le grand écran, les joueurs la rejoignent depuis leur téléphone avec un QR code, écoutent un extrait Deezer de 30 secondes et répondent le plus vite possible. Le classement se met à jour en direct.

Équipe : Horia Filip Radulescu, Oumnia Hannouni, Fatma Mansour.

## Diagramme de composants

![Diagramme de composants](diagramme-composants.svg)

## Partie Angular

Application Angular 22 (composants standalone, signals, `@if` / `@for`) avec Angular Material et notre propre thème SCSS. Toutes les données viennent de notre API Spring Boot, et le temps réel passe par des Server-Sent Events.

### Fonctionnalités

**Accueil.** Scène 3D animée (Three.js, chargée à la demande) et accès direct pour rejoindre ou créer une partie.

![Accueil](docs/screenshots/accueil.png)

**Catalogue.** Thèmes Deezer regroupés par catégorie, difficulté Facile / Difficile, recherche d'artiste avec RxJS et aperçu des morceaux. Le détail est dans la section d'Oumnia plus bas.

![Catalogue](docs/screenshots/catalogue.png)

**Créer une partie.** Formulaire réactif : un thème ou un de mes quiz, difficulté, mode de réponse (choix rapide ou saisie libre), titre ou artiste à trouver, nombre de manches et durée.

![Nouvelle partie](docs/screenshots/nouvelle-partie.png)

**Écran de l'animateur** (`/host/:code`, pour le projecteur). Code et QR code de la partie, joueurs qui arrivent en direct, compte à rebours, compteur de réponses, révélation du morceau, puis podium et classement final.

![Lobby de l'animateur](docs/screenshots/hote-lobby.png)

![Manche côté animateur](docs/screenshots/hote-manche.png)

![Fin de partie côté animateur](docs/screenshots/hote-fin.png)

**Écran du joueur** (`/rejoindre`, puis `/jeu/:code`). Le joueur entre le code et un pseudo, sans créer de compte. Il répond avec les boutons A/B/C/D ou en tapant sa réponse, puis voit son résultat, ses points et son rang.

| Rejoindre | Manche | Fin de partie |
|---|---|---|
| ![Rejoindre](docs/screenshots/joueur-rejoindre.png) | ![Manche côté joueur](docs/screenshots/joueur-manche.png) | ![Fin côté joueur](docs/screenshots/joueur-fin.png) |

**Comptes.** Inscription et connexion avec validation, JWT ajouté par `authInterceptor`, pages protégées par `authGuard`, profil modifiable.

**Quiz personnels.** Liste de mes quiz, création et modification (`/quiz/:id/edit` avec `patchValue`), recherche de morceaux et lien de partage.

![Mes quiz](docs/screenshots/mes-quiz.png)

**Statistiques.** Profil avec statistiques, badges, historique des parties et graphique (ng2-charts), classement général paginé.

![Profil](docs/screenshots/profil.png)

![Classement](docs/screenshots/classement.png)

**Téléphone.** Toutes les pages s'adaptent au téléphone, avec un menu burger dans l'en-tête.

### Services et composants

- **Services** (tous les appels HTTP) : `AuthService`, `UserService`, `CatalogueService`, `QuizService`, `GameService`, `GameStreamService`, `StatsService`.
- **`GameStreamService`** transforme l'`EventSource` de la partie en `Observable`. Les écrans de jeu gardent l'état de la partie dans des `signal`.
- **Composants réutilisables** : `Navigation`, `ThemeCard`, `AudioPlayer`, `AnswerPad`, `Countdown`, `Scoreboard`, `Podium`, `ScoreChart`, `Pagination`, `HeroScene`.
- **Pipes** : `DurationPipe`, `PointsPipe`, `BadgeLabelPipe`.

### Routes

| Route | Page | Accès |
|---|---|---|
| `/` | Accueil | Public |
| `/catalogue` | Catalogue de thèmes | Public |
| `/connexion`, `/inscription` | Connexion, création de compte | Public |
| `/partie/nouvelle` | Créer une partie | `authGuard` |
| `/host/:code` | Écran de l'animateur | `authGuard` |
| `/rejoindre`, `/rejoindre/:code` | Rejoindre une partie (code du QR) | Public |
| `/jeu/:code` | Écran du joueur | Public (jeton de joueur) |
| `/mes-quiz` | Mes quiz | `authGuard` |
| `/quiz/nouveau`, `/quiz/:id/edit` | Créateur de quiz | `authGuard` |
| `/quiz/partage/:token` | Quiz partagé | Public |
| `/profil`, `/profil/:id` | Profil et statistiques | `authGuard` pour son propre profil |
| `/joueurs` | Liste des joueurs | Public |
| `/classement` | Classement général | Public |
| `**` | Page 404 | Public |

### Lancer le projet

Prérequis : Java 25, Node 22.

```bash
cd backend
./mvnw spring-boot:run
```

Le profil `local` utilise H2 et un broker Artemis embarqué, donc aucune installation n'est nécessaire.

```bash
cd frontend
npm install
ng serve
```

Ouvrir http://localhost:4200. Le proxy d'Angular (`proxy.conf.json`) envoie `/api` vers le backend sur le port 8080.

Avec Docker, toute la stack (PostgreSQL, Artemis, backend, Caddy) démarre avec `docker compose up --build` sur http://localhost.

### Tests

```bash
cd frontend && ng test
cd backend && ./mvnw test
```

GitHub Actions lance les tests du backend et du frontend à chaque push.

### Déploiement

L'application est déployée sur Render (`render.yaml` et `Dockerfile` à la racine). Un seul conteneur contient Caddy, qui sert l'application Angular et transmet `/api` à Spring Boot. Le front et l'API sont donc sur le même domaine HTTPS, sans CORS. La base PostgreSQL et le broker Artemis sont ceux fournis par l'école.

L'offre gratuite de Render met le service en veille après 15 minutes sans visite : le premier chargement prend alors environ une minute.

## Comptes, parties en direct et messagerie (Horia)

Cette partie gère les comptes, le déroulement d'une partie en direct et tous les échanges JMS : une réponse envoyée depuis un téléphone passe par le broker Artemis, est vérifiée, notée, puis le résultat revient en direct sur tous les écrans.

### Comptes et événement `USER_CREATED` : pattern Transactional Outbox

| Composant | Rôle |
|---|---|
| `UserService`, `UserController` | CRUD des comptes (`/api/users`), mot de passe haché avec BCrypt et jamais renvoyé. |
| `AuthService`, `TokenService`, `SecurityConfig` | Connexion (`/api/auth/login`), jeton JWT (HS256, 8 h), serveur sans session. Seul le propriétaire peut modifier ou supprimer son compte. |
| `OutboxService`, `OutboxRelay` | **Transactional Outbox** : l'événement est écrit dans la table `outbox_events` dans la même transaction que le compte. Le relais le publie sur la queue `user.events` toutes les secondes. |
| `UserEventListener`, `UserEventService` | Consommateur de `user.events` : crée le profil de statistiques, donne le badge de bienvenue et écrit le journal d'audit. |

**Pourquoi un outbox ?** Si l'envoi JMS se faisait directement dans le service, un broker indisponible ferait échouer l'inscription, ou un compte pourrait être créé sans que l'événement parte. Avec l'outbox, le compte et l'événement sont enregistrés ensemble : si le broker est arrêté, l'événement reste `PENDING` et part dès que le broker revient.

**Idempotence.** Chaque message porte un `eventId`. Les consommateurs l'enregistrent dans `processed_messages` et ignorent un message déjà traité, ce qui rend les redélivraisons sans effet.

### Le pipeline des réponses

Une réponse (`POST /api/games/{code}/answers`) renvoie tout de suite **202 Accepted**. Elle est envoyée sur la queue `game.commands` avec `JMSXGroupID` = code de la partie, ce qui garde l'ordre des messages d'une même partie.

| Pattern | Classe | Rôle |
|---|---|---|
| **Content-Based Router** | `GameCommandRouter` | Lit le type de commande (`SUBMIT_ANSWER`, `ROUND_TIMEOUT`, `NEXT_ROUND`) et l'envoie au bon `GameCommandHandler`. |
| **Message Filter** | `AnswerFilter` + `rules/` | Rejette les réponses d'un joueur inconnu, en retard, en double, sur une manche fermée ou une partie terminée. Chaque règle est une classe séparée. |
| **Content Enricher** | `AnswerEnricher` | Ajoute ce que le message ne contient pas : morceau attendu, bonne réponse, début de la manche, série du joueur. |
| **Aggregator** | `RoundAggregator` | Compte les réponses de la manche et la ferme dès que tous les joueurs ont répondu, sans attendre la fin du chrono. |
| **Splitter** | `ResultSplitter` | À la fin de la partie, découpe le résultat global en un message par joueur sur `player.results`, consommé par `PlayerResultListener` pour les statistiques et les badges. |

**Notation.** `ScoringService` donne jusqu'à 1000 points selon la rapidité, plus un bonus de série (jusqu'à +300). En saisie libre, `AnswerNormalizer` retire les accents, la ponctuation, « feat. », « Remastered »…, et `Levenshtein` accepte les petites fautes de frappe.

### Temps réel

Les événements de partie (`PLAYER_JOINED`, `GAME_STARTED`, `ROUND_STARTED`, `ANSWER_COUNT`, `ROUND_ENDED`, `GAME_FINISHED`) sont publiés après le commit sur le topic `game.events`. `GameEventListener` les reçoit et `SseBroadcaster` les envoie aux navigateurs abonnés à `GET /api/games/{code}/stream`, avec un `ping` toutes les 15 secondes. `RoundScheduler` programme la fin du chrono et la manche suivante.

**Endpoints :** `/api/users`, `/api/users/{id}/stats`, `/api/users/{id}/history`, `/api/auth/login`, `/api/games` (créer, rejoindre, démarrer, état, répondre, podium, flux SSE), `/api/leaderboard`, `/api/admin/outbox` et `/api/admin/audit-logs`. Les requêtes Bruno sont `backend/bruno/01` à `20`.

### Tests

- `UserApiTest`, `AuthApiTest`, `UserEventsTest` : CRUD, droits du propriétaire, outbox et consommateur de `USER_CREATED`.
- `GameApiTest`, `AnswerPipelineTest`, `GameStreamTest`, `GameResultsTest` : salon, démarrage, réponses en double ou en retard, fermeture anticipée d'une manche, flux SSE, podium et statistiques.
- Tests unitaires : `ScoringServiceTest`, `AnswerCheckersTest`, `AnswerNormalizerTest`, `LevenshteinTest`, `DistractorPickerTest`, `EventPublisherTest`, `SseBroadcasterTest`.

### Contribution d'Horia

- Mise en place du dépôt : squelette Spring Boot et Angular, profils `local` et `prod`, Docker Compose, collection Bruno, CI GitHub Actions.
- Comptes, authentification JWT, outbox et événement `USER_CREATED`.
- Moteur de partie : salon, manches, chrono, notation, pipeline JMS (Router, Filter, Enricher, Aggregator, Splitter), flux SSE, résultats et classement.
- Angular : accueil, inscription, profil, joueurs, création de partie, écrans de l'animateur et du joueur, thème visuel et menu mobile.
- Déploiement sur Render et README.

## Catalogue musical et intégration Deezer (Oumnia)

Cette partie fournit la musique du jeu : elle récupère les morceaux sur l'API publique Deezer, les garde en cache dans notre base et les propose sous forme de thèmes (Top France, Rap, Années 90, « 100% Stromae »…) que l'hôte choisit avant de lancer une partie.

### Intégration Deezer : pattern Message Translator

Le backend appelle l'API publique de Deezer (`https://api.deezer.com`, sans clé). Le navigateur ne contacte jamais Deezer directement.

| Composant | Rôle |
|---|---|
| `integration/deezer/DeezerClient` | Client HTTP (`RestClient`) : classements, playlists, recherche d'artistes et de morceaux, top d'un artiste, artistes similaires, détail d'un morceau. Les paramètres saisis par l'utilisateur passent par des templates d'URI, jamais par concaténation. |
| `DeezerTrack`, `DeezerArtist`, `DeezerAlbum`, `DeezerPage` | Records qui reprennent uniquement les champs utiles du JSON de Deezer. |
| `DeezerTrackTranslator` | **Message Translator** : convertit le format externe de Deezer en notre entité `TrackEntity`. |
| `service/TrackService` | Cache local des morceaux : un morceau déjà connu (même `deezerId`) est mis à jour, sinon il est inséré. |

**Pourquoi un Message Translator ?** Deezer est un système externe dont le format ne nous appartient pas. `DeezerTrackTranslator` est le seul endroit qui connaît ce format : le reste de l'application (partie, quiz, scores) ne manipule que `TrackEntity`. Si l'API de Deezer change, une seule classe est modifiée. Le translator gère aussi les données incomplètes (artiste ou album absent, rang ou durée manquants).

**Choix techniques :**
- **L'URL de l'extrait audio n'est pas stockée**, car les URL d'extraits Deezer expirent (paramètre `hdnea=exp=…`). Au début de chaque manche, `CatalogueService.freshPreview(deezerId)` redemande une URL valide à Deezer.
- **Cache Spring (`@Cacheable`)** sur les lectures Deezer (`deezer-charts`, `deezer-playlists`, `deezer-artists`, `deezer-artist-top`, `deezer-related`, `deezer-search`), pour ne pas rappeler Deezer à chaque affichage. Les réponses vides et le détail d'un morceau (`track(id)`) ne sont pas mis en cache.
- **Gestion des erreurs** : Deezer répond `200` avec `{"error": …}` en cas de problème, ce qui donne une liste vide, ou `DeezerTrackNotFound` → **404** pour un morceau. Une panne réseau ou une erreur HTTP donne `DeezerUnavailable` → **503** « Deezer est indisponible pour le moment ».

### Catalogue de thèmes

`ThemeCatalog` contient 10 thèmes fixes. Un thème peut regrouper plusieurs playlists Deezer, et les doublons sont retirés.

| id | Nom | Source Deezer |
|---|---|---|
| `soiree-etudiante` | Soirée étudiante | 3 playlists mélangées : « Rap Bangers » (10478084962), « RnB fr » (13647278461), « Hits du moment » (15734479821) |
| `chart-world` | Top Monde | playlist 3155776842 |
| `chart-fr` | Top France | playlist 1109890291 |
| `genre-rap` | Rap | playlist 1071669561 « Actu Rap » |
| `genre-rock` | Rock | playlist 3126664682 « Rock Road Trip » |
| `genre-pop` | Pop | playlist 1036183001 « Pop Essentials » |
| `genre-electro` | Électro | playlist 11233152384 « Dance Super Hits » |
| `decade-80` | Années 80 | playlist 8788889882 « Best Of British 80s » |
| `decade-90` | Années 90 | playlist 878989033 « 90s Hits » |
| `decade-2000` | Années 2000 | playlist 1977689462 « 00s Party Hits » |
| `artist-<id>` | 100% &lt;artiste&gt; | top 50 de l'artiste (thème créé à la volée) |

Les playlists ont été choisies pour avoir au moins 60 morceaux avec extrait, afin qu'une partie de 20 manches en mode Facile ait toujours assez de morceaux.

**Règle de difficulté.** `CatalogueService.pool(themeId, difficulty)` est la méthode utilisée par le moteur de jeu. Elle récupère les morceaux du thème, les enregistre via `TrackService`, garde seulement ceux qui ont un extrait, puis les trie par popularité (`rank` Deezer). **Facile** garde le tiers le plus populaire, **Difficile** garde le reste.

**Endpoints (publics) :**

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/themes` | Liste des thèmes avec leur pochette |
| GET | `/api/themes/{id}?difficulty=EASY\|HARD` | Morceaux jouables d'un thème pour une difficulté |
| GET | `/api/artists/search?q=` | Recherche d'artistes (au moins 2 caractères, sinon 400) |
| GET | `/api/artists/{id}/top` | Morceaux les plus populaires d'un artiste |
| GET | `/api/artists/{id}/related` | Artistes similaires |
| GET | `/api/tracks/search?q=` | Recherche de morceaux (utilisée par le créateur de quiz) |

Les morceaux renvoyés portent l'`id` de **notre** base, ce qui permet au créateur de quiz de les enregistrer. Les requêtes Bruno correspondantes sont `backend/bruno/30-themes.bru` à `35-recherche-morceaux.bru`.

### Page Angular « Catalogue »

Route `/catalogue`, onglet **« Jouer »** dans le menu.

- Les thèmes sont présentés en cartes, regroupées par catégorie (Soirée, Classements, Genres, Décennies).
- Choix de la difficulté **Facile / Difficile**.
- **Recherche d'artiste** : un `FormControl` avec RxJS (`debounceTime(300)`, `distinctUntilChanged`, `filter` sur au moins 2 caractères, `switchMap`). Chaque artiste trouvé devient un thème « 100% &lt;artiste&gt; ».
- Bouton **« Aperçu »** : affiche les 10 premiers morceaux du thème (pochette, titre, artiste, durée, badge « pas d'extrait »).
- Cliquer sur un thème ouvre **« Nouvelle partie »** avec le thème et la difficulté déjà sélectionnés.
- Composants et fichiers : `CatalogueService` (appels HTTP avec `HttpParams`), `ThemeCard` (`@Input` / `@Output`, réutilisé pour les artistes), `DurationPipe` (`95` → `1:35`). Toutes les données chargées de façon asynchrone sont des `signal`. La page s'adapte au téléphone (grille CSS de 1 à 2 colonnes).

### Tests

- **Backend (JUnit, sans accès réseau)** :
  - `DeezerClientTest` : `MockRestServiceServer` et réponses JSON au format Deezer dans `src/test/resources/deezer/`. Chaque méthode, réponse d'erreur Deezer et erreur 500 → `DeezerUnavailable`.
  - `DeezerTrackTranslatorTest` : conversion des champs et gestion des données manquantes.
  - `TrackServiceTest` : un même morceau enregistré deux fois ne crée qu'une ligne et met à jour son rang.
  - `CatalogueApiTest` : MockMvc avec Deezer simulé. Liste des thèmes, règle Facile/Difficile, exclusion des morceaux sans extrait, thème artiste, thème « Soirée étudiante » sans doublons, 404, 400 et 503.
- **Frontend (Karma)** : `catalogue-service.spec.ts` (URL et paramètres), `theme-card.spec.ts`, `duration-pipe.spec.ts`, `catalogue.spec.ts` (affichage des thèmes, une seule requête de recherche après 300 ms avec `fakeAsync`, aperçu limité à 10 morceaux, navigation vers « Nouvelle partie »).

### Contribution d'Oumnia

- Intégration de l'API Deezer et pattern **Message Translator** (`DeezerClient`, `DeezerTrackTranslator`, cache des morceaux `TrackService`, cache Spring).
- Catalogue de thèmes côté backend : choix et vérification des playlists, thème « Soirée étudiante » multi-playlists, règle de difficulté, endpoints `/themes`, `/artists`, `/tracks/search`, requêtes Bruno.
- Page Angular « Catalogue » : cartes de thèmes, recherche d'artiste, aperçu des morceaux, lien vers la création de partie.
- Tests backend et frontend de ces fonctionnalités.

## Quiz personnels, statistiques et comptes côté Angular (Fatma)

Cette partie permet à un utilisateur connecté de créer ses propres quiz musicaux, de suivre ses statistiques et de se comparer aux autres joueurs.

### Quiz personnels (backend)

| Composant | Rôle |
|---|---|
| `QuizEntity`, `QuizTrackEntity` | Un quiz appartient à un utilisateur et contient jusqu'à 50 morceaux dans un ordre choisi. Chaque quiz a un jeton de partage (`UUID`). |
| `QuizService`, `QuizController` | CRUD des quiz (`/api/quizzes`). Seul le propriétaire modifie ou supprime son quiz. Un quiz privé n'est visible que par son propriétaire, un quiz public par tout le monde. |
| `GET /api/quizzes/shared/{token}` | Lecture d'un quiz par son lien de partage, sans compte. |

Les morceaux en double sont retirés en gardant le premier, un morceau inconnu donne une erreur 404, et un morceau sans extrait est signalé pour que le créateur le remplace. Un quiz peut ensuite servir de source pour une partie à la place d'un thème. Les requêtes Bruno sont `backend/bruno/50` à `55`.

### Pages Angular

- **Connexion et inscription** : formulaires réactifs avec validation (email, mot de passe de 8 caractères minimum, confirmation identique avec le validateur `passwordsMatch`). `AuthService` garde l'utilisateur dans un `signal` et le jeton dans le `localStorage`.
- **`authInterceptor`** ajoute le jeton JWT à chaque requête et déconnecte l'utilisateur si l'API répond 401. **`authGuard`** protège les pages réservées aux comptes.
- **Mes quiz** (`/mes-quiz`) : liste des quiz, modification, suppression et copie du lien de partage.
- **Créateur de quiz** (`/quiz/nouveau`, `/quiz/:id/edit`) : formulaire réactif avec un `FormArray` de morceaux, recherche de morceaux avec RxJS (`debounceTime`, `switchMap`) et `patchValue` pour charger un quiz existant.
- **Quiz partagé** (`/quiz/partage/:token`) : page publique ouverte depuis le lien de partage.
- **Profil** : statistiques, badges, graphique des derniers scores (`ScoreChart` avec ng2-charts) et historique des parties.
- **Classement** (`/classement`) : podium et tableau paginé avec le composant réutilisable `Pagination`.

### Tests

- **Backend** : `QuizApiTest` (création, doublons, droits du propriétaire, quiz privé et public, lien de partage, validation, morceau inconnu ou sans extrait).
- **Frontend (Karma)** : `auth-service.spec.ts`, `auth-guard.spec.ts`, `auth-interceptor.spec.ts`, `quiz-service.spec.ts`, `stats-service.spec.ts`, et les specs des pages et composants (connexion, inscription, mes quiz, créateur de quiz, profil, classement, pagination, graphique).

### Contribution de Fatma

- CRUD des quiz côté backend, avec les règles de propriété et de visibilité, le lien de partage, les tests et les requêtes Bruno.
- Authentification côté Angular : `AuthService`, `authInterceptor`, `authGuard`, pages de connexion et d'inscription, navigation selon le compte.
- Pages Mes quiz, créateur de quiz et quiz partagé.
- Pages de statistiques : profil avec graphique et historique, classement paginé.
