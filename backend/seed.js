const { pool } = require('./models');

const seedDatabase = async () => {
    try {
        console.log('Clearing existing data...');
        // Disable foreign key checks to truncate
        await pool.query('SET FOREIGN_KEY_CHECKS = 0');
        await pool.query('TRUNCATE TABLE Bids');
        await pool.query('TRUNCATE TABLE Players');
        await pool.query('TRUNCATE TABLE Teams');
        await pool.query('SET FOREIGN_KEY_CHECKS = 1');

        // Seed Teams
        console.log('Seeding teams...');
        const teams = [
            ['Royal Challengers Bangalore', 'RCB', 80.0, '/logos/rcb.png'],
            ['Gujarat Titans', 'GT', 80.0, '/logos/gt.png'],
            ['Mumbai Indians', 'MI', 80.0, '/logos/mi.png'],
            ['Kings XI Punjab', 'KXIP', 80.0, '/logos/kxip.png']
        ];

        await pool.query(
            'INSERT INTO Teams (name, code, budget, logo) VALUES ?',
            [teams]
        );

        // Seed Players
        console.log('Seeding players...');
        const playerNames = [
            'Virat Kohli', 'Rohit Sharma', 'Jasprit Bumrah', 'MS Dhoni', 'Hardik Pandya',
            'Ravindra Jadeja', 'KL Rahul', 'Shubman Gill', 'Shreyas Iyer', 'Rishabh Pant',
            'Suryakumar Yadav', 'Mohammed Shami', 'Mohammed Siraj', 'Ishan Kishan', 'Yuzvendra Chahal',
            'Kuldeep Yadav', 'Axar Patel', 'Sanju Samson', 'Ravichandran Ashwin', 'Shikhar Dhawan',
            'Bhuvneshwar Kumar', 'Arshdeep Singh', 'Ruturaj Gaikwad', 'Yashasvi Jaiswal', 'Rinku Singh'
        ];

        const playersData = playerNames.map(name => [
            name,
            'General',
            1.0,
            0.0,
            'upcoming'
        ]);

        await pool.query(
            'INSERT INTO Players (name, category, basePrice, currentPrice, status) VALUES ?',
            [playersData]
        );

        console.log('Database seeded successfully!');
        process.exit();
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seedDatabase();
