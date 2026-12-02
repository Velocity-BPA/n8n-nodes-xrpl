/**
 * Copyright (c) 2026 Velocity BPA
 * Licensed under the Business Source License 1.1
 */

import { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { XRPL, executeAccountOperations, executeEscrowOperations, executeLedgerOperations, executeNFTokenOperations, executeOfferOperations, executePaymentOperations, executeTransactionOperations, executeTrustLineOperations } from '../nodes/XRPL/XRPL.node';

// Top-level (hoisted) xrpl mock so the real ESM-dependent package is never loaded
jest.mock('xrpl', () => {
  const sign = jest.fn((_tx: any) => ({ tx_blob: 'DEADBEEF', hash: 'HASH123' }));
  const makeWallet = () => ({
    classicAddress: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
    address: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
    publicKey: 'ED0000000000000000000000000000000000000000000000000000000000000000',
    seed: 'sEdTestSeedValue',
    sign,
  });
  return {
    __sign: sign,
    __mockSign: sign,
    Wallet: { fromSeed: jest.fn(makeWallet), generate: jest.fn(makeWallet) },
    xrpToDrops: (x: any) => String(Math.round(Number(x) * 1000000)),
    dropsToXrp: (d: any) => Number(d) / 1000000,
    convertStringToHex: (s: string) => Buffer.from(s, 'utf8').toString('hex').toUpperCase(),
    decode: jest.fn(() => ({})),
    hashes: { hashSignedTx: jest.fn(() => 'HASH123') },
    isValidClassicAddress: (a: string) => /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(a),
    isValidXAddress: () => false,
    multisign: jest.fn(() => ''),
    xAddressToClassicAddress: jest.fn((a: string) => ({ classicAddress: a })),
  };
});

// Mock n8n-workflow
jest.mock('n8n-workflow', () => ({
  ...jest.requireActual('n8n-workflow'),
  NodeApiError: class NodeApiError extends Error {
    constructor(node: any, error: any) { super(error.message || 'API Error'); }
  },
  NodeOperationError: class NodeOperationError extends Error {
    constructor(node: any, message: string) { super(message); }
  },
}));

describe('XRPL Node', () => {
  let node: XRPL;

  beforeAll(() => {
    node = new XRPL();
  });

  describe('Node Definition', () => {
    it('should have correct basic properties', () => {
      expect(node.description.displayName).toBe('XRPL');
      expect(node.description.name).toBe('xrpl');
      expect(node.description.version).toBe(1);
      expect(node.description.inputs).toContain('main');
      expect(node.description.outputs).toContain('main');
    });

    it('should define 8 resources', () => {
      const resourceProp = node.description.properties.find(
        (p: any) => p.name === 'resource'
      );
      expect(resourceProp).toBeDefined();
      expect(resourceProp!.type).toBe('options');
      expect(resourceProp!.options).toHaveLength(8);
    });

    it('should have operation dropdowns for each resource', () => {
      const operations = node.description.properties.filter(
        (p: any) => p.name === 'operation'
      );
      expect(operations.length).toBe(8);
    });

    it('should require credentials', () => {
      expect(node.description.credentials).toBeDefined();
      expect(node.description.credentials!.length).toBeGreaterThan(0);
      expect(node.description.credentials![0].required).toBe(true);
    });

    it('should have parameters with proper displayOptions', () => {
      const params = node.description.properties.filter(
        (p: any) => p.displayOptions?.show?.resource
      );
      for (const param of params) {
        expect(param.displayOptions!.show!.resource).toBeDefined();
        expect(Array.isArray(param.displayOptions!.show!.resource)).toBe(true);
      }
    });
  });

  // Resource-specific tests
// executeAccountOperations is expected to be in scope (exported from the generated Account resource module).
jest.mock('xrpl', () => ({
  Wallet: {
    fromSeed: jest.fn(() => ({
      classicAddress: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
      publicKey: 'ED0000000000000000000000000000000000000000000000000000000000000000',
      sign: jest.fn(() => ({ tx_blob: 'DEADBEEF', hash: 'ABC123HASH' })),
    })),
    generate: jest.fn(() => ({
      classicAddress: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
      publicKey: 'ED1111111111111111111111111111111111111111111111111111111111111111',
      seed: 'sEdTestSeedValue',
    })),
  },
}));

describe('Account Resource', () => {
  let mockExecuteFunctions: any;
  const ADDRESS = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';
  const DEST = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';

  const setParams = (params: Record<string, any>) => {
    mockExecuteFunctions.getNodeParameter.mockImplementation((name: string, _i: number, fallback?: any) =>
      Object.prototype.hasOwnProperty.call(params, name) ? params[name] : fallback,
    );
  };

  const mockRpc = (handlers: Record<string, any>) => {
    mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
      if (String(opts.url).includes('faucet')) {
        const f = handlers.faucet;
        if (f instanceof Error) throw f;
        return f;
      }
      const method = opts.body?.method;
      const handler = handlers[method];
      if (handler === undefined) throw new Error('Unexpected method ' + method);
      if (typeof handler === 'function') return handler(opts.body.params[0]);
      return { result: handler };
    });
  };

  const rpcError = (error: string, message: string) => ({ status: 'error', error, error_message: message });

  beforeEach(() => {
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
  });

  describe('create', () => {
    it('funds a newly generated testnet account and hides the seed by default', async () => {
      setParams({ operation: 'create', network: 'testnet', keyAlgorithm: 'ed25519', includeSecret: false, fundDestination: '', xrpAmount: '100' });
      mockRpc({ faucet: { account: { classicAddress: DEST, address: DEST, secret: 'sSecret' }, amount: 100, seed: 'sSecret', transactionHash: 'H1' } });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(1);
      expect(result[0].json.address).toBe(ADDRESS);
      expect(result[0].json.seed).toBeUndefined();
      expect((result[0].json as any).account.secret).toBeUndefined();
      const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(call.url).toBe('https://faucet.altnet.rippletest.net/accounts');
      expect(call.body.destination).toBe(ADDRESS);
      expect(call.body.xrpAmount).toBe('100');
    });

    it('generates a mainnet keypair without calling the faucet', async () => {
      setParams({ operation: 'create', network: 'mainnet', keyAlgorithm: 'ed25519', includeSecret: true });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.funded).toBe(false);
      expect(result[0].json.seed).toBe('sEdTestSeedValue');
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });

    it('throws when the faucet fails', async () => {
      setParams({ operation: 'create', network: 'devnet', keyAlgorithm: 'ed25519', includeSecret: false });
      mockRpc({ faucet: new Error('503 Service Unavailable') });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Faucet request failed');
    });
  });

  describe('get', () => {
    it('returns account info with XRP balance', async () => {
      setParams({ operation: 'get', account: ADDRESS, ledgerIndex: 'validated', signerLists: true, queue: false, strict: true });
      mockRpc({ account_info: { account_data: { Account: ADDRESS, Balance: '25000000', Sequence: 5 }, ledger_index: 100, validated: true } });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.balanceXrp).toBe('25');
      const body = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body;
      expect(body.method).toBe('account_info');
      expect(body.params[0]).toMatchObject({ account: ADDRESS, ledger_index: 'validated', signer_lists: true, strict: true });
    });

    it('throws on JSON-RPC error with HTTP 200', async () => {
      setParams({ operation: 'get', account: ADDRESS, ledgerIndex: 'validated' });
      mockRpc({ account_info: rpcError('actNotFound', 'Account not found.') });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
    });

    it('returns error item when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'get', account: ADDRESS, ledgerIndex: 'validated' });
      mockRpc({ account_info: rpcError('actNotFound', 'Account not found.') });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.error).toContain('Account not found');
    });
  });

  describe('getObjects', () => {
    it('paginates with marker and pins ledger index when returnAll', async () => {
      setParams({ operation: 'getObjects', account: ADDRESS, ledgerIndex: 'validated', objectType: 'offer', returnAll: true });
      const calls: any[] = [];
      mockRpc({
        account_objects: (params: any) => {
          calls.push({ ...params });
          if (!params.marker) return { result: { account_objects: [{ index: '1' }, { index: '2' }], marker: 'm1', ledger_index: 500 } };
          return { result: { account_objects: [{ index: '3' }], ledger_index: 500 } };
        },
      });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(3);
      expect(calls[0].type).toBe('offer');
      expect(calls[1].marker).toBe('m1');
      expect(calls[1].ledger_index).toBe(500);
    });

    it('throws on error', async () => {
      setParams({ operation: 'getObjects', account: ADDRESS, ledgerIndex: 'validated', objectType: 'all', returnAll: false, limit: 10 });
      mockRpc({ account_objects: rpcError('invalidParams', 'Invalid parameters.') });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('invalidParams');
    });
  });

  describe('getCurrencies', () => {
    it('returns currencies', async () => {
      setParams({ operation: 'getCurrencies', account: ADDRESS, ledgerIndex: 'validated' });
      mockRpc({ account_currencies: { receive_currencies: ['USD'], send_currencies: ['EUR'] } });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.receive_currencies).toEqual(['USD']);
    });

    it('throws on invalid address', async () => {
      setParams({ operation: 'getCurrencies', account: 'notAnAddress', ledgerIndex: 'validated' });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('not a valid classic XRPL address');
    });
  });

  describe('getGatewayBalances', () => {
    it('sends multiple hot wallets as an array', async () => {
      setParams({ operation: 'getGatewayBalances', account: ADDRESS, ledgerIndex: 'validated', strict: true, hotwallet: `${DEST}, ${DEST}` });
      mockRpc({ gateway_balances: { obligations: { USD: '100' } } });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.obligations).toEqual({ USD: '100' });
      const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(params.hotwallet).toEqual([DEST, DEST]);
    });

    it('throws on error', async () => {
      setParams({ operation: 'getGatewayBalances', account: ADDRESS, ledgerIndex: 'validated', hotwallet: '' });
      mockRpc({ gateway_balances: rpcError('actNotFound', 'Account not found.') });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
    });
  });

  describe('checkRippling', () => {
    it('calls noripple_check with role', async () => {
      setParams({ operation: 'checkRippling', account: ADDRESS, ledgerIndex: 'validated', role: 'gateway', includeTransactions: true, problemLimit: 50 });
      mockRpc({ noripple_check: { problems: ['You should immediately set your default ripple flag'], transactions: [{ TransactionType: 'AccountSet', SetFlag: 8 }] } });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect((result[0].json as any).problems).toHaveLength(1);
      const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(params).toMatchObject({ role: 'gateway', transactions: true, limit: 50 });
    });

    it('throws on error', async () => {
      setParams({ operation: 'checkRippling', account: ADDRESS, ledgerIndex: 'validated', role: 'user' });
      mockRpc({ noripple_check: rpcError('invalidParams', 'Missing field role.') });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('invalidParams');
    });
  });

  describe('update', () => {
    beforeEach(() => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sEdTestSeed' });
    });

    it('signs, submits and waits for validation', async () => {
      setParams({
        operation: 'update',
        updateFields: { setFlag: 8, domain: 'Example.com', transferRate: 0.5, tickSize: 5 },
        memos: { memo: [{ memoType: 'text/plain', memoData: 'hello' }] },
        waitForValidation: true,
        transactionOptions: {},
      });
      mockRpc({
        account_info: { account_data: { Sequence: 42, Balance: '50000000' } },
        fee: { ledger_current_index: 1000, drops: { base_fee: '10', open_ledger_fee: '12' } },
        submit: { engine_result: 'tesSUCCESS', engine_result_message: 'ok', accepted: true },
        tx: { validated: true, ledger_index: 1002, meta: { TransactionResult: 'tesSUCCESS' } },
      });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.status).toBe('success');
      expect(result[0].json.hash).toBe('HASH123');
      expect(result[0].json.fee).toBe('12');
      expect(result[0].json.lastLedgerSequence).toBe(1020);
      expect(JSON.stringify(result[0].json)).not.toContain('sEdTestSeed');
    });

    it('throws on tec result after validation', async () => {
      setParams({ operation: 'update', updateFields: { setFlag: 2 }, waitForValidation: true, transactionOptions: {} });
      mockRpc({
        account_info: { account_data: { Sequence: 42 } },
        fee: { ledger_current_index: 1000, drops: { base_fee: '10', open_ledger_fee: '10' } },
        submit: { engine_result: 'tecOWNERS', engine_result_message: 'Non-zero owner count.' },
        tx: { validated: true, ledger_index: 1001, meta: { TransactionResult: 'tecOWNERS' } },
      });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('tecOWNERS');
    });

    it('throws when no fields are provided', async () => {
      setParams({ operation: 'update', updateFields: {}, memos: {}, waitForValidation: false });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('at least one field');
    });
  });

  describe('delete', () => {
    beforeEach(() => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sEdTestSeed' });
    });

    it('deletes the account with owner-reserve fee', async () => {
      setParams({ operation: 'delete', destination: DEST, destinationTag: '12345', checkDeletionBlockers: true, waitForValidation: false, transactionOptions: {} });
      mockRpc({
        account_objects: { account_objects: [] },
        account_info: { account_data: { Sequence: 100 } },
        fee: { ledger_current_index: 5000, drops: { base_fee: '10', open_ledger_fee: '10' } },
        server_state: { state: { validated_ledger: { reserve_inc: 200000 } } },
        submit: { engine_result: 'tesSUCCESS', engine_result_message: 'ok' },
      });
      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.status).toBe('submitted');
      expect(result[0].json.fee).toBe('200000');
      expect(result[0].json.feeXrp).toBe('0.2');
    });

    it('throws when deletion blockers exist', async () => {
      setParams({ operation: 'delete', destination: DEST, destinationTag: '', checkDeletionBlockers: true, waitForValidation: true });
      mockRpc({ account_objects: { account_objects: [{ LedgerEntryType: 'RippleState' }] } });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('deletion-blocking objects');
    });

    it('throws when submit returns tem result', async () => {
      setParams({ operation: 'delete', destination: DEST, destinationTag: '', checkDeletionBlockers: false, waitForValidation: true, transactionOptions: {} });
      mockRpc({
        account_info: { account_data: { Sequence: 100 } },
        fee: { ledger_current_index: 5000, drops: { base_fee: '10' } },
        server_state: { state: { validated_ledger: { reserve_inc: 200000 } } },
        submit: { engine_result: 'temDST_IS_SRC', engine_result_message: 'Destination may not be source.' },
      });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('temDST_IS_SRC');
    });
  });
});

