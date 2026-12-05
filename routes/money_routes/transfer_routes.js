const express = require('express');
const router = express.Router();
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');

router.get('/', tokenCheck ,(req, res) => {
    db.query('SELECT * FROM transfers WHERE user_ID=?', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        return res.status(200).json(results);
    });
});

router.post('/', tokenCheck ,(req, res) => {
    const {fromWalletID, toWalletID, sentAmount, recievedAmount, transferDate, note} = req.body

    if (!fromWalletID || !toWalletID || !sentAmount || !recievedAmount) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    if (!transferDate) {
        transferDate = 'CURRENT_DATE';
    }

    if (!note) {
        note = '';
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND wallet_ID=?', [req.user.ID, fromWalletID], (err0, results0) => {
        if (err0) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results0.length == 0) {
            return res.status(403).json({error: 'Access denied, wallet is not yours!'});
        }

        db.query('SELECT * FROM wallets WHERE wallet_ID=?', [toWalletID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'});
            }

            if (results.length == 0) {
                return res.status(404).json({error: 'No wallet found to transfer to!'});
            }

            db.query('INSERT INTO transfers (fromWalletID, toWalletID, sentAmount, recievedAmount, transferDate, note) VALUES (?, ?, ?, ?, ?, ?)', [fromWalletID, toWalletID, sentAmount, recievedAmount, transferDate, note], (err1, _results) => {
                if (err1) {
                    return res.status(500).json({error: 'Database query error'});
                }
        
                return res.status(201).json({message: "Transfer created successfully!"});
            });
        });
    });
});

router.delete('/:id', tokenCheck ,(req, res) => {
    const transferID = req.params.id;

    if (!transferID) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    db.query('SELECT * FROM wallets WHERE user_ID=? AND ID=?', [req.user.ID, transferID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database query error'});
        }

        if (results.length == 0) {
            return res.status(404).json({error: 'No such transfer with this ID'});
        }

        db.query('DELETE FROM wallets WHERE ID=?', [walletID], (err1, _results) => {
            if (err1) {
                return res.status(500).json({error: 'Database query error'});
            }

            return res.status(200).json({message: "Transfer deleted successfully!"});
        });
    });
});

module.exports = router;