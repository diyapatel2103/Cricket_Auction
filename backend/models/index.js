const { pool } = require('../config/database');
const Team = require('./Team');
const Player = require('./Player');
const Bid = require('./Bid');
const Auction = require('./Auction');

module.exports = {
    pool,
    Team,
    Player,
    Bid,
    Auction
};
