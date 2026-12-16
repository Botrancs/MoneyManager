const db = require('../config/db');

const run = () => {
    return new Promise((resolve, reject) => {
        db.query(`CREATE TABLE IF NOT EXISTS recurring_transactions (
            ID INT(10) AUTO_INCREMENT PRIMARY KEY,
            wallet_ID INT(10) NOT NULL,
            category_ID INT(10) NOT NULL,
            type ENUM('income','expense') NOT NULL,
            amount DECIMAL(15,2) NOT NULL,
            note VARCHAR(255) DEFAULT NULL,
            frequency ENUM('daily','weekly','monthly','yearly') NOT NULL,
            start_date DATE NOT NULL,
            end_date DATE DEFAULT NULL,
            next_due_date DATE NOT NULL,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            CONSTRAINT fk_recurring_wallet FOREIGN KEY (wallet_ID) REFERENCES wallets(ID) ON DELETE CASCADE,
            CONSTRAINT fk_recurring_category FOREIGN KEY (category_ID) REFERENCES categories(ID)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci`, (err, results) => {
            if (err) {
                console.error('Error creating recurring_transactions table:', err);
                return reject(err);
            } else {
                console.log('Recurring_transactions table created or already exists.');
                return resolve(results);
            }
        });
    });
}

module.exports = { run };
