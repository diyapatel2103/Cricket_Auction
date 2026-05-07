const { pool } = require('./config/database');
const Team = require('./models/Team');
const bcrypt = require('bcryptjs');

const verify = async () => {
    try {
        console.log('Testing DB connection...');
        const [rows] = await pool.query('SELECT 1');
        console.log('DB Connection OK');

        console.log('Testing findByUsername for admin_csk...');
        const team = await Team.findByUsername('admin_csk');

        if (!team) {
            console.error('ERROR: Team admin_csk not found!');
        } else {
            console.log('Team found:', team.name, team.username);
            console.log('Password hash:', team.password);

            const isMatch = await bcrypt.compare('password123', team.password);
            console.log('Password check (password123):', isMatch);
        }

        process.exit(0);
    } catch (error) {
        console.error('Verification failed:', error);
        process.exit(1);
    }
};

verify();
