const request = require('supertest');
const mongoose = require('mongoose');
const createApp = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const { seedDatabase } = require('../src/database/seed');

const app = createApp();

// À appeler dans beforeAll : connexion + données de démonstration toutes neuves
async function setupDatabase() {
  if (mongoose.connection.readyState === 0) await connectDatabase(process.env.MONGODB_URI);
  return seedDatabase();
}

async function closeDatabase() {
  await mongoose.disconnect();
}

// Se connecte avec un compte du seed et renvoie l'en-tête Authorization prêt à l'emploi
async function authHeader(email = 'biblio@biblio.test') {
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Biblio2027!' });
  return `Bearer ${res.body.data.token}`;
}

module.exports = { app, request, setupDatabase, closeDatabase, authHeader };
