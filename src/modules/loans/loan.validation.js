const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

const list = Joi.object({
  status: Joi.string().valid('active', 'late', 'returned'),
  member_id: objectId,
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

// On emprunte soit un exemplaire précis (barcode, au guichet avec la douchette),
// soit « un exemplaire libre de ce livre » (book_id, comme le formulaire de l'interface JavaScript).
const create = Joi.object({
  member_id: objectId.required(),
  barcode: Joi.string().trim().max(20),
  book_id: objectId,
}).xor('barcode', 'book_id'); // l'un OU l'autre, pas les deux, pas aucun

module.exports = { list, create };
