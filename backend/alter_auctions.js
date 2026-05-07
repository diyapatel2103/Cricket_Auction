const { pool } = require('./models');

const alterTable = async () => {
    try {
        await pool.query("ALTER TABLE Auctions MODIFY COLUMN status ENUM('live', 'completed', 'upcoming', 'cancelled') DEFAULT 'live'");
        console.log("Table altered successfully!");
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

alterTable();
