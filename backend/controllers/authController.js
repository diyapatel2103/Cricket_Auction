const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Team = require('../models/Team');

const JWT_SECRET = process.env.JWT_SECRET || 'cricheroes_secret_key';

const signup = async (req, res) => {
    try {
        const { name, code, budget, username, password } = req.body;

        let logo = req.body.logo;
        if (req.file) {
            logo = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
        }

        if (!name || !code || !username || !password) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Check if username exists
        const existingTeam = await Team.findByUsername(username);
        if (existingTeam) {
            return res.status(400).json({ error: 'Username already taken' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const teamId = await Team.create({
            name,
            code,
            budget: budget || 80,
            username,
            password: hashedPassword,
            logo
        });

        const newTeam = await Team.findById(teamId);

        // Remove password before sending
        delete newTeam.password;

        const token = jwt.sign({ id: teamId, username: newTeam.username }, JWT_SECRET, { expiresIn: '24h' });

        // Emit socket event for new team
        const io = req.app.get('io');
        io.emit('team_created', newTeam);

        res.json({ success: true, token, team: newTeam });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Signup failed' });
    }
};

const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Missing credentials' });
        }

        const team = await Team.findByUsername(username);
        if (!team) {
            return res.status(400).json({ error: 'Invalid username or password' });
        }

        const isMatch = await bcrypt.compare(password, team.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid username or password' });
        }

        const token = jwt.sign({ id: team.id, username: team.username }, JWT_SECRET, { expiresIn: '24h' });

        // Remove password
        delete team.password;

        res.json({ success: true, token, team });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
};

module.exports = {
    signup,
    login,

    adminLogin: async (req, res) => {
        try {
            const { username, password } = req.body;

            // Simple hardcoded check for now (or use env vars in real app)
            // USER REQUESTED: "logged in using admin credentials"
            if (username === 'admin' && password === 'admin123') {
                const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
                return res.json({ success: true, token });
            }

            return res.status(401).json({ error: 'Invalid admin credentials' });
        } catch (error) {
            console.error('Admin login error:', error);
            res.status(500).json({ error: 'Login failed' });
        }
    }
};
