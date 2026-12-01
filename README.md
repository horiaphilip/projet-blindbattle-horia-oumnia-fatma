# BlindBattle_HoriaFilip_Oumnia_Fatma




![Diagramme de composants](diagramme-composants.svg)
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