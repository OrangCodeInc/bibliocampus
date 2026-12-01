// Erreur « prévue » : on connaît le code HTTP et le message à renvoyer au client
class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.status = statusCode < 500 ? 'fail' : 'error';
    this.details = details;
  }

  static badRequest(message, details) { return new AppError(message, 400, details); }
  static unauthorized(message = 'Authentification requise') { return new AppError(message, 401); }
  static forbidden(message = 'Accès refusé') { return new AppError(message, 403); }
  static notFound(message = 'Ressource introuvable') { return new AppError(message, 404); }
  static conflict(message) { return new AppError(message, 409); }
}

module.exports = AppError;
