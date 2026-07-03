const express = require('express');

const router = express.Router();

const webhookController = require('../controllers/webhook_controller');

router.post('/asaas', webhookController.asaasWebhook);

module.exports = router;