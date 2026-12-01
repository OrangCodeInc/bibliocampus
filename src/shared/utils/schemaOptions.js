// Options communes à tous les schémas.
// - Les noms de champs reprennent ceux du schéma SQL commun (published_year, due_at…) :
//   l'interface JavaScript fonctionne avec les deux versions de l'API.
// - Sortie JSON : id au lieu de _id, pas de __v, et JAMAIS de password_hash.
// eslint-disable-next-line no-unused-vars
function transform(doc, ret) {
  const { _id, __v, password_hash, ...rest } = ret; // déstructuration + rest (chapitre 2)
  return _id === undefined ? rest : { id: String(_id), ...rest };
}

module.exports = {
  toJSON: { transform },
  // created_at / updated_at comme dans le schéma SQL (au lieu de createdAt / updatedAt)
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
};
