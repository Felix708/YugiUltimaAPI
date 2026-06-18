const express = require('express');
const router = express.Router();

const cardPrintController = require('../controllers/cardPrints.controller');
const upload = require('../middleware/upload');

router.get('/', upload.none(), cardPrintController.getCardPrints);
router.post('/', upload.none(), cardPrintController.createCardPrint);
router.put('/:id', upload.none(), cardPrintController.updateCardPrint);
router.delete('/:id', cardPrintController.deleteCardPrint);

module.exports = router;