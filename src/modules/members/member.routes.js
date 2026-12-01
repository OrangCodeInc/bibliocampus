const express = require('express');
const validate = require('../../shared/middlewares/validate');
const { requireAuth } = require('../../shared/middlewares/auth');
const schemas = require('./member.validation');
const controller = require('./member.controller');

const router = express.Router();

// Données personnelles : toutes les routes exigent une connexion
router.use(requireAuth);

router.get('/', validate(schemas.list, 'query'), controller.list);
router.get('/:id', controller.getOne);
router.post('/', validate(schemas.create), controller.create);
router.put('/:id', validate(schemas.update), controller.update);

module.exports = router;
