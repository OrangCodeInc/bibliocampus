const { app, request, setupDatabase, closeDatabase, authHeader } = require('./helpers');

let ids;
let auth;

beforeAll(async () => {
  ids = await setupDatabase();
  auth = await authHeader();
});
afterAll(closeDatabase);

test('GET /api/members exige une connexion', async () => {
  expect((await request(app).get('/api/members')).status).toBe(401);
});

test('GET /api/members?level=L2 : filtre par niveau', async () => {
  const res = await request(app).get('/api/members?level=L2').set('Authorization', auth);
  expect(res.status).toBe(200);
  expect(res.body.data.map((m) => m.member_number).sort()).toEqual(['BC-2027-002', 'BC-2027-003']);
});

test('GET /api/members/:id : nombre d\'emprunts en cours', async () => {
  const res = await request(app).get(`/api/members/${ids.members[3]}`).set('Authorization', auth);
  expect(res.body.data.active_loans).toBe(2);
});

test('POST /api/members : création, puis email en double (409)', async () => {
  const member = {
    member_number: 'BC-2027-099', first_name: 'Mawuli', last_name: 'Agossou',
    email: 'Mawuli.Agossou@campus.test', phone: '0197000099', level: 'L1',
  };
  const res = await request(app).post('/api/members').set('Authorization', auth).send(member);
  expect(res.status).toBe(201);
  expect(res.body.data.email).toBe('mawuli.agossou@campus.test');

  const dup = await request(app).post('/api/members').set('Authorization', auth)
    .send({ ...member, member_number: 'BC-2027-100' });
  expect(dup.status).toBe(409);
});

test('POST /api/members : téléphone invalide (422) et champ « role » ignoré', async () => {
  const res = await request(app).post('/api/members').set('Authorization', auth).send({
    member_number: 'BC-2027-101', first_name: 'A', last_name: 'B', email: 'ab@campus.test',
    phone: '12', level: 'L1', role: 'admin',
  });
  expect(res.status).toBe(422);
  expect(res.body.details).toEqual([{ field: 'phone', message: 'Le téléphone doit contenir 8 à 10 chiffres' }]);
});
