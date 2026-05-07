const { pool } = require('./config/database');

const resetAuction = async () => {
    try {
        console.log('Resetting Auction...');
        const connection = await pool.getConnection();

        // 1. Delete all Bids
        await connection.query('DELETE FROM Bids');
        console.log('Cleared all Bids.');

        // 2. Reset Players
        // Set to 'upcoming' so they can be auctioned again.
        // Reset currentPrice to basePrice.
        // Clear teamId.
        await connection.query("UPDATE Players SET status = 'upcoming', teamId = NULL, currentPrice = basePrice");
        console.log('Reset all Players to "upcoming" status.');

        // 3. Reset Teams
        // Reset budget to 80 Cr (default)
        await connection.query('UPDATE Teams SET budget = 80');
        console.log('Reset Team budgets to 80 Cr.');

        connection.release();
        console.log('Auction Reset Successfully.');
        process.exit(0);
    } catch (e) {
        console.error('Reset Failed:', e);
        process.exit(1);
    }
}

resetAuction();
