const db = require('../config/db');

const run = () => {
    return new Promise((resolve, reject) => {
        db.query(`CREATE TABLE IF NOT EXISTS wallets (
            ID INT(10) AUTO_INCREMENT PRIMARY KEY,
            user_ID INT(10) NOT NULL,
            name VARCHAR(100) NOT NULL,
            description TEXT DEFAULT NULL,
            currency VARCHAR(3) NOT NULL DEFAULT 'HUF',
            opening_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_wallets_user FOREIGN KEY (user_ID) REFERENCES users(ID) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci`, (err, results) => {
            if (err) {
                console.error('Error creating wallets table:', err);
                return reject(err);
            } else {
                console.log('Wallets table created or already exists.');
                return resolve(results);
            }
        });
    });
}

module.exports = { run };
