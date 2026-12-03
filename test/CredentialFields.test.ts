/**
 * Copyright (c) 2026 Velocity BPA
 * Licensed under the Business Source License 1.1
 */

// xrpl ships as ES modules, which jest cannot load here. Only seed-to-address is needed.
jest.mock('xrpl', () => ({
  Wallet: {
    fromSeed: jest.fn((seed: string) => ({
      seed,
      classicAddress: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
      address: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
    })),
  },
}));

import {
  xrplNormalizeCredentials,

  executeAccountOperations,
  executePaymentOperations,
  executeTrustLineOperations,
  executeOfferOperations,
  executeNFTokenOperations,
  executeEscrowOperations,
  executeTransactionOperations,
  executeLedgerOperations,
} from '../nodes/XRPL/XRPL.node';
import { XRPLApi } from '../credentials/XRPLApi.credentials';

// The credential is given here exactly as n8n hands it to the node: under the field
// names the credentials file declares, and no others. Every resource has to honour the
// custom server and the wallet seed from those fields.
const CUSTOM_URL = 'https://custom.example:51234';
const ACCOUNT = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
const SEED = 'sTestSeedNotARealOne'; // the wallet library is replaced above, so this is never decoded

function context(operation: string, account: string) {
  const urls: string[] = [];
  const bodies: any[] = [];
  const http = async (options: any) => {
    urls.push(String(options.url || options.uri));
    bodies.push(options.body);
    return {
      result: {
        status: 'success',
        validated: true,
        ledger_index: 1,
        account_data: { Account: ACCOUNT, Balance: '1' },
        offers: [],
        lines: [],
        account_nfts: [],
        account_objects: [],
        transactions: [],
        info: {},
        drops: {},
      },
    };
  };
  const ctx: any = {
    getNodeParameter: (name: string, _i: number, fallback?: any) => {
      if (name === 'operation') return operation;
      if (/account|address|owner/i.test(name) && typeof fallback !== 'object') return account;
      if (fallback !== undefined) return fallback;
      return /limit/i.test(name) ? 10 : '';
    },
    getCredentials: async () => ({
      network: 'custom',
      customServerUrl: CUSTOM_URL,
      customHeaders: '',
      walletSeed: SEED,
      algorithm: '',
    }),
    getNode: () => ({ name: 'XRPL', type: 'xrpl', typeVersion: 1, position: [0, 0], parameters: {} }),
    continueOnFail: () => false,
    helpers: {
      httpRequest: http,
      request: http,
      returnJsonArray: (data: any) => [].concat(data).map((json: any) => ({ json })),
      constructExecutionMetaData: (data: any) => data,
    },
  };
  return { ctx, urls, bodies };
}

describe('Credential fields', () => {
  it('uses only field names the credentials file declares', () => {
    const declared = new XRPLApi().properties.map((p) => p.name);
    for (const name of ['network', 'customServerUrl', 'walletSeed', 'algorithm']) {
      expect(declared).toContain(name);
    }
  });

  it('maps the wallet seed and the custom server onto every name the sections read', () => {
    const c = xrplNormalizeCredentials({ network: 'custom', customServerUrl: CUSTOM_URL, walletSeed: SEED });
    for (const key of ['seed', 'secret', 'familySeed']) expect(c[key]).toBe(SEED);
    for (const key of ['customUrl', 'url', 'serverUrl', 'baseUrl']) expect(c[key]).toBe(CUSTOM_URL);
  });

  it('does not point a named network at a leftover custom address', () => {
    const c = xrplNormalizeCredentials({ network: 'mainnet', customServerUrl: CUSTOM_URL });
    for (const key of ['customUrl', 'url', 'serverUrl', 'baseUrl']) expect(c[key]).toBeUndefined();
  });

  const reads: Array<[string, (this: any, items: any[]) => Promise<any>, string]> = [
    ['Account', executeAccountOperations, 'get'],
    ['Payment', executePaymentOperations, 'getAll'],
    ['TrustLine', executeTrustLineOperations, 'getAll'],
    ['Offer', executeOfferOperations, 'getAll'],
    ['NFToken', executeNFTokenOperations, 'getAll'],
    ['Escrow', executeEscrowOperations, 'getAll'],
    ['Transaction', executeTransactionOperations, 'getFee'],
    ['Ledger', executeLedgerOperations, 'getServerInfo'],
  ];

  it.each(reads)('%s sends its requests to the custom server', async (_name, run, operation) => {
    const { ctx, urls } = context(operation, ACCOUNT);
    await run.call(ctx, [{ json: {} }]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(url.replace(/\/$/, '')).toBe(CUSTOM_URL);
  });

  it('Offer: Get Many with no account uses the address of the wallet seed', async () => {
    const { ctx, bodies } = context('getAll', '');
    await executeOfferOperations.call(ctx, [{ json: {} }]);
    const { Wallet } = jest.requireMock('xrpl');
    expect(Wallet.fromSeed).toHaveBeenCalledWith(SEED, expect.anything());
    expect(JSON.stringify(bodies[0])).toContain(ACCOUNT);
  });
});
