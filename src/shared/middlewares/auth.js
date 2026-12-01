const jwt = require('jsonwebtoken');
const config = require('../../config/env');
const AppError = require('../errors/AppError');

// Vérifie le jeton « Authorization: Bearer <token> » et remplit req.user
function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(AppError.unauthorized('Jeton manquant (en-tête Authorization: Bearer <token>)'));
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Jeton expiré' : 'Jeton invalide';
    next(AppError.unauthorized(message));
  }
}

// À utiliser APRÈS requireAuth : requireRole('admin')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(AppError.forbidden(`Réservé au rôle : ${roles.join(' ou ')}`));
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
