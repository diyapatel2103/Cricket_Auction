'use client';

import { useAuction } from '@/hooks/useAuction';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AuctionScreen() {
    const router = useRouter();
    const { gameState, loading } = useAuction();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [spectator, setSpectator] = useState<{ username: string } | null>(null);

    useEffect(() => {
        const userStr = sessionStorage.getItem('spectatorUser');
        if (userStr) {
            try {
                setSpectator(JSON.parse(userStr));
            } catch (e) {
                console.error("Failed to parse spectator user", e);
            }
        }
    }, []);

    const handleLogout = () => {
        sessionStorage.removeItem('spectatorToken');
        sessionStorage.removeItem('spectatorUser');
        router.push('/');
    };

    if (loading) return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center">
            <div className="animate-pulse flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full border-4 border-t-yellow-500 border-r-transparent border-b-blue-500 border-l-transparent animate-spin"></div>
                <div className="text-2xl font-black tracking-widest bg-gradient-to-r from-blue-500 to-yellow-500 bg-clip-text text-transparent">LOADING AUCTION...</div>
            </div>
        </div>
    );

    const { livePlayer, teams, soldPlayers } = gameState;

    return (
        <div className="min-h-screen bg-black text-white selection:bg-yellow-500 selection:text-black font-sans pb-20 md:pb-0">
            {/* Background Gradient/Mesh */}
            <div className="fixed inset-0 bg-gradient-to-br from-blue-900 via-black to-purple-900 opacity-80 z-0 pointer-events-none"></div>
            <div className="fixed inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-30 z-0 mix-blend-overlay pointer-events-none"></div>

            {/* Animated Orbs */}
            <div className="fixed top-1/4 left-1/4 w-[200px] md:w-[500px] h-[200px] md:h-[500px] bg-blue-600 rounded-full blur-[80px] md:blur-[120px] opacity-20 animate-pulse pointer-events-none"></div>
            <div className="fixed bottom-1/4 right-1/4 w-[200px] md:w-[500px] h-[200px] md:h-[500px] bg-yellow-600 rounded-full blur-[80px] md:blur-[120px] opacity-20 animate-pulse delay-1000 pointer-events-none"></div>

            {/* Navbar */}
            <nav className="fixed w-full z-50 bg-black/80 backdrop-blur-md border-b border-white/10">
                <div className="container mx-auto px-4 md:px-6 py-4 flex justify-between items-center">
                    <Link href="/" className="text-xl md:text-2xl font-black italic tracking-tighter hover:opacity-80 transition-opacity z-50">
                        <span className="text-blue-500">CRIC</span>
                        <span className="text-yellow-500">HEROES</span>
                    </Link>

                    <div className="flex gap-4 items-center">
                        <Link href="/" className="hidden md:block text-xs font-black tracking-widest text-gray-400 hover:text-white transition-colors mr-2">HOME</Link>

                        {spectator && (
                            <div className="hidden md:flex items-center gap-3 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full backdrop-blur-md shadow-lg group hover:border-yellow-500/30 transition-all">
                                <span className="text-[10px] font-black tracking-widest text-yellow-500 animate-pulse">WELCOME,</span>
                                <span className="text-sm font-black text-white tracking-tight uppercase">{spectator.username}</span>
                                <div className="w-px h-4 bg-white/10 mx-1"></div>
                                <button
                                    onClick={handleLogout}
                                    className="text-[10px] font-black tracking-widest text-gray-400 hover:text-red-500 transition-colors uppercase"
                                >
                                    LOGOUT
                                </button>
                            </div>
                        )}

                        <div className="hidden md:flex flex-row gap-4 items-center">
                            <div className="px-3 py-1 bg-red-600/20 text-red-500 border border-red-500/50 rounded-full text-xs font-bold animate-pulse flex items-center gap-2">
                                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                                LIVE
                            </div>
                        </div>

                        {/* Mobile view with spectator logout */}
                        <div className="flex items-center gap-3 md:hidden">
                            {spectator && (
                                <button
                                    onClick={handleLogout}
                                    className="text-[10px] font-black text-red-500 border border-red-500/30 rounded px-2 py-0.5 uppercase"
                                >
                                    LOGOUT
                                </button>
                            )}
                            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_red]"></div>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="relative z-10 container mx-auto px-4 pt-24 pb-8">
                {/* Header */}
                <header className="mb-6 md:mb-8 text-center relative">
                    <h1 className="text-2xl md:text-4xl font-black tracking-tighter bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent drop-shadow-2xl uppercase">
                        {spectator ? (
                            <>WELCOME <span className="text-yellow-500">{spectator.username}</span> TO THE LIVE AUCTION</>
                        ) : (
                            'AUCTION ARENA'
                        )}
                    </h1>
                    <div className="w-16 md:w-24 h-1 bg-gradient-to-r from-yellow-500 to-orange-500 mx-auto rounded-full mt-2 md:mt-4"></div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                    {/* Main Stage - Live Player */}
                    <div className="lg:col-span-8 order-1 lg:order-1">
                        <div className="relative min-h-[50vh] md:min-h-[600px] w-full overflow-hidden rounded-3xl bg-white/5 border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)] flex flex-col justify-center items-center backdrop-blur-sm p-4 md:p-8">
                            {livePlayer ? (
                                <div className="w-full h-full flex flex-col relative">
                                    <div className="absolute top-0 right-0 z-20">
                                        {livePlayer.status === 'live' && (
                                            <span className="px-3 py-1 md:px-4 md:py-2 bg-red-600 text-white rounded-lg text-xs md:text-sm font-black tracking-widest animate-pulse shadow-lg shadow-red-600/20">
                                                ON THE BLOCK
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex-1 flex flex-col justify-center items-center gap-4 md:gap-6 relative z-10">
                                        {/* Player Image/Avatar */}
                                        <div className="group relative mt-8 md:mt-0">
                                            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full opacity-75 group-hover:opacity-100 blur transition duration-1000 group-hover:duration-200"></div>
                                            <div className="relative w-40 h-40 md:w-80 md:h-80 rounded-full bg-black p-2 ring-1 ring-white/20">
                                                <div className="w-full h-full rounded-full bg-gray-800 flex items-center justify-center text-4xl md:text-6xl font-black overflow-hidden relative">
                                                    {livePlayer.image ? (
                                                        <img src={livePlayer.image} alt={livePlayer.name} className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-110" />
                                                    ) : (
                                                        <span className="bg-gradient-to-br from-white to-gray-500 bg-clip-text text-transparent">
                                                            {livePlayer.name.charAt(0)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Player Details */}
                                        <div className="text-center space-y-1 md:space-y-2">
                                            <h2 className="text-3xl md:text-7xl font-black tracking-tighter uppercase text-white drop-shadow-xl">{livePlayer.name}</h2>
                                            <div className="inline-flex gap-2 md:gap-4 text-gray-300 font-bold tracking-widest text-xs md:text-base">
                                                <span className={`px-2 py-1 md:px-3 rounded bg-white/5 border border-white/10 uppercase ${livePlayer.category === 'Batter' ? 'text-blue-400' : 'text-green-400'}`}>
                                                    {livePlayer.category}
                                                </span>
                                                <span className="px-2 py-1 md:px-3 rounded bg-white/5 border border-white/10">
                                                    BASE: ₹ {livePlayer.basePrice} CR
                                                </span>
                                            </div>
                                        </div>

                                        {/* Bidding Area */}
                                        <div className="w-full max-w-2xl bg-black/40 rounded-2xl p-4 md:p-6 border border-white/10 backdrop-blur-md mt-2 md:mt-4">
                                            <div className="flex flex-col md:flex-row justify-between items-center gap-4 md:gap-6">
                                                <div className="text-center md:text-left">
                                                    <p className="text-[10px] md:text-xs text-gray-400 uppercase tracking-widest mb-1">Current Highest Bid</p>
                                                    <p className="text-4xl md:text-6xl font-mono font-black text-green-400 drop-shadow-[0_0_10px_rgba(74,222,128,0.3)]">
                                                        ₹ {livePlayer.currentPrice} <span className="text-xl md:text-2xl text-green-600">CR</span>
                                                    </p>
                                                </div>

                                                {/* Holder */}
                                                <div className="flex-1 w-full md:w-auto">
                                                    {livePlayer.Bids && livePlayer.Bids.length > 0 && livePlayer.Bids[0].Team ? (
                                                        <div className="bg-white/5 rounded-xl p-3 md:p-4 border border-white/10 flex items-center gap-4">
                                                            <div className="w-12 h-12 md:w-16 md:h-16 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                                                                {livePlayer.Bids[0].Team.logo ? (
                                                                    <img src={livePlayer.Bids[0].Team.logo} alt="team" className="w-full h-full object-contain" />
                                                                ) : (
                                                                    <span className="text-black font-black text-lg md:text-xl">{livePlayer.Bids[0].Team.code}</span>
                                                                )}
                                                            </div>
                                                            <div>
                                                                <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Held By</p>
                                                                <p className="text-lg md:text-xl font-black text-white leading-none">{livePlayer.Bids[0].Team.name}</p>
                                                                <p className="text-xs md:text-sm text-blue-400 font-mono mt-1">{livePlayer.Bids[0].Team.code}</p>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="h-full py-4 md:py-0 flex items-center justify-center text-gray-500 font-bold tracking-wider bg-white/5 rounded-xl border border-white/5 border-dashed text-sm md:text-base">
                                                            NO BIDS YET
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center space-y-6">
                                    <div className="w-24 h-24 md:w-32 md:h-32 mx-auto rounded-full border-4 border-white/10 flex items-center justify-center animate-pulse">
                                        <div className="w-16 h-16 md:w-24 md:h-24 bg-white/5 rounded-full"></div>
                                    </div>
                                    <div>
                                        <h2 className="text-2xl md:text-5xl font-black text-gray-700 tracking-tighter">WAITING FOR PLAYER</h2>
                                        <p className="text-gray-500 mt-2 font-mono text-sm md:text-base">The auctioneer will bring the next player shortly</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sidebar / Leaderboard */}
                    <div className="lg:col-span-4 flex flex-col gap-6 order-2 lg:order-2 h-[500px] lg:h-auto">
                        {/* Team Standings */}
                        <div className="bg-white/5 rounded-2xl p-4 md:p-6 border border-white/10 backdrop-blur-md flex-1 overflow-hidden flex flex-col">
                            <h3 className="text-lg md:text-xl font-black mb-4 md:mb-6 tracking-wide flex items-center gap-3">
                                <span className="w-1 h-5 md:h-6 bg-blue-500 rounded-full"></span>
                                TEAM PURSES
                            </h3>
                            <div className="space-y-2 md:space-y-3 overflow-y-auto pr-2 custom-scrollbar flex-1">
                                {teams.map(team => (
                                    <div key={team.id} className="group flex justify-between items-center bg-black/20 p-3 md:p-4 rounded-xl border border-transparent hover:border-white/10 hover:bg-white/5 transition-all cursor-pointer">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 md:w-10 md:h-10 rounded bg-white flex items-center justify-center font-bold text-[10px] md:text-xs text-black overflow-hidden shrink-0">
                                                {team.logo ? (
                                                    <img src={team.logo} alt={team.code} className="w-full h-full object-cover" />
                                                ) : (
                                                    team.code[0]
                                                )}
                                            </div>
                                            <div>
                                                <p className="font-bold text-xs md:text-sm text-gray-200 group-hover:text-white transition-colors">{team.name}</p>
                                                <p className="text-[10px] text-gray-500 font-mono">{team.code}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm md:text-lg font-mono font-bold text-green-400">₹{team.budget.toFixed(1)} Cr</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sold Ticker */}
                <div className="mt-8 md:mt-12 border-t border-white/10 pt-6 md:pt-8">
                    <h3 className="text-xl md:text-2xl font-black mb-4 md:mb-6 flex items-center gap-3 tracking-wider">
                        <span className="w-1.5 h-6 md:h-8 bg-gradient-to-b from-yellow-500 to-orange-500 rounded-full"></span>
                        RECENTLY SOLD
                        <span className="text-xs md:text-sm font-normal text-gray-500 py-1 px-2 md:px-3 bg-white/5 rounded-full border border-white/5">
                            {soldPlayers.length}
                        </span>
                    </h3>

                    <div className="flex gap-4 md:gap-6 overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent snap-x">
                        {soldPlayers.length === 0 && (
                            <div className="w-full text-center py-8 md:py-12 text-gray-500 italic bg-white/5 rounded-2xl border border-dashed border-white/10">
                                No players sold yet. The action begins soon!
                            </div>
                        )}
                        {[...soldPlayers].reverse().map(p => (
                            <div key={p.id} className="snap-start min-w-[260px] md:min-w-[300px] bg-white/5 p-4 md:p-5 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all hover:-translate-y-1 group">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-800 rounded-2xl overflow-hidden shadow-lg border border-white/5">
                                        {p.image ? (
                                            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center font-bold text-xl md:text-2xl text-gray-600">{p.name.charAt(0)}</div>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500 uppercase tracking-wider">Sold For</p>
                                        <p className="text-lg md:text-2xl font-mono font-black text-green-400">₹{p.currentPrice} Cr</p>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <h4 className="font-bold text-lg md:text-xl truncate text-white group-hover:text-blue-400 transition-colors" title={p.name}>{p.name}</h4>
                                    <span className={`inline-block mt-2 text-[10px] px-2 py-0.5 rounded bg-black/50 border border-white/10 uppercase tracking-wider ${p.category === 'Batter' ? 'text-blue-400' : 'text-green-400'}`}>
                                        {p.category}
                                    </span>
                                </div>

                                {p.Team && (
                                    <div className="flex items-center gap-3 pt-4 border-t border-white/5 bg-black/20 -mx-4 -mb-4 md:-mx-5 md:-mb-5 p-3 md:p-4 rounded-b-2xl mt-auto">
                                        <div className="w-6 h-6 md:w-8 md:h-8 rounded bg-white p-0.5 flex items-center justify-center overflow-hidden shrink-0">
                                            {p.Team.logo ? (
                                                <img src={p.Team.logo} alt="logo" className="w-full h-full object-contain" />
                                            ) : (
                                                <span className="text-black font-bold text-[10px] md:text-xs">{p.Team.code ? p.Team.code[0] : 'T'}</span>
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] text-gray-500 uppercase tracking-wider leading-none mb-1">Acquired By</p>
                                            <p className="font-bold text-xs md:text-sm text-gray-200 truncate">{p.Team.name}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
