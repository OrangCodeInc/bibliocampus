const express = require('express');
const validate = require('../../shared/middlewares/validate');
const { requireAuth } = require('../../shared/middlewares/auth');
const schemas = require('./loan.validation');
const controller = require('./loan.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/', validate(schemas.list, 'query'), controller.list);
router.get('/:id', controller.getOne);
router.post('/', validate(schemas.create), controller.create);
// Action métier « rendre » : on la modélise comme une sous-ressource (voir chapitre 6)
router.post('/:id/return', controller.returnLoan);

module.exports = router;
