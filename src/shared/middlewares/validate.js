const AppError = require('../errors/AppError');

/**
 * Valide req[source] avec un schéma Joi.
 * - body : la valeur nettoyée remplace req.body
 * - query / params : en Express 5, req.query est en LECTURE SEULE ;
 *   on range donc la valeur nettoyée dans req.validated.query / req.validated.params
 */
module.exports = function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { value, error } = schema.validate(req[source] ?? {}, {
      abortEarly: false,   // toutes les erreurs d'un coup, pas seulement la première
      stripUnknown: true,  // supprime les champs non prévus (ex. role envoyé par un petit malin)
      convert: true,       // "2" -> 2 pour les nombres de req.query
    });

    if (error) {
      const details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
      // Paramètre d'URL invalide (/books/abc) : 400 ; données envoyées invalides : 422
      const status = source === 'params' ? 400 : 422;
      return next(new AppError('Données invalides', status, details));
    }

    req.validated = req.validated || {};
    req.validated[source] = value;
    if (source === 'body') req.body = value;
    next();
  };
};
