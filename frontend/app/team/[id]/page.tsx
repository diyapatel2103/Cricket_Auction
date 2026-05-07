'use client';

import { useAuction } from '@/hooks/useAuction';
import { useSocket } from '@/context/SocketContext';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';

interface Player {
    id: number;
    name: string;
    category: string;
    basePrice: number;
    currentPrice: number;
    status: string;
    teamId: number | null;
    highestBid?: any;
    Bids?: any[];
    image?: string;
}

export default function TeamDashboard() {
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string;
    const teamId = parseInt(id); // Ensure correct type

    const { gameState, refreshState } = useAuction();
    const { livePlayer, teams } = gameState;
    const socket = useSocket();
    const [bidding, setBidding] = useState(false);
    const [teamPlayers, setTeamPlayers] = useState<Player[]>([]);

    const team = teams.find(t => t.id === teamId);

    // Fetch all players for this team
    useEffect(() => {
        const fetchTeamPlayers = async () => {
            try {
                const res = await fetch(`http://localhost:3001/api/auction/team/${teamId}/players`);
                const data = await res.json();
                setTeamPlayers(data.players || []);
            } catch (error) {
                console.error('Failed to fetch team players:', error);
            }
        };

        if (teamId) {
            fetchTeamPlayers();
        }
    }, [teamId]);

    // Listen for real-time player sold events
    useEffect(() => {
        if (!socket) return;

        const handlePlayerSold = (data: { player: Player; team: any; amount: number }) => {
            // If this player was sold to our team, add them to the list
            if (data.player.teamId === teamId) {
                setTeamPlayers(prev => {
                    // Check if player already exists
                    const exists = prev.find(p => p.id === data.player.id);
                    if (exists) {
                        return prev.map(p => p.id === data.player.id ? data.player : p);
                    } else {
                        return [data.player, ...prev];
                    }
                });
            }
        };

        const handlePlayerUnsold = (data: { player: Player, teamId?: number }) => {
            // If player (re)moved from our team
            // Data content depends on how backend sends it. 
            // Logic: Remove from list if ID matches.
            const player = (data as any).player || data;
            setTeamPlayers(prev => prev.filter(p => p.id !== player.id));
        };

        socket.on('player_sold', handlePlayerSold);
        socket.on('player_unsold', handlePlayerUnsold);

        return () => {
            socket.off('player_sold', handlePlayerSold);
            socket.off('player_unsold', handlePlayerUnsold);
        };
    }, [socket, teamId]);

    const handleLogout = () => {
        // Clear tokens
        localStorage.removeItem('teamToken');
        // Redirect
        router.push('/login');
    };

    if (!team) return <div className="text-white">Team not found</div>;

    const handleBid = async (amount: number) => {
        if (!livePlayer) return;
        setBidding(true);
        try {
            const res = await fetch('http://localhost:3001/api/auction/bid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    teamId: Number(teamId),
                    playerId: Number(livePlayer.id),
                    amount: Number(amount)
                })
            });

            const text = await res.text();
            try {
                const data = JSON.parse(text);
                if (data.error) {
                    alert(data.error);
                    if (data.error.includes("higher than current price")) {
                        refreshState();
                    }
                } else if (!res.ok) {
                    alert('Server error: ' + res.status);
                }
            } catch (err) {
                console.error('Invalid JSON response:', text);
                alert('Server returned invalid response');
            }
        } catch (e) {
            console.error(e);
            alert('Connection failed. Is backend running?');
        }
        setBidding(false);
    };



    const currentPrice = livePlayer ? Number(livePlayer.currentPrice || 0) : 0;

    // Determine next bid:
    // If no bids placed yet, next bid can be Base Price.
    // If bids exist, next bid must be Current + Increment.
    // We check if highestBid exists (from initial load) or Bids array (from socket updates).
    // Note: If currentPrice == basePrice, it might be no bids OR bid at base price.

    const player = livePlayer as any;
    const hasBids = player && (
        (player.highestBid != null) ||
        (player.Bids && player.Bids.length > 0) ||
        (currentPrice > (player.basePrice || 0))
    );

    const nextBid = (!hasBids && livePlayer) ? livePlayer.basePrice : (currentPrice + 0.5);

    return (
        <div className="min-h-screen bg-black text-white p-4 md:p-8">
            <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6 md:gap-0">
                <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6 text-center md:text-left">
                    <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-white/10 flex items-center justify-center overflow-hidden border-4 border-white/5 shadow-xl">
                        {team.logo ? (
                            <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-3xl md:text-4xl font-bold">{team.code[0]}</span>
                        )}
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold">{team.name} Dashboard</h1>
                        <p className="text-gray-400 text-sm md:text-base">Team ID: {team.id} | {team.code}</p>
                    </div>
                </div>
                <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6 w-full md:w-auto">
                    <div className="bg-gradient-to-r from-green-500 to-emerald-700 px-6 py-3 md:px-8 md:py-4 rounded-2xl w-full md:w-auto text-center">
                        <p className="text-xs md:text-sm opacity-80 uppercase tracking-widest">Available Budget</p>
                        <p className="text-2xl md:text-4xl font-mono font-bold">₹ {team.budget.toFixed(2)} Cr</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-xl transition-colors w-full md:w-auto"
                    >
                        Logout
                    </button>
                </div>
            </header>

            <section className="bg-white/5 backdrop-blur-md rounded-3xl p-6 md:p-8 text-center border border-white/10 shadow-2xl relative overflow-hidden">
                {/* Background glow effects */}
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-blue-600/10 to-purple-600/10 pointer-events-none" />
                <div className="relative z-10 text-center">
                    {livePlayer ? (
                        <div className="flex flex-col md:flex-row items-center md:items-center gap-6 md:gap-12 justify-center max-w-5xl mx-auto">
                            {/* Player Image - Square */}
                            <div className="w-48 h-48 md:w-64 md:h-64 bg-gray-800 rounded-2xl flex items-center justify-center overflow-hidden border border-white/10 shadow-2xl relative flex-shrink-0">
                                {livePlayer.image ? (
                                    <img
                                        src={livePlayer.image}
                                        alt={livePlayer.name}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).style.display = 'none';
                                            (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                                        }}
                                    />
                                ) : null}
                                <span className={`text-6xl md:text-8xl font-bold text-gray-600 ${livePlayer.image ? 'hidden' : ''}`}>
                                    {livePlayer.name.charAt(0)}
                                </span>
                            </div>

                            {/* Player Info, Price & Buttons - Right Column */}
                            <div className="flex flex-col text-center md:text-left items-center md:items-start">
                                <h2 className="text-sm text-gray-400 uppercase tracking-widest mb-1">Currently Bidding For</h2>
                                <h1 className="text-3xl md:text-5xl font-black mb-1 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">{livePlayer.name}</h1>
                                {livePlayer.category !== 'General' && (
                                    <p className="text-lg text-blue-400 mb-4 font-medium">{livePlayer.category}</p>
                                )}

                                <div className="text-5xl md:text-6xl font-mono text-yellow-500 font-bold drop-shadow-[0_2px_10px_rgba(234,179,8,0.3)] mb-6">
                                    ₹ {livePlayer.currentPrice.toFixed(2)} Cr
                                </div>

                                {/* Bid Buttons */}
                                <div className="flex flex-row gap-4 w-full justify-center md:justify-start">
                                    <button
                                        onClick={() => handleBid(nextBid)}
                                        disabled={bidding || team.budget < nextBid}
                                        className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-xl text-xl font-bold hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(37,99,235,0.3)] active:scale-95 flex-1 md:flex-none min-w-[200px]">
                                        {bidding ? 'BIDDING...' : `BID ₹ ${nextBid.toFixed(2)} Cr`}
                                    </button>
                                    <button
                                        onClick={() => handleBid(currentPrice + 1.0)}
                                        disabled={bidding || team.budget < (currentPrice + 1.0)}
                                        className="bg-gray-800 text-white px-6 py-4 rounded-xl text-xl font-bold hover:bg-gray-700 transition disabled:opacity-50 border border-gray-700 flex-none hover:border-gray-500">
                                        + 1 Cr
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="py-8 md:py-12 flex flex-col items-center justify-center">
                            <div className="animate-spin rounded-full h-10 w-10 md:h-12 md:w-12 border-b-2 border-white mb-3"></div>
                            <h2 className="text-lg md:text-2xl text-gray-500">Waiting for Auctioneer...</h2>
                        </div>
                    )}
                </div>
            </section>

            {/* Players Bought Section */}
            <section className="mt-8 md:mt-10">
                <h2 className="text-2xl font-bold mb-6 border-b border-gray-800 pb-2">Purchased Players ({teamPlayers.length})</h2>
                {
                    teamPlayers.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {teamPlayers.map(p => (
                                <div key={p.id} className="bg-gray-900 border border-green-900/50 p-4 md:p-6 rounded-xl relative overflow-hidden">
                                    <div className="absolute top-0 right-0 bg-green-600 text-[10px] md:text-xs font-bold px-2 py-1 rounded-bl-lg">BOUGHT</div>
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-800 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                                            {p.image ? (
                                                <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-xl md:text-2xl font-bold">{p.name.charAt(0)}</span>
                                            )}
                                        </div>
                                        <div>
                                            <h3 className="text-lg md:text-xl font-bold">{p.name}</h3>
                                            <p className="text-gray-400 text-sm">{p.category}</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center border-t border-gray-800 pt-4">
                                        <p className="text-xl md:text-2xl font-mono text-green-400 font-bold">₹ {p.currentPrice} Cr</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-gray-500 bg-gray-900 p-8 rounded-xl text-center border border-gray-800 border-dashed">
                            No players purchased yet.
                        </div>
                    )
                }
            </section >
        </div >
    );
}
