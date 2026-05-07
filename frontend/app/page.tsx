'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Team } from '@/types';
import { useAuction } from '@/hooks/useAuction';

export default function LandingPage() {
  const router = useRouter();
  const { gameState } = useAuction();
  const { teams, soldPlayers } = gameState;
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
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
    setSpectator(null);
    router.push('/');
  };

  const activeTeam = selectedTeamId ? teams.find(t => t.id === selectedTeamId) : null;

  const selectedTeamPlayers = activeTeam
    ? soldPlayers.filter(p => p.teamId === activeTeam.id)
    : [];

  const usedBudget = selectedTeamPlayers.reduce((sum, p) => sum + (p.currentPrice || 0), 0);

  const scrollToTeams = () => {
    const section = document.getElementById('registered-teams');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
      setIsMobileMenuOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-yellow-500 selection:text-black font-sans">
      {/* Navbar */}
      <nav className="fixed w-full z-50 bg-black/80 backdrop-blur-md border-b border-white/10">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-black italic tracking-tighter z-50 relative">
            <span className="text-blue-500">CRIC</span>
            <span className="text-yellow-500">HEROES</span>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-4 md:hidden z-[1000] relative">
            <button
              className="text-white focus:outline-none p-2"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex gap-8 font-bold text-sm tracking-widest items-center">
            {spectator && (
              <div className="flex items-center gap-3 px-3 py-1 bg-white/5 border border-white/10 rounded-full backdrop-blur-md mr-2">
                <span className="text-[10px] font-black text-yellow-500 animate-pulse">WELCOME,</span>
                <span className="text-xs font-black text-white uppercase">{spectator.username}</span>
              </div>
            )}
            <Link href={spectator ? "/auction" : "/spectator-signup"} className="hover:text-yellow-500 transition-colors uppercase">AUCTION</Link>
            <button onClick={scrollToTeams} className="hover:text-yellow-500 transition-colors uppercase tracking-widest">FRANCHISES</button>
            {spectator ? (
              <button onClick={handleLogout} className="hover:text-red-500 transition-colors uppercase">LOGOUT</button>
            ) : (
              <Link href="/login" className="hover:text-yellow-500 transition-colors uppercase">LOGIN</Link>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Overlay Backdrop */}
      <div
        className={`fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity duration-300 md:hidden z-[998] ${isMobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* Mobile Side Drawer */}
      <div className={`fixed inset-y-0 right-0 w-[70%] max-w-sm bg-black border-l border-white/10 shadow-2xl transform transition-transform duration-300 ease-in-out md:hidden z-[999] p-8 flex flex-col pt-24 ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors focus:outline-none"
          aria-label="Close Menu"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <nav className="flex flex-col gap-6">
          {spectator && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-2">
              <p className="text-[10px] font-black text-yellow-500 tracking-widest mb-1 uppercase">Logged In As</p>
              <p className="text-lg font-black text-white uppercase">{spectator.username}</p>
            </div>
          )}
          <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="text-xl font-medium text-gray-300 hover:text-white transition-colors flex items-center gap-3 border-b border-white/5 pb-4">
            <span>Home</span>
          </Link>
          <Link href={spectator ? "/auction" : "/spectator-signup"} onClick={() => setIsMobileMenuOpen(false)} className="text-xl font-medium text-gray-300 hover:text-white transition-colors flex items-center gap-3 border-b border-white/5 pb-4">
            <span>Auction</span>
          </Link>
          <button onClick={() => { scrollToTeams(); setIsMobileMenuOpen(false); }} className="text-xl font-medium text-gray-300 hover:text-white transition-colors text-left border-b border-white/5 pb-4">
            Franchises
          </button>
          {spectator ? (
            <button onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} className="text-xl font-medium text-red-500 hover:text-red-400 transition-colors text-left border-b border-white/5 pb-4 uppercase">
              Logout
            </button>
          ) : (
            <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="text-xl font-medium text-gray-300 hover:text-white transition-colors flex items-center gap-3 border-b border-white/5 pb-4">
              <span>Login</span>
            </Link>
          )}
        </nav>

        <div className="mt-auto text-xs text-gray-600 font-mono">
          <p>OFFICIAL PARTNER</p>
          <p className="mt-2 text-gray-500">© 2026 CricHeroes</p>
        </div>
      </div>


      <main className={`transition-all duration-300 ${isMobileMenuOpen ? 'blur-md' : ''}`}>
        {/* Hero Section */}
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
          {/* Background Gradient/Mesh */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-black to-purple-900 opacity-80 z-0"></div>
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-30 z-0 mix-blend-overlay"></div>

          {/* Animated Orbs */}
          <div className="absolute top-1/4 left-1/4 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-blue-600 rounded-full blur-[80px] md:blur-[120px] opacity-20 animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-yellow-600 rounded-full blur-[80px] md:blur-[120px] opacity-20 animate-pulse delay-1000"></div>

          <div className="relative z-10 text-center px-4 max-w-5xl mx-auto flex flex-col justify-center h-full pb-32 md:pb-0">
            <p className="text-yellow-400 font-bold tracking-[0.2em] mb-4 animate-fade-in-up text-sm md:text-base">OFFICIAL AUCTION PORTAL</p>
            <h1 className="text-5xl md:text-7xl lg:text-9xl font-black mb-6 tracking-tighter leading-none bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent drop-shadow-2xl">
              SEASON 2026
            </h1>
            <p className="text-lg md:text-2xl text-gray-300 mb-12 font-light max-w-2xl mx-auto px-4">
              Experience the thrill of the auction. Build your dream team. Conquer the league.
            </p>

            <div className="flex flex-col md:flex-row gap-6 justify-center items-center w-full max-w-md mx-auto md:max-w-none">
              <button onClick={scrollToTeams}
                className="group relative w-full md:w-auto px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-black text-xl hover:scale-105 transition-transform shadow-[0_0_30px_rgba(234,179,8,0.4)] clip-path-slant md:skew-x-[-10deg]">
                <span className="block md:skew-x-[10deg]">TEAMS</span>
              </button>

              <Link href="/login"
                className="group relative w-full md:w-auto px-8 py-4 bg-transparent border border-white/30 text-white font-black text-xl hover:bg-white/10 transition-colors backdrop-blur-sm clip-path-slant md:skew-x-[-10deg]">
                <span className="block text-center md:skew-x-[10deg]">LOGIN</span>
              </Link>
            </div>
          </div>

          {/* Ticker / Intro Stats */}
          <div className="absolute bottom-0 w-full bg-white/5 border-t border-white/10 backdrop-blur-md py-6">
            <div className="container mx-auto flex flex-col md:flex-row gap-8 md:gap-0 justify-around text-center text-white/80">
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Active Teams</p>
                <p className="text-2xl md:text-3xl font-mono font-bold animate-pulse">{teams.length}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Total Purse</p>
                <p className="text-2xl md:text-3xl font-mono font-bold text-green-400">₹{teams.reduce((total, team) => total + team.budget, 0).toFixed(2)} Cr</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Status</p>
                <div className="flex items-center gap-2 justify-center mt-1">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                  <Link href="/auction" className="text-lg md:text-xl font-bold hover:text-red-400 underline decoration-red-500/50 underline-offset-4">LIVE</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Registered Teams Section */}
        <section id="registered-teams" className="py-20 bg-black relative">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-black mb-4 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">FRANCHISES</h2>
              <div className="w-24 h-1 bg-gradient-to-r from-yellow-500 to-orange-500 mx-auto rounded-full"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {teams.map((team, index) => (
                <div
                  key={team.id}
                  onClick={() => setSelectedTeamId(team.id)}
                  className="group relative bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 hover:-translate-y-2 cursor-pointer"
                >
                  <div className="absolute top-4 right-4 text-6xl font-black text-white/5 z-0 select-none group-hover:text-white/10 transition-colors">
                    {index + 1}
                  </div>

                  <div className="relative z-10">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 mb-6 flex items-center justify-center text-2xl font-bold shadow-lg group-hover:shadow-blue-500/50 transition-shadow overflow-hidden">
                      {team.logo ? (
                        <img src={team.logo} alt={team.code} className="w-full h-full object-cover" />
                      ) : (
                        team.code[0]
                      )}
                    </div>

                    <h3 className="text-2xl font-bold mb-2 text-white">{team.name}</h3>
                    <p className="text-blue-400 font-mono text-sm mb-4">{team.code}</p>

                    <div className="flex justify-between items-center border-t border-white/10 pt-4 mt-4">
                      <span className="text-xs text-gray-400 uppercase tracking-widest">Purse</span>
                      <span className="font-mono font-bold text-green-400">₹{team.budget} Cr</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-[#111] text-white pt-20 pb-10 border-t border-gray-800">
          <div className="container mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16 text-center md:text-left">
              <div className="flex flex-col items-center md:items-start">
                <h3 className="text-xl font-black mb-6 tracking-wider">OFFICIAL PARTNERS</h3>
                <div className="flex gap-4 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center font-bold text-black text-xs">LOGO</div>
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center font-bold text-black text-xs">LOGO</div>
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center font-bold text-black text-xs">LOGO</div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-400 mb-6 tracking-widest">ABOUT</h3>
                <ul className="space-y-3 text-sm text-gray-300">
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">About</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Anti-Corruption Policy</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Anti-Doping Policy</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">TUE Application Form</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Anti-Discrimination Policy</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Clothing & Equipment Regulations</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Code of Conduct</a></li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-400 mb-6 tracking-widest">GUIDELINES</h3>
                <ul className="space-y-3 text-sm text-gray-300">
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Brand Guidelines</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Match Playing Conditions</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">PMOA Minimum Standard</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Governing Council</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Access Regulations</a></li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-400 mb-6 tracking-widest">CONTACT</h3>
                <ul className="space-y-3 text-sm text-gray-300">
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Contact Us</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Sponsorship</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Privacy Policy</a></li>
                  <li><a href="#" className="hover:text-yellow-400 transition-colors">Terms of Use</a></li>
                </ul>
                <div className="mt-8 flex flex-col items-center md:items-start">
                  <h3 className="text-sm font-bold text-gray-400 mb-4 tracking-widest">FOLLOW US</h3>
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-blue-600 transition-colors cursor-pointer">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" /></svg>
                    </div>
                    <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-pink-600 transition-colors cursor-pointer">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center text-gray-500 text-sm gap-4 md:gap-0">
              <p>&copy; 2026 CricHeroes Inc. All rights reserved.</p>
              <div className="flex gap-6">
                <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
              </div>
            </div>
          </div>
        </footer>
      </main>
      {/* Team Details Modal */}
      {
        activeTeam && (
          <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedTeamId(null)}>
            <div className="bg-gray-900 border border-gray-700 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
              {/* Modal Header */}
              <div className="p-6 md:p-8 bg-gradient-to-r from-gray-900 to-gray-800 border-b border-white/10 flex justify-between items-start">
                <div className="flex items-center gap-4 md:gap-6">
                  <div className="w-16 h-16 md:w-24 md:h-24 rounded-full bg-white/10 flex items-center justify-center overflow-hidden border-4 border-white/5 shadow-xl shrink-0">
                    {activeTeam.logo ? (
                      <img src={activeTeam.logo} alt="logo" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl md:text-4xl font-bold">{activeTeam.code[0]}</span>
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-4xl font-black text-white mb-2">{activeTeam.name}</h2>
                    <p className="text-blue-400 text-sm md:text-lg font-mono tracking-wider">{activeTeam.code}</p>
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
                <div className="p-4 md:p-6 text-center">
                  <p className="text-[10px] md:text-xs text-gray-400 uppercase tracking-widest mb-1">Squad Size</p>
                  <p className="text-xl md:text-3xl font-black">{selectedTeamPlayers.length} / 25</p>
                </div>
                <div className="p-4 md:p-6 text-center">
                  <p className="text-[10px] md:text-xs text-gray-400 uppercase tracking-widest mb-1">Remaining</p>
                  <p className="text-xl md:text-3xl font-black text-green-400">₹{activeTeam.budget.toFixed(2)} Cr</p>
                </div>
                <div className="p-4 md:p-6 text-center">
                  <p className="text-[10px] md:text-xs text-gray-400 uppercase tracking-widest mb-1">Used</p>
                  <p className="text-xl md:text-3xl font-black text-red-400">₹{usedBudget.toFixed(2)} Cr</p>
                </div>
              </div>

              {/* Players List */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-black/20">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg md:text-xl font-bold text-gray-200">Squad Players</h3>
                  <span className="text-xs md:text-sm text-gray-500">{selectedTeamPlayers.length} players found</span>
                </div>

                {selectedTeamPlayers.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedTeamPlayers.map(p => (
                      <div key={p.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex justify-between items-center hover:bg-white/10 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-white/10 overflow-hidden flex-shrink-0 border border-white/10">
                            {p.image ? (
                              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold bg-gray-800">
                                {p.name[0]}
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-base md:text-lg flex items-center gap-2">
                              {p.name}
                              <span className={`text-[10px] px-1.5 py-0.5 rounded bg-white/10 ${p.category === 'Batter' ? 'text-blue-400' : 'text-green-400'} border border-white/5 uppercase tracking-wider`}>
                                {p.category}
                              </span>
                            </p>
                            <p className="text-xs text-gray-500">SOLD FOR</p>
                          </div>
                        </div>
                        <p className="font-mono font-bold text-green-400 text-lg md:text-xl">₹{p.currentPrice} Cr</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 text-gray-500 bg-white/5 rounded-2xl border border-dashed border-white/10">
                    <p className="text-lg md:text-xl font-bold mb-2">No Players Purchased Yet</p>
                    <p className="text-sm">Get ready for the auction!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}
