const db = require('../config/db');

const run = () => {
    return new Promise((resolve, reject) => {
        db.query(`CREATE TABLE IF NOT EXISTS categories (
            ID INT(10) AUTO_INCREMENT PRIMARY KEY,
            user_ID INT(10) NOT NULL,
            name VARCHAR(100) NOT NULL,
            type ENUM('income','expense') NOT NULL,
            color VARCHAR(20) DEFAULT NULL,
            icon VARCHAR(50) DEFAULT NULL,
            CONSTRAINT fk_categories_user FOREIGN KEY (user_ID) REFERENCES users(ID) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci`, (err, results) => {
            if (err) {
                console.error('Error creating categories table:', err);
                return reject(err);
            } else {
                console.log('Categories table created or already exists.');
                return resolve(results);
            }
        });
    });
}

module.exports = { run };
