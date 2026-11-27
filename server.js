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
app.get('/', (_req, res) => {
    res.send('Welcome to the Money Manager API!');
});

// --- Routes ---
app.use('/auth', authRoutes);
app.use('/calendar', calendarRoutes);
app.use('/category', categoryRoutes);
app.use('/recur', recurringRoutes);
app.use('/stat', statsRoutes);
app.use('/transac', transactionRoutes);
app.use('/transfer', transferRoutes);
app.use('/wallet', walletRoutes);

app.listen(process.env.APP_PORT, () => {
    console.log(`Server is running on http://localhost:${process.env.APP_PORT}`);
});