const express = require('express');
const router = express.Router();
const auctionController = require('../controllers/auctionController');

const upload = require('../middleware/uploadMiddleware');

router.get('/state', auctionController.getAuctionState);
router.get('/team/:id/players', auctionController.getTeamPlayers);
router.post('/bid', auctionController.placeBid);
router.post('/start-player', auctionController.startPlayerAuction); // Admin
router.post('/sell-player', auctionController.sellPlayer); // Admin
router.post('/players', upload.single('image'), auctionController.createPlayer); // Admin - Create new player
router.post('/teams', upload.single('logo'), auctionController.createTeam); // Admin - Create new team
router.put('/teams/:id', upload.single('logo'), auctionController.updateTeam); // Admin - Update team
router.delete('/players/:id', auctionController.deletePlayer); // Admin - Delete player
router.post('/unsell', auctionController.unsellPlayer); // Admin - Unsell player
router.post('/mark-unsold', auctionController.markUnsold); // Admin - Mark Live player as Unsold
router.delete('/teams/:id', auctionController.deleteTeam); // Admin - Delete team
router.put('/players/:id', upload.single('image'), auctionController.updatePlayer); // Admin - Update player
router.get('/players', auctionController.getAllPlayers); // Admin - Get all players

module.exports = router;
