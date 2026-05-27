const express = require('express');
const router = express.Router();

const cardController = require('../controllers/card.controller');

// path
router.get('/', cardController.getCards);
router.get('/:id', cardController.getCardDetail);

module.exports = router;