import { DEFAULT_ROUND_STATE } from './mockData';

export const initializeGameState = () => {
  return {
    data: {
      round: DEFAULT_ROUND_STATE,
      balance: {
        amount: 1000,
        currency: 'USD'
      },
      error: null
    }
  };
};