const mockSign = jest.fn();

jest.mock('xrpl', () => ({
  Wallet: {
    fromSeed: jest.fn(() => ({
      classicAddress: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
      sign: (tx: any) => mockSign(tx),
    })),
  },
}));

describe('Payment Resource', () => {
  const SENDER = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';
  const DEST = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
  const HASH = 'E08D6E9754025BA2534A78707605E0601F03ACE063687A0CA1BDDACFCD1698C7';
  let mockExecuteFunctions: any;

  const setParams = (params: Record<string, any>): void => {
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, fallback?: any) => (name in params ? params[name] : fallback),
    );
  };

  const mockRpc = (handlers: Record<string, any>): void => {
    mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
      const method = opts.body.method;
      if (!(method in handlers)) throw new Error('Unexpected method ' + method);
      const handler = handlers[method];
      return typeof handler === 'function' ? handler(opts.body.params[0]) : handler;
    });
  };

  const run = async (): Promise<any[]> =>
    executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

  beforeEach(() => {
    mockSign.mockReset();
    mockSign.mockReturnValue({ tx_blob: '120000228000000024000000056140000000', hash: HASH });
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
  });

  describe('create', () => {
    const autofillHandlers = {
      account_info: { result: { status: 'success', account_data: { Account: SENDER, Sequence: 5 } } },
      fee: { result: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '12' } } },
      ledger: { result: { status: 'success', ledger_index: 100, validated: true } },
    };

    beforeEach(() => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sTestSeedNotReal' });
      setParams({
        operation: 'create',
        destination: DEST,
        amountType: 'xrp',
        amount: '1.5',
        xrpAmountUnit: 'xrp',
        waitForValidation: true,
        validationTimeout: 30,
        additionalFields: { destinationTag: 12 },
      });
    });

    it('signs, submits and waits for validation', async () => {
      mockRpc({
        ...autofillHandlers,
        submit: { result: { status: 'success', engine_result: 'tesSUCCESS', engine_result_message: 'ok', accepted: true } },
        tx: {
          result: {
            status: 'success',
            validated: true,
            TransactionType: 'Payment',
            Account: SENDER,
            Destination: DEST,
            Amount: '1500000',
            Fee: '12',
            hash: HASH,
            ledger_index: 105,
            meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '1500000' },
          },
        },
      });

      const result = await run();

      expect(jest.requireMock('xrpl').__sign).toHaveBeenCalledWith(expect.objectContaining({
        TransactionType: 'Payment',
        Account: SENDER,
        Destination: DEST,
        Amount: '1500000',
        DestinationTag: 12,
        Sequence: 5,
        Fee: '12',
        LastLedgerSequence: 120,
      }));
      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith(expect.objectContaining({
        method: 'POST',
        url: 'https://api.example.com',
      }));
      expect(result).toHaveLength(1);
      expect(result[0].json.status).toBe('success');
      expect(result[0].json.transactionResult).toBe('tesSUCCESS');
      expect(result[0].json.deliveredAmount).toBe('1500000');
      expect(result[0].json.deliveredValue).toBe('1.5');
      expect(JSON.stringify(result[0].json)).not.toContain('sTestSeedNotReal');
    });

    it('throws when submit returns a tem* result', async () => {
      mockRpc({
        ...autofillHandlers,
        submit: { result: { status: 'success', engine_result: 'temBAD_AMOUNT', engine_result_message: 'Bad amount' } },
      });
      await expect(run()).rejects.toThrow('temBAD_AMOUNT');
    });

    it('throws on a validated tec* failure', async () => {
      mockRpc({
        ...autofillHandlers,
        submit: { result: { status: 'success', engine_result: 'tesSUCCESS' } },
        tx: {
          result: {
            status: 'success',
            validated: true,
            TransactionType: 'Payment',
            Account: SENDER,
            Destination: DEST,
            Amount: '1500000',
            hash: HASH,
            meta: { TransactionResult: 'tecNO_DST_INSUF_XRP' },
          },
        },
      });
      await expect(run()).rejects.toThrow('tecNO_DST_INSUF_XRP');
    });

    it('returns the error as JSON when continueOnFail is on', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      mockRpc({
        account_info: { result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } },
      });
      const result = await run();
      expect(result[0].json.error).toContain('not activated');
    });

    it('rejects Send Max on a direct XRP-to-XRP payment', async () => {
      setParams({
        operation: 'create',
        destination: DEST,
        amountType: 'xrp',
        amount: '1',
        xrpAmountUnit: 'xrp',
        waitForValidation: false,
        additionalFields: { sendMax: '2 XRP' },
      });
      await expect(run()).rejects.toThrow('Send Max');
    });
  });

  describe('findPaths', () => {
    beforeEach(() => {
      setParams({
        operation: 'findPaths',
        sourceAccount: SENDER,
        destinationAccount: DEST,
        amountType: 'issued',
        amount: '10',
        currency: 'USD',
        issuer: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
        findPathsOptions: { sourceCurrencies: 'XRP' },
      });
    });

    it('returns path alternatives', async () => {
      mockRpc({
        ripple_path_find: (params: any) => {
          expect(params.destination_amount).toEqual({ currency: 'USD', issuer: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B', value: '10' });
          expect(params.source_currencies).toEqual([{ currency: 'XRP' }]);
          return { result: { status: 'success', alternatives: [{ source_amount: '2000000', paths_computed: [] }] } };
        },
      });
      const result = await run();
      expect(result[0].json.alternativesCount).toBe(1);
      expect(result[0].json.alternatives[0].source_amount_xrp).toBe('2');
    });

    it('throws when the server returns an error', async () => {
      mockRpc({ ripple_path_find: { result: { status: 'error', error: 'srcActNotFound', error_message: 'Source account not found.' } } });
      await expect(run()).rejects.toThrow('srcActNotFound');
    });
  });

  describe('get', () => {
    beforeEach(() => {
      setParams({ operation: 'get', transactionHash: HASH, getOptions: {} });
    });

    it('returns the payment with its delivered amount', async () => {
      mockRpc({
        tx: {
          result: {
            status: 'success',
            validated: true,
            TransactionType: 'Payment',
            Account: SENDER,
            Destination: DEST,
            Amount: { currency: 'USD', issuer: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B', value: '100' },
            Flags: 131072,
            hash: HASH,
            date: 0,
            meta: {
              TransactionResult: 'tesSUCCESS',
              delivered_amount: { currency: 'USD', issuer: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B', value: '5' },
            },
          },
        },
      });
      const result = await run();
      expect(result[0].json.isPayment).toBe(true);
      expect(result[0].json.partialPayment).toBe(true);
      expect(result[0].json.deliveredValue).toBe('5');
      expect(result[0].json.date).toBe('2000-01-01T00:00:00.000Z');
    });

    it('throws when the transaction is not found', async () => {
      mockRpc({ tx: { result: { status: 'error', error: 'txnNotFound', searched_all: false } } });
      await expect(run()).rejects.toThrow('was not found');
    });

    it('rejects an invalid hash', async () => {
      setParams({ operation: 'get', transactionHash: 'abc', getOptions: {} });
      await expect(run()).rejects.toThrow('64 hexadecimal');
    });
  });

  describe('getAll', () => {
    beforeEach(() => {
      setParams({ operation: 'getAll', account: SENDER, direction: 'sent', returnAll: true, getAllOptions: {} });
    });

    it('filters payments by direction', async () => {
      mockRpc({
        account_tx: {
          result: {
            status: 'success',
            transactions: [
              { tx: { TransactionType: 'Payment', Account: SENDER, Destination: DEST, Amount: '100', hash: 'H1' }, meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '100' }, validated: true },
              { tx: { TransactionType: 'OfferCreate', Account: SENDER, hash: 'H2' }, meta: {}, validated: true },
              { tx: { TransactionType: 'Payment', Account: DEST, Destination: SENDER, Amount: '200', hash: 'H3' }, meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '200' }, validated: true },
            ],
          },
        },
      });
      const result = await run();
      expect(result).toHaveLength(1);
      expect(result[0].json.hash).toBe('H1');
      expect(result[0].json.direction).toBe('sent');
    });

    it('paginates with a marker when Return All is on', async () => {
      let call = 0;
      mockRpc({
        account_tx: (params: any) => {
          call++;
          if (call === 1) {
            expect(params.marker).toBeUndefined();
            return { result: { status: 'success', marker: { ledger: 1, seq: 1 }, transactions: [
              { tx: { TransactionType: 'Payment', Account: SENDER, Destination: DEST, Amount: '1', hash: 'A' }, meta: { delivered_amount: '1' }, validated: true },
            ] } };
          }
          expect(params.marker).toEqual({ ledger: 1, seq: 1 });
          return { result: { status: 'success', transactions: [
            { tx: { TransactionType: 'Payment', Account: SENDER, Destination: DEST, Amount: '2', hash: 'B' }, meta: { delivered_amount: '2' }, validated: true },
          ] } };
        },
      });
      const result = await run();
      expect(result.map((r: any) => r.json.hash)).toEqual(['A', 'B']);
    });

    it('throws when the server returns an error', async () => {
      mockRpc({ account_tx: { result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } } });
      await expect(run()).rejects.toThrow('actNotFound');
    });
  });

  describe('checkDepositAuthorized', () => {
    beforeEach(() => {
      setParams({ operation: 'checkDepositAuthorized', sourceAccount: SENDER, destinationAccount: DEST, ledgerIndex: 'validated' });
    });

    it('returns the deposit authorization status', async () => {
      mockRpc({
        deposit_authorized: (params: any) => {
          expect(params.ledger_index).toBe('validated');
          return { result: { status: 'success', deposit_authorized: true, source_account: SENDER, destination_account: DEST, validated: true } };
        },
      });
      const result = await run();
      expect(result[0].json.depositAuthorized).toBe(true);
    });

    it('throws when the destination does not exist', async () => {
      mockRpc({ deposit_authorized: { result: { status: 'error', error: 'dstActNotFound', error_message: 'Destination account not found.' } } });
      await expect(run()).rejects.toThrow('dstActNotFound');
    });

    it('returns the error as JSON when continueOnFail is on', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      mockRpc({ deposit_authorized: { result: { status: 'error', error: 'dstActNotFound' } } });
      const result = await run();
      expect(result[0].json.xrplErrorCode).toBe('dstActNotFound');
    });
  });
});

