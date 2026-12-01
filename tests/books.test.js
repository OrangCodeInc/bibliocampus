const { app, request, setupDatabase, closeDatabase, authHeader } = require('./helpers');

let ids;
let librarian;
let admin;

beforeAll(async () => {
  ids = await setupDatabase();
  librarian = await authHeader('biblio@biblio.test');
  admin = await authHeader('admin@biblio.test');
});
afterAll(closeDatabase);

describe('Lecture du catalogue (public)', () => {
  test('GET /api/books : liste paginée', async () => {
    const res = await request(app).get('/api/books?limit=4&page=1');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
    expect(res.body.meta).toEqual({ page: 1, limit: 4, total: 10, pages: 3 });
  });

  test('format attendu par l\'interface web (noms du schéma SQL)', async () => {
    const res = await request(app).get('/api/books?q=Eloquent');
    expect(res.body.data[0]).toEqual({
      id: String(ids.books[4]),
      isbn: '978-1-59327-950-9',
      title: 'Eloquent JavaScript',
      published_year: 2018,
      category_id: String(ids.categories[3]),
      category: 'JavaScript',
      authors: ['Marijn Haverbeke'],
      copies_total: 3,
      available_copies: 2,
    });
  });

  test('GET /api/books?q=javascript : recherche insensible à la casse', async () => {
    const res = await request(app).get('/api/books?q=javascript');
    expect(res.body.data.map((b) => b.title)).toEqual(['Eloquent JavaScript']);
  });

  test('recherche avec caractères spéciaux : pas de plantage (regex échappée)', async () => {
    const res = await request(app).get('/api/books?q=' + encodeURIComponent('(a+)+$'));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  test('GET /api/books?available=false : livres sans exemplaire disponible', async () => {
    const res = await request(app).get('/api/books?available=false');
    // 6 et 8 : seul exemplaire emprunté ; 7 : un emprunté, un perdu
    expect(res.body.data.map((b) => b.isbn).sort()).toEqual(['978-1-49195-020-7', '978-2-10-079142-3', '978-2-10-079143-0']);
    expect(res.body.meta.total).toBe(3);
  });

  test('limit trop grand : 422', async () => {
    const res = await request(app).get('/api/books?limit=1000');
    expect(res.status).toBe(422);
  });

  test('GET /api/books/:id : auteurs, catégorie et disponibilité des exemplaires', async () => {
    const res = await request(app).get(`/api/books/${ids.books[4]}`); // Eloquent JavaScript
    expect(res.status).toBe(200);
    expect(res.body.data.category).toBe('JavaScript');
    expect(res.body.data.parent_category).toBe('Web');
    expect(res.body.data.authors).toEqual(['Marijn Haverbeke']);
    const availability = Object.fromEntries(res.body.data.copies.map((c) => [c.barcode, c.available]));
    expect(availability).toEqual({ 'BIB-0005': true, 'BIB-0006': false, 'BIB-0007': true });
    expect(res.body.data.available_copies).toBe(2);
  });

  test('identifiant mal formé : 400 ; identifiant inexistant : 404', async () => {
    expect((await request(app).get('/api/books/123')).status).toBe(400);
    expect((await request(app).get('/api/books/64b000000000000000000000')).status).toBe(404);
  });
});

describe('Écriture du catalogue (protégée)', () => {
  const newBook = () => ({
    isbn: '978-2-0000-2027-1',
    title: 'Node.js à Cotonou',
    published_year: 2026,
    category_id: String(ids.categories[3]),
    author_ids: [String(ids.authors[8])],
  });

  test('sans jeton : 401', async () => {
    const res = await request(app).post('/api/books').send(newBook());
    expect(res.status).toBe(401);
  });

  test('données invalides : 422 avec le détail des champs', async () => {
    const res = await request(app).post('/api/books').set('Authorization', librarian).send({ title: '' });
    expect(res.status).toBe(422);
    expect(res.body.details.map((d) => d.field)).toEqual(expect.arrayContaining(['isbn', 'title', 'category_id']));
  });

  test('création : 201 + en-tête Location', async () => {
    const res = await request(app).post('/api/books').set('Authorization', librarian).send(newBook());
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/books/${res.body.data.id}`);
    expect(res.body.data.authors).toEqual(['Aïcha Dossou']);
  });

  test('PUT : modification partielle, les auteurs sont conservés', async () => {
    const res = await request(app).put(`/api/books/${ids.books[10]}`).set('Authorization', librarian).send({ published_year: 2025 });
    expect(res.status).toBe(200);
    expect(res.body.data.published_year).toBe(2025);
    expect(res.body.data.authors).toEqual(['Aïcha Dossou', 'Koffi Agbo']);
  });

  test('ISBN déjà utilisé : 409', async () => {
    const res = await request(app).post('/api/books').set('Authorization', librarian).send(newBook());
    expect(res.status).toBe(409);
  });

  test('ajout d\'un exemplaire, puis code-barres en double : 409', async () => {
    const url = `/api/books/${ids.books[9]}/copies`;
    const ok = await request(app).post(url).set('Authorization', librarian).send({ barcode: 'BIB-0100' });
    expect(ok.status).toBe(201);
    expect(ok.body.data.copies).toHaveLength(2);
    const dup = await request(app).post(url).set('Authorization', librarian).send({ barcode: 'BIB-0001' });
    expect(dup.status).toBe(409);
  });

  test('suppression : 403 pour un bibliothécaire, 409 si exemplaire emprunté, 204 sinon', async () => {
    expect((await request(app).delete(`/api/books/${ids.books[3]}`).set('Authorization', librarian)).status).toBe(403);
    expect((await request(app).delete(`/api/books/${ids.books[1]}`).set('Authorization', admin)).status).toBe(409);
    expect((await request(app).delete(`/api/books/${ids.books[3]}`).set('Authorization', admin)).status).toBe(204);
    expect((await request(app).get(`/api/books/${ids.books[3]}`)).status).toBe(404);
  });
});

test('route inconnue : 404 JSON', async () => {
  const res = await request(app).get('/api/nimporte');
  expect(res.status).toBe(404);
  expect(res.body.status).toBe('fail');
});
