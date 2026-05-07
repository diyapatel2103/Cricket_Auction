const Team = require('../models/Team');

const getAllTeams = async (req, res) => {
    try {
        const teams = await Team.findAll();
        // Remove passwords
        const safeTeams = teams.map(t => {
            const { password, ...rest } = t;
            return rest;
        });
        res.json({ success: true, teams: safeTeams });
    } catch (error) {
        console.error('Error fetching teams:', error);
        res.status(500).json({ error: 'Failed to fetch teams' });
    }
};

const getTeamById = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ error: 'Team not found' });

        const { password, ...safeTeam } = team;
        res.json({ success: true, team: safeTeam });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch team' });
    }
};

module.exports = {
    getAllTeams,
    getTeamById
};
