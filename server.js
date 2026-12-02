require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth_routes');
const calendarRoutes = require('./routes/calendar_routes');
const categoryRoutes = require('./routes/category_routes');
const recurringRoutes = require('./routes/recurring_routes');
const statsRoutes = require('./routes/stats_routes');
const transactionRoutes = require('./routes/transaction_routes');
const transferRoutes = require('./routes/transfer_routes');
const walletRoutes = require('./routes/wallet_routes');

const app = express();

// --- Middleware ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

// -------
app.get('/api/', (_req, res) => {
    res.send('Welcome to the Money Manager API!');
});

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/recurring', recurringRoutes);
app.use('/api/statistics', statsRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/wallets', walletRoutes);

app.listen(process.env.APP_PORT, () => {
    console.log(`Server is running on http://localhost:${process.env.APP_PORT}`);
});