jest.mock('xrpl', () => {
  const sign = jest.fn().mockReturnValue({ tx_blob: 'DEADBEEF', hash: 'HASH123' });
  return {
    Wallet: {
      fromSeed: jest.fn().mockReturnValue({
        classicAddress: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
        address: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
        sign,
      }),
    },
    __sign: sign,
  };
});

describe('Trust Line Resource', () => {
  let mockExecuteFunctions: any;
  const xrplMock: any = jest.requireMock('xrpl');
  const ISSUER = 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B';
  const ACCOUNT = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';

  const setParams = (params: Record<string, any>): void => {
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, fallback?: any) => (params[name] !== undefined ? params[name] : fallback),
    );
  };

  const accountInfo = (flags: number = 0): any => ({
    result: { status: 'success', account_data: { Account: ACCOUNT, Sequence: 5, Flags: flags }, ledger_current_index: 100 },
  });
  const feeResponse = { result: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '10' } } };
  const submitOk = {
    result: { status: 'success', engine_result: 'tesSUCCESS', engine_result_code: 0, engine_result_message: 'The transaction was applied.', tx_json: {} },
  };

  beforeEach(() => {
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com', seed: 'sEdTESTSEED' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
    xrplMock.__sign.mockClear();
  });

  describe('create', () => {
    it('should sign and submit a TrustSet transaction', async () => {
      setParams({
        operation: 'create', currency: 'USD', issuer: ISSUER, limitValue: '1000',
        waitForValidation: false, additionalFields: { setNoRipple: true },
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfo())
        .mockResolvedValueOnce(feeResponse)
        .mockResolvedValueOnce(submitOk);

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result).toHaveLength(1);
      expect(result[0].json.engineResult).toBe('tesSUCCESS');
      expect(result[0].json.hash).toBe('HASH123');
      const signedTx = xrplMock.__sign.mock.calls[0][0];
      expect(signedTx.TransactionType).toBe('TrustSet');
      expect(signedTx.LimitAmount).toEqual({ currency: 'USD', issuer: ISSUER, value: '1000' });
      expect(signedTx.Flags).toBe(0x00020000);
      expect(signedTx.Sequence).toBe(5);
      expect(signedTx.LastLedgerSequence).toBe(120);
      const submitCall = mockExecuteFunctions.helpers.httpRequest.mock.calls[2][0];
      expect(submitCall.body).toEqual({ method: 'submit', params: [{ tx_blob: 'DEADBEEF' }] });
    });

    it('should wait for validation and return the final result', async () => {
      setParams({ operation: 'create', currency: 'SOLO', issuer: ISSUER, limitValue: '50', waitForValidation: true });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfo())
        .mockResolvedValueOnce(feeResponse)
        .mockResolvedValueOnce(submitOk)
        .mockResolvedValueOnce({ result: { status: 'success', validated: true, ledger_index: 105, meta: { TransactionResult: 'tesSUCCESS' } } });

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.validated).toBe(true);
      expect(result[0].json.transactionResult).toBe('tesSUCCESS');
      expect(result[0].json.currency).toBe('534F4C4F00000000000000000000000000000000');
      expect(result[0].json.currency_readable).toBe('SOLO');
    });

    it('should throw when the server returns an error in the body', async () => {
      setParams({ operation: 'create', currency: 'USD', issuer: ISSUER, limitValue: '1000', waitForValidation: false });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' },
      });
      await expect(executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
    });

    it('should reject XRP as a currency and support continueOnFail', async () => {
      setParams({ operation: 'create', currency: 'XRP', issuer: ISSUER, limitValue: '1000', waitForValidation: false });
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.error).toContain('XRP');
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });

  describe('getAll', () => {
    it('should list trust lines as separate items', async () => {
      setParams({ operation: 'getAll', account: ACCOUNT, returnAll: false, limit: 50, additionalFields: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: {
          status: 'success', account: ACCOUNT, ledger_index: 500, validated: true,
          lines: [
            { account: ISSUER, currency: 'USD', balance: '10', limit: '100', limit_peer: '0', no_ripple: true },
            { account: ISSUER, currency: '534F4C4F00000000000000000000000000000000', balance: '0', limit: '5', limit_peer: '0' },
          ],
        },
      });
      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(2);
      expect(result[1].json.currency_readable).toBe('SOLO');
      const body = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body;
      expect(body.method).toBe('account_lines');
      expect(body.params[0].ledger_index).toBe('validated');
    });

    it('should paginate with marker when returnAll is true', async () => {
      setParams({ operation: 'getAll', account: ACCOUNT, returnAll: true, additionalFields: {} });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({ result: { status: 'success', ledger_index: 500, lines: [{ currency: 'USD', balance: '1' }], marker: 'M1' } })
        .mockResolvedValueOnce({ result: { status: 'success', ledger_index: 500, lines: [{ currency: 'EUR', balance: '2' }] } });
      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(2);
      const secondBody = mockExecuteFunctions.helpers.httpRequest.mock.calls[1][0].body;
      expect(secondBody.params[0].marker).toBe('M1');
      expect(secondBody.params[0].ledger_index).toBe(500);
    });

    it('should throw on actNotFound', async () => {
      setParams({ operation: 'getAll', account: ACCOUNT, returnAll: false, limit: 10, additionalFields: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' },
      });
      await expect(executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
    });
  });

  describe('get', () => {
    it('should return the RippleState entry', async () => {
      setParams({ operation: 'get', account1: ACCOUNT, account2: ISSUER, currency: 'USD', ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: {
          status: 'success', index: 'ABC', ledger_index: 10, validated: true,
          node: {
            LedgerEntryType: 'RippleState',
            Balance: { currency: 'USD', issuer: 'rrrrrrrrrrrrrrrrrrrrBZbvji', value: '-25' },
            LowLimit: { currency: 'USD', issuer: ISSUER, value: '0' },
            HighLimit: { currency: 'USD', issuer: ACCOUNT, value: '100' },
          },
        },
      });
      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.index).toBe('ABC');
      expect(result[0].json.account1Balance).toBe('25');
      expect(result[0].json.account1Limit).toBe('100');
      const body = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body;
      expect(body.method).toBe('ledger_entry');
      expect(body.params[0].ripple_state).toEqual({ accounts: [ACCOUNT, ISSUER], currency: 'USD' });
    });

    it('should throw on entryNotFound', async () => {
      setParams({ operation: 'get', account1: ACCOUNT, account2: ISSUER, currency: 'USD', ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'entryNotFound' },
      });
      await expect(executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('entryNotFound');
    });
  });

  describe('update', () => {
    it('should submit TrustSet with selected flags', async () => {
      setParams({
        operation: 'update', currency: 'USD', issuer: ISSUER, limitValue: '2000',
        flags: ['setNoRipple', 'setFreeze'], waitForValidation: false, additionalFields: { qualityIn: 0.99 },
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfo())
        .mockResolvedValueOnce(feeResponse)
        .mockResolvedValueOnce(submitOk);
      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.engineResult).toBe('tesSUCCESS');
      const signedTx = xrplMock.__sign.mock.calls[0][0];
      expect(signedTx.Flags).toBe(0x00020000 | 0x00100000);
      expect(signedTx.QualityIn).toBe(990000000);
      expect(signedTx.LimitAmount.value).toBe('2000');
    });

    it('should read the current limit when the limit is empty', async () => {
      setParams({ operation: 'update', currency: 'USD', issuer: ISSUER, limitValue: '', flags: ['clearNoRipple'], waitForValidation: false });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({ result: { status: 'success', ledger_index: 1, lines: [{ account: ISSUER, currency: 'USD', limit: '750', balance: '0' }] } })
        .mockResolvedValueOnce(accountInfo())
        .mockResolvedValueOnce(feeResponse)
        .mockResolvedValueOnce(submitOk);
      await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(xrplMock.__sign.mock.calls[0][0].LimitAmount.value).toBe('750');
    });

    it('should throw on conflicting flags', async () => {
      setParams({
        operation: 'update', currency: 'USD', issuer: ISSUER, limitValue: '10',
        flags: ['setNoRipple', 'clearNoRipple'], waitForValidation: false,
      });
      await expect(executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('No Ripple');
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });

    it('should throw when the submit result is a tem failure', async () => {
      setParams({ operation: 'update', currency: 'USD', issuer: ISSUER, limitValue: '10', flags: [], waitForValidation: false });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfo())
        .mockResolvedValueOnce(feeResponse)
        .mockResolvedValueOnce({ result: { status: 'success', engine_result: 'temBAD_LIMIT', engine_result_message: 'Limits must be non-negative.' } });
      await expect(executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('temBAD_LIMIT');
    });
  });

  describe('delete', () => {
    it('should set limit to 0 and reset No Ripple to the default', async () => {
      setParams({ operation: 'delete', currency: 'USD', issuer: ISSUER, waitForValidation: false, deleteOptions: {} });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({
          result: { status: 'success', ledger_index: 1, lines: [{ account: ISSUER, currency: 'USD', balance: '0', limit: '100', no_ripple: false, quality_in: 0, quality_out: 0 }] },
        })
        .mockResolvedValueOnce(accountInfo(0))
        .mockResolvedValueOnce(feeResponse)
        .mockResolvedValueOnce(submitOk);
      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.engineResult).toBe('tesSUCCESS');
      const signedTx = xrplMock.__sign.mock.calls[0][0];
      expect(signedTx.LimitAmount).toEqual({ currency: 'USD', issuer: ISSUER, value: '0' });
      expect(signedTx.Flags).toBe(0x00020000);
    });

    it('should throw when the balance is not zero', async () => {
      setParams({ operation: 'delete', currency: 'USD', issuer: ISSUER, waitForValidation: false, deleteOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'success', ledger_index: 1, lines: [{ account: ISSUER, currency: 'USD', balance: '5', limit: '100' }] },
      });
      await expect(executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('balance');
      expect(xrplMock.__sign).not.toHaveBeenCalled();
    });

    it('should throw when the transaction fails with a tec result', async () => {
      setParams({ operation: 'delete', currency: 'USD', issuer: ISSUER, waitForValidation: true, deleteOptions: { checkBalance: false, resetToDefault: false } });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfo())
        .mockResolvedValueOnce(feeResponse)
        .mockResolvedValueOnce(submitOk)
        .mockResolvedValueOnce({ result: { status: 'success', validated: true, ledger_index: 101, meta: { TransactionResult: 'tecNO_LINE_REDUNDANT' } } });
      await expect(executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('tecNO_LINE_REDUNDANT');
    });
  });
});

