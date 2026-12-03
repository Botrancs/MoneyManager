const express = require('express');
const router = express.Router();
const moment = require('moment');
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');
const { error } = require('winston');

function calculateNextDate(currentDateStr, frequency) {
    const unitMap = {
        daily: 'days',
        weekly: 'weeks',
        monthly: 'months',
        yearly: 'years'
    };
    return moment(currentDateStr).add(1, unitMap[frequency]).format('YYYY-MM-DD');
}

router.get('/', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    const {start, end} = req.query;

    if (!start || !end)
    {
        return res.status(400).json({error: 'Missing required query parameters: start and end (YYYY-MM-DD)'});
    }

    if(!moment(start, 'YYYY-MM-DD', true).isValid() || !moment(end, 'YYYY-MM-DD', true).isValid()) {
        return res.status(400).json({error: 'Invalid date format! Use YYYY-MM-DD.'});
    }

    if(moment(end).isBefore(start))
    {
        return res.status(400).json({error: 'End date cannot be earlier than start date!'});
    }

    db.query('SELECT * FROM transactions t WHERE EXISTS (SELECT 1 FROM wallets w WHERE w.ID = t.wallet_ID AND w.user_ID = ?) AND t.transaction_date BETWEEN ? AND ? ORDER BY t.transaction_date ASC', [userID, start, end], (err, results) => {
        if(err)
        {
            return res.status(500).json({error: 'Database error' + err.message });
        }

        return res.status(200).json(results);
    });
});

module.exports = router;