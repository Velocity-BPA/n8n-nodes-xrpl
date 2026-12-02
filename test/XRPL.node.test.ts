/**
 * Copyright (c) 2026 Velocity BPA
 * Licensed under the Business Source License 1.1
 */

import { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { XRPL, executeAccountOperations } from '../nodes/XRPL/XRPL.node';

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

jest.mock('xrpl', () => ({
  Wallet: {
    fromSeed: jest.fn(),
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

    it('should define 1 resources', () => {
      const resourceProp = node.description.properties.find(
        (p: any) => p.name === 'resource'
      );
      expect(resourceProp).toBeDefined();
      expect(resourceProp!.type).toBe('options');
      expect(resourceProp!.options).toHaveLength(1);
    });

    it('should have operation dropdowns for each resource', () => {
      const operations = node.description.properties.filter(
        (p: any) => p.name === 'operation'
      );
      expect(operations.length).toBe(1);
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

describe('Account Resource', () => {
  let mockExecuteFunctions: any;
  let mockWallet: any;

  const ACCOUNT = 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH';
  const WALLET_ADDRESS = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';

  const setParams = (params: Record<string, any>) => {
    mockExecuteFunctions.getNodeParameter.mockImplementation((name: string, _i: number, fallback?: any) =>
      Object.prototype.hasOwnProperty.call(params, name) ? params[name] : fallback,
    );
  };

  const rpc = (result: any) => ({ result: { status: 'success', ...result } });
  const rpcError = (error: string, message: string) => ({ result: { status: 'error', error, error_message: message } });

  beforeEach(() => {
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
    mockWallet = {
      classicAddress: WALLET_ADDRESS,
      sign: jest.fn().mockReturnValue({ tx_blob: '120003DEADBEEF', hash: 'A1B2C3D4E5F6' }),
    };
    const xrplMock = jest.requireMock('xrpl') as any;
    xrplMock.Wallet.fromSeed.mockReset();
    xrplMock.Wallet.fromSeed.mockReturnValue(mockWallet);
  });

  describe('getInfo', () => {
    it('returns account info with decoded flags and XRP balance', async () => {
      setParams({ operation: 'getInfo', account: ACCOUNT, ledgerIndex: 'validated', infoOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(
        rpc({ account_data: { Account: ACCOUNT, Balance: '25000000', Flags: 8519680, Sequence: 7 }, validated: true, ledger_index: 100 }),
      );

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result).toHaveLength(1);
      expect(result[0].json.balance_xrp).toBe('25');
      expect(result[0].json.flags_decoded.requireDestinationTag).toBe(true);
      expect(result[0].json.flags_decoded.defaultRipple).toBe(true);
      expect(result[0].json.flags_decoded.depositAuth).toBe(false);
      const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(call.method).toBe('POST');
      expect(call.url).toBe('https://api.example.com');
      expect(call.body).toEqual({ method: 'account_info', params: [{ account: ACCOUNT, ledger_index: 'validated' }] });
      expect(call.headers.Authorization).toBe('Bearer test-key');
    });

    it('throws when the server returns an error', async () => {
      setParams({ operation: 'getInfo', account: ACCOUNT, ledgerIndex: 'validated', infoOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcError('actNotFound', 'Account not found.'));

      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
    });

    it('returns the error as output when continueOnFail is on', async () => {
      setParams({ operation: 'getInfo', account: ACCOUNT, ledgerIndex: 'validated', infoOptions: {} });
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcError('actNotFound', 'Account not found.'));

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result[0].json.error).toContain('actNotFound');
    });

    it('rejects an invalid address without calling the API', async () => {
      setParams({ operation: 'getInfo', account: 'not-an-address', ledgerIndex: 'validated', infoOptions: {} });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('not a valid XRPL classic address');
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });

  describe('getBalances', () => {
    it('returns XRP balance, reserve, available balance, and tokens', async () => {
      setParams({ operation: 'getBalances', account: ACCOUNT, ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpc({ account_data: { Balance: '50000000', OwnerCount: 2, Flags: 0 }, ledger_index: 100, validated: true }))
        .mockResolvedValueOnce(rpc({ state: { validated_ledger: { reserve_base: 1000000, reserve_inc: 200000 } } }))
        .mockResolvedValueOnce(rpc({ lines: [{ account: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B', balance: '10', currency: 'USD', limit: '100' }] }));

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result[0].json.xrp.balance).toBe('50');
      expect(result[0].json.xrp.reserve).toBe('1.4');
      expect(result[0].json.xrp.available).toBe('48.6');
      expect(result[0].json.tokens).toHaveLength(1);
      expect(result[0].json.tokens[0].currency_readable).toBe('USD');
    });

    it('throws when the HTTP request fails', async () => {
      setParams({ operation: 'getBalances', account: ACCOUNT, ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockRejectedValueOnce(new Error('Network error'));
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Network error');
    });
  });

  describe('getTrustLines', () => {
    it('pages through results with the marker and returns one item per line', async () => {
      setParams({ operation: 'getTrustLines', account: ACCOUNT, ledgerIndex: 'validated', returnAll: true, trustLineFilters: {} });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpc({ lines: [{ currency: 'USD' }, { currency: 'EUR' }], marker: 'm1', ledger_index: 50 }))
        .mockResolvedValueOnce(rpc({ lines: [{ currency: '534F4C4F00000000000000000000000000000000' }], ledger_index: 50 }));

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result).toHaveLength(3);
      expect(result[2].json.currency_readable).toBe('SOLO');
      const secondBody = mockExecuteFunctions.helpers.httpRequest.mock.calls[1][0].body.params[0];
      expect(secondBody.marker).toBe('m1');
      expect(secondBody.ledger_index).toBe(50);
    });

    it('throws on an RPC error', async () => {
      setParams({ operation: 'getTrustLines', account: ACCOUNT, ledgerIndex: 'validated', returnAll: true, trustLineFilters: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcError('actMalformed', 'Account malformed.'));
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actMalformed');
    });
  });

  describe('getObjects', () => {
    it('applies the type filter and the limit', async () => {
      setParams({ operation: 'getObjects', account: ACCOUNT, ledgerIndex: 'validated', returnAll: false, limit: 2, objectType: 'offer', objectOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(
        rpc({ account_objects: [{ LedgerEntryType: 'Offer' }, { LedgerEntryType: 'Offer' }, { LedgerEntryType: 'Offer' }], marker: 'next' }),
      );

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result).toHaveLength(2);
      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledTimes(1);
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0].type).toBe('offer');
    });

    it('throws on an RPC error', async () => {
      setParams({ operation: 'getObjects', account: ACCOUNT, ledgerIndex: 'validated', returnAll: true, objectType: '', objectOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcError('lgrNotFound', 'ledgerNotFound'));
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('lgrNotFound');
    });
  });

  describe('getCurrencies', () => {
    it('returns currencies with hex codes decoded', async () => {
      setParams({ operation: 'getCurrencies', account: ACCOUNT, ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(
        rpc({ receive_currencies: ['USD', '534F4C4F00000000000000000000000000000000'], send_currencies: ['EUR'], validated: true }),
      );

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result[0].json.receive_currencies_readable).toEqual(['USD', 'SOLO']);
      expect(result[0].json.send_currencies).toEqual(['EUR']);
    });

    it('throws on an RPC error', async () => {
      setParams({ operation: 'getCurrencies', account: ACCOUNT, ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcError('actNotFound', 'Account not found.'));
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
    });
  });

  describe('getFlags', () => {
    it('decodes the account flags', async () => {
      setParams({ operation: 'getFlags', account: ACCOUNT, ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpc({ account_data: { Flags: 16777216 }, validated: true }));

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result[0].json.flags_hex).toBe('0x01000000');
      expect(result[0].json.decoded.depositAuth).toBe(true);
      expect(result[0].json.decoded.requireDestinationTag).toBe(false);
    });

    it('throws on an RPC error', async () => {
      setParams({ operation: 'getFlags', account: ACCOUNT, ledgerIndex: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcError('actMalformed', 'Account malformed.'));
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actMalformed');
    });
  });

  describe('updateSettings', () => {
    beforeEach(() => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sEdTestSeedValue' });
    });

    it('autofills, signs, submits, and waits for validation', async () => {
      setParams({ operation: 'updateSettings', settings: { domain: 'example.com', setFlag: 8 }, transactionOptions: {} });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpc({ account_data: { Sequence: 5 }, ledger_current_index: 1000 }))
        .mockResolvedValueOnce(rpc({ drops: { base_fee: '10', minimum_fee: '10', open_ledger_fee: '12' } }))
        .mockResolvedValueOnce(rpc({ ledger_index: 990, validated: true }))
        .mockResolvedValueOnce(rpc({ engine_result: 'tesSUCCESS', engine_result_message: 'The transaction was applied.', accepted: true }))
        .mockResolvedValueOnce(rpc({ validated: true, meta: { TransactionResult: 'tesSUCCESS' }, ledger_index: 992, Fee: '12' }));

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockWallet.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          TransactionType: 'AccountSet',
          Account: WALLET_ADDRESS,
          Domain: '6578616D706C652E636F6D',
          SetFlag: 8,
          Sequence: 5,
          Fee: '12',
          LastLedgerSequence: 1010,
        }),
      );
      const submitBody = mockExecuteFunctions.helpers.httpRequest.mock.calls[3][0].body;
      expect(submitBody).toEqual({ method: 'submit', params: [{ tx_blob: '120003DEADBEEF' }] });
      expect(result[0].json.validated).toBe(true);
      expect(result[0].json.result).toBe('tesSUCCESS');
      expect(result[0].json.hash).toBe('A1B2C3D4E5F6');
    });

    it('throws when the submission is rejected', async () => {
      setParams({ operation: 'updateSettings', settings: { setFlag: 1 }, transactionOptions: {} });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpc({ account_data: { Sequence: 5 }, ledger_current_index: 1000 }))
        .mockResolvedValueOnce(rpc({ drops: { base_fee: '10', minimum_fee: '10', open_ledger_fee: '10' } }))
        .mockResolvedValueOnce(rpc({ ledger_index: 990, validated: true }))
        .mockResolvedValueOnce(rpc({ engine_result: 'temMALFORMED', engine_result_message: 'Malformed transaction.' }));

      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('temMALFORMED');
    });

    it('throws when no settings are provided', async () => {
      setParams({ operation: 'updateSettings', settings: {}, transactionOptions: {} });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('No settings provided');
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });

  describe('deleteAccount', () => {
    beforeEach(() => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sEdTestSeedValue' });
    });

    it('deletes the account and uses the owner reserve as the fee', async () => {
      setParams({
        operation: 'deleteAccount',
        confirmDeletion: true,
        destinationAccount: ACCOUNT,
        deleteOptions: { destinationTag: 12345 },
        transactionOptions: {},
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpc({ account_data: { Sequence: 10 }, ledger_current_index: 1000 }))
        .mockResolvedValueOnce(rpc({ state: { validated_ledger: { reserve_base: 1000000, reserve_inc: 200000 } } }))
        .mockResolvedValueOnce(rpc({ account_data: { Sequence: 10 }, ledger_current_index: 1000 }))
        .mockResolvedValueOnce(rpc({ ledger_index: 999, validated: true }))
        .mockResolvedValueOnce(rpc({ engine_result: 'tesSUCCESS', engine_result_message: 'The transaction was applied.' }))
        .mockResolvedValueOnce(rpc({ validated: true, meta: { TransactionResult: 'tesSUCCESS' }, ledger_index: 1001 }));

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockWallet.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          TransactionType: 'AccountDelete',
          Destination: ACCOUNT,
          DestinationTag: 12345,
          Fee: '200000',
          LastLedgerSequence: 1019,
        }),
      );
      expect(result[0].json.validated).toBe(true);
      expect(result[0].json.deleted_account).toBe(WALLET_ADDRESS);
    });

    it('throws when the account Sequence is too recent', async () => {
      setParams({ operation: 'deleteAccount', confirmDeletion: true, destinationAccount: ACCOUNT, deleteOptions: {}, transactionOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpc({ account_data: { Sequence: 900 }, ledger_current_index: 1000 }));
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('cannot be deleted yet');
    });

    it('throws when deletion is not confirmed', async () => {
      setParams({ operation: 'deleteAccount', confirmDeletion: false, destinationAccount: ACCOUNT, deleteOptions: {}, transactionOptions: {} });
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Confirm Deletion');
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });

  describe('fundTestnet', () => {
    it('funds an address with the testnet faucet', async () => {
      setParams({ operation: 'fundTestnet', faucetNetwork: 'testnet', destination: ACCOUNT });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        account: { classicAddress: ACCOUNT, address: ACCOUNT },
        amount: 100,
        balance: 100,
      });

      const result = await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          url: 'https://faucet.altnet.rippletest.net/accounts',
          body: { destination: ACCOUNT },
        }),
      );
      expect(result[0].json.account.classicAddress).toBe(ACCOUNT);
      expect(result[0].json.network).toBe('testnet');
    });

    it('sends an empty body to create a new account when no destination is given', async () => {
      setParams({ operation: 'fundTestnet', faucetNetwork: 'devnet', destination: '' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({ account: { classicAddress: ACCOUNT }, seed: 'sEdXXXX', amount: 100 });

      await executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith(
        expect.objectContaining({ url: 'https://faucet.devnet.rippletest.net/accounts', body: {} }),
      );
    });

    it('throws when the faucet request fails', async () => {
      setParams({ operation: 'fundTestnet', faucetNetwork: 'testnet', destination: '' });
      mockExecuteFunctions.helpers.httpRequest.mockRejectedValueOnce(new Error('Faucet unavailable'));
      await expect(executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Faucet unavailable');
    });
  });
});
});
