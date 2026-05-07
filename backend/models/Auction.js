const { pool } = require('../config/database');

const Auction = {
    create: async (auctionData, connection = pool) => {
        const { player_id, start_time } = auctionData;
        const sql = 'INSERT INTO Auctions (player_id, start_time) VALUES (?, ?)';
        const [result] = await connection.query(sql, [player_id, start_time || new Date()]);
        return result.insertId;
    },

    findByPlayer: async (player_id, connection = pool) => {
        const [rows] = await connection.query('SELECT * FROM Auctions WHERE player_id = ? ORDER BY id DESC', [player_id]);
        return rows;
    },

    findActiveByPlayer: async (player_id, connection = pool) => {
        const [rows] = await connection.query('SELECT * FROM Auctions WHERE player_id = ? AND status = "live" ORDER BY id DESC LIMIT 1', [player_id]);
        return rows[0];
    },

    updateEndTime: async (id, end_time, status = 'completed', connection = pool) => {
        const sql = 'UPDATE Auctions SET end_time = ?, status = ? WHERE id = ?';
        await connection.query(sql, [end_time || new Date(), status, id]);
    },
    
    closeAllActive: async (connection = pool) => {
        const sql = 'UPDATE Auctions SET end_time = NOW(), status = "completed" WHERE status = "live"';
        await connection.query(sql);
    }
};

module.exports = Auction;
