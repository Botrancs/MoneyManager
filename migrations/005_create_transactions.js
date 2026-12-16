const db = require('../config/db');

const run = () => {
    return new Promise((resolve, reject) => {
        db.query(`CREATE TABLE IF NOT EXISTS transactions (
            ID INT(10) AUTO_INCREMENT PRIMARY KEY,
            wallet_ID INT(10) NOT NULL,
            category_ID INT(10) NOT NULL,
            type ENUM('income','expense') NOT NULL,
            amount DECIMAL(15,2) NOT NULL,
            note VARCHAR(255) DEFAULT NULL,
            transaction_date DATE NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            recurring_transaction_ID INT(10) DEFAULT NULL,
            UNIQUE KEY unique_recurring_execution (recurring_transaction_ID, transaction_date),
            CONSTRAINT fk_transactions_wallet FOREIGN KEY (wallet_ID) REFERENCES wallets(ID) ON DELETE CASCADE,
            CONSTRAINT fk_transactions_category FOREIGN KEY (category_ID) REFERENCES categories(ID),
            CONSTRAINT fk_transactions_recurring FOREIGN KEY (recurring_transaction_ID) REFERENCES recurring_transactions(ID) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci`, (err, results) => {
            if (err) {
                console.error('Error creating transactions table:', err);
                return reject(err);
            } else {
                console.log('Transactions table created or already exists.');
                return resolve(results);
            }
        });
    });
}

module.exports = { run };
