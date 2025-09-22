import _ from 'lodash';
import { stateBet } from 'state-shared';
import { createPlayBookUtils } from 'utils-book';
import { createGetEmptyPaddedBoard } from 'utils-slots';

import { SYMBOL_SIZE, REEL_PADDING, SYMBOL_INFO_MAP, BOARD_DIMENSIONS } from './constants';
import { eventEmitter } from './eventEmitter';
import type { Bet, BookEventOfType } from './typesBookEvent';
import { bookEventHandlerMap } from './bookEventHandlerMap';
import type { RawSymbol, SymbolState } from './types';
import { safePropertyAccess, sesSafeWrapper } from '../lib/utils/sesCompatibility';

// general utils
export const { getEmptyBoard } = createGetEmptyPaddedBoard({ reelsDimensions: BOARD_DIMENSIONS });
export const { playBookEvent, playBookEvents } = createPlayBookUtils({ bookEventHandlerMap });
export const playBet = async (bet: Bet) => {
	stateBet.winBookEventAmount = 0;
	await playBookEvents(bet.state);
	eventEmitter.broadcast({ type: 'stopButtonEnable' });
};

// resume bet
const BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT = [
	'updateGlobalMult',
	'freeSpinTrigger',
	'updateFreeSpin',
	'setTotalWin',
];

export const convertTorResumableBet = (lastBetData: Bet) => {
	const resumingIndex = Number(lastBetData.event);
	const bookEventsBeforeResume = lastBetData.state.filter(
		(_, eventIndex) => eventIndex < resumingIndex,
	);
	const bookEventsAfterResume = lastBetData.state.filter(
		(_, eventIndex) => eventIndex >= resumingIndex,
	);

	const bookEventToCreateSnapshot: BookEventOfType<'createBonusSnapshot'> = {
		index: 0,
		type: 'createBonusSnapshot',
		bookEvents: bookEventsBeforeResume.filter((bookEvent) =>
			BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT.includes(bookEvent.type),
		),
	};

	const stateToResume = [bookEventToCreateSnapshot, ...bookEventsAfterResume];

	return { ...lastBetData, state: stateToResume };
};

// other utils
export const getSymbolX = (reelIndex: number) => SYMBOL_SIZE * (reelIndex + REEL_PADDING);
export const getSymbolY = (symbolIndexOfBoard: number) => (symbolIndexOfBoard + 0.5) * SYMBOL_SIZE;

export const getSymbolInfo = sesSafeWrapper(({
	rawSymbol,
	state,
}: {
	rawSymbol: RawSymbol;
	state: SymbolState;
}) => {
	// Defensive programming: handle cases where rawSymbol might be undefined
	// This can happen due to browser extensions like SES lockdown
	if (!rawSymbol) {
		console.warn('getSymbolInfo: rawSymbol is undefined', rawSymbol);
		// Return a default symbol info to prevent crashes
		return {
			type: 'sprite' as const,
			assetKey: 'default.png',
			sizeRatios: { width: 1, height: 1 }
		};
	}

	// Use safe property access to handle SES lockdown issues
	const symbolName = safePropertyAccess(rawSymbol, 'name');
	if (!symbolName) {
		console.warn('getSymbolInfo: rawSymbol missing name property', rawSymbol);
		return {
			type: 'sprite' as const,
			assetKey: 'default.png',
			sizeRatios: { width: 1, height: 1 }
		};
	}

	const symbolMap = SYMBOL_INFO_MAP[symbolName];
	if (!symbolMap) {
		console.warn('getSymbolInfo: No symbol mapping found for', symbolName);
		return {
			type: 'sprite' as const,
			assetKey: 'default.png',
			sizeRatios: { width: 1, height: 1 }
		};
	}

	const stateInfo = symbolMap[state];
	if (!stateInfo) {
		console.warn('getSymbolInfo: No state info found for', symbolName, state);
		return symbolMap.static || {
			type: 'sprite' as const,
			assetKey: 'default.png',
			sizeRatios: { width: 1, height: 1 }
		};
	}

	return stateInfo;
}, {
	type: 'sprite' as const,
	assetKey: 'default.png',
	sizeRatios: { width: 1, height: 1 }
});
