// Construit l'application Express SANS la démarrer : server.js écoute un port,
// les tests (supertest) utilisent directement l'objet app.
const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const routes = require('./routes');
const notFound = require('./shared/middlewares/notFound');
const errorHandler = require('./shared/middlewares/errorHandler');

function createApp() {
  const app = express();

  app.disable('x-powered-by');                     // ne pas annoncer « Express » aux curieux
  app.use(cors({ origin: config.corsOrigins }));    // seule l'interface JavaScript peut appeler l'API depuis un navigateur
  app.use(express.json({ limit: '100kb' }));       // 100 Ko suffisent largement (2026 : 2 Go, beaucoup trop)

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api', routes);

  app.use(notFound);      // après toutes les routes
  app.use(errorHandler);  // en tout dernier
  return app;
}

module.exports = createApp;
