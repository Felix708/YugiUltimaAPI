const express = require('express');
const router = express.Router();

const loginController = require('../controllers/login.controller');
const upload = require('../middleware/upload');

// path
router.post('/', upload.none(), loginController.loginAuth);

module.exports = router;