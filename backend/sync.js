const { pool } = require('./models');

const syncDatabase = async () => {
    try {
        console.log('Syncing database tables...');

        await pool.query(`
            CREATE TABLE IF NOT EXISTS Teams (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                code VARCHAR(255) NOT NULL,
                budget FLOAT DEFAULT 100.0 NOT NULL,
                logo VARCHAR(255),
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS Players (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                category VARCHAR(255) NOT NULL,
                basePrice FLOAT NOT NULL,
                currentPrice FLOAT DEFAULT 0,
                status ENUM('upcoming', 'live', 'sold', 'unsold') DEFAULT 'upcoming',
                image VARCHAR(255),
                teamId INT,
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (teamId) REFERENCES Teams(id)
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS Bids (
                id INT AUTO_INCREMENT PRIMARY KEY,
                amount FLOAT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                playerId INT,
                teamId INT,
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (playerId) REFERENCES Players(id),
                FOREIGN KEY (teamId) REFERENCES Teams(id)
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS Spectators (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS Auctions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                player_id INT NOT NULL,
                start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                end_time DATETIME,
                status ENUM('live', 'completed', 'upcoming', 'cancelled') DEFAULT 'live',
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (player_id) REFERENCES Players(id)
            )
        `);

        console.log('Database & tables synced!');
        process.exit();
    } catch (error) {
        console.error('Error syncing database:', error);
        process.exit(1);
    }
};

syncDatabase();