// executeOfferOperations must be in scope (e.g. import { executeOfferOperations } from '../nodes/Xrpl/Xrpl.node';)

describe('Offer Resource', () => {
  // Well-known genesis test seed ("masterpassphrase") — safe to use offline for signing tests only
  const TEST_SEED = 'snoPBrXtMeMyMHUVTgbuqAfg1SUTb';
  const TEST_ADDRESS = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';
  const ISSUER = 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B';
  const HASH = 'A'.repeat(64);

  let mockExecuteFunctions: any;

  const setParams = (params: Record<string, any>): void => {
    mockExecuteFunctions.getNodeParameter.mockImplementation((name: string, _i: number, fallback?: any) =>
      name in params ? params[name] : fallback,
    );
  };

  const mockRpc = (handlers: Record<string, any>): void => {
    mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
      const method = opts.body.method;
      const handler = handlers[method];
      if (handler === undefined) throw new Error('Unexpected method ' + method);
      return { result: typeof handler === 'function' ? handler(opts.body.params[0]) : handler };
    });
  };

  const txHandlers = (overrides: Record<string, any> = {}): Record<string, any> => ({
    server_info: { status: 'success', info: { validated_ledger: { seq: 1000 } } },
    account_info: { status: 'success', account_data: { Account: TEST_ADDRESS, Sequence: 5 } },
    fee: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '12', minimum_fee: '10' } },
    submit: {
      status: 'success',
      engine_result: 'tesSUCCESS',
      engine_result_code: 0,
      engine_result_message: 'The transaction was applied.',
      tx_json: { hash: HASH },
    },
    tx: {
      status: 'success',
      validated: true,
      ledger_index: 1002,
      hash: HASH,
      meta: {
        TransactionResult: 'tesSUCCESS',
        AffectedNodes: [
          {
            CreatedNode: {
              LedgerEntryType: 'Offer',
              LedgerIndex: 'B'.repeat(64),
              NewFields: { Account: TEST_ADDRESS, Sequence: 5, TakerGets: '1000000' },
            },
          },
          {
            DeletedNode: {
              LedgerEntryType: 'Offer',
              LedgerIndex: 'C'.repeat(64),
              FinalFields: { Account: TEST_ADDRESS, Sequence: 3 },
            },
          },
        ],
      },
    },
    ...overrides,
  });

  const amountParams = {
    takerGetsType: 'xrp',
    takerGetsValue: '1',
    takerGetsXrpUnit: 'xrp',
    takerPaysType: 'issued',
    takerPaysValue: '0.5',
    takerPaysCurrency: 'USD',
    takerPaysIssuer: ISSUER,
  };

  beforeEach(() => {
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
  });

  const withSeed = (): void => {
    mockExecuteFunctions.getCredentials.mockResolvedValue({
      apiKey: 'test-key',
      baseUrl: 'https://api.example.com',
      seed: TEST_SEED,
    });
  };

  describe('create', () => {
    it('signs, submits and waits for validation', async () => {
      withSeed();
      setParams({ operation: 'create', ...amountParams, createOptions: { sell: true }, waitForValidation: true });
      mockRpc(txHandlers());
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(1);
      expect(result[0].json.hash).toBe(HASH);
      expect(result[0].json.validated).toBe(true);
      expect(result[0].json.transactionResult).toBe('tesSUCCESS');
      expect(result[0].json.offerCreated).toBe(true);
      expect(result[0].json.offerSequence).toBe(5);
      expect(result[0].json.lastLedgerSequence).toBe(1020);
      expect(result[0].json.fee).toBe('12');
      const submitCall = mockExecuteFunctions.helpers.httpRequest.mock.calls.find(
        (c: any[]) => c[0].body.method === 'submit',
      );
      expect(typeof submitCall[0].body.params[0].tx_blob).toBe('string');
      expect(submitCall[0].url).toBe('https://api.example.com');
      expect(JSON.stringify(result)).not.toContain(TEST_SEED);
    });

    it('throws when submit returns a tem* result', async () => {
      withSeed();
      setParams({ operation: 'create', ...amountParams, waitForValidation: true });
      mockRpc(
        txHandlers({
          submit: {
            status: 'success',
            engine_result: 'temBAD_OFFER',
            engine_result_message: 'Malformed: Bad offer.',
            tx_json: { hash: HASH },
          },
        }),
      );
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /temBAD_OFFER/,
      );
    });

    it('throws when the validated result is tec*', async () => {
      withSeed();
      setParams({ operation: 'create', ...amountParams, waitForValidation: true });
      mockRpc(
        txHandlers({
          tx: { status: 'success', validated: true, ledger_index: 1002, meta: { TransactionResult: 'tecUNFUNDED_OFFER' } },
        }),
      );
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /tecUNFUNDED_OFFER/,
      );
    });

    it('returns error item with continueOnFail', async () => {
      withSeed();
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'create', ...amountParams, waitForValidation: true });
      mockRpc(
        txHandlers({
          account_info: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' },
        }),
      );
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.error).toMatch(/not found/);
    });

    it('rejects XRP-for-XRP offers', async () => {
      withSeed();
      setParams({
        operation: 'create',
        ...amountParams,
        takerPaysType: 'xrp',
        takerPaysValue: '2',
        takerPaysXrpUnit: 'xrp',
      });
      mockRpc(txHandlers());
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /XRP for XRP/,
      );
    });

    it('returns preliminary result when not waiting for validation', async () => {
      withSeed();
      setParams({ operation: 'create', ...amountParams, waitForValidation: false });
      mockRpc(txHandlers({ tx: undefined }));
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.status).toBe('submitted');
      expect(result[0].json.validated).toBe(false);
    });
  });

  describe('update', () => {
    it('replaces an offer atomically', async () => {
      withSeed();
      setParams({
        operation: 'update',
        ...amountParams,
        offerSequence: 3,
        updateOptions: { flags: ['passive'] },
        waitForValidation: true,
      });
      mockRpc(txHandlers());
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.replacedOfferSequence).toBe(3);
      expect(result[0].json.offerCancelled).toBe(true);
      expect(result[0].json.offerCreated).toBe(true);
    });

    it('rejects an invalid offer sequence', async () => {
      withSeed();
      setParams({ operation: 'update', ...amountParams, offerSequence: 0 });
      mockRpc(txHandlers());
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /Offer Sequence/,
      );
    });
  });

  describe('delete', () => {
    it('cancels an offer', async () => {
      withSeed();
      setParams({ operation: 'delete', offerSequence: 3, waitForValidation: true });
      mockRpc(txHandlers());
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.transactionType).toBe('OfferCancel');
      expect(result[0].json.offerCancelled).toBe(true);
    });

    it('throws when the seed is missing', async () => {
      setParams({ operation: 'delete', offerSequence: 3, waitForValidation: true });
      mockRpc(txHandlers());
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/seed/);
    });
  });

  describe('get', () => {
    it('gets an offer by owner and sequence', async () => {
      setParams({ operation: 'get', lookupBy: 'ownerAndSequence', account: TEST_ADDRESS, seq: 5, ledgerIndex: 'validated' });
      mockRpc({
        ledger_entry: (params: any) => {
          expect(params.offer).toEqual({ account: TEST_ADDRESS, seq: 5 });
          return {
            status: 'success',
            index: 'B'.repeat(64),
            ledger_index: 1000,
            validated: true,
            node: { LedgerEntryType: 'Offer', Account: TEST_ADDRESS, Sequence: 5, Expiration: 0 },
          };
        },
      });
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.LedgerEntryType).toBe('Offer');
      expect(result[0].json.expiration_iso).toBe('2000-01-01T00:00:00.000Z');
    });

    it('surfaces entryNotFound errors returned with HTTP 200', async () => {
      setParams({ operation: 'get', lookupBy: 'ledgerObjectId', index: 'B'.repeat(64), ledgerIndex: 'validated' });
      mockRpc({ ledger_entry: { status: 'error', error: 'entryNotFound', error_message: 'Entry not found.' } });
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /entryNotFound/,
      );
    });
  });

  describe('getAll', () => {
    it('paginates with marker and pins the ledger index', async () => {
      setParams({ operation: 'getAll', account: TEST_ADDRESS, returnAll: true, ledgerIndex: 'validated', getAllOptions: {} });
      let call = 0;
      mockRpc({
        account_offers: (params: any) => {
          call++;
          if (call === 1) {
            expect(params.ledger_index).toBe('validated');
            return { status: 'success', account: TEST_ADDRESS, ledger_index: 500, validated: true, offers: [{ seq: 1 }, { seq: 2 }], marker: 'M1' };
          }
          expect(params.ledger_index).toBe(500);
          expect(params.marker).toBe('M1');
          expect(params.limit).toBe(400);
          return { status: 'success', account: TEST_ADDRESS, ledger_index: 500, validated: true, offers: [{ seq: 3, expiration: 100 }] };
        },
      });
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(3);
      expect(result[2].json.seq).toBe(3);
      expect(result[2].json.expiration_iso).toBe('2000-01-01T00:01:40.000Z');
    });

    it('throws on actNotFound', async () => {
      setParams({ operation: 'getAll', account: TEST_ADDRESS, returnAll: false, limit: 10, getAllOptions: {} });
      mockRpc({ account_offers: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } });
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/actNotFound/);
    });
  });

  describe('getOrderBook', () => {
    it('builds the book request and converts long currency names to hex', async () => {
      setParams({
        operation: 'getOrderBook',
        bookGetsCurrency: 'XRP',
        bookGetsIssuer: '',
        bookPaysCurrency: 'SOLOCOIN',
        bookPaysIssuer: ISSUER,
        ledgerIndex: 'validated',
        limit: 20,
        orderBookOptions: {},
      });
      mockRpc({
        book_offers: (params: any) => {
          expect(params.taker_gets).toEqual({ currency: 'XRP' });
          expect(params.taker_pays.currency).toBe('534F4C4F434F494E000000000000000000000000');
          expect(params.taker_pays.issuer).toBe(ISSUER);
          return { status: 'success', ledger_index: 900, validated: true, offers: [{ quality: '2', owner_funds: '100' }] };
        },
      });
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.count).toBe(1);
      expect(result[0].json.offers[0].quality).toBe('2');
    });

    it('throws on server error', async () => {
      setParams({
        operation: 'getOrderBook',
        bookGetsCurrency: 'USD',
        bookGetsIssuer: ISSUER,
        bookPaysCurrency: 'XRP',
        bookPaysIssuer: '',
        limit: 20,
        orderBookOptions: {},
      });
      mockRpc({ book_offers: { status: 'error', error: 'srcCurMalformed', error_message: 'Malformed currency.' } });
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /srcCurMalformed/,
      );
    });
  });

  describe('getBookChanges', () => {
    it('returns book changes for a ledger', async () => {
      setParams({ operation: 'getBookChanges', ledgerSpecifier: 'index', ledgerIndex: '88530953' });
      mockRpc({
        book_changes: (params: any) => {
          expect(params.ledger_index).toBe(88530953);
          return { status: 'success', type: 'bookChanges', ledger_index: 88530953, ledger_time: 0, validated: true, changes: [{ open: '1' }] };
        },
      });
      const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.changes).toHaveLength(1);
      expect(result[0].json.ledger_time_iso).toBe('2000-01-01T00:00:00.000Z');
      expect(result[0].json.status).toBeUndefined();
    });

    it('throws on lgrNotFound', async () => {
      setParams({ operation: 'getBookChanges', ledgerSpecifier: 'hash', ledgerHash: 'D'.repeat(64) });
      mockRpc({ book_changes: { status: 'error', error: 'lgrNotFound', error_message: 'ledgerNotFound' } });
      await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/lgrNotFound/);
    });
  });
});

