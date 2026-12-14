const express = require('express');
const router = express.Router();
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');

router.get('/', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(200).json([]);
        }

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?)', [ownedWallets], (err1, results1) => {
            if (err1) {
                return res.status(500).json({error: 'Database query error'});
            }

            return res.status(200).json(results1);
        });
    });
});

router.get('/:id/', tokenCheck ,(req, res) => {
    const transID = req.params.id;

    if (!transID) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(404).json({error: 'No wallets found tied to user!'});
        }

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?) AND ID=?', [ownedWallets, transID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Transaction not found!'});
            }

            return res.status(200).json(results[0]);
        });
    });
});

router.post('/', tokenCheck ,(req, res) => {
    const {wallet_ID, category_ID, type, amount, note, transaction_date, recTransID} = req.body

    if (!wallet_ID || !category_ID || !type || !amount) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    if (type !== "income" && type !== "expense") {
        return res.status(400).json({error: 'Incorrect transaction type!'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND ID=?', [req.user.ID, wallet_ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results0.length == 0) {
            return res.status(404).json({error: 'Associated wallet not found!'});
        }

        db.query('SELECT * FROM categories WHERE ID=?', [category_ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Associated category not found!'});
            }

            db.query('INSERT INTO transactions (wallet_ID, category_ID, type, amount, note, transaction_date, recurring_transaction_ID) VALUES (?, ?, ?, ?, ?, COALESCE(?, CURRENT_DATE), ?)',[wallet_ID, category_ID, type, amount, (!note ? null : note), (transaction_date === undefined || transaction_date === null ? null : transaction_date), (!recTransID ? null : recTransID)], (err1, _results) => {
                if (err1) {
                    return res.status(500).json({error: 'Database query error'});
                }
        
                return res.status(201).json({message: "Transaction created successfully!"});
            });
        });
    });
});

router.put('/:id', tokenCheck ,(req, res) => {
    const transID = req.params.id;
    const {wallet_ID, category_ID, type, amount, note, transaction_date, recTransID} = req.body

    if (!transID || !wallet_ID || !category_ID || !type || !amount || !transaction_date) {
        return res.status(400).json({error: 'EE Missing required fields'});
    }

    if (type !== "income" && type !== "expense") {
        return res.status(400).json({error: 'Incorrect transaction type!'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND ID=?', [req.user.ID, wallet_ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results0.length == 0) {
            return res.status(404).json({error: 'Associated wallet not found!'});
        }

        db.query('SELECT * FROM categories WHERE ID=?', [category_ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Associated category not found!'});
            }

            db.query('SELECT * FROM transactions WHERE ID=?', [transID], (err1, results1) => {
                if (err1) {
                    return res.status(500).json({error: 'Database query error'});
                }

                if (results1.length == 0) {
                    return res.status(404).json({error: 'Transaction not found!'});
                }

                const updates = ['wallet_ID=?', 'category_ID=?', 'type=?', 'amount=?'];
                const params = [wallet_ID, category_ID, type, amount];

                if (note !== undefined) {
                    updates.push('note=?');
                    params.push(note);
                }

                if (transaction_date !== undefined) {
                    updates.push('transaction_date = ?');
                    params.push(transaction_date);
                }

                if (recTransID !== undefined) {
                    updates.push('recurring_transaction_ID = ?');
                    params.push(recTransID);
                }
                params.push(transID);
                
                db.query(`UPDATE transactions SET ${updates.join(', ')} WHERE ID=?`, params, (err2, _results) => {
                    if (err2) {
                        return res.status(500).json({error: 'Database query error'});
                    }

                    return res.status(200).json({message: "Transaction updated successfully!"});
                });
            });
        });
    });
});

router.delete('/:id', tokenCheck ,(req, res) => {
    const transID = req.params.id;

    if (!transID) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        const ownedWallets = results0.map(wallet => wallet.ID);

        if (ownedWallets.length === 0) {
            return res.status(404).json({error: 'Transaction not found!'});
        }

        db.query('SELECT * FROM transactions WHERE wallet_ID IN (?) AND ID=?', [ownedWallets, transID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'Transaction not found!'});
            }

            db.query('DELETE FROM transactions WHERE ID=?', [transID], (err1, results1) => {
                if (err) {
                    return res.status(500).json({error: 'Database query error'});
                }

                if (results.affectedRows == 0) {
                    return res.status(404).json({error: 'No transaction deleted, none found.'});
                }

                return res.status(200).json({message: "Transaction deleted successfully!"});
            });
        });
    });
});

module.exports = router;