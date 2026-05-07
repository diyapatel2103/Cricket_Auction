const { pool } = require('./config/database');

const migrateLogo = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('Connected to database...');

        // Check if columns exist
        const [columns] = await connection.query(`SHOW COLUMNS FROM Teams`);
        const hasLogo = columns.some(c => c.Field === 'logo');

        if (!hasLogo) {
            console.log('Adding logo column...');
            // TEXT or VARCHAR(512) for URL
            await connection.query(`ALTER TABLE Teams ADD COLUMN logo VARCHAR(512) DEFAULT NULL`);
        } else {
            console.log('Logo column already exists.');
        }

        console.log('Migration completed successfully.');
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

migrateLogo();
