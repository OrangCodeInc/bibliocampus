const AppError = require('../errors/AppError');

// Placé APRÈS toutes les routes : si on arrive ici, aucune route n'a répondu
module.exports = function notFound(req, res, next) {
  next(AppError.notFound(`Route introuvable : ${req.method} ${req.originalUrl}`));
};
