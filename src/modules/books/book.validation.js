const Joi = require('joi');

const objectId = Joi.string().hex().length(24);
const currentYear = new Date().getFullYear();

const list = Joi.object({
  q: Joi.string().trim().max(100),
  category_id: objectId,
  available: Joi.boolean(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const create = Joi.object({
  isbn: Joi.string().trim().pattern(/^[0-9-]{10,17}$/).required(),
  title: Joi.string().trim().min(1).max(200).required(),
  published_year: Joi.number().integer().min(1400).max(currentYear + 1),
  category_id: objectId.required(),
  author_ids: Joi.array().items(objectId).unique().default([]),
});

// En modification, tout est facultatif mais au moins un champ est exigé
const update = create.fork(['isbn', 'title', 'category_id'], (s) => s.optional())
  .keys({ author_ids: Joi.array().items(objectId).unique() }) // pas de valeur par défaut ici
  .min(1);

const addCopy = Joi.object({
  barcode: Joi.string().trim().max(20).required(),
  state: Joi.string().valid('neuf', 'bon', 'abime', 'perdu').default('neuf'),
  acquired_at: Joi.date().iso(),
});

module.exports = { list, create, update, addCopy };
