export interface Team {
    id: number;
    name: string;
    code: string;
    budget: number;
    logo?: string;
}

export interface Player {
    id: number;
    name: string;
    category: string;
    basePrice: number;
    currentPrice: number;
    status: 'upcoming' | 'live' | 'sold' | 'unsold';
    teamId?: number;
    image?: string;
    Bids?: Bid[];
    Team?: Team;
}

export interface Bid {
    id: number;
    playerId: number;
    teamId: number;
    amount: number;
    timestamp: string;
    Team?: Team;
}

export interface AuctionState {
    livePlayer: Player | null;
    teams: Team[];
    soldPlayers: Player[];
    upcomingPlayers: Player[];
}
