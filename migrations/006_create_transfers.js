const db = require('../config/db');

const run = () => {
    return new Promise((resolve, reject) => {
        db.query(`CREATE TABLE IF NOT EXISTS transfers (
            ID INT(10) AUTO_INCREMENT PRIMARY KEY,
            from_wallet_ID INT(10) NOT NULL,
            to_wallet_ID INT(10) NOT NULL,
            sent_amount DECIMAL(15,2) NOT NULL,
            received_amount DECIMAL(15,2) NOT NULL,
            transfer_date DATE NOT NULL,
            note VARCHAR(255) DEFAULT NULL,
            CONSTRAINT fk_transfers_from_wallet FOREIGN KEY (from_wallet_ID) REFERENCES wallets(ID) ON DELETE CASCADE,
            CONSTRAINT fk_transfers_to_wallet FOREIGN KEY (to_wallet_ID) REFERENCES wallets(ID) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci`, (err, results) => {
            if (err) {
                console.error('Error creating transfers table:', err);
                return reject(err);
            } else {
                console.log('Transfers table created or already exists.');
                return resolve(results);
            }
        });
    });
}

module.exports = { run };
