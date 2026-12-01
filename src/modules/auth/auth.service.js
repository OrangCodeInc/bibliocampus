const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config/env');
const AppError = require('../../shared/errors/AppError');
const User = require('../users/user.model');

async function login({ email, password }) {
  // password_hash est en select:false : on le demande explicitement, ici seulement.
  // sanitizeFilter : 2e ceinture de sécurité contre l'injection NoSQL ({ "$ne": null } devient
  // une simple valeur à comparer). La 1re ceinture est Joi, qui exige une chaîne.
  const user = await User.findOne({ email }).setOptions({ sanitizeFilter: true }).select('+password_hash');

  // Même message si l'email n'existe pas ou si le mot de passe est faux :
  // on ne révèle pas quels emails sont inscrits.
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw AppError.unauthorized('Email ou mot de passe incorrect');

  const token = jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  // On construit la réponse champ par champ : password_hash ne peut pas « fuiter »
  return { token, user: { id: String(user._id), email: user.email, role: user.role } };
}

async function me(userId) {
  const user = await User.findById(userId);
  if (!user) throw AppError.unauthorized('Compte introuvable');
  return user;
}

module.exports = { login, me };
