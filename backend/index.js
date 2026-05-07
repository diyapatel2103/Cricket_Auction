const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*', // Allow all origins for now, specific frontend URL in production
        methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
});

const teamRoutes = require('./routes/teamRoutes');
const auctionRoutes = require('./routes/auctionRoutes');
const authRoutes = require('./routes/authRoutes');
const spectatorRoutes = require('./routes/spectatorRoutes');
const { connectDB } = require('./config/database');

app.use(cors());
app.use(express.json());

// Make io accessible to routers
app.set('io', io);

// Database Connection
connectDB();

// Routes
app.use('/api/teams', teamRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/auction', auctionRoutes);
app.use('/api/spectators', spectatorRoutes);
app.use('/uploads', express.static('uploads'));

app.get('/', (req, res) => {
    res.send('Cricket Auction Backend API');
});

// Socket.IO connection
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

module.exports = { app, io };
