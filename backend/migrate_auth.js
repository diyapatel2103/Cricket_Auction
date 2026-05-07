const { pool } = require('./config/database');

const migrate = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('Connected to database...');

        // Check if columns exist
        const [columns] = await connection.query(`SHOW COLUMNS FROM Teams`);
        const hasUsername = columns.some(c => c.Field === 'username');
        const hasPassword = columns.some(c => c.Field === 'password');

        if (!hasUsername) {
            console.log('Adding username column...');
            await connection.query(`ALTER TABLE Teams ADD COLUMN username VARCHAR(255) UNIQUE`);
        } else {
            console.log('Username column already exists.');
        }

        if (!hasPassword) {
            console.log('Adding password column...');
            await connection.query(`ALTER TABLE Teams ADD COLUMN password VARCHAR(255)`);
        } else {
            console.log('Password column already exists.');
        }

        console.log('Migration completed successfully.');
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

migrate();
