const express = require('express');
const router = express.Router();
var db = require('../../utils/db');
const { tokenCheck } = require('../../utils/jwt');


// Get all categories for user
router.get('/', tokenCheck, (req, res) => {
    const userID = req.user.ID;

    db.query(`SELECT * FROM categories WHERE user_ID = ?`, [userID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error' + err.error});
        }

        return res.status(200).json(results);
    });
});

// Get a specific category by ID for user
router.get('/:id', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    const categoryID = req.params.id;

    db.query(`SELECT * FROM categories WHERE ID = ? AND user_ID = ?`, [categoryID, userID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error' + err.error});
        }

        if (results.length === 0) {
            return res.status(404).json({error: 'Category not found'});
        }

        return res.status(200).json(results[0]);
    });
});

// Create a new category
router.post('/', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    const data = req.body;

    if (!data.name || !data.type) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    if (data.type !== 'income' && data.type !== 'expense') {
        return res.status(400).json({error: 'Invalid category type'});
    }

    const color = data.color || 'white';
    const icon = data.icon || 'default';

    db.query(`INSERT INTO categories (user_ID, name, type, color, icon) VALUES (?, ?, ?, ?, ?)`, [userID, data.name, data.type, color, icon], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error' + err.error});
        }

        return res.status(201).json({message: 'Category created successfully', categoryID: results.insertId});
    });
});

// Update a category
router.put('/:id', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    const categoryID = req.params.id;
    const data = req.body;

    if (!data.name || !data.type) {
        return res.status(400).json({error: 'Missing required fields'});
    }

    if (data.type !== 'income' && data.type !== 'expense') {
        return res.status(400).json({error: 'Invalid category type'});
    }

    const color = data.color || 'white';
    const icon = data.icon || 'default';

    db.query(`UPDATE categories SET name = ?, type = ?, color = ?, icon = ? WHERE ID = ? AND user_ID = ?`, [data.name, data.type, color, icon, categoryID, userID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error' + err.error});
        }

        if (results.affectedRows === 0) {
            return res.status(404).json({error: 'Category not found'});
        }

        return res.status(200).json({message: 'Category updated successfully'});
    });
});

// Delete a category
router.delete('/:id', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    const categoryID = req.params.id;

    db.query(`SELECT * FROM categories WHERE ID = ? AND user_ID = ?`, [categoryID, userID], (err, results) => {
        if (err) {
            return res.status(500).json({error: 'Database error' + err.error});
        }

        if (results.length === 0) {
            return res.status(404).json({error: 'Category not found'});
        }

        db.query(`SELECT COUNT(*) AS count FROM transactions WHERE category_ID = ?`, [categoryID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database error' + err.error});
            }

            if (results[0].count > 0) {
                return res.status(409).json({error: 'Cannot delete category with existing transactions'});
            }

            db.query(`DELETE FROM categories WHERE ID = ? AND user_ID = ?`, [categoryID, userID], (err, results) => {
                if (err) {
                    return res.status(500).json({error: 'Database error' + err.error});
                }

                return res.status(200).json({message: 'Category deleted successfully'});
            });
        });
    });
});

module.exports = router;