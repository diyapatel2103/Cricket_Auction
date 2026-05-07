import { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { AuctionState, Bid, Player, Team } from '../types';

export const useAuction = () => {
    const socket = useSocket();
    const [gameState, setGameState] = useState<AuctionState>({
        livePlayer: null,
        teams: [],
        soldPlayers: [],
        upcomingPlayers: []
    });
    const [loading, setLoading] = useState(true);

    const fetchState = async () => {
        try {
            const res = await fetch('http://localhost:3001/api/auction/state');
            const data = await res.json();
            setGameState(data);
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch state', error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchState();
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on('bid_placed', (data: { playerId: number, amount: number, team: Team, bid: Bid }) => {
            setGameState(prev => {
                if (!prev.livePlayer || prev.livePlayer.id !== data.playerId) return prev;

                // Update live player price
                // Construct new bid object
                const newBid = {
                    ...data.bid,
                    Team: data.team
                };

                const updatedPlayer = {
                    ...prev.livePlayer,
                    currentPrice: data.amount,
                    Bids: [newBid, ...(prev.livePlayer.Bids || [])]
                };

                return {
                    ...prev,
                    livePlayer: updatedPlayer
                };
            });
        });

        socket.on('new_player_live', (player: Player) => {
            setGameState(prev => ({
                ...prev,
                livePlayer: player
            }));
        });

        socket.on('player_sold', (data: { player: Player, team: Team, amount: number }) => {
            setGameState(prev => {
                // Update team budget
                const updatedTeams = prev.teams.map(t =>
                    t.id === data.team.id ? { ...t, budget: t.budget - data.amount } : t
                );

                return {
                    ...prev,
                    livePlayer: null, // No live player until next one starts
                    teams: updatedTeams,
                    soldPlayers: [...prev.soldPlayers, { ...data.player, Team: data.team }],
                };
            });
        });

        socket.on('player_unsold', (data: { player: Player, teamId?: number }) => {
            // If data comes with teamId (from unsell), we need to update budget too? 
            // Actually team_updated event handles budget. We just need to move player.
            // But wait, unsellPlayer emits { player, teamId }.
            // standard 'unsold' (no bids) emits just player.

            // Check if it's the simple format (Player) or complex format ({player, teamId})
            // weak check: if data.player exists, it's complex.

            const player = (data as any).player || data;
            const teamId = (data as any).teamId;

            setGameState(prev => ({
                ...prev,
                livePlayer: null,
                soldPlayers: prev.soldPlayers.filter(p => p.id !== player.id),
                // If it was unsold from auction (passed), it might go back to upcoming or just sit in unsold?
                // Usually unsold players go back to pool or separate list. 
                // For 'unsell' (admin action), we want it back in the pool? 
                // Let's add it to upcoming for now if it was unsold.
                upcomingPlayers: prev.upcomingPlayers.some(p => p.id === player.id)
                    ? prev.upcomingPlayers.map(p => p.id === player.id ? player : p)
                    : [...prev.upcomingPlayers, player]
            }));
        });

        // When a new player is created
        socket.on('player_created', (player: Player) => {
            setGameState(prev => ({
                ...prev,
                upcomingPlayers: [...prev.upcomingPlayers, player]
            }));
        });

        // When a new team is created
        socket.on('team_created', (team: Team) => {
            setGameState(prev => ({
                ...prev,
                teams: [...prev.teams, team]
            }));
        });

        // When a player is deleted
        socket.on('player_deleted', (data: { id: number }) => {
            console.log('socket event: player_deleted', data);
            setGameState(prev => {
                console.log('Removing player with ID:', data.id);
                const updatedUpcoming = prev.upcomingPlayers.filter(p => p.id != data.id);
                console.log('Upcoming count before:', prev.upcomingPlayers.length, 'after:', updatedUpcoming.length);

                return {
                    ...prev,
                    upcomingPlayers: updatedUpcoming,
                    soldPlayers: prev.soldPlayers.filter(p => p.id != data.id)
                };
            });
        });

        // When a team is updated
        socket.on('team_updated', (updatedTeam: Team) => {
            setGameState(prev => ({
                ...prev,
                teams: prev.teams.map(t => t.id === updatedTeam.id ? updatedTeam : t)
            }));
        });

        return () => {
            socket.off('bid_placed');
            socket.off('new_player_live');
            socket.off('player_sold');
            socket.off('player_unsold');
            socket.off('player_created');
            socket.off('team_created');
            socket.off('player_deleted');
            socket.off('team_updated');
        };
    }, [socket]);

    return { gameState, loading, setGameState, refreshState: fetchState };
};
