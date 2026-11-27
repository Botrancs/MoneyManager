const express = require('express');
const router = express.Router();
const SHA1 = require('sha1');
var db = require('../utils/db');
const { error } = require('winston');
const { generateToken } = require('../utils/jwt');

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;

// Login
router.post('/login', (req, res) => {
    let email = req.body.email;
    let password = req.body.password;

    if(!email || !password)
    {
        return res.status(400).json({error: 'Missing required fields'});
    }
    db.query(`SELECT * FROM users WHERE email = ? AND password = ?`, [email, SHA1(password)], (err, results) => {
        if (err)
        {
            return res.status(500).json({error: err.error});
        }

        if (results.length === 0) {
            return res.status(400).json({error: 'Invalid credentials!'});
        }

        const token = generateToken({
            ID: results[0].ID,
            name: results[0].name,
            email: results[0].email
        });
        return res.status(200).json({token});
    });
});

// Register
router.post('/register', (req, res) => {
    let data = req.body;

    if ( !data.name || !data.email || !data.password || !data.confirm)
    {
        return res.status(400).json({error: 'Missing required fields!'});
    }

    if (!passwordRegex.test(data.password)) {
        return res.status(400).json({error: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&) and be between 8 and 20 characters long.'});
    }

    if (data.password != data.confirm)
    {
        return res.status(400).json({error: 'The passwords do not match!'});
    }

    db.query(`SELECT * FROM users WHERE email=?`, [data.email], (err, results) => {
        if (err) {
            return res.status(500).json({error: err.error});
        }

        if (results.length > 0)
        {
            return res.status(400).json({error: 'This e-mail is already registered!'});
        }

        db.query(`INSERT INTO users (name, email, password) VALUES (?, ?, ?)`, [data.name, data.email, SHA1(data.password)], (err, results) => {
            if (err) {
                return res.status(500).json({error: err.error});
            }

            return res.status(201).json({message: 'User registered successfully'});
        })
    });
});

module.exports = router;