jest.mock('xrpl', () => {
  const mockSign = jest.fn((_tx: any) => ({ tx_blob: 'DEADBEEF', hash: 'A'.repeat(64) }));
  return {
    __mockSign: mockSign,
    Wallet: {
      fromSeed: jest.fn(() => ({
        classicAddress: 'rTestAccount1111111111111111111',
        address: 'rTestAccount1111111111111111111',
        sign: mockSign,
      })),
    },
  };
});

describe('NFToken Resource', () => {
  let mockExecuteFunctions: any;
  const NFT_ID = '000800006203F49C21D5D6E022CB16DE3538F248662FC73C29ABA6A90000002B';
  const OFFER_ID = 'B'.repeat(64);
  const OFFER_ID_2 = 'C'.repeat(64);

  const xrplMock: any = jest.requireMock('xrpl');

  const setParams = (params: Record<string, any>) => {
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, fallback?: any) => (params[name] !== undefined ? params[name] : fallback),
    );
  };

  const route = (handlers: Record<string, any>) => {
    mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
      const method = opts.body.method;
      const handler = handlers[method];
      if (handler === undefined) throw new Error('Unexpected method ' + method);
      return typeof handler === 'function' ? handler(opts.body.params[0]) : handler;
    });
  };

  const writeHandlers = (overrides: Record<string, any> = {}) => ({
    account_info: { result: { status: 'success', account_data: { Sequence: 5 } } },
    fee: { result: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '12', minimum_fee: '10' } } },
    ledger: { result: { status: 'success', ledger_index: 100, validated: true } },
    submit: { result: { status: 'success', engine_result: 'tesSUCCESS', engine_result_message: 'The transaction was applied.' } },
    tx: {
      result: {
        status: 'success',
        validated: true,
        ledger_index: 101,
        hash: 'A'.repeat(64),
        meta: { TransactionResult: 'tesSUCCESS', nftoken_id: NFT_ID, offer_id: OFFER_ID },
      },
    },
    ...overrides,
  });

  const run = () => executeNFTokenOperations.call(mockExecuteFunctions, [{ json: {} }]);

  beforeEach(() => {
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com', seed: 'sTestSeedValue' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
    xrplMock.__mockSign.mockClear();
  });

  describe('create (Mint)', () => {
    it('mints an NFT with flags, hex URI and returns the NFTokenID', async () => {
      setParams({
        operation: 'create', nfTokenTaxon: 7, uri: 'ipfs://abc', uriFormat: 'text', transferFee: 500,
        burnable: true, onlyXrp: false, transferable: true, mutable: true, amountType: 'xrp', amountValue: '1.5',
        additionalFields: {}, waitForValidation: true, transactionOptions: {},
      });
      route(writeHandlers());
      const result = await run();
      expect(result[0].json.nftokenId).toBe(NFT_ID);
      expect(result[0].json.transactionResult).toBe('tesSUCCESS');
      const signed = xrplMock.__mockSign.mock.calls[0][0];
      expect(signed.TransactionType).toBe('NFTokenMint');
      expect(signed.Flags).toBe(0x01 | 0x08 | 0x10);
      expect(signed.URI).toBe(Buffer.from('ipfs://abc').toString('hex').toUpperCase());
      expect(signed.Amount).toBe('1500000');
      expect(signed.Sequence).toBe(5);
      expect(signed.Fee).toBe('12');
      expect(signed.LastLedgerSequence).toBe(120);
      expect(JSON.stringify(result[0].json)).not.toContain('sTestSeedValue');
    });

    it('fails when transfer fee is set on a non-transferable NFT', async () => {
      setParams({ operation: 'create', nfTokenTaxon: 0, transferFee: 100, transferable: false, amountType: 'none', additionalFields: {} });
      route(writeHandlers());
      await expect(run()).rejects.toThrow('Transferable');
    });
  });

  describe('get', () => {
    it('returns nft_info', async () => {
      setParams({ operation: 'get', nfTokenId: NFT_ID, ledgerIndex: 'validated' });
      route({ nft_info: { result: { status: 'success', nft_id: NFT_ID, owner: 'rOwner', is_burned: false } } });
      const result = await run();
      expect(result[0].json.owner).toBe('rOwner');
      const body = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body;
      expect(body).toEqual({ method: 'nft_info', params: [{ nft_id: NFT_ID, ledger_index: 'validated' }] });
    });

    it('reports Clio-only hint on unknownCmd', async () => {
      setParams({ operation: 'get', nfTokenId: NFT_ID, ledgerIndex: 'validated' });
      route({ nft_info: { result: { status: 'error', error: 'unknownCmd', error_message: 'Unknown method.' } } });
      await expect(run()).rejects.toThrow('unknownCmd');
    });
  });

  describe('getAll', () => {
    it('paginates with marker and pins the ledger index', async () => {
      setParams({ operation: 'getAll', account: 'rAcct', ledgerIndex: 'validated', returnAll: true });
      let call = 0;
      route({
        account_nfts: (params: any) => {
          call++;
          if (call === 1) {
            expect(params.marker).toBeUndefined();
            return { result: { status: 'success', ledger_index: 500, account_nfts: [{ NFTokenID: '1' }], marker: 'm1' } };
          }
          expect(params.marker).toBe('m1');
          expect(params.ledger_index).toBe(500);
          return { result: { status: 'success', ledger_index: 500, account_nfts: [{ NFTokenID: '2' }] } };
        },
      });
      const result = await run();
      expect(result.map((r: any) => r.json.NFTokenID)).toEqual(['1', '2']);
    });

    it('returns error item when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'getAll', account: 'rMissing', ledgerIndex: 'validated', returnAll: false, limit: 10 });
      route({ account_nfts: { result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } } });
      const result = await run();
      expect(result[0].json.error).toContain('actNotFound');
    });
  });

  describe('getByIssuer', () => {
    it('passes taxon filter and returns single page', async () => {
      setParams({ operation: 'getByIssuer', issuer: 'rIssuer', ledgerIndex: 'validated', filters: { nftTaxon: 3 }, returnAll: false, limit: 20, marker: '' });
      route({ nfts_by_issuer: (p: any) => ({ result: { status: 'success', issuer: p.issuer, nft_taxon: p.nft_taxon, nfts: [{ nft_id: NFT_ID }] } }) });
      const result = await run();
      expect(result[0].json.nft_taxon).toBe(3);
      expect(result[0].json.nfts).toHaveLength(1);
    });

    it('throws on server error', async () => {
      setParams({ operation: 'getByIssuer', issuer: 'rIssuer', ledgerIndex: 'validated', filters: {}, returnAll: false, limit: 20 });
      route({ nfts_by_issuer: { result: { status: 'error', error: 'invalidParams', error_message: 'bad issuer' } } });
      await expect(run()).rejects.toThrow('invalidParams');
    });
  });

  describe('getHistory', () => {
    it('returns transactions as separate items with returnAll', async () => {
      setParams({ operation: 'getHistory', nfTokenId: NFT_ID, historyOptions: { forward: true }, returnAll: true });
      route({ nft_history: { result: { status: 'success', transactions: [{ tx: { hash: 'h1' } }, { tx: { hash: 'h2' } }] } } });
      const result = await run();
      expect(result).toHaveLength(2);
      const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(params).toMatchObject({ nft_id: NFT_ID, ledger_index_min: -1, ledger_index_max: -1, forward: true });
    });

    it('rejects an invalid NFT ID', async () => {
      setParams({ operation: 'getHistory', nfTokenId: 'not-an-id', historyOptions: {}, returnAll: false });
      await expect(run()).rejects.toThrow('64-character');
    });
  });

  describe('update', () => {
    it('submits NFTokenModify', async () => {
      setParams({ operation: 'update', nfTokenId: NFT_ID, uri: 'ABCD', uriFormat: 'hex', additionalFields: { owner: 'rOwner' }, waitForValidation: true, transactionOptions: {} });
      route(writeHandlers());
      const result = await run();
      const signed = xrplMock.__mockSign.mock.calls[0][0];
      expect(signed).toMatchObject({ TransactionType: 'NFTokenModify', NFTokenID: NFT_ID, URI: 'ABCD', Owner: 'rOwner' });
      expect(result[0].json.validated).toBe(true);
    });

    it('fails on tem result (not applied)', async () => {
      setParams({ operation: 'update', nfTokenId: NFT_ID, uri: '', additionalFields: {}, waitForValidation: true, transactionOptions: {} });
      route(writeHandlers({ submit: { result: { status: 'success', engine_result: 'temDISABLED', engine_result_message: 'Amendment disabled' } } }));
      await expect(run()).rejects.toThrow('temDISABLED');
    });
  });

  describe('delete (Burn)', () => {
    it('submits NFTokenBurn without waiting for validation', async () => {
      setParams({ operation: 'delete', nfTokenId: NFT_ID, additionalFields: {}, waitForValidation: false, transactionOptions: {} });
      route(writeHandlers());
      const result = await run();
      expect(result[0].json.preliminary).toBe(true);
      expect(result[0].json.engineResult).toBe('tesSUCCESS');
      const methods = mockExecuteFunctions.helpers.httpRequest.mock.calls.map((c: any) => c[0].body.method);
      expect(methods).not.toContain('tx');
    });

    it('fails on tec final result', async () => {
      setParams({ operation: 'delete', nfTokenId: NFT_ID, additionalFields: {}, waitForValidation: true, transactionOptions: {} });
      route(writeHandlers({ tx: { result: { status: 'success', validated: true, ledger_index: 101, meta: { TransactionResult: 'tecNO_PERMISSION' } } } }));
      await expect(run()).rejects.toThrow('tecNO_PERMISSION');
    });
  });

  describe('createOffer', () => {
    it('creates a buy offer with issued currency amount and hex currency conversion', async () => {
      setParams({
        operation: 'createOffer', nfTokenId: NFT_ID, isSellOffer: false, amountType: 'issued', amountValue: '25',
        amountCurrency: 'EURO', amountIssuer: 'rIssuer', owner: 'rOwner', additionalFields: { expiration: '2030-01-01T00:00:00Z' },
        waitForValidation: true, transactionOptions: {},
      });
      route(writeHandlers());
      const result = await run();
      const signed = xrplMock.__mockSign.mock.calls[0][0];
      expect(signed.Flags).toBe(0);
      expect(signed.Owner).toBe('rOwner');
      expect(signed.Amount.currency).toHaveLength(40);
      expect(signed.Expiration).toBe(Math.floor(Date.parse('2030-01-01T00:00:00Z') / 1000) - 946684800);
      expect(result[0].json.offerId).toBe(OFFER_ID);
    });

    it('requires owner for buy offers', async () => {
      setParams({ operation: 'createOffer', nfTokenId: NFT_ID, isSellOffer: false, amountType: 'xrp', amountValue: '1', owner: '', additionalFields: {} });
      route(writeHandlers());
      await expect(run()).rejects.toThrow('Owner is required');
    });
  });

  describe('acceptOffer', () => {
    it('brokers both offers with a broker fee in drops', async () => {
      setParams({
        operation: 'acceptOffer', acceptMode: 'broker', nfTokenSellOffer: OFFER_ID, nfTokenBuyOffer: OFFER_ID_2,
        brokerFeeType: 'drops', brokerFeeValue: '1000', waitForValidation: true, transactionOptions: {},
      });
      route(writeHandlers());
      await run();
      const signed = xrplMock.__mockSign.mock.calls[0][0];
      expect(signed).toMatchObject({ TransactionType: 'NFTokenAcceptOffer', NFTokenSellOffer: OFFER_ID, NFTokenBuyOffer: OFFER_ID_2, NFTokenBrokerFee: '1000' });
    });

    it('returns error item on submit RPC error with continueOnFail', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'acceptOffer', acceptMode: 'sell', nfTokenSellOffer: OFFER_ID, waitForValidation: true, transactionOptions: {} });
      route(writeHandlers({ account_info: { result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } } }));
      const result = await run();
      expect(result[0].json.error).toContain('actNotFound');
    });
  });

  describe('cancelOffer', () => {
    it('cancels multiple offers', async () => {
      setParams({ operation: 'cancelOffer', nfTokenOffers: `${OFFER_ID}, ${OFFER_ID_2}`, waitForValidation: true, transactionOptions: { fee: 15 } });
      route(writeHandlers());
      await run();
      const signed = xrplMock.__mockSign.mock.calls[0][0];
      expect(signed.NFTokenOffers).toEqual([OFFER_ID, OFFER_ID_2]);
      expect(signed.Fee).toBe('15');
    });

    it('rejects invalid offer IDs', async () => {
      setParams({ operation: 'cancelOffer', nfTokenOffers: 'abc', waitForValidation: true, transactionOptions: {} });
      await expect(run()).rejects.toThrow('64-character');
    });
  });

  describe('getSellOffers', () => {
    it('lists sell offers', async () => {
      setParams({ operation: 'getSellOffers', nfTokenId: NFT_ID, ledgerIndex: 'validated', returnAll: false, limit: 50, marker: '' });
      route({ nft_sell_offers: { result: { status: 'success', nft_id: NFT_ID, offers: [{ nft_offer_index: OFFER_ID, amount: '1000000' }] } } });
      const result = await run();
      expect(result[0].json.offers).toHaveLength(1);
    });

    it('treats objectNotFound as an empty list', async () => {
      setParams({ operation: 'getSellOffers', nfTokenId: NFT_ID, ledgerIndex: 'validated', returnAll: false, limit: 50 });
      route({ nft_sell_offers: { result: { status: 'error', error: 'objectNotFound', error_message: 'The requested object was not found.' } } });
      const result = await run();
      expect(result[0].json.offers).toEqual([]);
    });
  });

  describe('getBuyOffers', () => {
    it('lists buy offers with returnAll', async () => {
      setParams({ operation: 'getBuyOffers', nfTokenId: NFT_ID, ledgerIndex: 'validated', returnAll: true });
      route({ nft_buy_offers: { result: { status: 'success', ledger_index: 10, offers: [{ nft_offer_index: OFFER_ID }, { nft_offer_index: OFFER_ID_2 }] } } });
      const result = await run();
      expect(result).toHaveLength(2);
    });

    it('throws on HTTP failure', async () => {
      setParams({ operation: 'getBuyOffers', nfTokenId: NFT_ID, ledgerIndex: 'validated', returnAll: false, limit: 50 });
      mockExecuteFunctions.helpers.httpRequest.mockRejectedValue(new Error('ECONNREFUSED'));
      await expect(run()).rejects.toThrow('ECONNREFUSED');
    });
  });
});

