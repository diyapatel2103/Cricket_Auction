const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

const upload = require('../middleware/uploadMiddleware');

router.post('/signup', upload.single('logo'), authController.signup);

router.post('/login', authController.login);
router.post('/admin/login', authController.adminLogin);

module.exports = router;
