const express = require('express');
const router = express.Router();
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');

router.get('/', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM transactions WHERE user_ID=?', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        return res.status(200).json(results);
    });
});

router.get('/:id/', tokenCheck ,(req, res) => {
    const transID = req.params.id;

    if (!transID) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM transactions WHERE user_ID=? AND ID=?', [req.user.ID, transID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results.length == 0) {
            return res.status(404).json({error: 'Transaction not found!'});
        }

        return res.status(200).json(results[0]);
    });
});

router.post('/', tokenCheck ,(req, res) => {
    const {walletID, categoryID, type, amount, note, date, recTransID} = req.body

    if (!walletID || !categoryID || !type || !amount) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    if (type != "income" || type != "expense") {
        return res.status(400).json({error: 'Incorrect transaction type!'});
    }

    db.query(`INSERT INTO wallets (walletID, categoryID, type, amount, ${(note ? "note" : "")}, ${(date ? "date" : "")}, ${(recTransID ? "recTransID" : "")}) VALUES (?, ?, ?, ?, ?, ?, ?)`, [walletID, categoryID, type, amount, (note ? note + ',' : "") (date ? date + ',': ""), (recTransID ? recTransID : "")], (err1, _results) => {
        if (err1) {
            return res.status(500).json({error: 'Database query error'});
        }

        return res.status(200).json({message: "Wallet created successfully!"});
    });
});

router.put('/:id', tokenCheck ,(req, res) => {
    const transID = req.params.id;
    const {walletID, categoryID, type, amount, note, date, recTransID} = req.body

    if (!transID || !walletID || !categoryID || !type || !amount || !note || !date) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    if (type != "income" || type != "expense") {
        return res.status(400).json({error: 'Incorrect transaction type!'});
    }

    db.query('SELECT * FROM transactions WHERE user_ID=? AND ID=?', [req.user.ID, walletID], (err, results1) => {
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

module.exports = router;