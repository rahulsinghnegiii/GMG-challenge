export const DEFAULT_SYMBOL = {
  type: 'sprite',
  assetKey: 'default.png',
  sizeRatios: { width: 1, height: 1 }
};

// Simple symbol lookup function that always returns a valid result
export function getSymbol(name: string, state: string = 'static') {
  return DEFAULT_SYMBOL;
}