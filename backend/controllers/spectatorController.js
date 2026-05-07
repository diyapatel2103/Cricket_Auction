const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Spectator = require('../models/Spectator');

const JWT_SECRET = process.env.JWT_SECRET || 'cricheroes_secret_key';

const signup = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Check if username or email exists
        const existingUser = await Spectator.findByUsername(username);
        if (existingUser) {
            return res.status(400).json({ error: 'Username already taken' });
        }

        const existingEmail = await Spectator.findByEmail(email);
        if (existingEmail) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const spectatorId = await Spectator.create({
            username,
            email,
            password: hashedPassword
        });

        const newSpectator = await Spectator.findById(spectatorId);
        delete newSpectator.password;

        const token = jwt.sign({ id: spectatorId, username: newSpectator.username, role: 'spectator' }, JWT_SECRET, { expiresIn: '24h' });

        res.json({ success: true, token, user: newSpectator });
    } catch (error) {
        console.error('Spectator signup error:', error);
        res.status(500).json({ error: 'Signup failed' });
    }
};

const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Missing credentials' });
        }

        const spectator = await Spectator.findByUsername(username);
        if (!spectator) {
            return res.status(400).json({ error: 'Invalid username or password' });
        }

        const isMatch = await bcrypt.compare(password, spectator.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid username or password' });
        }

        const token = jwt.sign({ id: spectator.id, username: spectator.username, role: 'spectator' }, JWT_SECRET, { expiresIn: '24h' });

        delete spectator.password;

        res.json({ success: true, token, user: spectator });
    } catch (error) {
        console.error('Spectator login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
};

module.exports = {
    signup,
    login
};
