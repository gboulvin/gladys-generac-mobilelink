import { createClient } from '../src/generac.js';

// A MobileLink client answering from memory: the tests never use the network.
export function fakeClient({ list, details = {} }) {
  return {
    listApparatus: async () => list,
    getDetails: async (id) => {
      if (details[id] instanceof Error) throw details[id];
      return details[id] ?? null;
    },
  };
}

export const LIST = [
  {
    apparatusId: 101,
    name: 'Home generator',
    serialNumber: 'SN1',
    apparatusStatus: 1,
    isConnected: true,
    showWarning: false,
    hasMaintenanceAlert: false,
  },
];

export const DETAILS = {
  101: {
    apparatusStatus: 1,
    isConnected: true,
    properties: [
      { name: 'Run Hours', value: '123.5 h' },
      { name: 'Battery Voltage', value: '12.8 V' },
    ],
  },
};

export { createClient };
