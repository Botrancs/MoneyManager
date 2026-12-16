const db = require('../config/db');

const run = () => {
    return new Promise((resolve, reject) => {
        db.query(`CREATE TABLE IF NOT EXISTS users (
            ID INT(10) AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci`, (err, results) => {
            if (err) {
                console.error('Error creating users table:', err);
                return reject(err);
            } else {
                console.log('Users table created or already exists.');
                return resolve(results);
            }
        });
    });
}

module.exports = { run };
