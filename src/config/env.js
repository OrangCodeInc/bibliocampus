// Lecture et vérification de la configuration (une seule fois, au démarrage)
require('dotenv').config({ quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) {
  // On préfère planter tout de suite plutôt que tourner avec un secret vide
  throw new Error(`Variables d'environnement manquantes : ${missing.join(', ')} (voir .env.example)`);
}

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5500').split(',').map((o) => o.trim()),
};
