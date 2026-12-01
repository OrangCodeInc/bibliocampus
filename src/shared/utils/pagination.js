// Calcule skip/limit à partir de page/limit déjà validés par Joi
function paginate({ page = 1, limit = 20 }) {
  return { page, limit, skip: (page - 1) * limit };
}

function pageMeta({ page, limit }, total) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}

// Échappe les caractères spéciaux avant de construire une RegExp avec une saisie utilisateur
// (sinon « .* » ou « (a+)+$ » deviennent des motifs, voire un déni de service)
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { paginate, pageMeta, escapeRegex };
