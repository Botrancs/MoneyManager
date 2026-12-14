const express = require('express');
const router = express.Router();
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');

router.get('/', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM wallets WHERE user_ID=?', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        return res.status(200).json(results);
    });
});

router.get('/:id/', tokenCheck ,(req, res) => {
    const walletID = req.params.id;

    if (!walletID) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND ID=?', [req.user.ID, walletID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results.length == 0) {
            return res.status(404).json({error: 'Wallet not found'});
        }

        return res.status(200).json(results[0]);
    });
});

router.post('/', tokenCheck ,(req, res) => {
    const {name, currency, opening_balance} = req.body;
    const description = req.body.description ? req.body.description : 'NULL';

    if (!name || !currency || (!opening_balance && opening_balance != '0')) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND name=?', [req.user.ID, name], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results.length != 0) {
            return res.status(409).json({error: 'Wallet already exists with that name.'});
        }

        db.query('INSERT INTO wallets (user_ID, name, description, currency, opening_balance) VALUES (?, ?, ?, ?, ?)', [req.user.ID, name, description, currency, opening_balance], (err1, _results) => {
            if (err1) {
                return res.status(500).json({error: 'Database query error'});
            }

            return res.status(200).json({message: "Wallet created successfully!"});
        });
    });
});

router.put('/:id', tokenCheck ,(req, res) => {
    const walletID = req.params.id;
    const {name, currency, opening_balance} = req.body;
    const description = req.body.description ? req.body.description : 'NULL';

    if (!walletID || !name || !currency || (!opening_balance && opening_balance != '0')) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND ID=?', [req.user.ID, walletID], (err, results1) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results1.length == 0) {
            return res.status(404).json({error: 'No such wallet with this ID'});
        }

        db.query('UPDATE wallets SET name=?, description=?, currency=?, opening_balance=? WHERE ID=?', [name, description, currency, opening_balance, walletID], (err1, _results) => {
            if (err1) {
                return res.status(500).json({error: 'Database query error'});
            }

            return res.status(200).json({message: "Wallet updated successfully!"});
        });
    });
});

router.delete('/:id', tokenCheck ,(req, res) => {
    const walletID = req.params.id;

    if (!walletID) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND ID=?', [req.user.ID, walletID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results.length == 0) {
            return res.status(404).json({error: 'No such wallet with this ID'});
        }

        db.query('DELETE FROM wallets WHERE ID=?', [walletID], (err1, _results) => {
            if (err1) {
                return res.status(500).json({error: 'Database query error'});
            }

            return res.status(200).json({message: "Wallet deleted successfully!"});
        });
    });
});

router.get('/:id/balance', tokenCheck ,(req, res) => {
    const walletID = req.params.id;

    if (!walletID) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND ID=?', [req.user.ID, walletID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results.length == 0) {
            return res.status(404).json({error: 'Wallet not found'});
        }

        let walletAmount = results[0].opening_balance ? results[0].opening_balance : 0;

        db.query('SELECT * FROM transactions WHERE wallet_ID=?', [walletID], (err1, results1) => {
            if (err1) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results1.length > 0) {
                results1.forEach(el => {
                    if (el.type == 'income') {
                        walletAmount += el.amount;
                    } else if (el.type == 'expense') {
                        walletAmount -= el.amount;
                    } else {}
                });
            }

            db.query('SELECT * FROM transfers WHERE from_wallet_ID = ?', [walletID], (err2, results2) => {
                if (err2) {
                    return res.status(500).json({error: 'Database query error'});
                }

                if (results2.length > 0) {
                    results2.forEach(el => {
                        walletAmount -= el.amount;
                    });
                }

                db.query('SELECT * FROM transfers WHERE to_wallet_ID = ?', [walletID], (err3, results3) => {
                    if (err3) {
                        return res.status(500).json({error: 'Database query error'});
                    }

                    if (results3.length > 0) {
                        results3.forEach(el => {
                            walletAmount += el.amount;
                        });
                    }

                    return res.status(200).json({balance: walletAmount});
                });
            });
        });
    });
});

module.exports = router;