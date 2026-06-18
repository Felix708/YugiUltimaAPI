const express = require('express');
const router = express.Router();

const cardController = require('../controllers/card.controller');
const upload = require('../middleware/upload');

// set default upload type route to /uploads/cards
function setUploadType(req, res, next) {
    req.uploadType = 'card';
    next();
}

// path
router.get('/', upload.none(), cardController.getCards);
router.get('/:id', upload.none(), cardController.getCardDetail);
router.post('/', setUploadType, upload.single('image'), cardController.createCard);
router.put('/:id', setUploadType, upload.single('image'), cardController.updateCard);
router.delete('/:id', cardController.deleteCard);

module.exports = router;