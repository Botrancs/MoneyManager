const express = require('express');
const router = express.Router();
const SHA1 = require('sha1');
var db = require('../utils/db');
const { error } = require('winston');
const { generateToken, tokenCheck } = require('../utils/jwt');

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

// Get Profile
router.get('/profile', tokenCheck, (req, res) => {
    db.query(`SELECT name, email FROM users WHERE ID = ?`, [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'User not found!' });
        }

        return res.status(200).json(results[0]);
    });
});

// Update Profile
router.patch('/profile', tokenCheck, (req, res) => {
    const userId = req.user.ID;
    const { name, email } = req.body;

    if (!name || !email) {
        return res.status(400).json({ error: 'Missing required fields! (name, email)' });
    }

    db.query(
        `SELECT ID FROM users WHERE email = ? AND ID != ?`,
        [email, userId],
        (err, existing) => {
            if (err) {
                return res.status(500).json({ error: 'Database error: ' + err.message });
            }

            if (existing.length > 0) {
                return res.status(409).json({ error: 'This e-mail is already in use by another account!' });
            }

            db.query(
                `UPDATE users SET name = ?, email = ? WHERE ID = ?`,
                [name, email, userId],
                (err) => {
                    if (err) {
                        return res.status(500).json({ error: 'Database error: ' + err.message });
                    }

                    return res.status(200).json({
                        message: 'Profile updated successfully!',
                        user: { ID: userId, name, email }
                    });
                }
            );
        }
    );
});

// Changepass
router.patch('/password', tokenCheck, (req, res) => {
    const userId = req.user.ID;
    const { oldPassword, newPassword, confirmNewPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmNewPassword) {
        return res.status(400).json({ error: 'Missing required fields! (oldPassword, newPassword, confirmNewPassword)' });
    }

    if (newPassword !== confirmNewPassword) {
        return res.status(400).json({ error: 'The new passwords do not match!' });
    }

    if (!passwordRegex.test(newPassword)) {
        return res.status(400).json({
            error: 'New password must be 8-20 characters long and contain uppercase, lowercase, number and special character!'
        });
    }

    db.query(`SELECT password FROM users WHERE ID = ? AND password = SHA1(?)`, [userId, oldPassword], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
        }

        if (results.length === 0) {
            return res.status(400).json({ error: 'Old password is incorrect!' });
        }

            db.query(`UPDATE users SET password = SHA1(?) WHERE ID = ?`, [newPassword, userId], (err, results) => 
                {
                    if (err) {
                        return res.status(500).json({ error: 'Database error: ' + err.message });
                    }

                    return res.status(200).json({ message: 'Password updated successfully!' });
                }
            );
    });
});



module.exports = router;