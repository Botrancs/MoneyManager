const express = require('express');
const router = express.Router();
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');
const moment = require('moment');

const validFrequencies = ['daily', 'weekly', 'monthly', 'yearly'];

function calculateNextDate(currentDateStr, frequency) {
    const unitMap = {
        daily: 'days',
        weekly: 'weeks',
        monthly: 'months',
        yearly: 'years'
    };
    return moment(currentDateStr).add(1, unitMap[frequency]).format('YYYY-MM-DD');
}

// get all recurring transactions for user
router.get('/', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    const today = moment().format('YYYY-MM-DD');

    db.query(
        `SELECT * FROM recurring_transactions 
         WHERE wallet_ID IN (SELECT ID FROM wallets WHERE user_ID = ?) 
         AND is_active = 1 AND next_due_date <= ?`,
        [userID, today],
        (err, dueItems) => {
            if (err) {
                return res.status(500).json({ error: 'Database error: ' + err.message });
            }

            dueItems.forEach((item) => {
                let nextDate = moment(item.next_due_date).format('YYYY-MM-DD');
                const endDate = item.end_date ? moment(item.end_date).format('YYYY-MM-DD') : null;

                while (moment(nextDate).isSameOrBefore(today) && (!endDate || moment(nextDate).isSameOrBefore(endDate))) {
                    const currentDue = nextDate;
                    nextDate = calculateNextDate(currentDue, item.frequency);

                    db.query(
                        `SELECT ID FROM transactions WHERE recurring_transaction_ID = ? AND transaction_date = ?`,
                        [item.ID, currentDue],
                        (err, existing) => {
                            if (!err && existing.length === 0) {
                                db.query(
                                    `INSERT INTO transactions (wallet_ID, category_ID, type, amount, note, transaction_date, recurring_transaction_ID) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                                    [item.wallet_ID, item.category_ID, item.type, item.amount, item.note, currentDue, item.ID],
                                    (err) => {
                                        if (err) console.error('Insert error: ' + err.message);
                                    }
                                );
                            }
                        }
                    );
                }

                const stillActive = (!endDate || moment(nextDate).isSameOrBefore(endDate)) ? 1 : 0;
                db.query(
                    `UPDATE recurring_transactions SET next_due_date = ?, is_active = ? WHERE ID = ?`,
                    [nextDate, stillActive, item.ID],
                    (err) => {
                        if (err) console.error('Update error: ' + err.message);
                    }
                );
            });

            setTimeout(() => {
                db.query(
                    `SELECT * FROM recurring_transactions WHERE wallet_ID IN (SELECT ID FROM wallets WHERE user_ID = ?)`,
                    [userID],
                    (err, allResults) => {
                        if (err) {
                            return res.status(500).json({ error: 'Database error: ' + err.message });
                        }
                        return res.status(200).json(allResults);
                    }
                );
            }, 100);
        }
    );
});

// add recurring transaction
router.post('/', tokenCheck, (req, res) => {
    const userId = req.user.ID;
    let data = req.body;

    if (!data.wallet_ID || !data.category_ID || !data.type || !data.amount || !data.frequency || !data.start_date) {
        return res.status(400).json({ error: 'Missing required fields! (wallet_ID, category_ID, type, amount, frequency, start_date)' });
    }

    if (data.type !== 'income' && data.type !== 'expense') {
        return res.status(400).json({ error: 'Type must be "income" or "expense".' });
    }

    if (Number(data.amount) <= 0) {
        return res.status(400).json({ error: 'Amount must be a positive number!' });
    }

    if (!validFrequencies.includes(data.frequency)) {
        return res.status(400).json({ error: 'Invalid frequency! Allowed: daily, weekly, monthly, yearly.' });
    }

    if (!moment(data.start_date, 'YYYY-MM-DD', true).isValid()) {
        return res.status(400).json({ error: 'Invalid start_date format! Use YYYY-MM-DD.' });
    }

    if (data.end_date) {
        if (!moment(data.end_date, 'YYYY-MM-DD', true).isValid()) {
            return res.status(400).json({ error: 'Invalid end_date format! Use YYYY-MM-DD.' });
        }
        if (moment(data.end_date).isBefore(data.start_date)) {
            return res.status(400).json({ error: 'end_date cannot be earlier than start_date!' });
        }
    }

    db.query(`SELECT ID FROM wallets WHERE ID = ? AND user_ID = ?`, [data.wallet_ID, userId], (err, walletRes) => {
        if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
        if (walletRes.length === 0) return res.status(404).json({ error: 'Wallet not found or unauthorized!' });

        db.query(`SELECT ID, type FROM categories WHERE ID = ? AND user_ID = ?`, [data.category_ID, userId], (err, catRes) => {
            if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
            if (catRes.length === 0) return res.status(404).json({ error: 'Category not found or unauthorized!' });

            if (catRes[0].type !== data.type) {
                return res.status(400).json({ error: 'Category type does not match transaction type!' });
            }

            const sql = `
                INSERT INTO recurring_transactions 
                (wallet_ID, category_ID, type, amount, note, frequency, start_date, end_date, next_due_date, is_active) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            `;
            const params = [
                data.wallet_ID,
                data.category_ID,
                data.type,
                data.amount,
                data.note || null,
                data.frequency,
                data.start_date,
                data.end_date || null,
                data.start_date
            ];

            db.query(sql, params, (err, results) => {
                if (err) return res.status(500).json({ error: 'Database error: ' + err.message });

                return res.status(201).json({
                    message: 'Recurring transaction created successfully!',
                    recurringId: results.insertId
                });
            });
        });
    });
});

// update recurring transaction
router.put('/', tokenCheck, (req, res) => {
    const userId = req.user.ID;
    let data = req.body;

    if (!data.ID || !data.wallet_ID || !data.category_ID || !data.type || !data.amount || !data.frequency || !data.next_due_date) {
        return res.status(400).json({ error: 'Missing required fields! (ID, wallet_ID, category_ID, type, amount, frequency, next_due_date)' });
    }

    if (data.type !== 'income' && data.type !== 'expense') {
        return res.status(400).json({ error: 'Type must be "income" or "expense".' });
    }

    if (Number(data.amount) <= 0 || !validFrequencies.includes(data.frequency)) {
        return res.status(400).json({ error: 'Invalid amount or frequency!' });
    }

    if (!moment(data.next_due_date, 'YYYY-MM-DD', true).isValid()) {
        return res.status(400).json({ error: 'Invalid next_due_date format! Use YYYY-MM-DD.' });
    }

    if (data.end_date && !moment(data.end_date, 'YYYY-MM-DD', true).isValid()) {
        return res.status(400).json({ error: 'Invalid end_date format! Use YYYY-MM-DD.' });
    }

    db.query(`SELECT ID FROM wallets WHERE ID = ? AND user_ID = ?`, [data.wallet_ID, userId], (err, walletRes) => {
        if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
        if (walletRes.length === 0) return res.status(404).json({ error: 'Wallet not found or unauthorized!' });

        const sql = `
            UPDATE recurring_transactions 
            SET wallet_ID = ?, category_ID = ?, type = ?, amount = ?, note = ?, frequency = ?, end_date = ?, next_due_date = ?
            WHERE ID = ? AND wallet_ID IN (SELECT ID FROM wallets WHERE user_ID = ?)
        `;
        const params = [
            data.wallet_ID,
            data.category_ID,
            data.type,
            data.amount,
            data.note || null,
            data.frequency,
            data.end_date || null,
            data.next_due_date,
            data.ID,
            userId
        ];

        db.query(sql, params, (err, results) => {
            if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
            if (results.affectedRows === 0) return res.status(404).json({ error: 'Recurring transaction not found or unauthorized!' });

            return res.status(200).json({ message: 'Recurring transaction updated successfully!' });
        });
    });
});

// delete recurring transaction
router.delete('/', tokenCheck, (req, res) => {
    const userId = req.user.ID;
    const recurringId = req.body.ID;

    if (!recurringId) {
        return res.status(400).json({ error: 'Missing required field: ID!' });
    }

    db.query(
        `DELETE FROM recurring_transactions WHERE ID = ? AND wallet_ID IN (SELECT ID FROM wallets WHERE user_ID = ?)`,
        [recurringId, userId],
        (err, results) => {
            if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
            if (results.affectedRows === 0) return res.status(404).json({ error: 'Recurring transaction not found or unauthorized!' });

            return res.status(200).json({ message: 'Recurring transaction deleted successfully!' });
        }
    );
});

// change status of recurring transaction
router.patch('/status', tokenCheck, (req, res) => {
    const userId = req.user.ID;
    const { ID, is_active } = req.body;

    if (!ID) {
        return res.status(400).json({ error: 'Missing required field: ID!' });
    }

    if (is_active === undefined || (is_active !== 0 && is_active !== 1 && typeof is_active !== 'boolean')) {
        return res.status(400).json({ error: 'Invalid status! Provide is_active (true/false or 1/0).' });
    }

    const activeValue = is_active ? 1 : 0;

    db.query(
        `UPDATE recurring_transactions SET is_active = ? WHERE ID = ? AND wallet_ID IN (SELECT ID FROM wallets WHERE user_ID = ?)`,
        [activeValue, ID, userId],
        (err, results) => {
            if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
            if (results.affectedRows === 0) return res.status(404).json({ error: 'Recurring transaction not found or unauthorized!' });

            return res.status(200).json({
                message: activeValue ? 'Recurring transaction resumed!' : 'Recurring transaction paused!'
            });
        }
    );
});

module.exports = router;
