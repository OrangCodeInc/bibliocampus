const mongoose = require('mongoose');
const AppError = require('../errors/AppError');

// Traduit les erreurs techniques connues en AppError lisibles par le client
function normalize(err) {
  if (err instanceof AppError) return err;

  // JSON mal formé envoyé par le client (levé par express.json())
  if (err.type === 'entity.parse.failed') return AppError.badRequest('Corps de requête JSON invalide');
  if (err.type === 'entity.too.large') return new AppError('Corps de requête trop volumineux', 413);

  // Identifiant MongoDB invalide : /books/123 au lieu d'un ObjectId de 24 caractères
  if (err instanceof mongoose.Error.CastError) return AppError.badRequest(`Identifiant invalide : ${err.value}`);

  // Règle du schéma non respectée
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError('Données invalides', 422, details);
  }

  // Index unique violé (isbn, email, code-barres, exemplaire déjà emprunté…)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'champ';
    return AppError.conflict(`Valeur déjà utilisée pour « ${field} »`);
  }

  return null; // erreur inattendue
}

// Un middleware d'erreur Express a EXACTEMENT 4 paramètres (même si next n'est pas utilisé)
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  const known = normalize(err);

  if (!known) {
    // Bug ou panne : on journalise tout côté serveur, mais on ne montre rien au client
    if (process.env.NODE_ENV !== 'test') console.error(err);
    return res.status(500).json({ status: 'error', message: 'Erreur interne du serveur' });
  }

  const body = { status: known.status, message: known.message };
  if (known.details) body.details = known.details;
  res.status(known.statusCode).json(body);
};
