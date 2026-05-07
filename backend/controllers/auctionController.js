const { Team, Player, Bid, Auction, pool } = require('../models');

const getAuctionState = async (req, res) => {
    try {
        // Get live player
        const livePlayer = await Player.findOne({ where: { status: 'live' } });

        if (livePlayer) {
            // Get highest bid for live player manually
            const highestBid = await Bid.findLatestByPlayer(livePlayer.id);
            if (highestBid) {
                const bidWithTeam = await Bid.findByIdWithTeam(highestBid.id);
                livePlayer.highestBid = bidWithTeam;
            }
        }

        // Get all teams
        const teams = await Team.findAll();

        // Get recent sold
        const soldPlayers = await Player.findAll(
            { status: 'sold' },
            { order: [['updatedAt', 'ASC']] }
        );

        // Fetch team for each sold player
        for (let player of soldPlayers) {
            if (player.teamId) {
                player.Team = await Team.findById(player.teamId);
            }
        }

        // Get upcoming
        const upcomingPlayers = await Player.findAll(
            { status: 'upcoming' },
            { order: [['id', 'ASC']] }
        );

        res.json({
            livePlayer,
            teams,
            soldPlayers,
            upcomingPlayers
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

const placeBid = async (req, res) => {
    const { teamId, playerId, amount } = req.body;
    const io = req.app.get('io');

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const player = await Player.findById(playerId, connection);
        const team = await Team.findById(teamId, connection);

        if (!player || player.status !== 'live') {
            await connection.rollback();
            return res.status(400).json({ error: 'Player is not currently up for auction' });
        }

        if (!team) {
            await connection.rollback();
            return res.status(400).json({ error: 'Invalid team' });
        }

        // Check budget availability
        if (amount > team.budget) {
            await connection.rollback();
            return res.status(400).json({ error: 'Insufficient budget' });
        }

        // 3.2 Minimum Player Rule
        const playersBought = await Player.count({ teamId: team.id, status: 'sold' }, connection);
        const futureSlotsNeeded = Math.max(0, 4 - playersBought);
        const minFutureCost = futureSlotsNeeded * 1.0;
        const remainingBudgetAfterBid = team.budget - amount;

        if (remainingBudgetAfterBid < minFutureCost) {
            await connection.rollback();
            return res.status(400).json({
                error: `Bid invalid. You need to reserve ${minFutureCost} Cr for remaining ${futureSlotsNeeded} players.`
            });
        }

        // Check if allow base price bid
        const highestBid = await Bid.findLatestByPlayer(playerId, connection);

        if (highestBid) {
            // If bids exist, new bid must be higher than current max
            if (amount <= highestBid.amount) {
                await connection.rollback();
                return res.status(400).json({ error: 'Bid must be higher than current price' });
            }
        } else {
            // First bid. Must be >= basePrice
            if (amount < player.basePrice) {
                await connection.rollback();
                return res.status(400).json({ error: 'Bid must be at least the base price' });
            }
        }

        // Place Bid
        const newBid = await Bid.create({
            playerId,
            teamId,
            amount
        }, connection);

        // Update Player current price
        await Player.update({ currentPrice: amount, teamId }, { id: playerId }, connection);

        await connection.commit();

        // Broadcast update
        const bidWithDetails = await Bid.findByIdWithTeam(newBid.id);

        io.emit('bid_placed', {
            playerId,
            amount,
            team: bidWithDetails.Team,
            bid: bidWithDetails
        });

        res.json({ success: true, bid: bidWithDetails });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ error: 'Bid failed' });
    } finally {
        connection.release();
    }
};

const startPlayerAuction = async (req, res) => {
    const { playerId } = req.body;
    const io = req.app.get('io');

    try {
        const player = await Player.findById(playerId);
        if (!player) return res.status(404).json({ error: 'Player not found' });

        // Reset previous live player if any
        await Player.update({ status: 'unsold' }, { status: 'live' });

        // Close any previously active auctions
        await Auction.closeAllActive();

        // Clean up any old bids for this player
        await Bid.deleteByPlayer(playerId);

        await Player.update(
            { status: 'live', currentPrice: player.basePrice, teamId: null },
            { id: playerId }
        );

        // CREATE AUCTION RECORD
        await Auction.create({ player_id: playerId, start_time: new Date() });

        const updatedPlayer = await Player.findById(playerId);
        io.emit('new_player_live', updatedPlayer);
        res.json({ success: true, player: updatedPlayer });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const sellPlayer = async (req, res) => {
    const { playerId } = req.body;
    const io = req.app.get('io');
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const player = await Player.findById(playerId, connection);

        if (!player) {
            await connection.rollback();
            return res.status(404).json({ error: 'Player not found' });
        }

        const successfulBid = await Bid.findLatestByPlayer(playerId, connection);

        // VALIDATION: Prevent selling without bids
        if (!successfulBid) {
            await connection.rollback();
            return res.status(400).json({
                error: 'Cannot sell player without any bids. At least one team must bid before selling.'
            });
        }

        const winningTeam = await Team.findById(successfulBid.teamId, connection);

        // Deduct budget
        const newBudget = winningTeam.budget - successfulBid.amount;
        if (newBudget < 0) {
            throw new Error('Budget consistency error');
        }

        await connection.query('UPDATE Teams SET budget = ? WHERE id = ?', [newBudget, winningTeam.id]);
        await connection.query('UPDATE teambudgets SET remaining_purse = ?, used_purse = total_purse - ? WHERE team_code = ?', [newBudget, newBudget, winningTeam.code]);

        await Player.update(
            { status: 'sold', teamId: winningTeam.id },
            { id: playerId },
            connection
        );

        // Close active auction
        const activeAuction = await Auction.findActiveByPlayer(playerId, connection);
        if (activeAuction) {
            await Auction.updateEndTime(activeAuction.id, new Date(), 'completed', connection);
        }

        await connection.commit();

        const finalPlayer = await Player.findById(playerId);
        const finalTeam = await Team.findById(winningTeam.id);

        io.emit('player_sold', { player: finalPlayer, team: finalTeam, amount: successfulBid.amount });
        io.emit('team_updated', finalTeam); // Broadcast updated budget
        res.json({ success: true, player: finalPlayer, team: finalTeam });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

const getTeamPlayers = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);

        // Fetch all sold players for this team
        const players = await Player.findAll(
            { teamId, status: 'sold' },
            { order: [['updatedAt', 'DESC']] }
        );

        res.json({ players });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

const createPlayer = async (req, res) => {
    try {
        const { name, category, basePrice } = req.body;
        let image = req.body.image;

        // Handle file upload
        if (req.file) {
            image = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
        }

        // Validation
        if (!name || !category || !basePrice) {
            return res.status(400).json({ error: 'Missing required fields: name, category, basePrice' });
        }

        if (basePrice < 1) {
            return res.status(400).json({ error: 'Base price must be at least 1 Cr' });
        }

        const playerId = await Player.create({ name, category, basePrice, image });
        const newPlayer = await Player.findById(playerId);

        // Broadcast to all clients
        const io = req.app.get('io');
        io.emit('player_created', newPlayer);

        res.json({ success: true, player: newPlayer });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create player' });
    }
};

const createTeam = async (req, res) => {
    try {
        const { name, code, budget } = req.body;
        let logo = req.body.logo;
        if (req.file) {
            logo = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
        }

        // Validation
        if (!name || !code) {
            return res.status(400).json({ error: 'Missing required fields: name, code' });
        }
        if (code.length > 4) {
            return res.status(400).json({ error: 'Team code must be 4 characters or less' });
        }

        const teamId = await Team.create({ name, code, budget: budget || 80, logo });
        const newTeam = await Team.findById(teamId);

        // Broadcast to all clients
        const io = req.app.get('io');
        io.emit('team_created', newTeam);

        res.json({ success: true, team: newTeam });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create team' });
    }
};

const deletePlayer = async (req, res) => {
    const { id } = req.params;
    const io = req.app.get('io');

    try {
        const player = await Player.findById(id);
        if (!player) return res.status(404).json({ error: 'Player not found' });

        await Player.delete(id);

        // Broadcast to clients
        io.emit('player_deleted', { id: parseInt(id) });

        res.json({ success: true, message: 'Player deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete player' });
    }
};

const bcrypt = require('bcryptjs');

const updateTeam = async (req, res) => {
    const { id } = req.params;
    const { name, code, budget, username, password } = req.body;
    const io = req.app.get('io');

    try {
        const updates = { name, code, budget };

        if (username) updates.username = username;

        if (password && password.trim() !== '') {
            updates.password = await bcrypt.hash(password, 10);
        }

        if (req.file) {
            updates.logo = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
        } else if (req.body.logo) {
            updates.logo = req.body.logo;
        }

        await Team.update(id, updates); // Fixed: Pass id as first arg, updates as second
        const updatedTeam = await Team.findById(id);

        // Remove password before emitting/returning
        if (updatedTeam.password) delete updatedTeam.password;

        // Broadcast to clients
        io.emit('team_updated', updatedTeam);

        res.json({ success: true, team: updatedTeam });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update team' });
    }
};

const unsellPlayer = async (req, res) => {
    const { playerId } = req.body;
    const io = req.app.get('io');
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const player = await Player.findById(playerId, connection);

        if (!player) {
            await connection.rollback();
            return res.status(404).json({ error: 'Player not found' });
        }

        if (player.status !== 'sold' && player.status !== 'unsold') {
            await connection.rollback();
            return res.status(400).json({ error: 'Player is not sold/unsold' });
        }

        let updatedTeam = null;

        if (player.status === 'sold' && player.teamId) {
            const team = await Team.findById(player.teamId, connection);

            // Refund budget
            // We need to know the price at which it was sold. 
            // We can assume currentPrice on the player reflects the sold price.
            const refundAmount = player.currentPrice;
            const newBudget = team.budget + refundAmount;

            await connection.query('UPDATE Teams SET budget = ? WHERE id = ?', [newBudget, team.id]);
            await connection.query('UPDATE teambudgets SET remaining_purse = ?, used_purse = total_purse - ? WHERE team_code = ?', [newBudget, newBudget, team.code]);
            updatedTeam = await Team.findById(team.id, connection);
        }

        // Reset player
        const targetStatus = (req.body.targetStatus === 'unsold') ? 'unsold' : 'upcoming';

        await Player.update(
            { status: targetStatus, teamId: null, currentPrice: 0 },
            { id: playerId },
            connection
        );

        await connection.commit();

        const updatedPlayer = await Player.findById(playerId);


        io.emit('player_unsold', { player: updatedPlayer, teamId: updatedTeam ? updatedTeam.id : null });

        // Also emit team update so budget reflects immediately everywhere
        if (updatedTeam) {
            io.emit('team_updated', updatedTeam);
        }

        res.json({ success: true, player: updatedPlayer });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

module.exports = {
    getAuctionState,
    placeBid,
    startPlayerAuction,
    sellPlayer,
    getTeamPlayers,
    createPlayer,
    createTeam,
    deletePlayer,
    updateTeam,
    unsellPlayer,
    getAllPlayers: async (req, res) => {
        try {
            const players = await Player.findAll({}, { order: [['id', 'ASC']] });
            res.json({ players });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Failed to fetch players' });
        }
    },

    markUnsold: async (req, res) => {
        const { playerId } = req.body;
        const io = req.app.get('io');

        try {
            const player = await Player.findById(playerId);

            // Clean up bids
            await Bid.deleteByPlayer(playerId);

            // Reset player -> to UPCOMING as requested
            await Player.update(
                { status: 'upcoming', teamId: null, currentPrice: 0 },
                { id: playerId }
            );

            // Close active auction
            const activeAuction = await Auction.findActiveByPlayer(playerId);
            if (activeAuction) {
                await Auction.updateEndTime(activeAuction.id, new Date(), 'upcoming');
            }

            const updatedPlayer = await Player.findById(playerId);
            io.emit('player_unsold', updatedPlayer);

            res.json({ success: true });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Failed to mark unsold' });
        }
    },

    deleteTeam: async (req, res) => {
        const { id } = req.params;
        const io = req.app.get('io');
        try {
            await Team.delete(id);
            io.emit('team_deleted', { id: parseInt(id) });
            res.json({ success: true, message: 'Team deleted' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Failed to delete team' });
        }
    },

    updatePlayer: async (req, res) => {
        const { id } = req.params;
        const { name, category, basePrice } = req.body;
        const io = req.app.get('io');
        try {
            const updates = {
                name,
                category,
                basePrice: parseFloat(basePrice)
            };

            // Handle image upload
            if (req.file) {
                updates.image = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
            } else if (req.body.image) {
                updates.image = req.body.image;
            }

            await Player.update(updates, { id });
            const updatedPlayer = await Player.findById(id);
            io.emit('player_updated', updatedPlayer);
            res.json({ success: true, player: updatedPlayer });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Failed to update player' });
        }
    }
};
