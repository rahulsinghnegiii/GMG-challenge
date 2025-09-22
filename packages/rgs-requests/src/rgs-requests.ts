import { API_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { rgsFetcher } from 'rgs-fetcher';

export * from './types';

export const requestAuthenticate = async (options: {
	sessionID: string;
	rgsUrl: string;
	language: string;
}) => {
	// Return mock authentication data
	return {
		balance: {
			amount: 1000000, // $1000 in API amount format
			currency: 'USD'
		},
		error: null
	};
};

export const requestEndRound = async (options: {
	sessionID: string;
	rgsUrl: string;
}) => {
	// Return mock end round data
	return {
		balance: {
			amount: 1000000, // $1000 in API amount format
			currency: 'USD'
		},
		error: null
	};
};

export const requestEndEvent = async (options: {
	sessionID: string;
	eventIndex: number;
	rgsUrl: string;
}) => {
	// Return mock event data instead of making real API call
	return {
		event: `${options.eventIndex}`,
		status: {
			success: true
		},
		error: null
	};
};

export const requestForceResult = async (options: {
	mode: string;
	search: {
		bookID?: number;
		kind?: number;
		symbol?: string;
		hasWild?: boolean;
		wildMult?: number;
		gameType?: string;
	};
	rgsUrl: string;
}) => {
	// Return mock force result data instead of making real API call
	const mockGameState = [
		{
			type: 'reveal',
			board: [
				[{ name: 'H1' }, { name: 'H1' }, { name: 'H1' }, { name: 'H1' }, { name: 'H1' }],
				[{ name: 'H2' }, { name: 'H2' }, { name: 'H2' }, { name: 'H2' }, { name: 'H2' }],
				[{ name: 'H3' }, { name: 'H3' }, { name: 'H3' }, { name: 'H3' }, { name: 'H3' }],
				[{ name: 'L1' }, { name: 'L1' }, { name: 'L1' }, { name: 'L1' }, { name: 'L1' }],
				[{ name: 'L2' }, { name: 'L2' }, { name: 'L2' }, { name: 'L2' }, { name: 'L2' }]
			],
			paddingPositions: [216, 205, 195, 16, 65],
			gameType: 'basegame',
			anticipation: [0, 0, 0, 0, 0],
			timestamp: Date.now()
		},
		{
			type: 'setTotalWin',
			amount: 5000, // Force a big win for testing
			timestamp: Date.now() + 100
		},
		{
			type: 'finalWin',
			amount: 5000,
			timestamp: Date.now() + 200
		}
	];

	return {
		round: {
			mode: options.mode,
			payoutMultiplier: 5, // Force a win for testing
			state: mockGameState,
			active: false
		},
		balance: {
			amount: 1000000,
			currency: 'USD'
		},
		error: null
	};
};

export const requestBet = async (options: {
	sessionID: string;
	currency: string;
	amount: number;
	mode: string;
	rgsUrl: string;
}) => {
	// Return mock bet data with proper game state that matches expected book event format
	const mockGameState = [
		{
			type: 'reveal',
			board: [
				[{ name: 'H1' }, { name: 'H2' }, { name: 'H3' }, { name: 'L1' }, { name: 'L2' }],
				[{ name: 'H2' }, { name: 'H1' }, { name: 'H2' }, { name: 'L3' }, { name: 'L4' }],
				[{ name: 'H3' }, { name: 'H3' }, { name: 'H1' }, { name: 'L1' }, { name: 'L2' }],
				[{ name: 'H1' }, { name: 'H2' }, { name: 'H3' }, { name: 'L3' }, { name: 'L4' }],
				[{ name: 'H2' }, { name: 'H1' }, { name: 'H2' }, { name: 'L1' }, { name: 'L2' }]
			],
			paddingPositions: [216, 205, 195, 16, 65],
			gameType: 'basegame',
			anticipation: [0, 0, 0, 0, 0],
			timestamp: Date.now()
		},
		{
			type: 'setTotalWin',
			amount: Math.random() > 0.7 ? Math.floor(Math.random() * 1000) + 100 : 0,
			timestamp: Date.now() + 100
		},
		{
			type: 'finalWin',
			amount: 0,
			timestamp: Date.now() + 200
		}
	];

	return {
		round: {
			mode: options.mode,
			payoutMultiplier: Math.random() > 0.7 ? 2 + Math.random() * 3 : 0, // Random wins
			state: mockGameState,
			active: false
		},
		balance: {
			amount: 1000000 - (options.amount * API_AMOUNT_MULTIPLIER), // Deduct bet amount
			currency: options.currency
		},
		error: null
	};
};
