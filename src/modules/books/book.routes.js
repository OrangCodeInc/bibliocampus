const express = require('express');
const validate = require('../../shared/middlewares/validate');
const { requireAuth, requireRole } = require('../../shared/middlewares/auth');
const schemas = require('./book.validation');
const controller = require('./book.controller');

const router = express.Router();

// Lecture publique : l'interface JavaScript affiche le catalogue sans connexion
router.get('/', validate(schemas.list, 'query'), controller.list);
router.get('/:id', controller.getOne);

// Écriture : personnel connecté ; suppression : admin seulement
router.post('/', requireAuth, validate(schemas.create), controller.create);
router.put('/:id', requireAuth, validate(schemas.update), controller.update);
router.delete('/:id', requireAuth, requireRole('admin'), controller.remove);
router.post('/:id/copies', requireAuth, validate(schemas.addCopy), controller.addCopy);

module.exports = router;
