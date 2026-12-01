const config = require('./config/env');
const { connectDatabase } = require('./config/database');
const createApp = require('./app');

async function start() {
  await connectDatabase(config.mongoUri);
  console.log('MongoDB connecté');

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`API BiblioCampus (Mongoose) sur http://localhost:${config.port}/api`);
  });
}

start().catch((err) => {
  console.error('Démarrage impossible :', err.message);
  process.exit(1);
});