jest.mock('xrpl', () => ({
  Wallet: {
    fromSeed: jest.fn(() => ({
      classicAddress: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
      sign: jest.fn(() => ({ tx_blob: 'DEADBEEF', hash: 'HASH123' })),
    })),
  },
  xrpToDrops: (x: any) => String(Math.round(Number(x) * 1000000)),
  dropsToXrp: (d: any) => Number(d) / 1000000,
  convertStringToHex: (s: string) => Buffer.from(s, 'utf8').toString('hex').toUpperCase(),
  isValidClassicAddress: (a: string) => /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(a),
}));

// executeEscrowOperations is expected to be in scope (imported from the node module under test).

describe('Escrow Resource', () => {
  let mockExecuteFunctions: any;
  let params: any;
  const OWNER = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';
  const DEST = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';

  const mockRpc = (handlers: any) => {
    mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
      const method = opts.body.method;
      const handler = handlers[method];
      if (handler === undefined) throw new Error('Unexpected RPC method ' + method);
      const result = typeof handler === 'function' ? handler(opts.body.params[0]) : handler;
      return { result };
    });
  };

  const txHandlers = (overrides: any = {}) => ({
    account_info: { status: 'success', account_data: { Sequence: 5 } },
    fee: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '10' }, ledger_current_index: 100 },
    submit: { status: 'success', engine_result: 'tesSUCCESS', engine_result_message: 'The transaction was applied.' },
    tx: { status: 'success', validated: true, ledger_index: 101, meta: { TransactionResult: 'tesSUCCESS' } },
    ledger: { status: 'success', ledger_index: 101 },
    ...overrides,
  });

  const getSigner = () => {
    const { Wallet } = require('xrpl');
    return Wallet.fromSeed.mock.results[Wallet.fromSeed.mock.results.length - 1].value.sign;
  };

  beforeEach(() => {
    params = {};
    jest.requireMock('xrpl').__sign.mockClear();
    mockExecuteFunctions = {
      getNodeParameter: jest.fn((name: string, _i: number, def?: any) => (name in params ? params[name] : def)),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
  });

  describe('create', () => {
    beforeEach(() => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sTestSeed' });
      params = {
        operation: 'create',
        destination: DEST,
        amountType: 'xrp',
        amountUnit: 'xrp',
        amount: '10',
        finishAfter: new Date(Date.now() + 3600 * 1000).toISOString(),
        cancelAfter: new Date(Date.now() + 7200 * 1000).toISOString(),
        condition: '',
        additionalFields: { destinationTag: 7 },
        waitForValidation: false,
      };
    });

    it('should autofill, sign and submit an EscrowCreate', async () => {
      mockRpc(txHandlers());
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(1);
      expect(result[0].json.hash).toBe('HASH123');
      expect(result[0].json.escrowSequence).toBe(5);
      expect(result[0].json.engineResult).toBe('tesSUCCESS');
      const signedTx = getSigner().mock.calls[0][0];
      expect(signedTx.TransactionType).toBe('EscrowCreate');
      expect(signedTx.Amount).toBe('10000000');
      expect(signedTx.Fee).toBe('10');
      expect(signedTx.Sequence).toBe(5);
      expect(signedTx.LastLedgerSequence).toBe(120);
      expect(signedTx.DestinationTag).toBe(7);
      expect(typeof signedTx.FinishAfter).toBe('number');
      const submitCall = mockExecuteFunctions.helpers.httpRequest.mock.calls.find((c: any) => c[0].body.method === 'submit');
      expect(submitCall[0].body.params[0]).toEqual({ tx_blob: 'DEADBEEF' });
      expect(JSON.stringify(result)).not.toContain('sTestSeed');
    });

    it('should throw when the server returns an error status in the body', async () => {
      mockRpc(txHandlers({ account_info: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } }));
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/actNotFound/);
    });

    it('should reject when neither FinishAfter nor Condition is set', async () => {
      params.finishAfter = '';
      mockRpc(txHandlers());
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/Finish After and\/or Condition/);
    });
  });

  describe('get', () => {
    it('should get an escrow by owner and sequence', async () => {
      params = { operation: 'get', lookupBy: 'ownerSeq', owner: OWNER, seq: 12, ledgerIndex: 'validated' };
      mockRpc({
        ledger_entry: (p: any) => {
          expect(p).toEqual({ ledger_index: 'validated', escrow: { owner: OWNER, seq: 12 } });
          return {
            status: 'success',
            index: 'ABC',
            ledger_index: 500,
            validated: true,
            node: { LedgerEntryType: 'Escrow', Amount: '5000000', FinishAfter: 800000000, Account: OWNER, Destination: DEST },
          };
        },
      });
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.index).toBe('ABC');
      expect(result[0].json.AmountXRP).toBe('5');
      expect(result[0].json.FinishAfterISO).toBe(new Date((800000000 + 946684800) * 1000).toISOString());
    });

    it('should throw on entryNotFound', async () => {
      params = { operation: 'get', lookupBy: 'ownerSeq', owner: OWNER, seq: 12, ledgerIndex: 'validated' };
      mockRpc({ ledger_entry: { status: 'error', error: 'entryNotFound', error_message: 'Entry not found.' } });
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/entryNotFound/);
    });

    it('should return the error in output when continueOnFail is enabled', async () => {
      params = { operation: 'get', lookupBy: 'ownerSeq', owner: OWNER, seq: 12, ledgerIndex: 'validated' };
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      mockRpc({ ledger_entry: { status: 'error', error: 'entryNotFound', error_message: 'Entry not found.' } });
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.error).toMatch(/entryNotFound/);
    });
  });

  describe('getAll', () => {
    it('should paginate with marker when returnAll is true', async () => {
      params = { operation: 'getAll', account: OWNER, ledgerIndex: 'validated', returnAll: true, options: {} };
      let call = 0;
      mockRpc({
        account_objects: (p: any) => {
          call++;
          if (call === 1) {
            expect(p.marker).toBeUndefined();
            return { status: 'success', ledger_index: 900, marker: 'M1', account_objects: [{ LedgerEntryType: 'Escrow', index: 'A', Amount: '1000000' }] };
          }
          expect(p.marker).toBe('M1');
          expect(p.ledger_index).toBe(900);
          return { status: 'success', ledger_index: 900, account_objects: [{ LedgerEntryType: 'Escrow', index: 'B', Amount: '2000000' }] };
        },
      });
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(2);
      expect(result[0].json.AmountXRP).toBe('1');
      expect(result[1].json.index).toBe('B');
    });

    it('should throw for an invalid account address', async () => {
      params = { operation: 'getAll', account: 'not-an-address', ledgerIndex: 'validated', returnAll: false, limit: 10, options: {} };
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/classic address/);
    });
  });

  describe('finish', () => {
    beforeEach(() => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sTestSeed' });
    });

    it('should submit EscrowFinish with fulfillment fee and wait for validation', async () => {
      const fulfillment = 'A0228020' + '11'.repeat(32);
      const condition = 'A0258020' + '22'.repeat(32) + '810120';
      params = { operation: 'finish', owner: OWNER, offerSequence: 7, condition, fulfillment, additionalFields: {}, waitForValidation: true, validationTimeout: 5 };
      mockRpc(txHandlers());
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.validated).toBe(true);
      expect(result[0].json.transactionResult).toBe('tesSUCCESS');
      expect(result[0].json.tx_json.Fulfillment).toBe('[redacted]');
      const signedTx = getSigner().mock.calls[0][0];
      expect(signedTx.TransactionType).toBe('EscrowFinish');
      expect(signedTx.OfferSequence).toBe(7);
      expect(signedTx.Fee).toBe('360');
    });

    it('should throw on a tec result after validation', async () => {
      params = { operation: 'finish', owner: OWNER, offerSequence: 7, condition: '', fulfillment: '', additionalFields: {}, waitForValidation: true, validationTimeout: 5 };
      mockRpc(txHandlers({ tx: { status: 'success', validated: true, ledger_index: 101, meta: { TransactionResult: 'tecNO_PERMISSION' } } }));
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/tecNO_PERMISSION/);
    });
  });

  describe('delete', () => {
    it('should submit EscrowCancel', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sTestSeed' });
      params = { operation: 'delete', owner: OWNER, offerSequence: 9, additionalFields: {}, waitForValidation: false };
      mockRpc(txHandlers());
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.transactionType).toBe('EscrowCancel');
      expect(result[0].json.offerSequence).toBe(9);
      const signedTx = getSigner().mock.calls[0][0];
      expect(signedTx.Owner).toBe(OWNER);
    });

    it('should throw when no wallet seed is configured', async () => {
      params = { operation: 'delete', owner: OWNER, offerSequence: 9, additionalFields: {}, waitForValidation: false };
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/seed/i);
    });

    it('should throw when submit returns a tem result', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sTestSeed' });
      params = { operation: 'delete', owner: OWNER, offerSequence: 9, additionalFields: {}, waitForValidation: false };
      mockRpc(txHandlers({ submit: { status: 'success', engine_result: 'temMALFORMED', engine_result_message: 'Malformed transaction.' } }));
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/temMALFORMED/);
    });
  });
});

