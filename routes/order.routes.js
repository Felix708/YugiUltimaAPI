const express = require('express');
const router = express.Router();

const { verifyToken } = require('../middleware/auth');

const orderController = require('../controllers/order.controller');
const upload = require('../middleware/upload');

// path
router.post('/', verifyToken, upload.none(), orderController.createOrder);

module.exports = router;