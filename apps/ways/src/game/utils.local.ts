import type { RawSymbol, SymbolState } from '../types';

const SYMBOL_INFO_MAP = {
  'H1': {
    static: { type: 'sprite', assetKey: 'h1.webp', sizeRatios: { width: 1, height: 1 } },
    win: { type: 'sprite', assetKey: 'h1.webp', sizeRatios: { width: 1, height: 1 } },
    spin: { type: 'sprite', assetKey: 'h1.webp', sizeRatios: { width: 1, height: 1 } }
  }
};

export const getSymbolInfo = ({
  rawSymbol,
  state = 'static'
}: {
  rawSymbol: RawSymbol | string;
  state?: SymbolState;
}) => {
  const symbolKey = typeof rawSymbol === 'string' ? rawSymbol : rawSymbol.name;
  const symbolData = SYMBOL_INFO_MAP[symbolKey];
  
  if (!symbolData) {
    // Return a default symbol if the requested one isn't found
    return SYMBOL_INFO_MAP['H1'].static;
  }
  
  return symbolData[state] || symbolData.static;
};