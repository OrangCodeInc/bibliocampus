const { app, request, setupDatabase, closeDatabase, authHeader } = require('./helpers');
const clock = require('../src/shared/utils/clock');

let ids;
let auth;

beforeAll(async () => {
  ids = await setupDatabase();
  auth = await authHeader();
});
afterAll(closeDatabase);
afterEach(() => jest.restoreAllMocks()); // on remet l'horloge réelle après chaque test

// On fige la date du jour pour des résultats reproductibles
const travelTo = (iso) => jest.spyOn(clock, 'now').mockReturnValue(new Date(iso));
const borrow = (memberRef, barcode) =>
  request(app).post('/api/loans').set('Authorization', auth).send({ member_id: String(ids.members[memberRef]), barcode });

describe('POST /api/loans : règles métier', () => {
  test('3e emprunt de Naresh accepté, retour prévu 14 jours plus tard', async () => {
    travelTo('2026-11-10T10:00:00Z');
    const res = await borrow(3, 'BIB-0005');
    expect(res.status).toBe(201);
    expect(res.body.data.due_at).toBe('2026-11-24');
    expect(res.body.data.returned_at).toBeNull();
    expect(res.body.data.member_id).toBe(String(ids.members[3]));
    expect(res.body.data.book_title).toBe('Eloquent JavaScript');
  });

  test('4e emprunt refusé : 3 emprunts en cours maximum (409)', async () => {
    const res = await borrow(3, 'BIB-0007');
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/3 emprunts/);
  });

  test('exemplaire déjà emprunté : 409', async () => {
    const res = await borrow(5, 'BIB-0001');
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/déjà emprunté/);
  });

  test('exemplaire perdu : 409', async () => {
    const res = await borrow(5, 'BIB-0011');
    expect(res.status).toBe(409);
  });

  test('exemplaire ou adhérent inexistant : 404', async () => {
    expect((await borrow(5, 'BIB-9999')).status).toBe(404);
    const res = await request(app).post('/api/loans').set('Authorization', auth)
      .send({ member_id: '64b000000000000000000000', barcode: 'BIB-0007' });
    expect(res.status).toBe(404);
  });

  test('deux emprunts simultanés du même exemplaire : un seul réussit (index unique partiel)', async () => {
    const [a, b] = await Promise.all([borrow(4, 'BIB-0013'), borrow(5, 'BIB-0013')]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
  });

  test('body incomplet : 422', async () => {
    const res = await request(app).post('/api/loans').set('Authorization', auth).send({ barcode: 'BIB-0007' });
    expect(res.status).toBe(422);
  });

  test('par book_id (formulaire de l\'interface web) : un exemplaire libre est choisi', async () => {
    const res = await request(app).post('/api/loans').set('Authorization', auth)
      .send({ member_id: String(ids.members[7]), book_id: String(ids.books[10]) });
    expect(res.status).toBe(201);
    expect(res.body.data.copy_barcode).toBe('BIB-0015'); // BIB-0014 est déjà emprunté
  });

  test('par book_id sans exemplaire libre : 409', async () => {
    const res = await request(app).post('/api/loans').set('Authorization', auth)
      .send({ member_id: String(ids.members[7]), book_id: String(ids.books[6]) });
    expect(res.status).toBe(409);
  });

  test('barcode ET book_id en même temps : 422', async () => {
    const res = await request(app).post('/api/loans').set('Authorization', auth)
      .send({ member_id: String(ids.members[7]), book_id: String(ids.books[10]), barcode: 'BIB-0015' });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/loans/:id/return : pénalité de 100 FCFA par jour', () => {
  let lateLoanId;

  test('la liste des retards contient l\'emprunt prévu le 3 novembre', async () => {
    travelTo('2026-11-10T10:00:00Z');
    const res = await request(app).get('/api/loans?status=late').set('Authorization', auth);
    expect(res.status).toBe(200);
    const late = res.body.data.find((l) => l.copy_barcode === 'BIB-0001');
    expect(late.penalty).toBe(700); // pénalité « si rendu aujourd'hui »
    expect(late).toBeDefined();
    lateLoanId = late.id;
  });

  test('rendu le 10 novembre, prévu le 3 : 7 jours, 700 FCFA', async () => {
    travelTo('2026-11-10T10:00:00Z');
    const res = await request(app).post(`/api/loans/${lateLoanId}/return`).set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.data.penalty).toBe(700);
    expect(res.body.data.returned_at).toBe('2026-11-10T10:00:00.000Z');
  });

  test('rendre deux fois : 409', async () => {
    const res = await request(app).post(`/api/loans/${lateLoanId}/return`).set('Authorization', auth);
    expect(res.status).toBe(409);
  });

  test('après le retour, l\'exemplaire peut être emprunté à nouveau', async () => {
    travelTo('2026-11-10T11:00:00Z');
    const res = await borrow(5, 'BIB-0001');
    expect(res.status).toBe(201);
  });

  test('sans jeton : 401', async () => {
    expect((await request(app).get('/api/loans')).status).toBe(401);
  });
});
