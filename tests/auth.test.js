const { app, request, setupDatabase, closeDatabase, authHeader } = require('./helpers');

beforeAll(setupDatabase);
afterAll(closeDatabase);

describe('POST /api/auth/login', () => {
  test('connexion réussie : jeton + utilisateur SANS mot de passe', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@biblio.test', password: 'Biblio2027!' });

    expect(res.status).toBe(200);
    expect(res.body.data.token.split('.')).toHaveLength(3);
    expect(res.body.data.user).toMatchObject({ email: 'admin@biblio.test', role: 'admin' });
    expect(res.body.data.user.password_hash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('$2b$');
  });

  test('mauvais mot de passe : 401 et message neutre', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@biblio.test', password: 'mauvais' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Email ou mot de passe incorrect');
  });

  test('email inconnu : même 401 (on ne révèle pas les comptes existants)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'inconnu@biblio.test', password: 'Biblio2027!' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Email ou mot de passe incorrect');
  });

  test('injection NoSQL { $ne: null } : refusée par la validation (422)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(422);
    expect(res.body.details.map((d) => d.field)).toEqual(expect.arrayContaining(['email', 'password']));
  });

  test('JSON mal formé : 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  test('sans jeton : 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('jeton falsifié : 401', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Jeton invalide');
  });

  test('avec jeton : renvoie le profil sans mot de passe', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', await authHeader());
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: 'biblio@biblio.test', role: 'librarian' });
    expect(res.body.data.password_hash).toBeUndefined();
  });
});
