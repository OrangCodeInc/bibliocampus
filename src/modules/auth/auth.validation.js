const Joi = require('joi');

// Joi.string() refuse un objet : { "email": { "$ne": null } } est rejeté AVANT d'atteindre la base
// tlds: { allow: false } : Joi refuse sinon les domaines hors liste IANA, comme « .test » du seed
const login = Joi.object({
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(150).required(),
  password: Joi.string().min(1).max(100).required(),
});

module.exports = { login };
