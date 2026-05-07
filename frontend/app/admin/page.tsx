'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSocket } from '../../context/SocketContext';

interface Player {
    id: number;
    name: string;
    category: string;
    basePrice: number; // Cr
    currentPrice: number;
    status: 'upcoming' | 'live' | 'sold' | 'unsold';
    teamId?: number | null;
    Team?: Team;
    holdingTeam?: Team;
    image?: string;
    updatedAt?: string;
}

interface Team {
    id: number;
    name: string;
    code: string;
    budget: number;
    username?: string;
    logo?: string;
}

export default function AdminPage() {
    const router = useRouter();
    const socket = useSocket();
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    // Login States
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');

    // Dashboard Data
    const [activeTab, setActiveTab] = useState<'teams' | 'players' | 'auction'>('auction');
    const [teams, setTeams] = useState<Team[]>([]);
    const [players, setPlayers] = useState<Player[]>([]);
    const [livePlayer, setLivePlayer] = useState<Player | null>(null);

    // Forms
    const [showTeamModal, setShowTeamModal] = useState(false);
    const [editingTeam, setEditingTeam] = useState<Team | null>(null);
    const [teamForm, setTeamForm] = useState({ name: '', code: '', budget: 80, username: '', password: '', logo: '' });
    const [logoFile, setLogoFile] = useState<File | null>(null);

    const [showPlayerModal, setShowPlayerModal] = useState(false);
    const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
    const [playerForm, setPlayerForm] = useState({ name: '', category: 'Batter', basePrice: 1.0, image: '' });
    const [playerImageFile, setPlayerImageFile] = useState<File | null>(null);

    // Reset Modal State
    const [showResetModal, setShowResetModal] = useState(false);
    const [resetPlayerId, setResetPlayerId] = useState<number | null>(null);
    const [filterStatus, setFilterStatus] = useState<string>('All');
    const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);

    const activeTeam = selectedTeamId ? teams.find(t => t.id === selectedTeamId) : null;

    const selectedTeamPlayers = activeTeam
        ? players.filter(p => p.teamId === activeTeam.id && p.status === 'sold')
        : [];

    const usedBudget = selectedTeamPlayers.reduce((sum, p) => sum + (p.currentPrice || 0), 0);

    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (token) {
            setIsAuthenticated(true);
            fetchData();
        }
        setLoading(false);

        if (!socket) return;

        socket.on('team_created', (team: Team) => setTeams(prev => [...prev, team]));
        socket.on('team_updated', (updated: Team) => {
            setTeams(prev => prev.map(t => t.id === updated.id ? updated : t));
            // fetchData(); // Optional: Force refresh to be safe
        });
        socket.on('team_deleted', ({ id }: { id: number }) => setTeams(prev => prev.filter(t => t.id !== id)));

        socket.on('player_created', (player: Player) => setPlayers(prev => [...prev, player]));
        socket.on('player_updated', (updated: Player) => setPlayers(prev => prev.map(p => p.id === updated.id ? updated : p)));
        socket.on('player_deleted', ({ id }: { id: number }) => setPlayers(prev => prev.filter(p => p.id !== id)));
        socket.on('new_player_live', (player: Player) => {
            setLivePlayer(player);
            setPlayers(prev => prev.map(p => p.id === player.id ? player : p));
        });
        socket.on('player_sold', ({ player }: { player: Player }) => {
            setLivePlayer(null);
            setPlayers(prev => prev.map(p => p.id === player.id ? player : p));
            fetchData(); // Force refresh to ensure order and teams are correct
        });
        socket.on('player_unsold', (data: any) => {
            const player = data.player || data;
            setLivePlayer(null);
            setPlayers(prev => prev.map(p => p.id === player.id ? player : p));
            fetchData(); // Force refresh to ensure lists and budgets are synced
        });
        socket.on('bid_placed', ({ amount, team }: { amount: number, team: Team }) => {
            setLivePlayer(prev => prev ? { ...prev, currentPrice: amount, holdingTeam: team } : null);
        });


        return () => {
            socket.off('team_created');
            socket.off('team_updated');
            socket.off('team_deleted');
            socket.off('player_created');
            socket.off('player_updated');
            socket.off('player_deleted');
            socket.off('new_player_live');
            socket.off('player_sold');
            socket.off('player_unsold');
            socket.off('bid_placed');
        };
    }, [socket]);

    const fetchData = async () => {
        try {
            const [teamsRes, stateRes, playersRes] = await Promise.all([
                fetch('http://localhost:3001/api/teams'),
                fetch('http://localhost:3001/api/auction/state'),
                fetch('http://localhost:3001/api/auction/players')
            ]);

            const teamsData = await teamsRes.json();
            const stateData = await stateRes.json();
            const playersData = await playersRes.json();

            setTeams(teamsData.teams);

            // Map backend structure to frontend structure
            const live = stateData.livePlayer;
            if (live && live.highestBid && live.highestBid.Team) {
                live.holdingTeam = live.highestBid.Team;
                live.currentPrice = live.highestBid.amount; // Ensure price is sync
            }
            setLivePlayer(live);

            setPlayers(playersData.players);

        } catch (err) {
            console.error(err);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('http://localhost:3001/api/auth/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });
            const data = await res.json();
            if (data.success) {
                localStorage.setItem('adminToken', data.token);
                setIsAuthenticated(true);
                fetchData();
            } else {
                setLoginError(data.error);
            }
        } catch (err) {
            setLoginError('Login failed');
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('adminToken');
        setIsAuthenticated(false);
    };

    // --- TEAM ACTIONS ---
    const handleSaveTeam = async () => {
        const url = editingTeam
            ? `http://localhost:3001/api/auction/teams/${editingTeam.id}`
            : 'http://localhost:3001/api/auth/signup';

        const method = editingTeam ? 'PUT' : 'POST';

        const formData = new FormData();
        formData.append('name', teamForm.name);
        formData.append('code', teamForm.code);
        formData.append('budget', teamForm.budget.toString());

        if (logoFile) {
            formData.append('logo', logoFile);
        } else if (teamForm.logo) {
            // If editing and keeping old logo, we might need to send it if backend expects it.
            // But backend logic handles "if req.file -> update, else if req.body.logo -> update".
            // FormData appends as string.
            formData.append('logo', teamForm.logo);
        }

        formData.append('username', teamForm.username);
        formData.append('password', teamForm.password);

        try {
            await fetch(url, {
                method,
                // headers: { 'Content-Type': 'multipart/form-data' }, // Browser sets this automatically with boundary
                body: formData
            });
            setShowTeamModal(false);
            setEditingTeam(null);
            setTeamForm({ name: '', code: '', budget: 80, username: '', password: '', logo: '' });
            setLogoFile(null);
        } catch (err) {
            console.error(err);
            alert('Failed to save team');
        }
    };

    const handleDeleteTeam = async (id: number) => {
        if (!confirm('Are you sure? This will delete all bids and history for this team.')) return;
        await fetch(`http://localhost:3001/api/auction/teams/${id}`, { method: 'DELETE' });
    };

    // --- PLAYER ACTIONS ---
    const handleSavePlayer = async () => {
        const url = editingPlayer
            ? `http://localhost:3001/api/auction/players/${editingPlayer.id}`
            : 'http://localhost:3001/api/auction/players';

        const method = editingPlayer ? 'PUT' : 'POST';

        const formData = new FormData();
        formData.append('name', playerForm.name);
        formData.append('category', playerForm.category);
        formData.append('basePrice', playerForm.basePrice.toString());

        if (playerImageFile) {
            formData.append('image', playerImageFile);
        } else if (playerForm.image) {
            formData.append('image', playerForm.image);
        }

        try {
            await fetch(url, {
                method,
                body: formData
            });
            setShowPlayerModal(false);
            setEditingPlayer(null);
            setPlayerForm({ name: '', category: 'Batter', basePrice: 1.0, image: '' });
            setPlayerImageFile(null);
        } catch (err) {
            console.error(err);
            alert('Failed save player');
        }
    };

    const handleDeletePlayer = async (id: number) => {
        if (!confirm('Delete player?')) return;
        await fetch(`http://localhost:3001/api/auction/players/${id}`, { method: 'DELETE' });
    };

    // --- AUCTION ACTIONS ---
    const handleStartAuction = async (playerId: number) => {
        await fetch('http://localhost:3001/api/auction/start-player', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ playerId })
        });
    };

    const handleSellPlayer = async (playerId: number) => {
        const res = await fetch('http://localhost:3001/api/auction/sell-player', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ playerId })
        });
        const data = await res.json();
        if (!data.success) alert(data.error);
    };

    const handleCancelAuction = async (playerId: number) => {
        if (!confirm('Are you sure you want to cancel the auction for this player? It will be moved to the upcoming players.')) return;
        await fetch('http://localhost:3001/api/auction/mark-unsold', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ playerId })
        });
    };

    const handleUnsellPlayer = (playerId: number) => {
        setResetPlayerId(playerId);
        setShowResetModal(true);
    };

    const confirmReset = async (targetStatus: 'upcoming' | 'unsold') => {
        if (!resetPlayerId) return;

        await fetch('http://localhost:3001/api/auction/unsell', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ playerId: resetPlayerId, targetStatus })
        });

        setShowResetModal(false);
        setResetPlayerId(null);
    };


    if (loading) return <div className="min-h-screen bg-black text-white flex items-center justify-center">Loading...</div>;

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-black text-white flex items-center justify-center">
                <div className="w-full max-w-md p-8 bg-gray-900 rounded-lg border border-gray-800">
                    <h1 className="text-3xl font-bold text-center mb-6 bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
                        Admin Login
                    </h1>
                    {loginError && <div className="bg-red-500/20 text-red-500 p-3 rounded mb-4 text-center">{loginError}</div>}
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-gray-400 mb-1">Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-blue-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-400 mb-1">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-blue-500 outline-none"
                            />
                        </div>
                        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded transition">
                            Login
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white p-6">
            <div className="max-w-7xl mx-auto">
                <header className="flex justify-between items-center mb-8 pb-4 border-b border-gray-800">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
                        Admin Dashboard
                    </h1>
                    <button onClick={handleLogout} className="text-gray-400 hover:text-white px-4 py-2">
                        Logout
                    </button>
                </header>

                {/* Tabs */}
                <div className="flex space-x-4 mb-8">
                    <button
                        onClick={() => setActiveTab('auction')}
                        className={`px-6 py-2 rounded-full font-semibold transition ${activeTab === 'auction' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        Live Auction
                    </button>
                    <button
                        onClick={() => setActiveTab('teams')}
                        className={`px-6 py-2 rounded-full font-semibold transition ${activeTab === 'teams' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        Manage Teams
                    </button>
                    <button
                        onClick={() => setActiveTab('players')}
                        className={`px-6 py-2 rounded-full font-semibold transition ${activeTab === 'players' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        Manage Players
                    </button>
                </div>

                {/* CONTENT */}

                {/* AUCTION TAB */}
                {activeTab === 'auction' && (
                    <div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Live Player Card */}
                            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                                <h2 className="text-xl font-bold mb-4 text-green-400">Current Live Player</h2>
                                {livePlayer ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center space-x-4">
                                            <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center text-2xl font-bold overflow-hidden">
                                                {livePlayer.image ? (
                                                    <img src={livePlayer.image} alt={livePlayer.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    livePlayer.name[0]
                                                )}
                                            </div>
                                            <div>
                                                <h3 className="text-2xl font-bold">{livePlayer.name}</h3>
                                                <p className="text-gray-400">{livePlayer.category} • Base: ₹{livePlayer.basePrice} Cr</p>
                                            </div>
                                        </div>
                                        <div className="p-4 bg-gray-800 rounded-lg">
                                            <p className="text-sm text-gray-400 mb-1">Current Bid</p>
                                            <div className="flex justify-between items-center">
                                                <p className="text-3xl font-bold text-yellow-500">₹{livePlayer.currentPrice || livePlayer.basePrice} Cr</p>
                                                {livePlayer.holdingTeam && (
                                                    <div className="text-right">
                                                        <p className="text-xs text-gray-500 uppercase">Held By</p>
                                                        <div className="flex items-center gap-2 justify-end">
                                                            <span className="font-bold text-white">{livePlayer.holdingTeam.name}</span>
                                                            {livePlayer.holdingTeam.logo && (
                                                                <div className="w-8 h-8 bg-white rounded p-0.5">
                                                                    <img src={livePlayer.holdingTeam.logo} alt="logo" className="w-full h-full object-contain" />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex gap-4">
                                            <button
                                                onClick={() => handleCancelAuction(livePlayer.id)}
                                                className="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-300 font-bold py-3 rounded-lg transition"
                                            >
                                                Cancel Auction
                                            </button>
                                            <button
                                                onClick={() => handleSellPlayer(livePlayer.id)}
                                                className="flex-[2] bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition"
                                            >
                                                SOLD to Highest Bidder
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-gray-500">
                                        No player currently on auction block.
                                        <p className="text-sm mt-2">Select a scheduled player from the list below to start.</p>
                                    </div>
                                )}
                            </div>

                            {/* Quick Actions / Status */}
                            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                                <h2 className="text-xl font-bold mb-4">Auction Status</h2>
                                <div className="space-y-2">
                                    <div className="flex justify-between p-3 bg-gray-800 rounded">
                                        <span>Total Teams</span>
                                        <span className="font-bold">{teams.length}</span>
                                    </div>
                                    <div className="flex justify-between p-3 bg-gray-800 rounded">
                                        <span>Total Players</span>
                                        <span className="font-bold">{players.length}</span>
                                    </div>
                                    <div className="flex justify-between p-3 bg-gray-800 rounded">
                                        <span>Sold Players</span>
                                        <span className="font-bold text-green-400">{players.filter(p => p.status === 'sold').length}</span>
                                    </div>
                                    <div className="flex justify-between p-3 bg-gray-800 rounded">
                                        <span>Live Players</span>
                                        <span className="font-bold text-yellow-500">{livePlayer ? 1 : 0}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Recently Sold Ticker */}
                        {players.some(p => p.status === 'sold') && (
                            <div className="mt-8 mb-8 border-t border-gray-800 pt-8">
                                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                                    <span className="w-2 h-8 bg-green-500 rounded-full"></span>
                                    RECENTLY SOLD <span className="text-sm font-normal text-gray-400">({players.filter(p => p.status === 'sold').length})</span>
                                </h3>
                                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
                                    {/* Reverse filter to show latest first (assuming higher ID is later) */}
                                    {players
                                        .filter(p => p.status === 'sold')
                                        .sort((a, b) => new Date(b.updatedAt!).getTime() - new Date(a.updatedAt!).getTime())
                                        .map(p => {
                                            const soldToTeam = p.teamId ? teams.find(t => t.id === p.teamId) : null;
                                            return (
                                                <div key={p.id} className="min-w-[250px] bg-gray-800 p-5 rounded-2xl border border-gray-700 hover:bg-gray-700/50 transition-colors">
                                                    <div className="flex items-center gap-3 mb-3">
                                                        <div className="w-12 h-12 bg-gray-900 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                                                            {p.image ? (
                                                                <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <span className="text-lg font-bold">{p.name[0]}</span>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-bold text-lg truncate text-white" title={p.name}>{p.name}</p>
                                                            <span className={`text-xs px-2 py-0.5 rounded bg-gray-900 ${p.category === 'Batter' ? 'text-blue-400' : p.category === 'Bowler' ? 'text-green-400' : 'text-purple-400'}`}>
                                                                {p.category}
                                                            </span>
                                                        </div>
                                                        <span className="text-green-400 font-mono font-bold">₹{p.currentPrice} Cr</span>
                                                    </div>

                                                    {soldToTeam && (
                                                        <div className="flex items-center gap-2 pt-3 border-t border-gray-700">
                                                            <div className="w-6 h-6 rounded bg-white overflow-hidden border border-gray-500 shadow-sm p-0.5 flex items-center justify-center">
                                                                {soldToTeam.logo ? (
                                                                    <img src={soldToTeam.logo} alt="logo" className="w-full h-full object-contain" />
                                                                ) : (
                                                                    <span className="text-gray-800 font-bold text-xs">{soldToTeam.code ? soldToTeam.code[0] : 'T'}</span>
                                                                )}
                                                            </div>
                                                            <div className="text-xs text-gray-300">
                                                                <p className="text-xs text-gray-500 uppercase">Bought By</p>
                                                                <p className="font-semibold text-white">{soldToTeam.name}</p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })}
                                </div>
                            </div>
                        )}

                        {/* Upcoming List */}
                        <h3 className="text-xl font-bold mt-8 mb-4">Upcoming Players</h3>
                        <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-800">
                            <table className="w-full text-left">
                                <thead className="bg-gray-800 text-gray-400">
                                    <tr>
                                        <th className="p-4">Name</th>
                                        <th className="p-4">Category</th>
                                        <th className="p-4">Base Price</th>
                                        <th className="p-4">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {players.filter(p => p.status === 'upcoming' || p.status === 'unsold').map(player => (
                                        <tr key={player.id} className="hover:bg-gray-800/50">
                                            <td className="p-4 font-medium">
                                                {player.name}
                                                {player.status === 'unsold' && <span className="ml-2 text-xs text-red-400 bg-red-400/10 px-1.5 py-0.5 rounded">UNSOLD</span>}
                                            </td>
                                            <td className="p-4 text-gray-400">{player.category}</td>
                                            <td className="p-4">₹{player.basePrice} Cr</td>
                                            <td className="p-4">
                                                <button
                                                    onClick={() => handleStartAuction(player.id)}
                                                    disabled={!!livePlayer}
                                                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-1.5 rounded text-sm font-bold"
                                                >
                                                    Start Auction
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {players.filter(p => p.status === 'upcoming' || p.status === 'unsold').length === 0 && (
                                        <tr><td colSpan={4} className="p-8 text-center text-gray-500">No upcoming players found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* TEAMS TAB */}
                {activeTab === 'teams' && (
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold">Teams Directory</h2>
                            <button
                                onClick={() => {
                                    setEditingTeam(null);
                                    setTeamForm({ name: '', code: '', budget: 80, username: '', password: '', logo: '' });
                                    setLogoFile(null);
                                    setShowTeamModal(true);
                                }}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-bold"
                            >
                                + Add New Team
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {teams.map(team => (
                                <div
                                    key={team.id}
                                    onClick={() => setSelectedTeamId(team.id)}
                                    className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition cursor-pointer"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center space-x-4">
                                            <div className="w-16 h-16 flex-shrink-0 bg-white rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-sm">
                                                {team.logo ? (
                                                    <img src={team.logo} alt={team.code} className="w-full h-full object-contain" />
                                                ) : (
                                                    <span className="font-bold text-2xl text-gray-500">{team.code[0]}</span>
                                                )}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-xl text-white">{team.name}</h3>
                                                <span className="text-xs bg-gray-800 px-2 py-0.5 rounded text-gray-400 font-mono border border-gray-700">{team.code}</span>
                                            </div>
                                        </div>
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setEditingTeam(team);
                                                    setTeamForm({
                                                        name: team.name,
                                                        code: team.code,
                                                        budget: team.budget,
                                                        username: team.username || '',
                                                        password: '', // Don't show password
                                                        logo: team.logo || ''
                                                    });
                                                    setLogoFile(null);
                                                    setShowTeamModal(true);
                                                }}
                                                className="text-blue-400 hover:text-white p-1"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteTeam(team.id);
                                                }}
                                                className="text-red-500 hover:text-red-400 p-1"
                                            >
                                                Del
                                            </button>
                                        </div>
                                    </div>
                                    <div className="bg-gray-800 rounded p-3 flex justify-between items-center">
                                        <span className="text-gray-400 text-sm">Purse Remaining</span>
                                        <span className="font-bold text-green-400">₹{team.budget} Cr</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* PLAYERS TAB */}
                {activeTab === 'players' && (
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold">Player Pool</h2>
                            <button
                                onClick={() => {
                                    setEditingPlayer(null);
                                    setPlayerForm({ name: '', category: 'Batter', basePrice: 1.0, image: '' });
                                    setPlayerImageFile(null);
                                    setShowPlayerModal(true);
                                }}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-bold"
                            >
                                + Add Player
                            </button>
                        </div>

                        {/* Filter Controls */}
                        <div className="mb-4 flex items-center space-x-3">
                            <span className="text-gray-400">Filter by Status:</span>
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="bg-gray-800 border border-gray-700 rounded p-2 text-white outline-none focus:border-blue-500"
                            >
                                <option value="All">All Players</option>
                                <option value="upcoming">Upcoming</option>
                                <option value="live">Live Now</option>
                                <option value="sold">Sold</option>
                                <option value="unsold">Unsold</option>
                            </select>
                        </div>

                        <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-800">
                            <table className="w-full text-left">
                                <thead className="bg-gray-800 text-gray-400">
                                    <tr>
                                        <th className="p-4">Name</th>
                                        <th className="p-4">Category</th>
                                        <th className="p-4">Base Price</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {players
                                        .filter(p => filterStatus === 'All' ? true : p.status === filterStatus)
                                        .map(player => {
                                            const soldToTeam = player.status === 'sold' && player.teamId ? teams.find(t => t.id === player.teamId) : null;
                                            return (
                                                <tr key={player.id} className="hover:bg-gray-800/50">
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                                                                {player.image ? (
                                                                    <img src={player.image} alt={player.name} className="w-full h-full object-cover" />
                                                                ) : (
                                                                    <span className="text-sm font-bold">{player.name.charAt(0)}</span>
                                                                )}
                                                            </div>
                                                            <div>
                                                                <div className="font-bold">{player.name}</div>
                                                                {soldToTeam && (
                                                                    <div className="flex items-center gap-2 mt-1 text-xs bg-gray-800 w-fit px-2 py-1 rounded border border-gray-700">
                                                                        <span className="text-gray-400">Sold To:</span>
                                                                        <div className="flex items-center gap-1 font-bold text-white">
                                                                            {soldToTeam.logo && (
                                                                                <div className="w-5 h-5 bg-white rounded flex items-center justify-center p-0.5">
                                                                                    <img src={soldToTeam.logo} alt="logo" className="w-full h-full object-contain" />
                                                                                </div>
                                                                            )}
                                                                            {soldToTeam.name}
                                                                        </div>
                                                                        <span className="text-green-400 ml-1">@ ₹{player.currentPrice} Cr</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-4 text-gray-400">{player.category}</td>
                                                    <td className="p-4">₹{player.basePrice} Cr</td>
                                                    <td className="p-4">
                                                        <span className={`px-2 py-0.5 rounded text-xs uppercase font-bold
                                            ${player.status === 'live' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                                            ${player.status === 'sold' ? 'bg-green-500/20 text-green-500' : ''}
                                            ${player.status === 'upcoming' ? 'bg-blue-500/20 text-blue-500' : ''}
                                            ${player.status === 'unsold' ? 'bg-red-500/20 text-red-500' : ''}
                                        `}>
                                                            {player.status}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-right space-x-3">
                                                        {(player.status === 'sold' || player.status === 'unsold') && (
                                                            <button
                                                                onClick={() => handleUnsellPlayer(player.id)}
                                                                className="text-orange-400 hover:text-orange-300 text-sm"
                                                            >
                                                                Reset
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => {
                                                                setEditingPlayer(player);
                                                                setPlayerForm({ name: player.name, category: player.category, basePrice: player.basePrice, image: player.image || '' });
                                                                setPlayerImageFile(null);
                                                                setShowPlayerModal(true);
                                                            }}
                                                            className="text-blue-400 hover:text-blue-300 text-sm"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeletePlayer(player.id)}
                                                            className="text-red-500 hover:text-red-400 text-sm"
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>

            {/* Reset Choice Modal */}
            {showResetModal && (
                <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowResetModal(false)}>
                    <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-bold text-white mb-4">Reset Player Status</h3>
                        <p className="text-gray-400 mb-6">Where should this player be moved?</p>

                        <div className="space-y-3">
                            <button
                                onClick={() => confirmReset('upcoming')}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition"
                            >
                                Move to Upcoming
                            </button>
                            <button
                                onClick={() => confirmReset('unsold')}
                                className="w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-bold py-3 rounded-lg transition"
                            >
                                Move to Unsold
                            </button>
                            <button
                                onClick={() => setShowResetModal(false)}
                                className="w-full text-gray-500 hover:text-white py-2 mt-2 transition"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Team Details Modal */}
            {activeTeam && (
                <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedTeamId(null)}>
                    <div className="bg-gray-900 border border-gray-700 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="p-8 bg-gradient-to-r from-gray-900 to-gray-800 border-b border-white/10 flex justify-between items-start">
                            <div className="flex items-center gap-6">
                                <div className="w-24 h-24 rounded-2xl bg-white flex items-center justify-center overflow-hidden border-4 border-white/5 shadow-xl p-2">
                                    {activeTeam.logo ? (
                                        <img src={activeTeam.logo} alt="logo" className="w-full h-full object-contain" />
                                    ) : (
                                        <span className="text-4xl font-bold text-gray-800">{activeTeam.code[0]}</span>
                                    )}
                                </div>
                                <div>
                                    <h2 className="text-4xl font-black text-white mb-2">{activeTeam.name}</h2>
                                    <p className="text-blue-400 text-lg font-mono tracking-wider">{activeTeam.code}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedTeamId(null)}
                                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                            >
                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>

                        {/* Stats Row */}
                        <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10 bg-white/5">
                            <div className="p-6 text-center">
                                <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">Squad Size</p>
                                <p className="text-3xl font-black">{selectedTeamPlayers.length} / 25</p>
                            </div>
                            <div className="p-6 text-center">
                                <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">Remaining Purse</p>
                                <p className="text-3xl font-black text-green-400">₹{activeTeam.budget.toFixed(2)} Cr</p>
                            </div>
                            <div className="p-6 text-center">
                                <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">Used Budget</p>
                                <p className="text-3xl font-black text-red-400">₹{usedBudget.toFixed(2)} Cr</p>
                            </div>
                        </div>

                        {/* Players List */}
                        <div className="flex-1 overflow-y-auto p-6 bg-black/20">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-gray-200">Squad Players</h3>
                                <span className="text-sm text-gray-500">{selectedTeamPlayers.length} players found</span>
                            </div>

                            {selectedTeamPlayers.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {selectedTeamPlayers.map(p => (
                                        <div key={p.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex justify-between items-center hover:bg-white/10 transition-colors">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                                                    {p.image ? (
                                                        <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span className="text-lg font-bold">{p.name.charAt(0)}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <span className={`text-xs px-2 py-1 rounded bg-black/40 ${p.category === 'Batter' ? 'text-blue-400' : 'text-green-400'} border border-white/5`}>
                                                        {p.category}
                                                    </span>
                                                    <p className="font-bold text-lg mt-1">{p.name}</p>
                                                    <p className="text-xs text-gray-500">SOLD FOR</p>
                                                </div>
                                            </div>
                                            <p className="font-mono font-bold text-green-400 text-xl">₹{p.currentPrice} Cr</p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-20 text-gray-500 bg-white/5 rounded-2xl border border-dashed border-white/10">
                                    <p className="text-xl font-bold mb-2">No Players Purchased Yet</p>
                                    <p className="text-sm">Get ready for the auction!</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* MODALS */}
            {showTeamModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-lg">
                        <h3 className="text-xl font-bold mb-4">{editingTeam ? 'Edit Team' : 'Create New Team'}</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Team Name</label>
                                <input
                                    type="text"
                                    value={teamForm.name}
                                    onChange={e => setTeamForm({ ...teamForm, name: e.target.value })}
                                    className="w-full bg-gray-800 border-gray-700 rounded p-2"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Team Code (e.g. CSK)</label>
                                    <input
                                        type="text"
                                        value={teamForm.code}
                                        maxLength={4}
                                        onChange={e => setTeamForm({ ...teamForm, code: e.target.value.toUpperCase() })}
                                        className="w-full bg-gray-800 border-gray-700 rounded p-2 font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Budget (Cr)</label>
                                    <input
                                        type="number"
                                        value={teamForm.budget}
                                        onChange={e => setTeamForm({ ...teamForm, budget: parseFloat(e.target.value) })}
                                        className="w-full bg-gray-800 border-gray-700 rounded p-2"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Team Logo</label>
                                <div className="flex items-center gap-4">
                                    {(teamForm.logo || logoFile) && (
                                        <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center overflow-hidden border border-gray-700 p-1">
                                            {logoFile ? (
                                                <img src={URL.createObjectURL(logoFile)} alt="Preview" className="w-full h-full object-contain" />
                                            ) : (
                                                <img src={teamForm.logo} alt="Current" className="w-full h-full object-contain" />
                                            )}
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={e => {
                                            const file = e.target.files?.[0];
                                            if (file) setLogoFile(file);
                                        }}
                                        className="block w-full text-sm text-gray-400
                                            file:mr-4 file:py-2 file:px-4
                                            file:rounded-full file:border-0
                                            file:text-sm file:font-semibold
                                            file:bg-blue-600 file:text-white
                                            hover:file:bg-blue-700"
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Upload an image file (JPG, PNG). Leave blank to keep existing logo.</p>
                            </div>

                            <div className="border-t border-gray-800 pt-4 mt-2">
                                <label className="block text-sm text-gray-400 mb-1">Login Username</label>
                                <input
                                    type="text"
                                    value={teamForm.username}
                                    onChange={e => setTeamForm({ ...teamForm, username: e.target.value })}
                                    className="w-full bg-gray-800 border-gray-700 rounded p-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">
                                    {editingTeam ? 'New Password (exclude to keep current)' : 'Login Password'}
                                </label>
                                <input
                                    type="password"
                                    value={teamForm.password}
                                    onChange={e => setTeamForm({ ...teamForm, password: e.target.value })}
                                    className="w-full bg-gray-800 border-gray-700 rounded p-2"
                                    placeholder={editingTeam ? 'Leave blank to keep unchanged' : ''}
                                />
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end space-x-3">
                            <button
                                onClick={() => setShowTeamModal(false)}
                                className="px-4 py-2 text-gray-400 hover:text-white"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveTeam}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-bold"
                            >
                                Save Team
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showPlayerModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-lg">
                        <h3 className="text-xl font-bold mb-4">{editingPlayer ? 'Edit Player' : 'Add New Player'}</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Player Name</label>
                                <input
                                    type="text"
                                    value={playerForm.name}
                                    onChange={e => setPlayerForm({ ...playerForm, name: e.target.value })}
                                    className="w-full bg-gray-800 border-gray-700 rounded p-2"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Category</label>
                                    <select
                                        value={playerForm.category}
                                        onChange={e => setPlayerForm({ ...playerForm, category: e.target.value })}
                                        className="w-full bg-gray-800 border-gray-700 rounded p-2"
                                    >
                                        <option>Batter</option>
                                        <option>Bowler</option>
                                        <option>All-Rounder</option>
                                        <option>Wicket-Keeper</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Base Price (Cr)</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={playerForm.basePrice}
                                        onChange={e => setPlayerForm({ ...playerForm, basePrice: parseFloat(e.target.value) })}
                                        className="w-full bg-gray-800 border-gray-700 rounded p-2"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Player Image</label>
                                <div className="flex items-center gap-4">
                                    {(playerForm.image || playerImageFile) && (
                                        <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center overflow-hidden border border-gray-700">
                                            {playerImageFile ? (
                                                <img src={URL.createObjectURL(playerImageFile)} alt="Preview" className="w-full h-full object-cover" />
                                            ) : (
                                                <img src={playerForm.image} alt="Current" className="w-full h-full object-cover" />
                                            )}
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={e => {
                                            const file = e.target.files?.[0];
                                            if (file) setPlayerImageFile(file);
                                        }}
                                        className="block w-full text-sm text-gray-400
                                            file:mr-4 file:py-2 file:px-4
                                            file:rounded-full file:border-0
                                            file:text-sm file:font-semibold
                                            file:bg-blue-600 file:text-white
                                            hover:file:bg-blue-700"
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Upload player photo (JPG, PNG). Leave blank to keep existing.</p>
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end space-x-3">
                            <button
                                onClick={() => setShowPlayerModal(false)}
                                className="px-4 py-2 text-gray-400 hover:text-white"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSavePlayer}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-bold"
                            >
                                Save Player
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
