const db = require('../config/db');

const migrations = [
    require('./001_create_users'),
    require('./002_create_wallets'),
    require('./003_create_categories'),
    require('./004_create_recurring_transactions'),
    require('./005_create_transactions'),
    require('./006_create_transfers'),
];

const runMigrations = async () => {
    try {
        for (const migration of migrations) {
            await migration.run();
        }
        console.log('All migrations completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

runMigrations();
