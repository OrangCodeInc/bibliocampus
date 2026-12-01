const mongoose = require('mongoose');

// Un champ inconnu dans un filtre (faute de frappe, champ envoyé par un client malveillant)
// provoque une erreur au lieu d'être retiré en silence (ce qui pourrait renvoyer TOUT la collection)
mongoose.set('strictQuery', 'throw');

async function connectDatabase(uri) {
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectDatabase, disconnectDatabase };
