// Mock data service
export const mockRoundData = {
  mode: "BASE",
  payoutMultiplier: 2,
  state: [
    {
      name: 'H1',
      state: 'static',
      symbolState: 'static'
    }
  ],
  active: true
};

export const getMockGameData = () => {
  return {
    data: {
      round: mockRoundData,
      balance: {
        amount: 1000,
        currency: "USD"
      },
      error: null
    }
  };
};