const { pool } = require('../config/database');

const Team = {
    findAll: async () => {
        const [rows] = await pool.query('SELECT * FROM Teams');
        return rows;
    },

    findById: async (id, connection = pool) => {
        // Exclude sensitive data if needed, but for now we might need it for auth check (if used there)
        // Usually findById is for public view, so exclude password
        const [rows] = await connection.query('SELECT * FROM Teams WHERE id = ?', [id]);
        return rows[0];
    },

    findByUsername: async (username, connection = pool) => {
        const [rows] = await connection.query('SELECT * FROM Teams WHERE username = ?', [username]);
        return rows[0];
    },

    updateBudget: async (id, amount, connection = pool) => {
        await connection.query('UPDATE Teams SET budget = budget - ? WHERE id = ?', [amount, id]);
    },

    create: async (teamData, connection = pool) => {
        const { name, code, budget, username, password, logo } = teamData;
        const sql = 'INSERT INTO Teams (name, code, budget, username, password, logo) VALUES (?, ?, ?, ?, ?, ?)';
        const [result] = await connection.query(sql, [name, code, budget || 80, username, password, logo]);
        return result.insertId;
    },

    update: async (id, teamData, connection = pool) => {
        const keys = Object.keys(teamData);
        if (keys.length === 0) return;

        const setClause = keys.map(key => `${key} = ?`).join(', ');
        const values = Object.values(teamData);

        const sql = `UPDATE Teams SET ${setClause} WHERE id = ?`;
        await connection.query(sql, [...values, id]);
    },

    delete: async (id, connection = pool) => {
        // Delete related bids first
        await connection.query('DELETE FROM Bids WHERE teamId = ?', [id]);

        // Reset sold players for this team to unsold
        await connection.query("UPDATE Players SET status = 'unsold', teamId = NULL WHERE teamId = ?", [id]);

        // Finally delete the team
        await connection.query('DELETE FROM Teams WHERE id = ?', [id]);
    }
};

module.exports = Team;
