const authService = require('./auth.service');

// Le contrôleur traduit HTTP <-> service : il lit req, appelle le service, écrit res.
// Express 5 transmet automatiquement au errorHandler une erreur levée dans une fonction async.
async function login(req, res) {
  const result = await authService.login(req.body);
  res.json({ data: result });
}

async function me(req, res) {
  const user = await authService.me(req.user.id);
  res.json({ data: user });
}

module.exports = { login, me };
