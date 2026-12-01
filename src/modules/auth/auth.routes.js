const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../shared/middlewares/validate');
const { requireAuth } = require('../../shared/middlewares/auth');
const schemas = require('./auth.validation');
const controller = require('./auth.controller');

const router = express.Router();

// Aperçu du rate limiting : 10 tentatives de connexion par IP et par quart d'heure
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { status: 'fail', message: 'Trop de tentatives, réessayez plus tard' },
});

router.post('/login', loginLimiter, validate(schemas.login), controller.login);
router.get('/me', requireAuth, controller.me);

module.exports = router;
