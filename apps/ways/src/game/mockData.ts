export const DEFAULT_SYMBOLS = {
  'WILD': { name: 'WILD', multiplier: 1 },
  'SCATTER': { name: 'SCATTER', multiplier: 1 },
  'HIGH1': { name: 'HIGH1', multiplier: 1 },
  'HIGH2': { name: 'HIGH2', multiplier: 1 },
  'HIGH3': { name: 'HIGH3', multiplier: 1 },
  'HIGH4': { name: 'HIGH4', multiplier: 1 },
  'LOW1': { name: 'LOW1', multiplier: 1 },
  'LOW2': { name: 'LOW2', multiplier: 1 },
  'LOW3': { name: 'LOW3', multiplier: 1 },
  'LOW4': { name: 'LOW4', multiplier: 1 }
};

export const getSymbolInfo = (symbol) => {
  return DEFAULT_SYMBOLS[symbol] || { name: symbol || 'UNKNOWN', multiplier: 1 };
};

export const DEFAULT_ROUND_STATE = {
  mode: 'BASE',
  payoutMultiplier: 1,
  state: [
    ['WILD', 'HIGH1', 'LOW1'],
    ['HIGH2', 'LOW2', 'HIGH3'],
    ['LOW3', 'HIGH4', 'LOW4']
  ],
  active: true
};