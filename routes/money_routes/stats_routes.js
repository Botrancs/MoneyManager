const express = require('express');
const router = express.Router();
const moment = require('moment');
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');

router.get('/summary', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(404).json({error: 'No wallets found tied to user!'});
        }

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?)', [ownedWallets], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Transactions not found!'});
            }

            // Doesn't work without the multiplication and the division, pretty stupid, I know :c
            const expenses = results.filter(transaction => transaction.type === "expense")
                .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;
            const income = results.filter(transaction => transaction.type === "income")
                .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;

            // If it ain't broke, don't fix it
            return res.status(200).json({
                expenses,
                income,
                difference: income - expenses
            });
        });
    });
});

router.get('/monthly', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(404).json({error: 'No wallets found tied to user!'});
        }

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?)', [ownedWallets], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Transactions not found!'});
            }

            const monthlyStats = new Map();

            // Grabbing the month and date out in a single date thingy
            results.forEach(transaction => {
                const month = moment(transaction.transaction_date).format('YYYY/MM');

                if (!monthlyStats.has(month)) {
                    monthlyStats.set(month, {month, transactions: []});
                }

                monthlyStats.get(month).transactions.push(transaction);
            });

            // I would go insane without moment :D
            const monthlyResults = Array.from(monthlyStats.values())
                .sort((x, y) => moment(y.month, 'YYYY/MM').diff(moment(x.month, 'YYYY/MM')))
                .map(({month, transactions}) => {
                    const expenses = transactions.filter(transaction => transaction.type === "expense")
                        .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;
                    const income = transactions.filter(transaction => transaction.type === "income")
                        .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;

                    return {[month]: {expenses, income, difference: income - expenses}};
                });

            return res.status(200).json(monthlyResults);
        });
    });
});

router.get('/categories', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(404).json({error: 'No wallets found tied to user!'});
        }

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?)', [ownedWallets], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Transactions not found!'});
            }

            const categoryStats = new Map();

            results.forEach(transaction => {
                const category = transaction.category_ID;

                if (!categoryStats.has(category)) {
                    categoryStats.set(category, {category, transactions: []});
                }

                categoryStats.get(category).transactions.push(transaction);
            });

            const categoryResults = Array.from(categoryStats.values())
                .sort((a, b) => a.category - b.category)
                .map(({category, transactions}) => {
                    const expense = transactions.filter(transaction => transaction.type === "expense")
                        .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;
                    const income = transactions.filter(transaction => transaction.type === "income")
                        .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;

                    return {[category]: {expense, income, difference: income - expense}};
                });

            return res.status(200).json(categoryResults);
        });
    });
});

router.get('/wallets', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(404).json({error: 'No wallets found tied to user!'});
        }

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?)', [ownedWallets], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Transactions not found!'});
            }

            const walletStats = new Map();

            results.forEach(transaction => {
                const wallet = transaction.wallet_ID;

                if (!walletStats.has(wallet)) {
                    walletStats.set(wallet, {wallet, transactions: []});
                }

                walletStats.get(wallet).transactions.push(transaction);
            });

            const walletResults = Array.from(walletStats.values())
                .sort((a, b) => a.wallet - b.wallet)
                .map(({wallet, transactions}) => {
                    const expense = transactions.filter(transaction => transaction.type === "expense")
                        .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;
                    const income = transactions.filter(transaction => transaction.type === "income")
                        .reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;;

                    return {[wallet]: {expense, income, difference: income - expense}};
                });

            return res.status(200).json(walletResults);
        });
    });
});

router.get('/top-expenses', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(404).json({error: 'No wallets found tied to user!'});
        }

        // Doing it with SQL cuz I don't think it's a big ask for filtering (and my 10th grade knowledge would go to waste)
        db.query("SELECT * FROM transactions WHERE wallet_ID IN (?) AND type = 'expense' ORDER BY amount DESC LIMIT 10", [ownedWallets], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Transactions not found!'});
            }

            return res.status(200).json(results);
        });
    });
});

// This one is a pain, I hated doing this
router.get('/balance-history', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results0.length === 0) {
            return res.status(404).json({error: 'No wallets found tied to user!'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        const balanceChanges = new Map(ownedWallets.map(walletID => [String(walletID), new Map()]));

        // I hate making functions, but this is used so often I had to make one
        const addBalanceChange = (walletID, date, amount) => {
            const changes = balanceChanges.get(String(walletID));
            if (!changes) return;

            const changeDate = moment(date).format('YYYY-MM-DD');
            changes.set(changeDate, (changes.get(changeDate) || 0) + amount);
        };

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?)', [ownedWallets], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            results.forEach(transaction => {
                const amount = Number(transaction.amount);
                const change = transaction.type === 'income' ? amount : -amount;
                addBalanceChange(transaction.wallet_ID, transaction.transaction_date, change);
            });

            db.query('SELECT * FROM transfers WHERE from_wallet_ID IN (?) OR to_wallet_ID IN (?)', [ownedWallets, ownedWallets], (err1, results1) => {
                if (err1) {
                    return res.status(500).json({error: 'Database query error'});
                }

                results1.forEach(transfer => {
                    const transferDate = transfer.transferDate || moment().format('YYYY-MM-DD');
                    addBalanceChange(transfer.fromWalletID, transferDate, -Number(transfer.sentAmount));
                    addBalanceChange(transfer.toWalletID, transferDate, Number(transfer.recievedAmount));
                });

                const balanceHistory = results0.map(wallet => {
                    let balance = Number(wallet.opening_balance || 0);
                    const changes = Array.from(balanceChanges.get(String(wallet.ID)).entries())
                        .sort(([dateA], [dateB]) => dateA.localeCompare(dateB));
                    const history = [
                        {date: moment(wallet.created_at).format('YYYY-MM-DD'), balance}, // This is the first one when it was created
                        ...changes.map(([date, change]) => { // Thank you to Foki for teachis us that ...Array is a thing
                            balance = Math.round((balance + change) * 100) / 100;
                            return {date, balance};
                        }), // These are the rest of the ones mapped
                    ];

                    return {[wallet.name]: history};
                });
                // This took me 2 days, I hate this
                return res.status(200).json(balanceHistory);
            });
        });
    });
});

module.exports = router;