// executeTransactionOperations is provided by the node module under test
describe('Transaction Resource', () => {
	let mockExecuteFunctions: any;

	const setParams = (params: Record<string, any>) => {
		mockExecuteFunctions.getNodeParameter.mockImplementation(
			(name: string, _index: number, fallback?: any) => (name in params ? params[name] : fallback),
		);
	};

	const mockRpc = (handlers: Record<string, any>) => {
		mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
			const method: string = opts.body.method;
			const handler = handlers[method];
			if (handler === undefined) throw new Error('Unexpected method ' + method);
			const result = typeof handler === 'function' ? handler(opts.body.params[0]) : handler;
			return { result };
		});
	};

	const HASH = 'E08D6E9754025BA2534A78707605E0601F03ACE063687A0CA1BDDACFCD1698C7';

	beforeEach(() => {
		mockExecuteFunctions = {
			getNodeParameter: jest.fn(),
			getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
			getInputData: jest.fn().mockReturnValue([{ json: {} }]),
			getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
			continueOnFail: jest.fn().mockReturnValue(false),
			helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
		};
	});

	describe('submit', () => {
		it('submits a signed blob and waits for validation', async () => {
			const { Wallet } = require('xrpl');
			const wallet = Wallet.generate();
			const destination = Wallet.generate().classicAddress;
			const signed = wallet.sign({
				TransactionType: 'Payment',
				Account: wallet.classicAddress,
				Destination: destination,
				Amount: '1000000',
				Fee: '12',
				Sequence: 1,
				LastLedgerSequence: 120,
			});
			require('xrpl').decode.mockReturnValueOnce({ TransactionType: 'Payment', TxnSignature: 'AB', LastLedgerSequence: 120 });
			setParams({ operation: 'submit', submitInputType: 'txBlob', txBlob: signed.tx_blob, waitForValidation: true });
			mockRpc({
				submit: {
					status: 'success',
					engine_result: 'tesSUCCESS',
					engine_result_message: 'The transaction was applied.',
					tx_json: { hash: signed.hash, Fee: '12', LastLedgerSequence: 120 },
					validated_ledger_index: 100,
				},
				tx: {
					status: 'success',
					validated: true,
					hash: signed.hash,
					ledger_index: 101,
					meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '1000000' },
				},
			});

			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);

			expect(result).toHaveLength(1);
			expect(result[0].json.status).toBe('success');
			expect(result[0].json.validated).toBe(true);
			expect(result[0].json.deliveredAmountXrp).toBe('1');
			const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
			expect(call.method).toBe('POST');
			expect(call.url).toBe('https://api.example.com');
			expect(call.body.method).toBe('submit');
		});

		it('autofills and signs transaction JSON locally without exposing the seed', async () => {
			const { Wallet } = require('xrpl');
			const wallet = Wallet.generate();
			mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: wallet.seed });
			setParams({
				operation: 'submit',
				submitInputType: 'txJson',
				txJson: JSON.stringify({ TransactionType: 'Payment', Destination: Wallet.generate().classicAddress, Amount: '1000000' }),
				autofill: true,
				waitForValidation: false,
			});
			mockRpc({
				server_info: { status: 'success', info: { validated_ledger: { seq: 100, reserve_inc_xrp: 0.2 } } },
				account_info: { status: 'success', account_data: { Sequence: 5 } },
				fee: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '10', median_fee: '5000', minimum_fee: '10' } },
				submit: (params: any) => ({
					status: 'success',
					engine_result: 'tesSUCCESS',
					tx_json: { ...require('xrpl').decode(params.tx_blob), hash: 'ABC' },
					validated_ledger_index: 100,
				}),
			});

			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);

			expect(result[0].json.status).toBe('submitted');
			expect(result[0].json.transaction.Sequence).toBe(5);
			expect(result[0].json.transaction.Fee).toBe('10');
			expect(result[0].json.transaction.LastLedgerSequence).toBe(120);
			expect(result[0].json.transaction.Account).toBe(wallet.classicAddress);
			expect(JSON.stringify(result)).not.toContain(wallet.seed);
		});

		it('throws on a rejected (tem) engine result', async () => {
			setParams({ operation: 'submit', submitInputType: 'txBlob', txBlob: 'ZZZ', waitForValidation: false });
			await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow();
		});

		it('returns error item when continueOnFail is enabled', async () => {
			mockExecuteFunctions.continueOnFail.mockReturnValue(true);
			mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com' });
			setParams({
				operation: 'submit',
				submitInputType: 'txJson',
				txJson: '{"TransactionType":"AccountSet"}',
				waitForValidation: false,
			});
			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.error).toContain('No wallet seed');
		});
	});

	describe('submitMultisigned', () => {
		const multisignedTx = {
			TransactionType: 'AccountSet',
			Account: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
			Fee: '30',
			Sequence: 2,
			SigningPubKey: '',
			Signers: [{ Signer: { Account: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe', SigningPubKey: '02AB', TxnSignature: '3045' } }],
		};

		it('submits a multisigned transaction', async () => {
			setParams({ operation: 'submitMultisigned', multisignedTxJson: multisignedTx, waitForValidation: false });
			mockRpc({
				submit_multisigned: { status: 'success', engine_result: 'tesSUCCESS', tx_json: { ...multisignedTx, hash: HASH } },
			});
			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.hash).toBe(HASH);
			const body = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body;
			expect(body.method).toBe('submit_multisigned');
			expect(body.params[0].tx_json.Signers).toHaveLength(1);
		});

		it('throws when Signers are missing', async () => {
			setParams({
				operation: 'submitMultisigned',
				multisignedTxJson: { ...multisignedTx, Signers: [] },
				waitForValidation: false,
			});
			await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Signers');
		});
	});

	describe('get', () => {
		it('gets a transaction by hash', async () => {
			setParams({ operation: 'get', lookupBy: 'hash', transactionHash: HASH });
			mockRpc({
				tx: {
					status: 'success',
					validated: true,
					hash: HASH,
					Fee: '12',
					date: 0,
					meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '2500000' },
				},
			});
			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.validated).toBe(true);
			expect(result[0].json.transactionResult).toBe('tesSUCCESS');
			expect(result[0].json.deliveredAmountXrp).toBe('2.5');
			expect(result[0].json.dateIso).toBe('2000-01-01T00:00:00.000Z');
		});

		it('throws on txnNotFound returned with HTTP 200', async () => {
			setParams({ operation: 'get', lookupBy: 'hash', transactionHash: HASH });
			mockRpc({ tx: { status: 'error', error: 'txnNotFound', error_message: 'Transaction not found.' } });
			await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('txnNotFound');
		});
	});

	describe('getInLedger', () => {
		it('gets a transaction in a ledger', async () => {
			setParams({ operation: 'getInLedger', txHash: HASH, ledgerSelector: 'ledgerIndex', ledgerIndex: '56865245' });
			mockRpc({
				transaction_entry: (params: any) => ({
					status: 'success',
					ledger_index: params.ledger_index,
					tx_json: { hash: HASH, Fee: '10' },
					metadata: { TransactionResult: 'tecNO_DST' },
				}),
			});
			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.ledger_index).toBe(56865245);
			expect(result[0].json.successful).toBe(false);
		});

		it('throws on invalid hash', async () => {
			setParams({ operation: 'getInLedger', txHash: 'bad', ledgerSelector: 'ledgerIndex', ledgerIndex: 'validated' });
			await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Invalid transaction hash');
		});
	});

	describe('getAll', () => {
		it('paginates with marker and filters by type', async () => {
			setParams({
				operation: 'getAll',
				account: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
				returnAll: true,
				getAllOptions: { transactionTypeFilter: ['Payment'] },
			});
			mockRpc({
				account_tx: (params: any) =>
					params.marker
						? { status: 'success', transactions: [{ tx: { TransactionType: 'Payment' }, meta: { TransactionResult: 'tesSUCCESS' } }] }
						: {
								status: 'success',
								marker: { ledger: 10, seq: 1 },
								transactions: [
									{ tx: { TransactionType: 'Payment' }, meta: { TransactionResult: 'tesSUCCESS' } },
									{ tx: { TransactionType: 'TrustSet' }, meta: { TransactionResult: 'tesSUCCESS' } },
								],
							},
			});
			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result).toHaveLength(2);
			expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledTimes(2);
			const secondCall = mockExecuteFunctions.helpers.httpRequest.mock.calls[1][0];
			expect(secondCall.body.params[0].marker).toEqual({ ledger: 10, seq: 1 });
		});

		it('throws on actNotFound', async () => {
			setParams({ operation: 'getAll', account: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh', returnAll: false, limit: 5 });
			mockRpc({ account_tx: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } });
			await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
		});
	});

	describe('getFee', () => {
		it('returns fee levels with XRP conversions', async () => {
			setParams({ operation: 'getFee' });
			mockRpc({
				fee: { status: 'success', drops: { base_fee: '10', median_fee: '5000', minimum_fee: '10', open_ledger_fee: '15' } },
			});
			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.recommendedFeeDrops).toBe('15');
			expect(result[0].json.feesXrp.median_fee).toBe('0.005');
		});

		it('throws when the HTTP request fails', async () => {
			setParams({ operation: 'getFee' });
			mockExecuteFunctions.helpers.httpRequest.mockRejectedValue(new Error('ECONNREFUSED'));
			await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('ECONNREFUSED');
		});
	});

	describe('simulate', () => {
		it('simulates an unsigned transaction', async () => {
			setParams({
				operation: 'simulate',
				simulateInputType: 'txJson',
				simulateTxJson: { TransactionType: 'AccountSet', Account: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh' },
			});
			mockRpc({
				simulate: { status: 'success', applied: false, engine_result: 'tesSUCCESS', meta: { TransactionResult: 'tesSUCCESS' } },
			});
			const result = await executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.simulated).toBe(true);
			expect(result[0].json.successful).toBe(true);
		});

		it('throws a helpful error when simulate is unsupported', async () => {
			setParams({
				operation: 'simulate',
				simulateInputType: 'txJson',
				simulateTxJson: { TransactionType: 'AccountSet', Account: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh' },
			});
			mockRpc({ simulate: { status: 'error', error: 'unknownCmd', error_message: 'Unknown method.' } });
			await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('unknownCmd');
		});
	});

	it('throws on unknown operation', async () => {
		setParams({ operation: 'doesNotExist' });
		await expect(executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Unknown operation');
	});
});

