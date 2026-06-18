const express = require('express');
const router = express.Router();

const { verifyToken } = require('../middleware/auth');
const inventoryController = require('../controllers/inventory.controller');
const upload = require('../middleware/upload');

function setUploadType(req, res, next) {
    req.uploadType = 'inventory';
    next();
}

router.get('/', upload.none(), inventoryController.getInventory);
router.get('/:id', upload.none(), inventoryController.getInventoryDetail);
router.post('/',   setUploadType, upload.single('image'), inventoryController.createInventory);
router.put('/:id',   setUploadType, upload.single('image'), inventoryController.updateInventory);
router.delete('/:id',   inventoryController.deleteInventory);

module.exports = router;
