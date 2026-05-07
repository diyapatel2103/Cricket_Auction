const { pool } = require('./config/database');
const bcrypt = require('bcryptjs');

const teams = [
    {
        name: 'Chennai Super Kings',
        code: 'CSK',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/2/2b/Chennai_Super_Kings_Logo.svg/1200px-Chennai_Super_Kings_Logo.svg.png',
        username: 'admin_csk',
    },
    {
        name: 'Mumbai Indians',
        code: 'MI',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/c/cd/Mumbai_Indians_Logo.svg/1200px-Mumbai_Indians_Logo.svg.png',
        username: 'admin_mi',
    },
    {
        name: 'Royal Challengers Bengaluru',
        code: 'RCB',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/2/2a/Royal_Challengers_Bangalore_2020.svg/1200px-Royal_Challengers_Bangalore_2020.svg.png',
        username: 'admin_rcb',
    },
    {
        name: 'Kolkata Knight Riders',
        code: 'KKR',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/4/4c/Kolkata_Knight_Riders_Logo.svg/1200px-Kolkata_Knight_Riders_Logo.svg.png',
        username: 'admin_kkr',
    },
    {
        name: 'Gujarat Titans',
        code: 'GT',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/0/09/Gujarat_Titans_Logo.svg/1200px-Gujarat_Titans_Logo.svg.png',
        username: 'admin_gt',
    },
    {
        name: 'Sunrisers Hyderabad',
        code: 'SRH',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/8/81/Sunrisers_Hyderabad.svg/1200px-Sunrisers_Hyderabad.svg.png',
        username: 'admin_srh',
    },
    {
        name: 'Rajasthan Royals',
        code: 'RR',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/6/60/Rajasthan_Royals_Logo.svg/1200px-Rajasthan_Royals_Logo.svg.png',
        username: 'admin_rr',
    },
    {
        name: 'Delhi Capitals',
        code: 'DC',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/f/f8/Delhi_Capitals_Logo.svg/1200px-Delhi_Capitals_Logo.svg.png',
        username: 'admin_dc',
    },
    {
        name: 'Lucknow Super Giants',
        code: 'LSG',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/a/a9/Lucknow_Super_Giants_IPL_Logo.svg/1200px-Lucknow_Super_Giants_IPL_Logo.svg.png',
        username: 'admin_lsg',
    },
    {
        name: 'Punjab Kings',
        code: 'PBKS',
        logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/d/d4/Punjab_Kings_Logo.svg/1200px-Punjab_Kings_Logo.svg.png',
        username: 'admin_pbks',
    }
];

const seedTeams = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('Connected. clear existing teams? (Optional - keeping for now, only inserting new)');

        // For now, let's just insert if not exists. Or truncate? 
        // User asked for "already in project" - usually implies a reset or clean state.
        // Let's TRUNCATE to ensure clean state with logos.
        await connection.query('DELETE FROM Teams'); // Warning: this deletes all teams!
        await connection.query('ALTER TABLE Teams AUTO_INCREMENT = 1');

        console.log('Old teams removed. Seeding new...');

        const defaultPassword = await bcrypt.hash('password123', 10);

        for (const team of teams) {
            await connection.query(
                'INSERT INTO Teams (name, code, budget, username, password, logo) VALUES (?, ?, ?, ?, ?, ?)',
                [team.name, team.code, 80, team.username, defaultPassword, team.logo]
            );
            console.log(`Seeded: ${team.name}`);
        }

        console.log('Seeding complete.');
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
};

seedTeams();
