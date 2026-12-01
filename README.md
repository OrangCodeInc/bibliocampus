# BiblioCampus

API REST de la bibliothèque d'un campus (livres, adhérents, emprunts, pénalités de retard), écrite avec **Node.js, Express 5 et Mongoose**.

BiblioCampus sert de support aux **cours officiels OrangCode** sur [community.orangcode.com](https://community.orangcode.com) : Docker, mise en production, CI/CD et cloud. D'un cours à l'autre, c'est la même application que l'on met dans des conteneurs, que l'on déploie, puis que l'on automatise.

> **Origine.** Cette application est issue du **cours Node.js de Doctor Mavix**, publié gratuitement sur community.orangcode.com. Si vous voulez comprendre comment elle est écrite, ligne par ligne, c'est ce cours qu'il faut suivre. Vous n'avez pas besoin de l'avoir suivi pour utiliser ce dépôt.

Les noms de champs suivent un schéma de type SQL (`published_year`, `member_id`, `due_at`, `returned_at`…).

## Prérequis

- Node.js 20 ou plus récent (testé avec Node 22).
- MongoDB 7 en local, ou dans Docker :

```bash
docker run -d --name biblio-mongo -p 27017:27017 mongo:7
```

## Lancer l'API

```bash
npm install
cp .env.example .env        # puis remplacez JWT_SECRET par une vraie chaîne aléatoire
npm run seed                # vide la base puis insère les données de démonstration
npm run dev                 # redémarre à chaque modification (node --watch)
```

L'API répond sur `http://localhost:3000/api`. Comptes de démonstration : `admin@biblio.test` (admin) et `biblio@biblio.test` (librarian), mot de passe `Biblio2027!`.

## Lancer les tests

Les tests utilisent une base **séparée** (`biblio_campus_test`), vidée et remplie à chaque fichier de test.

```bash
npm test
# MongoDB sur un autre port ? 
MONGODB_URI_TEST=mongodb://127.0.0.1:27019/biblio_campus_test npm test
```

> **Pourquoi `--experimental-vm-modules` dans le script de test ?** Le pilote MongoDB récent charge le module `os` avec un `import()` dynamique, que Jest n'accepte qu'avec cette option. Le message `ExperimentalWarning: VM Modules…` est normal.

## Les routes

| Méthode | Route | Accès | Rôle |
|---|---|---|---|
| POST | `/api/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | connecté | profil du compte connecté |
| GET | `/api/books?q=&category_id=&available=&page=&limit=` | public | catalogue paginé (20 par défaut, 100 max), recherche titre/ISBN |
| GET | `/api/books/:id` | public | livre + auteurs + catégorie + exemplaires (`available`) |
| POST | `/api/books` | connecté | `{ isbn, title, published_year, category_id, author_ids }` |
| PUT | `/api/books/:id` | connecté | modification partielle |
| DELETE | `/api/books/:id` | admin | refusé (409) si un exemplaire est emprunté |
| POST | `/api/books/:id/copies` | connecté | ajoute un exemplaire `{ barcode, state }` |
| GET | `/api/members?q=&level=` | connecté | adhérents paginés |
| GET | `/api/members/:id` | connecté | adhérent + `active_loans` |
| POST / PUT | `/api/members`, `/api/members/:id` | connecté | création / modification |
| GET | `/api/loans?status=active\|late\|returned&member_id=` | connecté | emprunts paginés |
| POST | `/api/loans` | connecté | `{ member_id, barcode }` ou `{ member_id, book_id }` : 3 emprunts max, exemplaire libre et non perdu |
| POST | `/api/loans/:id/return` | connecté | retour + pénalité de 100 FCFA par jour de retard |

Exemple avec `curl` :

```bash
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"biblio@biblio.test","password":"Biblio2027!"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.token')
curl -s "localhost:3000/api/loans?status=late" -H "Authorization: Bearer $TOKEN"
```

## Format des réponses

```json
GET /api/books?q=Eloquent
{
  "data": [
    { "id": "…", "isbn": "978-1-59327-950-9", "title": "Eloquent JavaScript", "published_year": 2018,
      "category_id": "…", "category": "JavaScript", "authors": ["Marijn Haverbeke"],
      "copies_total": 3, "available_copies": 2 }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
}
```

Une liste renvoie `{ data, meta }`, un élément `{ data }`, une erreur `{ status, message, details? }`. Un emprunt : `{ id, book_id, member_id, copy_barcode, loaned_at, due_at: "2026-11-24", returned_at, penalty, book_title, member_name }`.

## Organisation du code

```
src/
  app.js                 construit l'application (utilisé par server.js ET par les tests)
  server.js              connexion MongoDB + app.listen
  routes.js              un préfixe par module
  config/                env.js (vérifie .env), database.js
  database/              seed-data.js (données de démonstration), seed.js
  shared/
    errors/AppError.js
    middlewares/         auth, validate (Joi), notFound, errorHandler
    utils/               clock (horloge testable), penalty (règles de dates), pagination, schemaOptions
  modules/
    auth/  books/  members/  loans/  catalog/  users/
      *.routes.js        URL + middlewares -> contrôleur
      *.controller.js    lit req, appelle le service, écrit res
      *.service.js       règles métier (aucune notion de req/res)
      *.model.js         schéma Mongoose
      *.validation.js    schémas Joi
tests/                   Jest + supertest
```

## Choix de modélisation

- Six collections : catégories, auteurs, livres, adhérents, emprunts, comptes.
- **Exemplaires imbriqués** dans le livre (`copies: [copySchema]`) : peu nombreux, toujours affichés avec le livre.
- **Auteurs et catégorie référencés** (`category_id`, `author_ids` + `populate`) : partagés entre plusieurs livres.
- **Emprunts dans leur propre collection** : nombreux, historique sans limite, interrogés seuls.
- La règle « un exemplaire n'est emprunté qu'une fois à la fois » est garantie par un **index unique partiel** sur `copy_barcode` quand `returned_at` est `null`.
- La pénalité est **stockée** au retour (champ `penalty`).
