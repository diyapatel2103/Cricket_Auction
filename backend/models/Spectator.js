const { pool } = require('../config/database');

const Spectator = {
    findByUsername: async (username) => {
        const [rows] = await pool.query('SELECT * FROM Spectators WHERE username = ?', [username]);
        return rows[0];
    },

    findByEmail: async (email) => {
        const [rows] = await pool.query('SELECT * FROM Spectators WHERE email = ?', [email]);
        return rows[0];
    },

    findById: async (id) => {
        const [rows] = await pool.query('SELECT * FROM Spectators WHERE id = ?', [id]);
        return rows[0];
    },

    create: async (spectatorData) => {
        const { username, password, email } = spectatorData;
        const [result] = await pool.query(
            'INSERT INTO Spectators (username, password, email) VALUES (?, ?, ?)',
            [username, password, email]
        );
        return result.insertId;
    }
};

module.exports = Spectator;
