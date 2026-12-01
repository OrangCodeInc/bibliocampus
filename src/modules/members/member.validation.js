const Joi = require('joi');

const list = Joi.object({
  q: Joi.string().trim().max(80),
  level: Joi.string().valid('L1', 'L2', 'L3', 'M1', 'M2', 'staff'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const create = Joi.object({
  member_number: Joi.string().trim().max(20).required(),
  first_name: Joi.string().trim().min(1).max(80).required(),
  last_name: Joi.string().trim().min(1).max(80).required(),
  // tlds: { allow: false } : sinon Joi refuse les domaines hors liste IANA, comme « .test » du seed
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(150).required(),
  phone: Joi.string().pattern(/^\d{8,10}$/).messages({ 'string.pattern.base': 'Le téléphone doit contenir 8 à 10 chiffres' }),
  level: Joi.string().valid('L1', 'L2', 'L3', 'M1', 'M2', 'staff').required(),
});

const update = create.fork(['member_number', 'first_name', 'last_name', 'email', 'level'], (s) => s.optional()).min(1);

module.exports = { list, create, update };
