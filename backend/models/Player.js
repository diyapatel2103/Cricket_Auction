const { pool } = require('../config/database');

const Player = {
    findAll: async (where = {}, options = {}) => {
        let sql = 'SELECT * FROM Players';
        const params = [];

        const conditions = Object.keys(where).map(key => {
            params.push(where[key]);
            return `${key} = ?`;
        });

        if (conditions.length > 0) {
            sql += ` WHERE ${conditions.join(' AND ')}`;
        }

        if (options.order) {
            sql += ` ORDER BY ${options.order.map(o => o.join(' ')).join(', ')}`;
        }

        if (options.limit) {
            sql += ` LIMIT ${options.limit}`;
        }

        const [rows] = await pool.query(sql, params);
        return rows;
    },

    findOne: async (options, connection = pool) => {
        let sql = 'SELECT * FROM Players';
        const params = [];

        if (options.where) {
            const conditions = Object.keys(options.where).map(key => {
                params.push(options.where[key]);
                return `${key} = ?`;
            });
            sql += ` WHERE ${conditions.join(' AND ')}`;
        }

        sql += ' LIMIT 1';

        const [rows] = await connection.query(sql, params);
        return rows[0];
    },

    findById: async (id, connection = pool) => {
        const [rows] = await connection.query('SELECT * FROM Players WHERE id = ?', [id]);
        return rows[0];
    },

    update: async (values, where, connection = pool) => {
        const setSql = Object.keys(values).map(key => `${key} = ?`).join(', ');
        const setParams = Object.values(values);

        const whereSql = Object.keys(where).map(key => `${key} = ?`).join(' AND ');
        const whereParams = Object.values(where);

        const sql = `UPDATE Players SET ${setSql} WHERE ${whereSql}`;
        const params = [...setParams, ...whereParams];

        await connection.query(sql, params);
    },

    count: async (where, connection = pool) => {
        let sql = 'SELECT COUNT(*) as count FROM Players';
        const params = [];
        const conditions = Object.keys(where).map(key => {
            params.push(where[key]);
            return `${key} = ?`;
        });
        if (conditions.length > 0) {
            sql += ` WHERE ${conditions.join(' AND ')}`;
        }
        const [rows] = await connection.query(sql, params);
        return rows[0].count;
    },

    create: async (playerData, connection = pool) => {
        const { name, category, basePrice, image } = playerData;
        const sql = `INSERT INTO Players (name, category, basePrice, currentPrice, status, image) 
                     VALUES (?, ?, ?, ?, 'upcoming', ?)`;
        const [result] = await connection.query(sql, [name, category, basePrice, basePrice, image || null]);
        return result.insertId;
    },

    delete: async (id, connection = pool) => {
        // Delete related bids first to avoid foreign key constraint errors
        await connection.query('DELETE FROM Bids WHERE playerId = ?', [id]);
        await connection.query('DELETE FROM Players WHERE id = ?', [id]);
    }
};

module.exports = Player;
