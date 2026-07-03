require('dotenv').config();

const express = require('express');
const cors = require('cors');

require('./config/firebase');

const webhookRoutes = require('./routes/webhook');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('ConvidaQR Backend Online 🚀');
});

app.use('/webhook', webhookRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});