describe('Ledger Resource', () => {
  let mockExecuteFunctions: any;

  const setParams = (params: Record<string, any>) => {
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, fallback?: any) => (name in params ? params[name] : fallback),
    );
  };

  const ok = (result: Record<string, any>) => ({ result: { status: 'success', ...result } });
  const rpcError = (code: string, message: string) => ({
    result: { status: 'error', error: code, error_message: message, request: {} },
  });

  beforeEach(() => {
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
  });

  const run = () => executeLedgerOperations.call(mockExecuteFunctions, [{ json: {} }]);

  describe('get', () => {
    it('should get the validated ledger with options', async () => {
      setParams({ operation: 'get', getOptions: { transactions: true, expand: true } });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(
        ok({ ledger_index: 100, ledger: { ledger_hash: 'ABC' }, validated: true }),
      );
      const result = await run();
      const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(call.method).toBe('POST');
      expect(call.url).toBe('https://api.example.com');
      expect(call.body.method).toBe('ledger');
      expect(call.body.params[0]).toEqual({ ledger_index: 'validated', transactions: true, expand: true });
      expect(result).toHaveLength(1);
      expect(result[0].json.ledger_index).toBe(100);
    });

    it('should use a specific ledger index', async () => {
      setParams({ operation: 'get', ledgerSelector: 'index', ledgerIndexNumber: 12345 });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ ledger_index: 12345 }));
      await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0].ledger_index).toBe(12345);
    });

    it('should reject queue option for non-current ledger', async () => {
      setParams({ operation: 'get', getOptions: { queue: true } });
      await expect(run()).rejects.toThrow(/Queue/);
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });

    it('should throw on RPC error returned with HTTP 200', async () => {
      setParams({ operation: 'get' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('lgrNotFound', 'ledgerNotFound'));
      await expect(run()).rejects.toThrow(/lgrNotFound/);
    });
  });

  describe('getClosed', () => {
    it('should get the closed ledger', async () => {
      setParams({ operation: 'getClosed' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ ledger_hash: 'HASH', ledger_index: 50 }));
      const result = await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body).toEqual({
        method: 'ledger_closed',
        params: [{}],
      });
      expect(result[0].json.ledger_index).toBe(50);
    });

    it('should throw on error', async () => {
      setParams({ operation: 'getClosed' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('noClosed', 'Closed ledger is unavailable.'));
      await expect(run()).rejects.toThrow(/noClosed/);
    });
  });

  describe('getCurrent', () => {
    it('should get the current ledger index', async () => {
      setParams({ operation: 'getCurrent' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ ledger_current_index: 51 }));
      const result = await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.method).toBe('ledger_current');
      expect(result[0].json.ledger_current_index).toBe(51);
    });

    it('should throw on error', async () => {
      setParams({ operation: 'getCurrent' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('noCurrent', 'Current ledger is unavailable.'));
      await expect(run()).rejects.toThrow(/noCurrent/);
    });
  });

  describe('getEntry', () => {
    const objectId = '13F1A95D7AAB7108D5CE7EEAF504B2894B8C674E6D68499076441C4837282BF8';

    it('should get an entry by index', async () => {
      setParams({ operation: 'getEntry', lookupBy: 'index', objectIndex: objectId });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ index: objectId, node: { LedgerEntryType: 'AccountRoot' } }));
      const result = await run();
      const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.method).toBe('ledger_entry');
      expect(params).toEqual({ ledger_index: 'validated', index: objectId });
      expect(result[0].json.node.LedgerEntryType).toBe('AccountRoot');
    });

    it('should get an account_root by selector', async () => {
      setParams({
        operation: 'getEntry',
        lookupBy: 'selector',
        entryType: 'account_root',
        entryAccount: 'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn',
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ node: {} }));
      await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0].account_root).toBe(
        'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn',
      );
    });

    it('should convert long currency names to hex for ripple_state', async () => {
      setParams({
        operation: 'getEntry',
        lookupBy: 'selector',
        entryType: 'ripple_state',
        entryAccount: 'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn',
        entryCounterparty: 'rsA2LpzuawewSBQXkiju3YQTMzW13pAAdW',
        entryCurrency: 'SOLO',
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ node: {} }));
      await run();
      const rs = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0].ripple_state;
      expect(rs.accounts).toEqual(['rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn', 'rsA2LpzuawewSBQXkiju3YQTMzW13pAAdW']);
      expect(rs.currency).toBe('534F4C4F00000000000000000000000000000000');
    });

    it('should build an AMM selector with XRP asset', async () => {
      setParams({
        operation: 'getEntry',
        lookupBy: 'selector',
        entryType: 'amm',
        entryAsset1Currency: 'XRP',
        entryAsset2Currency: 'USD',
        entryAsset2Issuer: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq',
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ node: {} }));
      await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0].amm).toEqual({
        asset: { currency: 'XRP' },
        asset2: { currency: 'USD', issuer: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq' },
      });
    });

    it('should reject an invalid address', async () => {
      setParams({ operation: 'getEntry', lookupBy: 'selector', entryType: 'account_root', entryAccount: 'not-an-address' });
      await expect(run()).rejects.toThrow(/valid classic XRPL address/);
    });

    it('should throw on entryNotFound', async () => {
      setParams({ operation: 'getEntry', lookupBy: 'index', objectIndex: objectId });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('entryNotFound', 'Entry not found.'));
      await expect(run()).rejects.toThrow(/entryNotFound/);
    });
  });

  describe('getAll', () => {
    it('should return a single page split into items', async () => {
      setParams({ operation: 'getAll', returnAll: false, limit: 2, dataType: 'offer' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(
        ok({ ledger_index: 100, state: [{ index: 'A' }, { index: 'B' }], marker: 'M1' }),
      );
      const result = await run();
      const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(params).toEqual({ ledger_index: 'validated', type: 'offer', limit: 2 });
      expect(result).toHaveLength(2);
      expect(result[0].json.index).toBe('A');
    });

    it('should return raw page with marker when split disabled', async () => {
      setParams({ operation: 'getAll', returnAll: false, limit: 2, dataOptions: { splitIntoItems: false } });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ ledger_index: 100, state: [{ index: 'A' }], marker: 'M1' }));
      const result = await run();
      expect(result).toHaveLength(1);
      expect(result[0].json.marker).toBe('M1');
    });

    it('should paginate with marker and pin ledger index when returnAll', async () => {
      setParams({ operation: 'getAll', returnAll: true });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(ok({ ledger_index: 100, ledger_hash: 'H', state: [{ index: '1' }], marker: 'M1' }))
        .mockResolvedValueOnce(ok({ ledger_index: 100, ledger_hash: 'H', state: [{ index: '2' }] }));
      const result = await run();
      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledTimes(2);
      const second = mockExecuteFunctions.helpers.httpRequest.mock.calls[1][0].body.params[0];
      expect(second.marker).toBe('M1');
      expect(second.ledger_index).toBe(100);
      expect(result.map((r: any) => r.json.index)).toEqual(['1', '2']);
    });

    it('should respect maxPages', async () => {
      setParams({ operation: 'getAll', returnAll: true, dataOptions: { maxPages: 1 } });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ ledger_index: 100, state: [{ index: '1' }], marker: 'M1' }));
      const result = await run();
      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(1);
    });

    it('should throw on invalid marker', async () => {
      setParams({ operation: 'getAll', returnAll: false, limit: 5, marker: 'bad' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('invalidParams', 'Invalid field \'marker\'.'));
      await expect(run()).rejects.toThrow(/invalidParams/);
    });
  });

  describe('getServerInfo', () => {
    it('should return simplified server info with drops conversion', async () => {
      setParams({ operation: 'getServerInfo', simplify: true });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(
        ok({
          info: {
            build_version: '2.4.0',
            server_state: 'full',
            network_id: 0,
            load_factor: 1,
            validated_ledger: { seq: 900, hash: 'H', age: 2, reserve_base_xrp: 1, reserve_inc_xrp: 0.2, base_fee_xrp: 0.00001 },
          },
        }),
      );
      const result = await run();
      expect(result[0].json.reserve_base_drops).toBe('1000000');
      expect(result[0].json.reserve_inc_drops).toBe('200000');
      expect(result[0].json.base_fee_drops).toBe('10');
      expect(result[0].json.validated_ledger_index).toBe(900);
    });

    it('should pass counters param', async () => {
      setParams({ operation: 'getServerInfo', counters: true });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ info: {} }));
      await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body).toEqual({
        method: 'server_info',
        params: [{ counters: true }],
      });
    });

    it('should throw on HTTP failure', async () => {
      setParams({ operation: 'getServerInfo' });
      const err: any = new Error('Service Unavailable');
      err.response = { status: 503, data: { result: { error: 'slowDown', status: 'error' } } };
      mockExecuteFunctions.helpers.httpRequest.mockRejectedValue(err);
      await expect(run()).rejects.toThrow(/slowDown/);
    });
  });

  describe('getServerState', () => {
    it('should get server state', async () => {
      setParams({ operation: 'getServerState' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(
        ok({ state: { validated_ledger: { reserve_base: 1000000, reserve_inc: 200000 } } }),
      );
      const result = await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.method).toBe('server_state');
      expect(result[0].json.state.validated_ledger.reserve_base).toBe(1000000);
    });

    it('should throw on error', async () => {
      setParams({ operation: 'getServerState' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('tooBusy', 'The server is too busy'));
      await expect(run()).rejects.toThrow(/tooBusy/);
    });
  });

  describe('getAmendments', () => {
    it('should list amendments split into items', async () => {
      setParams({ operation: 'getAmendments', splitIntoItems: true });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(
        ok({
          features: {
            AAA: { name: 'AMM', enabled: true, supported: true },
            BBB: { name: 'DID', enabled: false, supported: true },
          },
        }),
      );
      const result = await run();
      expect(result).toHaveLength(2);
      expect(result[0].json).toEqual({ id: 'AAA', name: 'AMM', enabled: true, supported: true });
    });

    it('should query a single amendment', async () => {
      setParams({ operation: 'getAmendments', feature: 'AMM' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(ok({ AAA: { name: 'AMM', enabled: true } }));
      const result = await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0]).toEqual({ feature: 'AMM' });
      expect(result[0].json.AAA.enabled).toBe(true);
    });

    it('should throw on error', async () => {
      setParams({ operation: 'getAmendments', feature: 'Nope' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('badFeature', 'Feature unknown or invalid.'));
      await expect(run()).rejects.toThrow(/badFeature/);
    });
  });

  describe('error handling', () => {
    it('should return error item when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'getClosed' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('noNetwork', 'Not synced to the network.'));
      const result = await run();
      expect(result).toHaveLength(1);
      expect(result[0].json.error).toMatch(/noNetwork/);
      expect(result[0].pairedItem).toEqual({ item: 0 });
    });

    it('should throw on unknown operation', async () => {
      setParams({ operation: 'doesNotExist' });
      await expect(run()).rejects.toThrow(/Unknown operation/);
    });
  });
});
});
