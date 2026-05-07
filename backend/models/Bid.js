const { pool } = require('../config/database');

const Bid = {
    create: async (data, connection = pool) => {
        const { playerId, teamId, amount } = data;
        const [result] = await connection.query(
            'INSERT INTO Bids (playerId, teamId, amount, timestamp) VALUES (?, ?, ?, NOW())',
            [playerId, teamId, amount]
        );
        return { id: result.insertId, ...data };
    },

    findLatestByPlayer: async (playerId, connection = pool) => {
        const [rows] = await connection.query(
            'SELECT * FROM Bids WHERE playerId = ? ORDER BY amount DESC LIMIT 1',
            [playerId]
        );
        return rows[0];
    },

    findByIdWithTeam: async (id, connection = pool) => {
        const [rows] = await connection.query(`
            SELECT B.*, T.name as teamName, T.code as teamCode, T.logo as teamLogo 
            FROM Bids B 
            JOIN Teams T ON B.teamId = T.id 
            WHERE B.id = ?
        `, [id]);

        if (!rows[0]) return null;

        // Structure it to mimic Sequelize's include
        const bid = rows[0];
        return {
            ...bid,
            Team: {
                id: bid.teamId,
                name: bid.teamName,
                code: bid.teamCode,
                logo: bid.teamLogo
            }
        };
    },

    deleteByPlayer: async (playerId, connection = pool) => {
        const [result] = await connection.query(
            'DELETE FROM Bids WHERE playerId = ?',
            [playerId]
        );
        return result.affectedRows;
    }
};

module.exports = Bid;
