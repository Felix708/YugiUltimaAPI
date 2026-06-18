const express = require('express');
const router = express.Router();

const setController = require('../controllers/set.controller');
const upload = require('../middleware/upload');

// set default upload type route to /uploads/sets
function setUploadType(req, res, next) {
    req.uploadType = 'sets';
    next();
}

router.get('/', upload.none(), setController.getSets);
router.get('/:id', upload.none(), setController.getSetsDetail);
router.post('/', setUploadType, upload.single('set_image'), setController.createSet);
router.put('/:id', setUploadType, upload.single('set_image'), setController.updateSet);
router.delete('/:id', setController.deleteSet);

module.exports = router;