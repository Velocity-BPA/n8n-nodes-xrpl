/**
 * Copyright (c) 2026 Velocity BPA
 *
 * Licensed under the Business Source License 1.1 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://github.com/Velocity-BPA/n8n-nodes-xrpl/blob/main/LICENSE.md
 *
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { Wallet } from 'xrpl';
import { XRPL, executeAccountOperations, executeEscrowOperations, executeLedgerOperations, executeNFTokenOperations, executeOfferOperations, executePaymentOperations, executeTransactionOperations, executeTrustLineOperations } from '../nodes/XRPL/XRPL.node';

jest.mock('xrpl', () => ({
  Wallet: { fromSeed: jest.fn() },
}));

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

    it('should ask for a credential type that the package provides', () => {
      const provided = Object.values(jest.requireActual('../credentials/XRPLApi.credentials') as Record<string, any>)
        .filter((v) => typeof v === 'function')
        .map((C: any) => new C().name);
      expect(provided).toContain(node.description.credentials![0].name);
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
jest.mock('xrpl');
// Adjust this path to the node source file that exports executeAccountOperations.

describe('Account Resource', () => {
	const OWNER = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
	const DEST = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';
	let mockExecuteFunctions: any;

	const setParams = (params: Record<string, any>) => {
		mockExecuteFunctions.getNodeParameter.mockImplementation((name: string, _i: number, fallback?: any) =>
			name in params ? params[name] : fallback,
		);
	};

	const rpcRouter = (handlers: Record<string, (params: any) => any>) => async (options: any) => {
		const method = options.body.method;
		const params = options.body.params[0];
		const handler = handlers[method];
		if (!handler) throw new Error(`Unexpected RPC method ${method}`);
		return { result: handler(params) };
	};

	const rpcError = (code: string, message: string) => ({
		result: { status: 'error', error: code, error_message: message },
	});

	const run = async () => executeAccountOperations.call(mockExecuteFunctions, [{ json: {} }]);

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

	describe('get', () => {
		it('returns account_info with XRP balance conversion', async () => {
			setParams({ operation: 'get', account: OWNER, ledgerIndex: 'validated', convertDropsToXrp: true, getOptions: {} });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
				result: {
					account_data: { Account: OWNER, Balance: '25000000', Sequence: 5, OwnerCount: 2, Flags: 0 },
					ledger_index: 100,
					validated: true,
					status: 'success',
				},
			});
			const result = await run();
			expect(result).toHaveLength(1);
			expect(result[0].json.balanceXrp).toBe('25');
			expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith(
				expect.objectContaining({
					method: 'POST',
					url: 'https://api.example.com/',
					body: {
						method: 'account_info',
						params: [expect.objectContaining({ account: OWNER, ledger_index: 'validated', api_version: 2 })],
					},
				}),
			);
		});

		it('throws on result.status = error even with HTTP 200', async () => {
			setParams({ operation: 'get', account: OWNER, getOptions: {} });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('actNotFound', 'Account not found.'));
			await expect(run()).rejects.toThrow('actNotFound');
		});

		it('returns error json when continueOnFail is enabled', async () => {
			setParams({ operation: 'get', account: OWNER, getOptions: {} });
			mockExecuteFunctions.continueOnFail.mockReturnValue(true);
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('actNotFound', 'Account not found.'));
			const result = await run();
			expect(result[0].json.error).toContain('actNotFound');
		});

		it('rejects an invalid address', async () => {
			setParams({ operation: 'get', account: 'not-an-address', getOptions: {} });
			await expect(run()).rejects.toThrow('Invalid XRPL classic address');
		});
	});

	describe('getObjects', () => {
		it('paginates with marker when returnAll is true', async () => {
			setParams({ operation: 'getObjects', account: OWNER, objectType: 'offer', returnAll: true, objectsOptions: {} });
			mockExecuteFunctions.helpers.httpRequest
				.mockResolvedValueOnce({
					result: { account: OWNER, account_objects: [{ index: '1' }, { index: '2' }], marker: 'M1', ledger_index: 50 },
				})
				.mockResolvedValueOnce({ result: { account: OWNER, account_objects: [{ index: '3' }], ledger_index: 50 } });
			const result = await run();
			expect(result[0].json.account_objects).toHaveLength(3);
			const secondCall = mockExecuteFunctions.helpers.httpRequest.mock.calls[1][0];
			expect(secondCall.body.params[0]).toEqual(
				expect.objectContaining({ marker: 'M1', type: 'offer', ledger_index: 50 }),
			);
		});

		it('throws on RPC error', async () => {
			setParams({ operation: 'getObjects', account: OWNER, objectType: 'all', returnAll: false, limit: 50, objectsOptions: {} });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('invalidParams', 'Invalid field type.'));
			await expect(run()).rejects.toThrow('invalidParams');
		});
	});

	describe('getCurrencies', () => {
		it('returns currencies', async () => {
			setParams({ operation: 'getCurrencies', account: OWNER, ledgerIndex: '12345' });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
				result: { receive_currencies: ['USD'], send_currencies: ['EUR'], status: 'success' },
			});
			const result = await run();
			expect(result[0].json.receive_currencies).toEqual(['USD']);
			const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
			expect(call.body.method).toBe('account_currencies');
			expect(call.body.params[0].ledger_index).toBe(12345);
		});

		it('throws on RPC error', async () => {
			setParams({ operation: 'getCurrencies', account: OWNER });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('lgrNotFound', 'ledgerNotFound'));
			await expect(run()).rejects.toThrow('lgrNotFound');
		});
	});

	describe('getIssuerBalances', () => {
		it('sends hot wallets as an array', async () => {
			setParams({ operation: 'getIssuerBalances', account: OWNER, hotWallets: DEST, issuerBalancesOptions: { strict: true } });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
				result: { account: OWNER, obligations: { USD: '100' }, status: 'success' },
			});
			const result = await run();
			expect(result[0].json.obligations).toEqual({ USD: '100' });
			const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
			expect(call.body.method).toBe('gateway_balances');
			expect(call.body.params[0].hotwallet).toEqual([DEST]);
		});

		it('throws on RPC error', async () => {
			setParams({ operation: 'getIssuerBalances', account: OWNER, hotWallets: '', issuerBalancesOptions: {} });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('actNotFound', 'Account not found.'));
			await expect(run()).rejects.toThrow('actNotFound');
		});
	});

	describe('checkRippling', () => {
		it('calls noripple_check with role and transactions', async () => {
			setParams({ operation: 'checkRippling', account: OWNER, role: 'gateway', includeTransactions: true, problemLimit: 10 });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
				result: { problems: ['You should immediately set your default ripple flag'], transactions: [{}], status: 'success' },
			});
			const result = await run();
			expect(result[0].json.problems).toHaveLength(1);
			const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
			expect(call.body.method).toBe('noripple_check');
			expect(call.body.params[0]).toEqual(expect.objectContaining({ role: 'gateway', transactions: true, limit: 10 }));
		});

		it('throws on RPC error', async () => {
			setParams({ operation: 'checkRippling', account: OWNER, role: 'user' });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('invalidParams', 'Missing field role.'));
			await expect(run()).rejects.toThrow('invalidParams');
		});
	});

	describe('checkDepositAuthorized', () => {
		it('calls deposit_authorized with credentials', async () => {
			const credId = 'A'.repeat(64);
			setParams({ operation: 'checkDepositAuthorized', sourceAccount: OWNER, destinationAccount: DEST, depositCredentials: credId });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
				result: { deposit_authorized: true, source_account: OWNER, destination_account: DEST, status: 'success' },
			});
			const result = await run();
			expect(result[0].json.deposit_authorized).toBe(true);
			const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
			expect(call.body.method).toBe('deposit_authorized');
			expect(call.body.params[0].credentials).toEqual([credId]);
		});

		it('throws on RPC error', async () => {
			setParams({ operation: 'checkDepositAuthorized', sourceAccount: OWNER, destinationAccount: DEST, depositCredentials: '' });
			mockExecuteFunctions.helpers.httpRequest.mockResolvedValue(rpcError('dstActMalformed', 'Destination account malformed.'));
			await expect(run()).rejects.toThrow('dstActMalformed');
		});
	});

	describe('update', () => {
		let signMock: jest.Mock;
		const hash = 'A'.repeat(64);

		beforeEach(() => {
			mockExecuteFunctions.getCredentials.mockResolvedValue({
				apiKey: 'test-key',
				baseUrl: 'https://api.example.com',
				seed: 'sEdTestSeedValue',
			});
			signMock = jest.fn().mockReturnValue({ tx_blob: 'DEADBEEF', hash });
			(Wallet.fromSeed as unknown as jest.Mock).mockReturnValue({ classicAddress: OWNER, address: OWNER, sign: signMock });
		});

		const baseHandlers = (submitResult: string, finalResult: string) => ({
			account_info: () => ({ account_data: { Sequence: 5 }, ledger_current_index: 1000 }),
			fee: () => ({ drops: { base_fee: '10', open_ledger_fee: '10' }, ledger_current_index: 1000 }),
			server_info: () => ({ info: { validated_ledger: { reserve_base_xrp: 1, reserve_inc_xrp: 0.2 } } }),
			submit: () => ({ engine_result: submitResult, engine_result_message: 'msg', tx_json: {} }),
			tx: () => ({ validated: true, ledger_index: 1002, meta: { TransactionResult: finalResult }, tx_json: {}, hash }),
			ledger: () => ({ ledger_index: 1001 }),
		});

		it('autofills, signs locally, submits and waits for validation', async () => {
			setParams({
				operation: 'update',
				setFlag: 8,
				clearFlag: 0,
				updateFields: { domain: 'example.com' },
				waitForValidation: true,
				transactionOptions: {},
			});
			mockExecuteFunctions.helpers.httpRequest.mockImplementation(rpcRouter(baseHandlers('tesSUCCESS', 'tesSUCCESS')));
			const result = await run();
			expect(result[0].json.transactionResult).toBe('tesSUCCESS');
			expect(result[0].json.validated).toBe(true);
			const signedTx = signMock.mock.calls[0][0];
			expect(signedTx).toEqual(
				expect.objectContaining({
					TransactionType: 'AccountSet',
					Account: OWNER,
					SetFlag: 8,
					Domain: '6578616D706C652E636F6D',
					Sequence: 5,
					Fee: '10',
					LastLedgerSequence: 1020,
				}),
			);
		});

		it('throws when submit returns a tem result', async () => {
			setParams({ operation: 'update', setFlag: 1, clearFlag: 0, updateFields: {}, waitForValidation: true, transactionOptions: {} });
			mockExecuteFunctions.helpers.httpRequest.mockImplementation(rpcRouter(baseHandlers('temMALFORMED', 'tesSUCCESS')));
			await expect(run()).rejects.toThrow('temMALFORMED');
		});

		it('throws on a final tec failure', async () => {
			setParams({ operation: 'update', setFlag: 1, clearFlag: 0, updateFields: {}, waitForValidation: true, transactionOptions: {} });
			mockExecuteFunctions.helpers.httpRequest.mockImplementation(rpcRouter(baseHandlers('tesSUCCESS', 'tecNO_PERMISSION')));
			await expect(run()).rejects.toThrow('tecNO_PERMISSION');
		});

		it('rejects when no settings are specified', async () => {
			setParams({ operation: 'update', setFlag: 0, clearFlag: 0, updateFields: {} });
			await expect(run()).rejects.toThrow('No account settings specified');
		});
	});

	describe('delete', () => {
		let signMock: jest.Mock;
		const hash = 'B'.repeat(64);

		beforeEach(() => {
			mockExecuteFunctions.getCredentials.mockResolvedValue({
				apiKey: 'test-key',
				baseUrl: 'https://api.example.com',
				seed: 'sEdTestSeedValue',
			});
			signMock = jest.fn().mockReturnValue({ tx_blob: 'CAFEBABE', hash });
			(Wallet.fromSeed as unknown as jest.Mock).mockReturnValue({ classicAddress: OWNER, address: OWNER, sign: signMock });
		});

		const handlers = (ownerSequence: number) => ({
			account_info: (p: any) =>
				p.account === OWNER
					? { account_data: { Sequence: ownerSequence }, ledger_current_index: 1000 }
					: { account_data: { Account: DEST, Flags: 0 }, account_flags: { requireDestinationTag: false } },
			account_objects: () => ({ account_objects: [] }),
			fee: () => ({ drops: { base_fee: '10', open_ledger_fee: '10' }, ledger_current_index: 1000 }),
			server_info: () => ({ info: { validated_ledger: { reserve_base_xrp: 1, reserve_inc_xrp: 0.2 } } }),
			submit: () => ({ engine_result: 'tesSUCCESS', engine_result_message: 'ok', tx_json: {} }),
			tx: () => ({ validated: true, ledger_index: 1002, meta: { TransactionResult: 'tesSUCCESS' }, tx_json: {}, hash }),
			ledger: () => ({ ledger_index: 1001 }),
		});

		it('submits AccountDelete with owner-reserve fee', async () => {
			setParams({
				operation: 'delete',
				destination: DEST,
				deleteOptions: { destinationTag: 12345 },
				waitForValidation: true,
				transactionOptions: {},
			});
			mockExecuteFunctions.helpers.httpRequest.mockImplementation(rpcRouter(handlers(100)));
			const result = await run();
			expect(result[0].json.transactionResult).toBe('tesSUCCESS');
			const signedTx = signMock.mock.calls[0][0];
			expect(signedTx).toEqual(
				expect.objectContaining({
					TransactionType: 'AccountDelete',
					Destination: DEST,
					DestinationTag: 12345,
					Fee: '200000',
				}),
			);
		});

		it('throws when the account is too new to delete', async () => {
			setParams({ operation: 'delete', destination: DEST, deleteOptions: {}, waitForValidation: true, transactionOptions: {} });
			mockExecuteFunctions.helpers.httpRequest.mockImplementation(rpcRouter(handlers(900)));
			await expect(run()).rejects.toThrow('Cannot delete account yet');
			expect(signMock).not.toHaveBeenCalled();
		});
	});
});

jest.mock('xrpl');

// executePaymentOperations is provided by the merged node module import in the test file header.

describe('Payment Resource', () => {
  let mockExecuteFunctions: any;
  let mockSign: jest.Mock;

  const CHECK_ID = 'A'.repeat(64);

  const setParams = (params: Record<string, any>) => {
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, fallback?: any) => (params[name] !== undefined ? params[name] : fallback),
    );
  };

  const autofillResponses = () => {
    mockExecuteFunctions.helpers.httpRequest
      .mockResolvedValueOnce({ result: { status: 'success', account_data: { Sequence: 5 } } })
      .mockResolvedValueOnce({ result: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '12', minimum_fee: '10' } } })
      .mockResolvedValueOnce({ result: { status: 'success', ledger_current_index: 100 } });
  };

  beforeEach(() => {
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({
        apiKey: 'test-key',
        baseUrl: 'https://api.example.com',
        seed: 'sEdTestSeedValue',
      }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
    mockSign = jest.fn().mockReturnValue({ tx_blob: 'DEADBEEF', hash: 'HASH123' });
    (Wallet.fromSeed as unknown as jest.Mock).mockReturnValue({
      classicAddress: 'rSenderAddressXXXXXXXXXXXXXXXXXX',
      address: 'rSenderAddressXXXXXXXXXXXXXXXXXX',
      sign: mockSign,
    });
  });

  describe('create', () => {
    it('should autofill, sign, submit an XRP payment and wait for validation', async () => {
      setParams({
        operation: 'create',
        destination: 'rDestinationXXXXXXXXXXXXXXXXXXXX',
        amountType: 'xrp',
        xrpUnit: 'xrp',
        amount: '1.5',
        checkDestinationTag: false,
        waitForValidation: true,
        additionalFields: { destinationTag: 42, flags: [] },
      });
      autofillResponses();
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({ result: { status: 'success', engine_result: 'tesSUCCESS', engine_result_message: 'ok', accepted: true } })
        .mockResolvedValueOnce({
          result: {
            status: 'success',
            validated: true,
            ledger_index: 101,
            meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '1500000' },
            tx_json: { TransactionType: 'Payment', DeliverMax: '1500000', Fee: '12' },
          },
        });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockSign).toHaveBeenCalledWith(
        expect.objectContaining({
          TransactionType: 'Payment',
          Amount: '1500000',
          DestinationTag: 42,
          Sequence: 5,
          Fee: '12',
          LastLedgerSequence: 120,
          Account: 'rSenderAddressXXXXXXXXXXXXXXXXXX',
        }),
      );
      const submitCall = mockExecuteFunctions.helpers.httpRequest.mock.calls[3][0];
      expect(submitCall.url).toBe('https://api.example.com/');
      expect(submitCall.body.method).toBe('submit');
      expect(submitCall.body.params[0].tx_blob).toBe('DEADBEEF');
      expect(result).toHaveLength(1);
      expect(result[0].json.TransactionResult).toBe('tesSUCCESS');
      expect(result[0].json.delivered_amount_xrp).toBe('1.5');
      expect(result[0].json.hash).toBe('HASH123');
    });

    it('should fail when the destination requires a destination tag', async () => {
      setParams({
        operation: 'create',
        destination: 'rExchangeXXXXXXXXXXXXXXXXXXXXXXX',
        amountType: 'xrp',
        xrpUnit: 'drops',
        amount: '1000',
        checkDestinationTag: true,
        waitForValidation: false,
        additionalFields: {},
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'success', account_flags: { requireDestinationTag: true }, account_data: { Flags: 131072 } },
      });

      await expect(executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/destination tag/);
      expect(mockSign).not.toHaveBeenCalled();
    });

    it('should throw when submit returns a tem result', async () => {
      setParams({
        operation: 'create',
        destination: 'rDestinationXXXXXXXXXXXXXXXXXXXX',
        amountType: 'issued',
        amount: '10',
        currency: 'USD',
        issuer: 'rIssuerXXXXXXXXXXXXXXXXXXXXXXXXX',
        checkDestinationTag: false,
        waitForValidation: false,
      });
      autofillResponses();
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'success', engine_result: 'temBAD_AMOUNT', engine_result_message: 'Malformed amount' },
      });

      await expect(executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/temBAD_AMOUNT/);
    });
  });

  describe('get', () => {
    it('should get a payment by hash and expose delivered_amount', async () => {
      setParams({ operation: 'get', transactionHash: 'ABC123', getOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: {
          status: 'success',
          hash: 'ABC123',
          validated: true,
          meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '2500000' },
          tx_json: { TransactionType: 'Payment', DeliverMax: '2500000' },
        },
      });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(call.method).toBe('POST');
      expect(call.body.method).toBe('tx');
      expect(call.body.params[0]).toEqual(expect.objectContaining({ transaction: 'ABC123', binary: false, api_version: 2 }));
      expect(result[0].json.delivered_amount).toBe('2500000');
      expect(result[0].json.delivered_amount_xrp).toBe('2.5');
      expect(result[0].json.TransactionResult).toBe('tesSUCCESS');
    });

    it('should throw on an RPC error returned with HTTP 200', async () => {
      setParams({ operation: 'get', transactionHash: 'MISSING', getOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'txnNotFound', error_message: 'Transaction not found.' },
      });

      await expect(executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/Transaction not found/);
    });
  });

  describe('getAll', () => {
    it('should list only Payment transactions for the account', async () => {
      setParams({ operation: 'getAll', account: 'rAccountXXXXXXXXXXXXXXXXXXXXXXXX', returnAll: false, limit: 10, getAllOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: {
          status: 'success',
          transactions: [
            {
              hash: 'H1',
              ledger_index: 10,
              validated: true,
              tx_json: { TransactionType: 'Payment', Account: 'rOther', Destination: 'rAccountXXXXXXXXXXXXXXXXXXXXXXXX', DeliverMax: '1000000' },
              meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '1000000' },
            },
            {
              hash: 'H2',
              ledger_index: 11,
              validated: true,
              tx_json: { TransactionType: 'OfferCreate', Account: 'rAccountXXXXXXXXXXXXXXXXXXXXXXXX' },
              meta: { TransactionResult: 'tesSUCCESS' },
            },
          ],
        },
      });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.method).toBe('account_tx');
      expect(result).toHaveLength(1);
      expect(result[0].json.hash).toBe('H1');
      expect(result[0].json.direction).toBe('received');
      expect(result[0].json.delivered_amount_xrp).toBe('1');
    });

    it('should return an error item when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'getAll', account: 'rBad', returnAll: true, getAllOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'actMalformed', error_message: 'Account malformed.' },
      });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result).toHaveLength(1);
      expect(result[0].json.error).toMatch(/Account malformed/);
    });
  });

  describe('findPath', () => {
    it('should call ripple_path_find with an encoded destination amount', async () => {
      setParams({
        operation: 'findPath',
        sourceAccount: 'rSourceXXXXXXXXXXXXXXXXXXXXXXXXX',
        destinationAccount: 'rDestXXXXXXXXXXXXXXXXXXXXXXXXXXX',
        pathAmountType: 'issued',
        pathAmountValue: '5',
        pathCurrency: 'EURO',
        pathIssuer: 'rIssuerXXXXXXXXXXXXXXXXXXXXXXXXX',
        findPathOptions: { sourceCurrencies: { currency: [{ currency: 'XRP' }] } },
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'success', alternatives: [{ source_amount: '5100000', paths_computed: [] }] },
      });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.method).toBe('ripple_path_find');
      expect(params.destination_amount.currency).toBe('4555524F00000000000000000000000000000000');
      expect(params.source_currencies).toEqual([{ currency: 'XRP' }]);
      expect(params.ledger_index).toBe('validated');
      expect(result[0].json.alternatives).toHaveLength(1);
    });

    it('should reject XRP as an issued currency code', async () => {
      setParams({
        operation: 'findPath',
        sourceAccount: 'rSource',
        destinationAccount: 'rDest',
        pathAmountType: 'issued',
        pathAmountValue: '5',
        pathCurrency: 'XRP',
        pathIssuer: 'rIssuer',
        findPathOptions: {},
      });

      await expect(executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/XRP/);
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });

  describe('createCheck', () => {
    it('should create a check and return the CheckID', async () => {
      setParams({
        operation: 'createCheck',
        destination: 'rDestinationXXXXXXXXXXXXXXXXXXXX',
        checkSendMaxType: 'xrp',
        checkSendMaxXrpUnit: 'xrp',
        checkSendMaxValue: '100',
        waitForValidation: true,
        checkAdditionalFields: { expiration: '2030-01-01T00:00:00Z' },
      });
      autofillResponses();
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({ result: { status: 'success', engine_result: 'tesSUCCESS' } })
        .mockResolvedValueOnce({
          result: {
            status: 'success',
            validated: true,
            meta: {
              TransactionResult: 'tesSUCCESS',
              AffectedNodes: [{ CreatedNode: { LedgerEntryType: 'Check', LedgerIndex: CHECK_ID } }],
            },
          },
        });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockSign).toHaveBeenCalledWith(
        expect.objectContaining({
          TransactionType: 'CheckCreate',
          SendMax: '100000000',
          Expiration: Math.floor(Date.parse('2030-01-01T00:00:00Z') / 1000) - 946684800,
        }),
      );
      expect(result[0].json.CheckID).toBe(CHECK_ID);
    });

    it('should throw when no wallet seed is configured', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' });
      setParams({
        operation: 'createCheck',
        destination: 'rDestinationXXXXXXXXXXXXXXXXXXXX',
        checkSendMaxType: 'xrp',
        checkSendMaxXrpUnit: 'drops',
        checkSendMaxValue: '1000',
        waitForValidation: false,
        checkAdditionalFields: {},
      });

      await expect(executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/seed/);
    });
  });

  describe('cashCheck', () => {
    it('should cash a check for an exact amount without waiting', async () => {
      setParams({
        operation: 'cashCheck',
        checkId: CHECK_ID,
        cashMode: 'amount',
        cashAmountType: 'xrp',
        cashXrpUnit: 'drops',
        cashValue: '5000000',
        waitForValidation: false,
      });
      autofillResponses();
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'success', engine_result: 'tesSUCCESS', tx_json: { TransactionType: 'CheckCash' } },
      });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockSign).toHaveBeenCalledWith(expect.objectContaining({ TransactionType: 'CheckCash', CheckID: CHECK_ID, Amount: '5000000' }));
      expect(result[0].json.engine_result).toBe('tesSUCCESS');
      expect(result[0].json.validated).toBe(false);
    });

    it('should report a tec final failure as an error item with continueOnFail', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({
        operation: 'cashCheck',
        checkId: CHECK_ID,
        cashMode: 'deliverMin',
        cashAmountType: 'issued',
        cashValue: '10',
        cashCurrency: 'USD',
        cashIssuer: 'rIssuerXXXXXXXXXXXXXXXXXXXXXXXXX',
        waitForValidation: true,
      });
      autofillResponses();
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({ result: { status: 'success', engine_result: 'tesSUCCESS' } })
        .mockResolvedValueOnce({ result: { status: 'success', validated: true, meta: { TransactionResult: 'tecNO_PERMISSION' } } });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result[0].json.error).toMatch(/tecNO_PERMISSION/);
    });
  });

  describe('cancelCheck', () => {
    it('should cancel a check', async () => {
      setParams({ operation: 'cancelCheck', checkId: CHECK_ID, waitForValidation: true });
      autofillResponses();
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({ result: { status: 'success', engine_result: 'tesSUCCESS' } })
        .mockResolvedValueOnce({ result: { status: 'success', validated: true, ledger_index: 102, meta: { TransactionResult: 'tesSUCCESS' } } });

      const result = await executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockSign).toHaveBeenCalledWith(expect.objectContaining({ TransactionType: 'CheckCancel', CheckID: CHECK_ID }));
      expect(result[0].json.TransactionResult).toBe('tesSUCCESS');
      expect(result[0].json.ledger_index).toBe(102);
    });

    it('should throw when the signing account is not found', async () => {
      setParams({ operation: 'cancelCheck', checkId: CHECK_ID, waitForValidation: false });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' },
      });

      await expect(executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/Account not found/);
    });

    it('should reject an invalid Check ID', async () => {
      setParams({ operation: 'cancelCheck', checkId: 'not-a-check', waitForValidation: false });

      await expect(executePaymentOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/Check ID/);
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });
});

const mockSign = jest.fn();

jest.mock('xrpl', () => ({
  Wallet: {
    fromSeed: jest.fn(() => ({
      classicAddress: 'rHolderAccount111111111111111111',
      address: 'rHolderAccount111111111111111111',
      sign: (...args: any[]) => mockSign(...args),
    })),
  },
}));

// executeTrustLineOperations is expected to be imported from the node file in the merged test file.

describe('TrustLine Resource', () => {
  let mockExecuteFunctions: any;

  const setParams = (params: { [key: string]: any }): void => {
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, def?: any) => (name in params ? params[name] : def),
    );
  };

  const ok = (result: any): any => ({ result: { status: 'success', ...result } });

  const accountInfoResponse = (flags: number = 0): any => ok({ account_data: { Sequence: 5, Flags: flags } });
  const feeResponse = (): any =>
    ok({ drops: { base_fee: '10', open_ledger_fee: '12', minimum_fee: '10' }, ledger_current_index: 1000 });
  const submitResponse = (engine: string = 'tesSUCCESS'): any =>
    ok({ engine_result: engine, engine_result_message: 'message', accepted: true, applied: true, tx_json: {} });
  const txValidatedResponse = (code: string = 'tesSUCCESS'): any =>
    ok({ validated: true, ledger_index: 1001, hash: 'HASH123', meta: { TransactionResult: code }, tx_json: {} });

  beforeEach(() => {
    mockSign.mockReset();
    mockSign.mockReturnValue({ tx_blob: 'DEADBEEF', hash: 'HASH123' });
    (Wallet.fromSeed as unknown as jest.Mock).mockReset();
    (Wallet.fromSeed as unknown as jest.Mock).mockImplementation(() => ({
      classicAddress: 'rHolderAccount111111111111111111',
      address: 'rHolderAccount111111111111111111',
      sign: (...args: any[]) => mockSign(...args),
    }));
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com', seed: 'sEdTestSeed' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
  });

  describe('create', () => {
    it('should sign, submit and wait for validation of a TrustSet transaction', async () => {
      setParams({
        operation: 'create',
        currency: 'USD',
        issuer: 'rIssuer',
        limitValue: '1000',
        flags: ['tfSetNoRipple'],
        additionalFields: {},
        waitForValidation: true,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfoResponse())
        .mockResolvedValueOnce(feeResponse())
        .mockResolvedValueOnce(submitResponse())
        .mockResolvedValueOnce(txValidatedResponse());

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockSign).toHaveBeenCalledWith(
        expect.objectContaining({
          TransactionType: 'TrustSet',
          Account: 'rHolderAccount111111111111111111',
          LimitAmount: { currency: 'USD', issuer: 'rIssuer', value: '1000' },
          Flags: 131072,
          Sequence: 5,
          Fee: '12',
          LastLedgerSequence: 1020,
        }),
      );
      const submitCall = mockExecuteFunctions.helpers.httpRequest.mock.calls[2][0];
      expect(submitCall.method).toBe('POST');
      expect(submitCall.url).toBe('https://api.example.com');
      expect(submitCall.body.method).toBe('submit');
      expect(submitCall.body.params[0]).toEqual(expect.objectContaining({ tx_blob: 'DEADBEEF', api_version: 2 }));
      expect(result).toHaveLength(1);
      expect(result[0].json).toEqual(
        expect.objectContaining({ hash: 'HASH123', validated: true, result: 'tesSUCCESS' }),
      );
    });

    it('should throw when submit returns a tem result', async () => {
      setParams({
        operation: 'create',
        currency: 'USD',
        issuer: 'rIssuer',
        limitValue: '1000',
        flags: [],
        additionalFields: {},
        waitForValidation: true,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfoResponse())
        .mockResolvedValueOnce(feeResponse())
        .mockResolvedValueOnce(submitResponse('temBAD_LIMIT'));

      await expect(
        executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]),
      ).rejects.toThrow('temBAD_LIMIT');
    });

    it('should throw when the final result is a tec code', async () => {
      setParams({
        operation: 'create',
        currency: 'USD',
        issuer: 'rIssuer',
        limitValue: '1000',
        flags: [],
        additionalFields: {},
        waitForValidation: true,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(accountInfoResponse())
        .mockResolvedValueOnce(feeResponse())
        .mockResolvedValueOnce(submitResponse())
        .mockResolvedValueOnce(txValidatedResponse('tecNO_LINE_INSUF_RESERVE'));

      await expect(
        executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]),
      ).rejects.toThrow('tecNO_LINE_INSUF_RESERVE');
    });
  });

  describe('update', () => {
    it('should keep the current limit when New Limit is empty and apply flags', async () => {
      setParams({
        operation: 'update',
        currency: 'USD',
        issuer: 'rIssuer',
        newLimitValue: '',
        flags: ['tfSetFreeze'],
        additionalFields: {},
        waitForValidation: false,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(ok({ ledger_index: 900, lines: [{ account: 'rIssuer', currency: 'USD', limit: '500', balance: '10' }] }))
        .mockResolvedValueOnce(accountInfoResponse())
        .mockResolvedValueOnce(feeResponse())
        .mockResolvedValueOnce(submitResponse());

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockSign).toHaveBeenCalledWith(
        expect.objectContaining({
          LimitAmount: { currency: 'USD', issuer: 'rIssuer', value: '500' },
          Flags: 1048576,
        }),
      );
      expect(result[0].json).toEqual(expect.objectContaining({ hash: 'HASH123', validated: false, engine_result: 'tesSUCCESS' }));
    });

    it('should throw when no existing trust line is found', async () => {
      setParams({
        operation: 'update',
        currency: 'USD',
        issuer: 'rIssuer',
        newLimitValue: '',
        flags: [],
        additionalFields: {},
        waitForValidation: false,
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(ok({ lines: [] }));

      await expect(
        executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]),
      ).rejects.toThrow('No existing trust line');
    });
  });

  describe('delete', () => {
    it('should submit TrustSet with value 0 and set NoRipple when DefaultRipple is off', async () => {
      setParams({
        operation: 'delete',
        currency: 'USD',
        issuer: 'rIssuer',
        deleteOptions: {},
        waitForValidation: false,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(ok({ lines: [{ account: 'rIssuer', currency: 'USD', limit: '100', balance: '0' }] }))
        .mockResolvedValueOnce(accountInfoResponse(0))
        .mockResolvedValueOnce(feeResponse())
        .mockResolvedValueOnce(submitResponse());

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(mockSign).toHaveBeenCalledWith(
        expect.objectContaining({
          TransactionType: 'TrustSet',
          LimitAmount: { currency: 'USD', issuer: 'rIssuer', value: '0' },
          Flags: 131072,
          QualityIn: 0,
          QualityOut: 0,
        }),
      );
      expect(result[0].json).toEqual(expect.objectContaining({ hash: 'HASH123' }));
    });

    it('should throw when the trust line balance is not zero', async () => {
      setParams({
        operation: 'delete',
        currency: 'USD',
        issuer: 'rIssuer',
        deleteOptions: {},
        waitForValidation: false,
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(
        ok({ lines: [{ account: 'rIssuer', currency: 'USD', limit: '100', balance: '5' }] }),
      );

      await expect(
        executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]),
      ).rejects.toThrow('balance');
      expect(mockSign).not.toHaveBeenCalled();
    });
  });

  describe('getAll', () => {
    it('should list trust lines and split them into items', async () => {
      setParams({
        operation: 'getAll',
        account: 'rHolder',
        returnAll: false,
        limit: 50,
        ledgerIndex: 'validated',
        getAllOptions: {},
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(
        ok({
          account: 'rHolder',
          ledger_index: 900,
          lines: [
            { account: 'rIssuer', currency: 'USD', balance: '1', limit: '100' },
            { account: 'rIssuer2', currency: '534F4C4F00000000000000000000000000000000', balance: '2', limit: '200' },
          ],
        }),
      );

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);

      const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(call.body.method).toBe('account_lines');
      expect(call.body.params[0]).toEqual(
        expect.objectContaining({ account: 'rHolder', ledger_index: 'validated', limit: 50, api_version: 2 }),
      );
      expect(result).toHaveLength(2);
      expect(result[1].json.currency_code).toBe('SOLO');
    });

    it('should throw when the response contains result.status = error', async () => {
      setParams({
        operation: 'getAll',
        account: 'rMissing',
        returnAll: false,
        limit: 50,
        ledgerIndex: 'validated',
        getAllOptions: {},
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' },
      });

      await expect(
        executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]),
      ).rejects.toThrow('actNotFound');
    });
  });

  describe('get', () => {
    it('should fetch a RippleState entry with a hex-encoded currency', async () => {
      setParams({
        operation: 'get',
        account1: 'rAccountA',
        account2: 'rAccountB',
        currency: 'SOLO',
        ledgerIndex: 'validated',
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(
        ok({
          index: 'ABC123',
          ledger_index: 900,
          validated: true,
          node: {
            LedgerEntryType: 'RippleState',
            Balance: { currency: '534F4C4F00000000000000000000000000000000', issuer: 'rrrrrrrrrrrrrrrrrrrrBZbvji', value: '0' },
          },
        }),
      );

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);

      const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(call.body.method).toBe('ledger_entry');
      expect(call.body.params[0].ripple_state).toEqual({
        accounts: ['rAccountA', 'rAccountB'],
        currency: '534F4C4F00000000000000000000000000000000',
      });
      expect(result[0].json).toEqual(
        expect.objectContaining({ LedgerEntryType: 'RippleState', index: 'ABC123', currency_code: 'SOLO' }),
      );
    });

    it('should return the error in the output when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({
        operation: 'get',
        account1: 'rAccountA',
        account2: 'rAccountB',
        currency: 'USD',
        ledgerIndex: 'validated',
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce({
        result: { status: 'error', error: 'entryNotFound', error_message: 'Entry not found.' },
      });

      const result = await executeTrustLineOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result).toHaveLength(1);
      expect(result[0].json.error).toContain('entryNotFound');
    });
  });
});

jest.mock('xrpl', () => ({
	Wallet: {
		fromSeed: jest.fn(() => ({
			classicAddress: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
			address: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
			sign: jest.fn(() => ({ tx_blob: 'DEADBEEF', hash: 'ABC123HASH' })),
		})),
	},
}));


describe('Offer Resource', () => {
	const ACCOUNT = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';
	const ISSUER = 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B';
	const OTHER = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
	const HASH64 = 'A'.repeat(64);

	let mockExecuteFunctions: any;
	let params: Record<string, any>;

	const setParams = (p: Record<string, any>) => {
		params = p;
		mockExecuteFunctions.getNodeParameter.mockImplementation((name: string, _i: number, fallback?: any) =>
			name in params ? params[name] : fallback,
		);
	};

	const mockRpc = (handlers: Record<string, any>) => {
		mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
			const method = opts.body.method;
			const handler = handlers[method];
			if (handler === undefined) throw new Error('Unexpected method ' + method);
			return { result: typeof handler === 'function' ? handler(opts.body.params[0]) : handler };
		});
	};

	const txHandlers = (meta: any, engineResult = 'tesSUCCESS') => ({
		account_info: { status: 'success', account_data: { Sequence: 5 }, ledger_current_index: 100 },
		fee: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '12' } },
		submit: { status: 'success', engine_result: engineResult, engine_result_message: 'msg', tx_json: { hash: 'ABC123HASH' } },
		tx: { status: 'success', validated: true, ledger_index: 101, meta, tx_json: { Sequence: 5 } },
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
		(Wallet.fromSeed as jest.Mock).mockReset();
		(Wallet.fromSeed as jest.Mock).mockImplementation(() => ({
			classicAddress: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
			address: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
			sign: jest.fn(() => ({ tx_blob: 'DEADBEEF', hash: 'ABC123HASH' })),
		}));
	});

	const withSeed = () =>
		mockExecuteFunctions.getCredentials.mockResolvedValue({ seed: 'sEdTestSeed', baseUrl: 'https://api.example.com' });

	const createParams = (extra: Record<string, any> = {}) => ({
		operation: 'create',
		offerTakerGetsType: 'xrp',
		offerTakerGetsValue: '1.5',
		offerTakerGetsXrpUnit: 'xrp',
		offerTakerPaysType: 'token',
		offerTakerPaysValue: '0.5',
		offerTakerPaysCurrency: 'USD',
		offerTakerPaysIssuer: ISSUER,
		offerFlags: [],
		offerCreateAdditionalFields: {},
		offerWaitForValidation: true,
		offerTransactionOptions: {},
		...extra,
	});

	describe('create', () => {
		it('places an offer, signs an autofilled transaction and reports status', async () => {
			withSeed();
			setParams(createParams({ offerFlags: ['passive'] }));
			mockRpc(
				txHandlers({
					TransactionResult: 'tesSUCCESS',
					AffectedNodes: [
						{
							CreatedNode: {
								LedgerEntryType: 'Offer',
								LedgerIndex: HASH64,
								NewFields: { Account: ACCOUNT, Sequence: 5, TakerGets: '1500000', TakerPays: { currency: 'USD', issuer: ISSUER, value: '0.5' } },
							},
						},
						{ ModifiedNode: { LedgerEntryType: 'AccountRoot', FinalFields: { Account: ACCOUNT, Balance: '99' }, PreviousFields: { Balance: '111' } } },
					],
				}),
			);

			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);

			expect(result).toHaveLength(1);
			expect(result[0].json.offerStatus).toBe('placed');
			expect(result[0].json.validated).toBe(true);
			expect(result[0].json.hash).toBe('ABC123HASH');

			const wallet = (Wallet.fromSeed as jest.Mock).mock.results[0].value;
			const signedTx = wallet.sign.mock.calls[0][0];
			expect(signedTx.TransactionType).toBe('OfferCreate');
			expect(signedTx.TakerGets).toBe('1500000');
			expect(signedTx.TakerPays).toEqual({ currency: 'USD', issuer: ISSUER, value: '0.5' });
			expect(signedTx.Sequence).toBe(5);
			expect(signedTx.Fee).toBe('12');
			expect(signedTx.LastLedgerSequence).toBe(120);
			expect(signedTx.Flags).toBe(0x00010000);

			const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
			expect(call.method).toBe('POST');
			expect(call.url).toBe('https://api.example.com');
			expect(call.body.params[0].api_version).toBe(2);
		});

		it('hex-encodes long currency codes and converts expiration to Ripple time', async () => {
			withSeed();
			setParams(
				createParams({
					offerTakerPaysCurrency: 'SOLO',
					offerCreateAdditionalFields: { expiration: '2030-01-01T00:00:00.000Z' },
				}),
			);
			mockRpc(txHandlers({ TransactionResult: 'tesSUCCESS', AffectedNodes: [] }));

			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			const wallet = (Wallet.fromSeed as jest.Mock).mock.results[0].value;
			const signedTx = wallet.sign.mock.calls[0][0];
			expect(signedTx.TakerPays.currency).toBe('534F4C4F00000000000000000000000000000000');
			expect(signedTx.Expiration).toBe(Math.floor(Date.parse('2030-01-01T00:00:00.000Z') / 1000) - 946684800);
			expect(result[0].json.offerStatus).toBe('notFilled');
		});

		it('throws when the preliminary result is a tem code', async () => {
			withSeed();
			setParams(createParams());
			mockRpc(txHandlers({}, 'temBAD_OFFER'));
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('temBAD_OFFER');
		});

		it('returns an error item for a validated tec result when continueOnFail is enabled', async () => {
			withSeed();
			mockExecuteFunctions.continueOnFail.mockReturnValue(true);
			setParams(createParams());
			mockRpc(txHandlers({ TransactionResult: 'tecUNFUNDED_OFFER', AffectedNodes: [] }));
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.error).toContain('tecUNFUNDED_OFFER');
		});

		it('rejects XRP as an issued currency code', async () => {
			withSeed();
			setParams(createParams({ offerTakerPaysCurrency: 'XRP' }));
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('"XRP" cannot be used');
		});
	});

	describe('update', () => {
		it('replaces an offer and detects fills and cancellation of the old offer', async () => {
			withSeed();
			setParams(createParams({ operation: 'update', offerOfferSequence: 3, offerUpdateAdditionalFields: {} }));
			mockRpc(
				txHandlers({
					TransactionResult: 'tesSUCCESS',
					AffectedNodes: [
						{ DeletedNode: { LedgerEntryType: 'Offer', FinalFields: { Account: ACCOUNT, Sequence: 3 } } },
						{
							DeletedNode: {
								LedgerEntryType: 'Offer',
								FinalFields: { Account: OTHER, Sequence: 9, TakerGets: '0', TakerPays: '0' },
								PreviousFields: { TakerGets: { currency: 'USD', issuer: ISSUER, value: '0.5' }, TakerPays: '1500000' },
							},
						},
					],
				}),
			);

			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.offerStatus).toBe('filled');
			expect(result[0].json.replacedOfferCancelled).toBe(true);
			expect(result[0].json.crossedOffers).toBe(1);
			const wallet = (Wallet.fromSeed as jest.Mock).mock.results[0].value;
			expect(wallet.sign.mock.calls[0][0].OfferSequence).toBe(3);
		});

		it('throws when account_info returns an RPC error', async () => {
			withSeed();
			setParams(createParams({ operation: 'update', offerOfferSequence: 3 }));
			mockRpc({ account_info: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } });
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('actNotFound');
		});
	});

	describe('delete', () => {
		it('cancels an offer and confirms removal', async () => {
			withSeed();
			setParams({ operation: 'delete', offerOfferSequence: 7, offerWaitForValidation: true, offerTransactionOptions: {} });
			mockRpc(
				txHandlers({
					TransactionResult: 'tesSUCCESS',
					AffectedNodes: [{ DeletedNode: { LedgerEntryType: 'Offer', FinalFields: { Account: ACCOUNT, Sequence: 7 } } }],
				}),
			);
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.offerCancelled).toBe(true);
			const wallet = (Wallet.fromSeed as jest.Mock).mock.results[0].value;
			expect(wallet.sign.mock.calls[0][0]).toMatchObject({ TransactionType: 'OfferCancel', OfferSequence: 7 });
		});

		it('returns preliminary result when not waiting for validation', async () => {
			withSeed();
			setParams({ operation: 'delete', offerOfferSequence: 7, offerWaitForValidation: false, offerTransactionOptions: { fee: '15' } });
			mockRpc(txHandlers({}, 'terQUEUED'));
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.validated).toBe(false);
			expect(result[0].json.engine_result).toBe('terQUEUED');
			expect(result[0].json.fee).toBe('15');
		});

		it('throws when no seed is configured', async () => {
			setParams({ operation: 'delete', offerOfferSequence: 7, offerWaitForValidation: true, offerTransactionOptions: {} });
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('No secret/seed');
		});
	});

	describe('getAll', () => {
		it('lists account offers with expiration converted', async () => {
			setParams({ operation: 'getAll', offerAccount: ACCOUNT, offerReturnAll: false, offerLimit: 50, offerLedgerIndex: 'validated', offerGetAllOptions: {} });
			mockRpc({
				account_offers: (p: any) => {
					expect(p).toMatchObject({ account: ACCOUNT, ledger_index: 'validated', limit: 50, api_version: 2 });
					return {
						status: 'success',
						account: ACCOUNT,
						offers: [{ seq: 5, taker_gets: '1000000', taker_pays: { currency: 'USD', issuer: ISSUER, value: '1' }, quality: '0.000001', expiration: 0 }],
					};
				},
			});
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.count).toBe(1);
			expect((result[0].json.offers as any[])[0].expiration_iso).toBe('2000-01-01T00:00:00.000Z');
		});

		it('paginates with returnAll', async () => {
			setParams({ operation: 'getAll', offerAccount: ACCOUNT, offerReturnAll: true, offerLedgerIndex: 'validated', offerGetAllOptions: {} });
			let call = 0;
			mockRpc({
				account_offers: () => {
					call++;
					return call === 1
						? { status: 'success', account: ACCOUNT, ledger_index: 500, offers: [{ seq: 1 }], marker: 'next' }
						: { status: 'success', account: ACCOUNT, ledger_index: 500, offers: [{ seq: 2 }] };
				},
			});
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.count).toBe(2);
			const secondCall = mockExecuteFunctions.helpers.httpRequest.mock.calls[1][0];
			expect(secondCall.body.params[0]).toMatchObject({ marker: 'next', ledger_index: 500 });
		});

		it('handles RPC errors returned with HTTP 200', async () => {
			mockExecuteFunctions.continueOnFail.mockReturnValue(true);
			setParams({ operation: 'getAll', offerAccount: ACCOUNT, offerReturnAll: false, offerLimit: 50, offerLedgerIndex: 'validated', offerGetAllOptions: {} });
			mockRpc({ account_offers: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } });
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.error).toContain('actNotFound');
		});
	});

	describe('get', () => {
		it('gets an offer by owner and sequence', async () => {
			setParams({ operation: 'get', offerLookupBy: 'ownerSequence', offerOwner: ACCOUNT, offerSeq: 5, offerLedgerIndex: 'validated' });
			mockRpc({
				ledger_entry: (p: any) => {
					expect(p.offer).toEqual({ account: ACCOUNT, seq: 5 });
					return { status: 'success', index: HASH64, node: { LedgerEntryType: 'Offer', Account: ACCOUNT, Sequence: 5 } };
				},
			});
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.index).toBe(HASH64);
		});

		it('gets an offer by ledger object ID', async () => {
			setParams({ operation: 'get', offerLookupBy: 'objectId', offerObjectId: HASH64, offerLedgerIndex: '12345' });
			mockRpc({
				ledger_entry: (p: any) => {
					expect(p).toMatchObject({ index: HASH64, ledger_index: 12345 });
					return { status: 'success', index: HASH64, node: { LedgerEntryType: 'Offer' } };
				},
			});
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect((result[0].json.node as any).LedgerEntryType).toBe('Offer');
		});

		it('throws when the entry is not found', async () => {
			setParams({ operation: 'get', offerLookupBy: 'ownerSequence', offerOwner: ACCOUNT, offerSeq: 5, offerLedgerIndex: 'validated' });
			mockRpc({ ledger_entry: { status: 'error', error: 'entryNotFound', error_message: 'Entry not found.' } });
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('entryNotFound');
		});
	});

	describe('getOrderBook', () => {
		it('reads an order book', async () => {
			setParams({
				operation: 'getOrderBook',
				offerBookTakerGetsType: 'xrp',
				offerBookTakerPaysType: 'token',
				offerBookTakerPaysCurrency: 'USD',
				offerBookTakerPaysIssuer: ISSUER,
				offerLedgerIndex: 'validated',
				offerOrderBookOptions: { limit: 10, taker: ACCOUNT },
			});
			mockRpc({
				book_offers: (p: any) => {
					expect(p.taker_gets).toEqual({ currency: 'XRP' });
					expect(p.taker_pays).toEqual({ currency: 'USD', issuer: ISSUER });
					expect(p.limit).toBe(10);
					return { status: 'success', offers: [{ Account: OTHER, taker_gets_funded: '100' }] };
				},
			});
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect(result[0].json.count).toBe(1);
		});

		it('throws on HTTP failure', async () => {
			setParams({
				operation: 'getOrderBook',
				offerBookTakerGetsType: 'xrp',
				offerBookTakerPaysType: 'token',
				offerBookTakerPaysCurrency: 'USD',
				offerBookTakerPaysIssuer: ISSUER,
				offerLedgerIndex: 'validated',
				offerOrderBookOptions: {},
			});
			mockExecuteFunctions.helpers.httpRequest.mockRejectedValue(new Error('connect ECONNREFUSED'));
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('ECONNREFUSED');
		});
	});

	describe('getBookChanges', () => {
		it('gets book changes by ledger index', async () => {
			setParams({ operation: 'getBookChanges', offerBookChangesLedgerBy: 'index', offerBookChangesLedgerIndex: 'validated' });
			mockRpc({
				book_changes: { status: 'success', type: 'bookChanges', ledger_index: 900, changes: [{ currency_a: 'XRP_drops', open: '1', high: '2', low: '0.5', close: '1.5' }] },
			});
			const result = await executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }]);
			expect((result[0].json.changes as any[]).length).toBe(1);
		});

		it('rejects an invalid ledger hash', async () => {
			setParams({ operation: 'getBookChanges', offerBookChangesLedgerBy: 'hash', offerBookChangesLedgerHash: 'xyz' });
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('Ledger Hash');
		});

		it('throws when the server returns an error', async () => {
			setParams({ operation: 'getBookChanges', offerBookChangesLedgerBy: 'index', offerBookChangesLedgerIndex: '1' });
			mockRpc({ book_changes: { status: 'error', error: 'lgrNotFound', error_message: 'ledgerNotFound' } });
			await expect(executeOfferOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow('lgrNotFound');
		});
	});
});

jest.mock('xrpl');

describe('NFToken Resource', () => {
	let mockExecuteFunctions: any;
	let walletMock: any;

	const NFT_ID = '00080000' + 'B'.repeat(56);
	const SELL_OFFER_ID = 'C'.repeat(64);
	const BUY_OFFER_ID = 'D'.repeat(64);
	const OWNER = 'rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY';
	const ACCOUNT = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';

	const setParams = (params: Record<string, any>): void => {
		mockExecuteFunctions.getNodeParameter.mockImplementation(
			(name: string, _i: number, fallback?: any) => (name in params ? params[name] : fallback),
		);
	};

	const mockRpc = (handlers: Record<string, any>): void => {
		mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
			const method = opts.body.method;
			if (!(method in handlers)) throw new Error('Unexpected RPC method ' + method);
			const handler = handlers[method];
			return { result: typeof handler === 'function' ? handler(opts.body.params[0]) : handler };
		});
	};

	const txHandlers = (metaExtra: Record<string, any> = {}, overrides: Record<string, any> = {}): Record<string, any> => ({
		account_info: { account_data: { Account: ACCOUNT, Sequence: 5 }, ledger_current_index: 100, status: 'success' },
		fee: { drops: { base_fee: '10', open_ledger_fee: '12', minimum_fee: '10' }, status: 'success' },
		submit: { engine_result: 'tesSUCCESS', engine_result_message: 'The transaction was applied.', tx_json: { hash: 'ABC' }, status: 'success' },
		tx: {
			validated: true,
			hash: 'ABC',
			ledger_index: 101,
			tx_json: {},
			meta: { TransactionResult: 'tesSUCCESS', ...metaExtra },
			status: 'success',
		},
		...overrides,
	});

	const run = async (): Promise<any> =>
		(executeNFTokenOperations as any).call(mockExecuteFunctions, [{ json: {} }]);

	beforeEach(() => {
		mockExecuteFunctions = {
			getNodeParameter: jest.fn(),
			getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
			getInputData: jest.fn().mockReturnValue([{ json: {} }]),
			getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
			continueOnFail: jest.fn().mockReturnValue(false),
			helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
		};
		mockExecuteFunctions.getCredentials.mockResolvedValue({
			apiKey: 'test-key',
			baseUrl: 'https://api.example.com',
			seed: 'sEdTestSeedValue',
		});
		walletMock = {
			address: ACCOUNT,
			sign: jest.fn().mockReturnValue({ tx_blob: 'DEADBEEF', hash: 'ABC' }),
		};
		((Wallet as any).fromSeed as jest.Mock).mockReset();
		((Wallet as any).fromSeed as jest.Mock).mockReturnValue(walletMock);
	});

	// ---------- create ----------
	it('create: mints an NFT and returns the NFTokenID from meta', async () => {
		setParams({
			operation: 'create',
			nftokenTaxon: 0,
			nftMintFields: { uri: 'ipfs://abc', flags: [8, 1], transferFee: 500 },
			nftWaitForValidation: true,
		});
		mockRpc(txHandlers({ nftoken_id: NFT_ID }));
		const result = await run();
		expect(result).toHaveLength(1);
		expect(result[0].json.nftokenId).toBe(NFT_ID);
		expect(result[0].json.status).toBe('success');
		expect(walletMock.sign).toHaveBeenCalledWith(
			expect.objectContaining({
				TransactionType: 'NFTokenMint',
				NFTokenTaxon: 0,
				Flags: 9,
				TransferFee: 500,
				URI: Buffer.from('ipfs://abc', 'utf8').toString('hex').toUpperCase(),
				Sequence: 5,
				Fee: '12',
				LastLedgerSequence: 120,
				Account: ACCOUNT,
			}),
		);
		const body = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body;
		expect(body.params[0].api_version).toBe(2);
	});

	it('create: rejects a transfer fee without the transferable flag', async () => {
		setParams({ operation: 'create', nftokenTaxon: 1, nftMintFields: { transferFee: 1000 } });
		mockRpc(txHandlers());
		await expect(run()).rejects.toThrow(/Transferable/);
	});

	// ---------- update ----------
	it('update: submits NFTokenModify with a hex URI', async () => {
		setParams({ operation: 'update', nftokenId: NFT_ID, nftUpdateFields: { uri: 'AABB', uriFormat: 'hex' } });
		mockRpc(txHandlers());
		const result = await run();
		expect(result[0].json.validated).toBe(true);
		expect(walletMock.sign).toHaveBeenCalledWith(
			expect.objectContaining({ TransactionType: 'NFTokenModify', NFTokenID: NFT_ID, URI: 'AABB' }),
		);
	});

	it('update: throws when the submit engine result is tem*', async () => {
		setParams({ operation: 'update', nftokenId: NFT_ID, nftUpdateFields: { uri: 'x' } });
		mockRpc(
			txHandlers({}, {
				submit: { engine_result: 'temDISABLED', engine_result_message: 'The transaction requires logic that is currently disabled.', status: 'success' },
			}),
		);
		await expect(run()).rejects.toThrow(/temDISABLED/);
	});

	// ---------- delete ----------
	it('delete: burns an NFT', async () => {
		setParams({ operation: 'delete', nftokenId: NFT_ID, nftBurnFields: { owner: OWNER } });
		mockRpc(txHandlers());
		const result = await run();
		expect(result[0].json.transactionResult).toBe('tesSUCCESS');
		expect(walletMock.sign).toHaveBeenCalledWith(
			expect.objectContaining({ TransactionType: 'NFTokenBurn', NFTokenID: NFT_ID, Owner: OWNER }),
		);
	});

	it('delete: throws on a tec* validated result', async () => {
		setParams({ operation: 'delete', nftokenId: NFT_ID });
		mockRpc(
			txHandlers({}, {
				tx: { validated: true, hash: 'ABC', ledger_index: 101, tx_json: {}, meta: { TransactionResult: 'tecNO_PERMISSION' }, status: 'success' },
			}),
		);
		await expect(run()).rejects.toThrow(/tecNO_PERMISSION/);
	});

	// ---------- getAll ----------
	it('getAll: lists owned NFTs as separate items', async () => {
		setParams({ operation: 'getAll', nftAccount: ACCOUNT, returnAll: false, limit: 50 });
		mockRpc({
			account_nfts: { account: ACCOUNT, account_nfts: [{ NFTokenID: NFT_ID }, { NFTokenID: 'E'.repeat(64) }], status: 'success' },
		});
		const result = await run();
		expect(result).toHaveLength(2);
		expect(result[0].json.NFTokenID).toBe(NFT_ID);
		const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
		expect(params).toEqual(expect.objectContaining({ account: ACCOUNT, ledger_index: 'validated', limit: 50 }));
	});

	it('getAll: follows markers when returnAll is true', async () => {
		setParams({ operation: 'getAll', nftAccount: ACCOUNT, returnAll: true });
		mockRpc({
			account_nfts: (p: any) =>
				p.marker
					? { account_nfts: [{ NFTokenID: 'E'.repeat(64) }], status: 'success' }
					: { account_nfts: [{ NFTokenID: NFT_ID }], marker: 'M1', status: 'success' },
		});
		const result = await run();
		expect(result).toHaveLength(2);
	});

	it('getAll: throws on an RPC error in the body', async () => {
		setParams({ operation: 'getAll', nftAccount: ACCOUNT });
		mockRpc({ account_nfts: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } });
		await expect(run()).rejects.toThrow(/actNotFound/);
	});

	// ---------- get ----------
	it('get: returns nft_info', async () => {
		setParams({ operation: 'get', nftokenId: NFT_ID });
		mockRpc({ nft_info: { nft_id: NFT_ID, owner: OWNER, is_burned: false, status: 'success' } });
		const result = await run();
		expect(result[0].json.owner).toBe(OWNER);
	});

	it('get: explains Clio-only requirement on unknownCmd', async () => {
		setParams({ operation: 'get', nftokenId: NFT_ID });
		mockRpc({ nft_info: { status: 'error', error: 'unknownCmd', error_message: 'Unknown method.' } });
		await expect(run()).rejects.toThrow(/Clio/);
	});

	// ---------- getHistory ----------
	it('getHistory: returns transactions', async () => {
		setParams({ operation: 'getHistory', nftokenId: NFT_ID, returnAll: false, limit: 10, nftHistoryOptions: { forward: true } });
		mockRpc({ nft_history: { nft_id: NFT_ID, transactions: [{ hash: 'H1' }, { hash: 'H2' }], status: 'success' } });
		const result = await run();
		expect(result).toHaveLength(2);
		const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
		expect(params).toEqual(expect.objectContaining({ nft_id: NFT_ID, ledger_index_min: -1, ledger_index_max: -1, forward: true, limit: 10 }));
	});

	it('getHistory: throws on error', async () => {
		setParams({ operation: 'getHistory', nftokenId: NFT_ID });
		mockRpc({ nft_history: { status: 'error', error: 'objectNotFound', error_message: 'NFT not found' } });
		await expect(run()).rejects.toThrow(/objectNotFound/);
	});

	// ---------- getByIssuer ----------
	it('getByIssuer: lists NFTs by issuer and taxon (raw output)', async () => {
		setParams({
			operation: 'getByIssuer',
			nftIssuer: ACCOUNT,
			returnAll: false,
			limit: 20,
			nftIssuerFilters: { nftTaxon: 7 },
			nftListOptions: { outputMode: 'raw' },
		});
		mockRpc({ nfts_by_issuer: { issuer: ACCOUNT, nfts: [{ nft_id: NFT_ID }], marker: 'NEXT', status: 'success' } });
		const result = await run();
		expect(result).toHaveLength(1);
		expect(result[0].json.marker).toBe('NEXT');
		const params = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
		expect(params.nft_taxon).toBe(7);
	});

	it('getByIssuer: rejects invalid issuer address', async () => {
		setParams({ operation: 'getByIssuer', nftIssuer: 'not-an-address' });
		await expect(run()).rejects.toThrow(/not a valid XRPL classic address/);
	});

	// ---------- createOffer ----------
	it('createOffer: creates a sell offer in XRP converted to drops', async () => {
		setParams({
			operation: 'createOffer',
			nftokenId: NFT_ID,
			nftOfferType: 'sell',
			nftAmountType: 'xrp',
			nftAmountValue: '1.5',
			nftOfferFields: { expiration: '2030-01-01T00:00:00Z' },
		});
		mockRpc(txHandlers({ offer_id: SELL_OFFER_ID }));
		const result = await run();
		expect(result[0].json.offerId).toBe(SELL_OFFER_ID);
		expect(walletMock.sign).toHaveBeenCalledWith(
			expect.objectContaining({
				TransactionType: 'NFTokenCreateOffer',
				Amount: '1500000',
				Flags: 1,
				Expiration: Math.floor(new Date('2030-01-01T00:00:00Z').getTime() / 1000) - 946684800,
			}),
		);
	});

	it('createOffer: requires Owner for buy offers', async () => {
		setParams({ operation: 'createOffer', nftokenId: NFT_ID, nftOfferType: 'buy', nftAmountType: 'drops', nftAmountValue: '100', nftOfferOwner: '' });
		mockRpc(txHandlers());
		await expect(run()).rejects.toThrow(/Owner is required/);
	});

	// ---------- acceptOffer ----------
	it('acceptOffer: brokers a sale with a fee', async () => {
		setParams({
			operation: 'acceptOffer',
			nftAcceptMode: 'broker',
			nftSellOfferId: SELL_OFFER_ID,
			nftBuyOfferId: BUY_OFFER_ID,
			nftBrokerFeeType: 'drops',
			nftBrokerFeeValue: '1000',
		});
		mockRpc(txHandlers({ nftoken_id: NFT_ID }));
		const result = await run();
		expect(result[0].json.nftokenId).toBe(NFT_ID);
		expect(walletMock.sign).toHaveBeenCalledWith(
			expect.objectContaining({
				TransactionType: 'NFTokenAcceptOffer',
				NFTokenSellOffer: SELL_OFFER_ID,
				NFTokenBuyOffer: BUY_OFFER_ID,
				NFTokenBrokerFee: '1000',
			}),
		);
	});

	it('acceptOffer: returns error item when continueOnFail is enabled', async () => {
		mockExecuteFunctions.continueOnFail.mockReturnValue(true);
		setParams({ operation: 'acceptOffer', nftAcceptMode: 'sell', nftSellOfferId: SELL_OFFER_ID });
		mockRpc(
			txHandlers({}, {
				tx: { validated: true, hash: 'ABC', ledger_index: 101, tx_json: {}, meta: { TransactionResult: 'tecINSUFFICIENT_FUNDS' }, status: 'success' },
			}),
		);
		const result = await run();
		expect(result[0].json.error).toMatch(/tecINSUFFICIENT_FUNDS/);
	});

	// ---------- cancelOffer ----------
	it('cancelOffer: cancels multiple offers', async () => {
		setParams({ operation: 'cancelOffer', nftOfferIds: `${SELL_OFFER_ID}, ${BUY_OFFER_ID}`, nftWaitForValidation: false });
		mockRpc(txHandlers());
		const result = await run();
		expect(result[0].json.status).toBe('submitted');
		expect(walletMock.sign).toHaveBeenCalledWith(
			expect.objectContaining({ TransactionType: 'NFTokenCancelOffer', NFTokenOffers: [SELL_OFFER_ID, BUY_OFFER_ID] }),
		);
	});

	it('cancelOffer: rejects invalid offer IDs', async () => {
		setParams({ operation: 'cancelOffer', nftOfferIds: 'not-a-hash' });
		mockRpc(txHandlers());
		await expect(run()).rejects.toThrow(/64-character hex/);
	});

	// ---------- getSellOffers ----------
	it('getSellOffers: lists sell offers', async () => {
		setParams({ operation: 'getSellOffers', nftokenId: NFT_ID, returnAll: false, limit: 50 });
		mockRpc({ nft_sell_offers: { nft_id: NFT_ID, offers: [{ nft_offer_index: SELL_OFFER_ID, amount: '1000000' }], status: 'success' } });
		const result = await run();
		expect(result).toHaveLength(1);
		expect(result[0].json.nft_offer_index).toBe(SELL_OFFER_ID);
	});

	it('getSellOffers: treats objectNotFound as no offers', async () => {
		setParams({ operation: 'getSellOffers', nftokenId: NFT_ID });
		mockRpc({ nft_sell_offers: { status: 'error', error: 'objectNotFound', error_message: 'The requested object was not found.' } });
		const result = await run();
		expect(result).toHaveLength(0);
	});

	// ---------- getBuyOffers ----------
	it('getBuyOffers: lists buy offers', async () => {
		setParams({ operation: 'getBuyOffers', nftokenId: NFT_ID, returnAll: false, limit: 50 });
		mockRpc({ nft_buy_offers: { nft_id: NFT_ID, offers: [{ nft_offer_index: BUY_OFFER_ID, owner: OWNER }], status: 'success' } });
		const result = await run();
		expect(result[0].json.owner).toBe(OWNER);
		expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.method).toBe('nft_buy_offers');
	});

	it('getBuyOffers: throws on server error', async () => {
		setParams({ operation: 'getBuyOffers', nftokenId: NFT_ID });
		mockRpc({ nft_buy_offers: { status: 'error', error: 'invalidParams', error_message: 'Invalid parameters.' } });
		await expect(run()).rejects.toThrow(/invalidParams/);
	});
});

// jest.mock('xrpl') must stay at the top level (single mock per module when files are merged).
// executeEscrowOperations is provided by the node module imported by the test harness.
jest.mock('xrpl');

describe('Escrow Resource', () => {
  let mockExecuteFunctions: any;
  let mockWallet: any;

  const OWNER = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
  const DEST = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';

  const rpcOk = (result: any) => ({ result: { status: 'success', ...result } });
  const rpcErr = (error: string, message: string) => ({ result: { status: 'error', error, error_message: message } });

  const setParams = (params: { [key: string]: any }) => {
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, def?: any) => (name in params ? params[name] : def),
    );
  };

  const bodyOf = (callIndex: number) => mockExecuteFunctions.helpers.httpRequest.mock.calls[callIndex][0].body;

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
      address: OWNER,
      classicAddress: OWNER,
      sign: jest.fn().mockReturnValue({ tx_blob: 'SIGNEDBLOB', hash: 'TXHASH' }),
    };
    (Wallet.fromSeed as unknown as jest.Mock).mockReset();
    (Wallet.fromSeed as unknown as jest.Mock).mockReturnValue(mockWallet);
  });

  describe('create', () => {
    it('creates a time-based XRP escrow, converting XRP to drops and dates to the Ripple Epoch', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet', seed: 'sEdTESTSEED' });
      setParams({
        operation: 'create',
        escrowDestination: DEST,
        escrowAmountType: 'xrp',
        escrowAmount: '1.5',
        escrowAmountUnit: 'xrp',
        escrowCreateFields: { finishAfter: '2030-01-01T00:00:00.000Z', cancelAfter: '2030-01-02T00:00:00.000Z' },
        escrowWaitForValidation: true,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpcOk({ account_data: { Flags: 0 }, account_flags: { requireDestinationTag: false } }))
        .mockResolvedValueOnce(rpcOk({ account_data: { Sequence: 5 } }))
        .mockResolvedValueOnce(rpcOk({ drops: { base_fee: '10', open_ledger_fee: '10' } }))
        .mockResolvedValueOnce(rpcOk({ ledger_current_index: 100 }))
        .mockResolvedValueOnce(rpcOk({ engine_result: 'tesSUCCESS', engine_result_message: 'ok', tx_json: { hash: 'TXHASH' } }))
        .mockResolvedValueOnce(rpcOk({ validated: true, ledger_index: 101, meta: { TransactionResult: 'tesSUCCESS' }, tx_json: {} }));

      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);

      expect(result).toHaveLength(1);
      expect(result[0].json.transactionResult).toBe('tesSUCCESS');
      expect(result[0].json.validated).toBe(true);
      expect(result[0].json.escrow.offerSequence).toBe(5);

      const signedTx = mockWallet.sign.mock.calls[0][0];
      expect(signedTx.TransactionType).toBe('EscrowCreate');
      expect(signedTx.Amount).toBe('1500000');
      expect(signedTx.FinishAfter).toBe(946771200);
      expect(signedTx.CancelAfter).toBe(946771200 + 86400);
      expect(signedTx.Sequence).toBe(5);
      expect(signedTx.Fee).toBe('10');
      expect(signedTx.LastLedgerSequence).toBe(120);

      const call = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(call.method).toBe('POST');
      expect(call.url).toBe('https://s.altnet.rippletest.net:51234/');
      expect(bodyOf(4)).toEqual({ method: 'submit', params: [{ api_version: 2, tx_blob: 'SIGNEDBLOB' }] });
    });

    it('rejects when neither Finish After nor Condition is provided', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet', seed: 'sEdTESTSEED' });
      setParams({
        operation: 'create',
        escrowDestination: DEST,
        escrowAmountType: 'xrp',
        escrowAmount: '1',
        escrowCreateFields: {},
      });
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /Finish After and\/or Condition/,
      );
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });

    it('throws on tem* preliminary results', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet', seed: 'sEdTESTSEED' });
      setParams({
        operation: 'create',
        escrowDestination: DEST,
        escrowAmountType: 'xrp',
        escrowAmount: '1',
        escrowCreateFields: { finishAfter: '2030-01-01T00:00:00.000Z' },
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpcOk({ account_data: { Flags: 0 } }))
        .mockResolvedValueOnce(rpcOk({ account_data: { Sequence: 5 } }))
        .mockResolvedValueOnce(rpcOk({ drops: { base_fee: '10', open_ledger_fee: '10' } }))
        .mockResolvedValueOnce(rpcOk({ ledger_current_index: 100 }))
        .mockResolvedValueOnce(rpcOk({ engine_result: 'temBAD_AMOUNT', engine_result_message: 'Bad amount' }));
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/temBAD_AMOUNT/);
    });
  });

  describe('finish', () => {
    it('finishes a conditional escrow with an increased fee', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet', seed: 'sEdTESTSEED' });
      const fulfillment = 'A0228020' + '00'.repeat(32); // 36 bytes
      const condition = 'A0258020' + 'AB'.repeat(32) + '810120';
      setParams({
        operation: 'finish',
        escrowOwner: OWNER,
        escrowOfferSequence: 7,
        escrowFinishFields: { condition, fulfillment },
        escrowWaitForValidation: true,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpcOk({ account_data: { Sequence: 9 } }))
        .mockResolvedValueOnce(rpcOk({ drops: { base_fee: '10', open_ledger_fee: '10' } }))
        .mockResolvedValueOnce(rpcOk({ ledger_current_index: 200 }))
        .mockResolvedValueOnce(rpcOk({ engine_result: 'tesSUCCESS' }))
        .mockResolvedValueOnce(rpcOk({ validated: true, ledger_index: 201, meta: { TransactionResult: 'tesSUCCESS' } }));

      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      const signedTx = mockWallet.sign.mock.calls[0][0];
      expect(signedTx.TransactionType).toBe('EscrowFinish');
      expect(signedTx.Owner).toBe(OWNER);
      expect(signedTx.OfferSequence).toBe(7);
      expect(signedTx.Fulfillment).toBe(fulfillment);
      expect(signedTx.Fee).toBe('360');
      expect(result[0].json.transactionResult).toBe('tesSUCCESS');
    });

    it('rejects a Condition without a Fulfillment', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet', seed: 'sEdTESTSEED' });
      setParams({
        operation: 'finish',
        escrowOwner: OWNER,
        escrowOfferSequence: 7,
        escrowFinishFields: { condition: 'A0258020' + 'AB'.repeat(32) + '810120' },
      });
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(
        /Condition and Fulfillment must be provided together/,
      );
    });
  });

  describe('delete', () => {
    it('submits an EscrowCancel without waiting for validation', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet', seed: 'sEdTESTSEED' });
      setParams({ operation: 'delete', escrowOwner: OWNER, escrowOfferSequence: 7, escrowWaitForValidation: false });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpcOk({ account_data: { Sequence: 9 } }))
        .mockResolvedValueOnce(rpcOk({ drops: { base_fee: '10', open_ledger_fee: '12' } }))
        .mockResolvedValueOnce(rpcOk({ ledger_current_index: 300 }))
        .mockResolvedValueOnce(rpcOk({ engine_result: 'terQUEUED', engine_result_message: 'Queued' }));

      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(mockWallet.sign.mock.calls[0][0].TransactionType).toBe('EscrowCancel');
      expect(result[0].json.status).toBe('submitted');
      expect(result[0].json.engineResult).toBe('terQUEUED');
      expect(result[0].json.hash).toBe('TXHASH');
      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledTimes(4);
    });

    it('throws when the validated result is a tec code', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet', seed: 'sEdTESTSEED' });
      setParams({ operation: 'delete', escrowOwner: OWNER, escrowOfferSequence: 7, escrowWaitForValidation: true });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpcOk({ account_data: { Sequence: 9 } }))
        .mockResolvedValueOnce(rpcOk({ drops: { base_fee: '10', open_ledger_fee: '10' } }))
        .mockResolvedValueOnce(rpcOk({ ledger_current_index: 300 }))
        .mockResolvedValueOnce(rpcOk({ engine_result: 'tecNO_PERMISSION' }))
        .mockResolvedValueOnce(rpcOk({ validated: true, ledger_index: 301, meta: { TransactionResult: 'tecNO_PERMISSION' } }));
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/tecNO_PERMISSION/);
    });
  });

  describe('getAll', () => {
    it('paginates through all escrows using the marker and a fixed ledger', async () => {
      setParams({ operation: 'getAll', escrowAccount: OWNER, escrowReturnAll: true, escrowGetAllOptions: {} });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce(rpcOk({ account_objects: [{ LedgerEntryType: 'Escrow', Amount: '1000000', FinishAfter: 946771200 }], marker: 'm1', ledger_index: 500 }))
        .mockResolvedValueOnce(rpcOk({ account_objects: [{ LedgerEntryType: 'Escrow', Amount: '2500000' }], ledger_index: 500 }));

      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(2);
      expect(result[0].json.amountXrp).toBe('1');
      expect(result[0].json.finishAfterIso).toBe('2030-01-01T00:00:00.000Z');
      expect(result[1].json.amountXrp).toBe('2.5');
      expect(bodyOf(0).params[0]).toMatchObject({ account: OWNER, type: 'escrow', ledger_index: 'validated', api_version: 2 });
      expect(bodyOf(1).params[0]).toMatchObject({ marker: 'm1', ledger_index: 500 });
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].url).toBe('https://api.example.com/');
    });

    it('surfaces JSON-RPC errors returned with HTTP 200', async () => {
      setParams({ operation: 'getAll', escrowAccount: OWNER, escrowReturnAll: false, escrowLimit: 10 });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcErr('actNotFound', 'Account not found.'));
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/actNotFound/);
    });
  });

  describe('get', () => {
    it('gets an escrow by owner and sequence', async () => {
      setParams({ operation: 'get', escrowLookupBy: 'ownerSequence', escrowGetOwner: OWNER, escrowGetSequence: 7 });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(
        rpcOk({ node: { LedgerEntryType: 'Escrow', Account: OWNER, Amount: '1000000' }, index: 'ABC', ledger_index: 900, validated: true }),
      );
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(bodyOf(0)).toEqual({
        method: 'ledger_entry',
        params: [{ api_version: 2, ledger_index: 'validated', escrow: { owner: OWNER, seq: 7 } }],
      });
      expect(result[0].json.LedgerEntryType).toBe('Escrow');
      expect(result[0].json.ledgerEntryIndex).toBe('ABC');
      expect(result[0].json.validated).toBe(true);
    });

    it('throws on entryNotFound', async () => {
      setParams({ operation: 'get', escrowLookupBy: 'ownerSequence', escrowGetOwner: OWNER, escrowGetSequence: 7 });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValueOnce(rpcErr('entryNotFound', 'Entry not found.'));
      await expect(executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }])).rejects.toThrow(/entryNotFound/);
    });

    it('returns an error item when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'get', escrowLookupBy: 'objectId', escrowObjectId: 'not-hex' });
      const result = await executeEscrowOperations.call(mockExecuteFunctions, [{ json: {} }]);
      expect(result).toHaveLength(1);
      expect(result[0].json.error).toMatch(/hex/);
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });
});

jest.mock('xrpl');

// executeTransactionOperations is expected to be in scope (exported from the node file under test).

describe('Transaction Resource', () => {
  let mockExecuteFunctions: any;
  let params: Record<string, any>;

  const HASH = 'C53ECF838647FA5A4C780377025FEC7999AB4182590510CA461444B207AB74A9';

  const mockRpc = (handlers: Record<string, any>) => {
    mockExecuteFunctions.helpers.httpRequest.mockImplementation(async (opts: any) => {
      const method = opts.body.method;
      const handler = handlers[method];
      if (handler === undefined) {
        throw new Error('Unexpected method ' + method);
      }
      return typeof handler === 'function' ? handler(opts.body.params[0]) : handler;
    });
  };

  const run = async () =>
    executeTransactionOperations.call(mockExecuteFunctions, [{ json: {} }]);

  beforeEach(() => {
    params = {};
    mockExecuteFunctions = {
      getNodeParameter: jest.fn(),
      getCredentials: jest.fn().mockResolvedValue({ apiKey: 'test-key', baseUrl: 'https://api.example.com' }),
      getInputData: jest.fn().mockReturnValue([{ json: {} }]),
      getNode: jest.fn().mockReturnValue({ name: 'Test Node' }),
      continueOnFail: jest.fn().mockReturnValue(false),
      helpers: { httpRequest: jest.fn(), requestWithAuthentication: jest.fn() },
    };
    mockExecuteFunctions.getNodeParameter.mockImplementation(
      (name: string, _i: number, fallback?: any) => (params[name] !== undefined ? params[name] : fallback),
    );
  });

  describe('submit', () => {
    it('submits a signed blob and waits for validation', async () => {
      params = {
        operation: 'submit',
        submitMode: 'txBlob',
        tx_blob: 'ABCDEF0123',
        fail_hard: false,
        waitForValidation: true,
        validationTimeoutSeconds: 5,
        submitPollIntervalMs: 100,
      };
      mockRpc({
        submit: { result: { status: 'success', engine_result: 'tesSUCCESS', engine_result_code: 0, tx_json: { hash: HASH, LastLedgerSequence: 100 } } },
        tx: { result: { status: 'success', validated: true, ledger_index: 95, hash: HASH, meta: { TransactionResult: 'tesSUCCESS', delivered_amount: '1000000' }, tx_json: { LastLedgerSequence: 100 } } },
      });
      const result = await run();
      expect(result).toHaveLength(1);
      expect(result[0].json.hash).toBe(HASH);
      expect(result[0].json.validated).toBe(true);
      expect(result[0].json.TransactionResult).toBe('tesSUCCESS');
      expect(result[0].json.delivered_amount).toBe('1000000');
      const submitCall = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(submitCall.method).toBe('POST');
      expect(submitCall.url).toBe('https://api.example.com/');
      expect(submitCall.body).toEqual({ method: 'submit', params: [{ tx_blob: 'ABCDEF0123', fail_hard: false, api_version: 2 }] });
    });

    it('autofills, signs and submits transaction JSON', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ baseUrl: 'https://api.example.com', seed: 'sTestSeed' });
      const sign = jest.fn().mockReturnValue({ tx_blob: 'DEADBEEF', hash: HASH });
      (Wallet.fromSeed as jest.Mock).mockReturnValue({ classicAddress: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh', sign });
      params = {
        operation: 'submit',
        submitMode: 'txJson',
        txJson: '{"TransactionType":"Payment","Destination":"rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe","Amount":"1.5"}',
        autofill: true,
        convertXrpToDrops: true,
        lastLedgerOffset: 20,
        maxFeeDrops: 2000000,
        waitForValidation: false,
      };
      mockRpc({
        account_info: { result: { status: 'success', account_data: { Sequence: 5 } } },
        fee: { result: { status: 'success', drops: { base_fee: '10', open_ledger_fee: '12' } } },
        ledger_current: { result: { status: 'success', ledger_current_index: 100 } },
        submit: { result: { status: 'success', engine_result: 'tesSUCCESS', tx_json: { hash: HASH } } },
      });
      const result = await run();
      expect(sign).toHaveBeenCalledWith(
        expect.objectContaining({
          Account: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
          Amount: '1500000',
          Sequence: 5,
          Fee: '12',
          LastLedgerSequence: 120,
        }),
      );
      expect(result[0].json.engine_result).toBe('tesSUCCESS');
      expect(result[0].json.validation).toBeUndefined();
    });

    it('throws on an XRPL error response', async () => {
      params = { operation: 'submit', submitMode: 'txBlob', tx_blob: 'ABCDEF', waitForValidation: false };
      mockRpc({ submit: { result: { status: 'error', error: 'invalidTransaction', error_message: 'Invalid signature.' } } });
      await expect(run()).rejects.toThrow('invalidTransaction');
    });

    it('returns error json when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      params = { operation: 'submit', submitMode: 'txBlob', tx_blob: 'not-hex', waitForValidation: false };
      const result = await run();
      expect(result[0].json.error).toContain('tx_blob');
    });
  });

  describe('submitMultisigned', () => {
    it('submits a multisigned transaction', async () => {
      params = {
        operation: 'submitMultisigned',
        tx_json: { TransactionType: 'Payment', Account: 'rA', SigningPubKey: '', Signers: [{ Signer: { Account: 'rB', SigningPubKey: '02AB', TxnSignature: '3045' } }] },
        fail_hard: false,
      };
      mockRpc({ submit_multisigned: { result: { status: 'success', engine_result: 'tesSUCCESS', tx_json: { hash: HASH } } } });
      const result = await run();
      expect(result[0].json.hash).toBe(HASH);
      expect(result[0].json.preliminary.resultCategory).toBe('success');
      const body = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body;
      expect(body.method).toBe('submit_multisigned');
    });

    it('rejects a transaction without Signers', async () => {
      params = { operation: 'submitMultisigned', tx_json: '{"TransactionType":"Payment","Account":"rA"}' };
      await expect(run()).rejects.toThrow('Signers');
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });
  });

  describe('get', () => {
    it('gets a transaction by hash', async () => {
      params = { operation: 'get', lookupBy: 'hash', transaction: HASH, getOptions: {} };
      mockRpc({ tx: { result: { status: 'success', validated: true, hash: HASH, ledger_index: 50, meta: { TransactionResult: 'tecPATH_DRY' }, tx_json: {} } } });
      const result = await run();
      expect(result[0].json.TransactionResult).toBe('tecPATH_DRY');
      expect(result[0].json.resultClassification.feeClaimed).toBe(true);
      const sent = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(sent).toEqual({ api_version: 2, binary: false, transaction: HASH });
    });

    it('throws when the transaction is not found', async () => {
      params = { operation: 'get', lookupBy: 'hash', transaction: HASH, getOptions: {} };
      mockRpc({ tx: { result: { status: 'error', error: 'txnNotFound', error_message: 'Transaction not found.' } } });
      await expect(run()).rejects.toThrow('txnNotFound');
    });
  });

  describe('getAll', () => {
    it('lists transactions and filters by TransactionType', async () => {
      params = {
        operation: 'getAll',
        account: 'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn',
        returnAll: false,
        limit: 10,
        transactionTypes: ['Payment'],
        splitIntoItems: true,
        getAllOptions: {},
      };
      mockRpc({
        account_tx: {
          result: {
            status: 'success',
            transactions: [
              { hash: 'A', validated: true, tx_json: { TransactionType: 'Payment' } },
              { hash: 'B', validated: true, tx_json: { TransactionType: 'OfferCreate' } },
            ],
            marker: { ledger: 1, seq: 2 },
          },
        },
      });
      const result = await run();
      expect(result).toHaveLength(1);
      expect(result[0].json.hash).toBe('A');
      const sent = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(sent.limit).toBe(10);
      expect(sent.ledger_index_min).toBe(-1);
    });

    it('throws on account not found', async () => {
      params = { operation: 'getAll', account: 'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn', returnAll: false, limit: 10, getAllOptions: {} };
      mockRpc({ account_tx: { result: { status: 'error', error: 'actNotFound', error_message: 'Account not found.' } } });
      await expect(run()).rejects.toThrow('actNotFound');
    });
  });

  describe('getFromLedger', () => {
    it('gets a transaction from a validated ledger', async () => {
      params = { operation: 'getFromLedger', tx_hash: HASH, ledger_index: '348734', ledger_hash: '' };
      mockRpc({ transaction_entry: { result: { status: 'success', ledger_index: 348734, metadata: { TransactionResult: 'tesSUCCESS' }, tx_json: {} } } });
      const result = await run();
      expect(result[0].json.TransactionResult).toBe('tesSUCCESS');
      const sent = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].body.params[0];
      expect(sent.ledger_index).toBe(348734);
    });

    it('throws on an XRPL error', async () => {
      params = { operation: 'getFromLedger', tx_hash: HASH, ledger_index: 'validated', ledger_hash: '' };
      mockRpc({ transaction_entry: { result: { status: 'error', error: 'transactionNotFound', error_message: 'Transaction not found.' } } });
      await expect(run()).rejects.toThrow('transactionNotFound');
    });
  });

  describe('getFee', () => {
    it('returns fee data with XRP values', async () => {
      params = { operation: 'getFee', addXrpValues: true };
      mockRpc({ fee: { result: { status: 'success', drops: { base_fee: '10', median_fee: '5000', open_ledger_fee: '1500000' }, current_queue_size: '0' } } });
      const result = await run();
      expect(result[0].json.drops.base_fee).toBe('10');
      expect(result[0].json.xrp.base_fee).toBe('0.00001');
      expect(result[0].json.xrp.open_ledger_fee).toBe('1.5');
    });

    it('throws when the HTTP request fails', async () => {
      params = { operation: 'getFee' };
      mockExecuteFunctions.helpers.httpRequest.mockRejectedValue(new Error('ECONNREFUSED'));
      await expect(run()).rejects.toThrow('ECONNREFUSED');
    });
  });

  describe('waitForValidation', () => {
    it('polls until the transaction is validated', async () => {
      params = { operation: 'waitForValidation', hash: HASH, timeoutSeconds: 10, pollIntervalMs: 100 };
      let calls = 0;
      mockRpc({
        tx: () => {
          calls++;
          if (calls === 1) {
            return { result: { status: 'error', error: 'txnNotFound', error_message: 'Transaction not found.' } };
          }
          return { result: { status: 'success', validated: true, ledger_index: 77, meta: { TransactionResult: 'tesSUCCESS' }, tx_json: { LastLedgerSequence: 100 } } };
        },
      });
      const result = await run();
      expect(result[0].json.status).toBe('validated');
      expect(result[0].json.TransactionResult).toBe('tesSUCCESS');
      expect(result[0].json.attempts).toBe(2);
    });

    it('returns a timeout status when not validated in time', async () => {
      params = { operation: 'waitForValidation', hash: HASH, timeoutSeconds: 0, pollIntervalMs: 100 };
      mockRpc({ tx: { result: { status: 'error', error: 'txnNotFound', error_message: 'Transaction not found.' } } });
      const result = await run();
      expect(result[0].json.status).toBe('timeout');
      expect(result[0].json.validated).toBe(false);
    });

    it('throws on an invalid hash', async () => {
      params = { operation: 'waitForValidation', hash: 'xyz', timeoutSeconds: 1, pollIntervalMs: 100 };
      await expect(run()).rejects.toThrow('Invalid transaction hash');
    });
  });
});

describe('Ledger Resource', () => {
  let mockExecuteFunctions: any;

  const setParams = (params: Record<string, any>) => {
    mockExecuteFunctions.getNodeParameter.mockImplementation((name: string, _i: number, fallback?: any) =>
      Object.prototype.hasOwnProperty.call(params, name) ? params[name] : fallback,
    );
  };

  const run = async () => executeLedgerOperations.call(mockExecuteFunctions, [{ json: {} }]);

  const lastBody = () => {
    const calls = mockExecuteFunctions.helpers.httpRequest.mock.calls;
    return calls[calls.length - 1][0].body;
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

  describe('get', () => {
    it('requests the validated ledger with options and api_version 2', async () => {
      setParams({ operation: 'get', ledgerSelector: 'validated', ledgerGetOptions: { transactions: true, expand: true } });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', ledger_index: 100, ledger: { ledger_hash: 'ABC' }, validated: true },
      });
      const result = await run();
      const opts = mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0];
      expect(opts.method).toBe('POST');
      expect(opts.url).toBe('https://api.example.com/');
      expect(opts.body.method).toBe('ledger');
      expect(opts.body.params[0]).toMatchObject({ ledger_index: 'validated', transactions: true, expand: true, api_version: 2 });
      expect(result[0].json.ledger_index).toBe(100);
    });

    it('uses a specific ledger hash', async () => {
      const hash = 'A'.repeat(64);
      setParams({ operation: 'get', ledgerSelector: 'hash', ledgerSpecificHash: hash.toLowerCase(), ledgerGetOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'success' } });
      await run();
      expect(lastBody().params[0].ledger_hash).toBe(hash);
      expect(lastBody().params[0].ledger_index).toBeUndefined();
    });

    it('throws on an error body returned with HTTP 200', async () => {
      setParams({ operation: 'get', ledgerSelector: 'index', ledgerSpecificIndex: 5, ledgerGetOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'error', error: 'lgrNotFound', error_message: 'ledgerNotFound' },
      });
      await expect(run()).rejects.toThrow(/lgrNotFound/);
    });

    it('rejects queue when the ledger is not current', async () => {
      setParams({ operation: 'get', ledgerSelector: 'validated', ledgerGetOptions: { queue: true } });
      await expect(run()).rejects.toThrow(/Include Queue/);
      expect(mockExecuteFunctions.helpers.httpRequest).not.toHaveBeenCalled();
    });

    it('returns an error item when continueOnFail is enabled', async () => {
      mockExecuteFunctions.continueOnFail.mockReturnValue(true);
      setParams({ operation: 'get', ledgerSelector: 'validated', ledgerGetOptions: {} });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'error', error: 'noNetwork' } });
      const result = await run();
      expect(result[0].json.error).toMatch(/noNetwork/);
    });
  });

  describe('getLatestClosed', () => {
    it('calls ledger_closed', async () => {
      setParams({ operation: 'getLatestClosed' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', ledger_hash: 'ABC', ledger_index: 200 },
      });
      const result = await run();
      expect(lastBody().method).toBe('ledger_closed');
      expect(result[0].json.ledger_index).toBe(200);
    });

    it('wraps HTTP failures', async () => {
      setParams({ operation: 'getLatestClosed' });
      mockExecuteFunctions.helpers.httpRequest.mockRejectedValue(new Error('connect ECONNREFUSED'));
      await expect(run()).rejects.toThrow(/ECONNREFUSED/);
    });
  });

  describe('getCurrentIndex', () => {
    it('calls ledger_current', async () => {
      setParams({ operation: 'getCurrentIndex' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'success', ledger_current_index: 201 } });
      const result = await run();
      expect(lastBody().method).toBe('ledger_current');
      expect(result[0].json.ledger_current_index).toBe(201);
    });

    it('throws on a server error', async () => {
      setParams({ operation: 'getCurrentIndex' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'error', error: 'noCurrent' } });
      await expect(run()).rejects.toThrow(/noCurrent/);
    });
  });

  describe('getAll', () => {
    it('returns a single page with marker and type filter', async () => {
      setParams({
        operation: 'getAll',
        ledgerSelector: 'validated',
        ledgerDataReturnAll: false,
        ledgerDataLimit: 10,
        ledgerDataMarker: 'abc',
        ledgerDataType: 'offer',
        ledgerDataBinary: false,
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', ledger_index: 50, state: [{ LedgerEntryType: 'Offer' }], marker: 'next' },
      });
      const result = await run();
      expect(lastBody().method).toBe('ledger_data');
      expect(lastBody().params[0]).toMatchObject({ limit: 10, marker: 'abc', type: 'offer', ledger_index: 'validated' });
      expect(result[0].json.marker).toBe('next');
    });

    it('pages automatically and pins the ledger hash', async () => {
      setParams({
        operation: 'getAll',
        ledgerSelector: 'validated',
        ledgerDataReturnAll: true,
        ledgerDataPageSize: 2,
        ledgerDataMaxObjects: 0,
        ledgerDataType: '',
        ledgerDataBinary: false,
      });
      mockExecuteFunctions.helpers.httpRequest
        .mockResolvedValueOnce({
          result: { status: 'success', ledger_hash: 'HASH1', ledger_index: 100, state: [{ a: 1 }, { a: 2 }], marker: 'm1' },
        })
        .mockResolvedValueOnce({ result: { status: 'success', ledger_hash: 'HASH1', ledger_index: 100, state: [{ a: 3 }] } });
      const result = await run();
      expect(result).toHaveLength(3);
      const second = mockExecuteFunctions.helpers.httpRequest.mock.calls[1][0].body.params[0];
      expect(second.ledger_hash).toBe('HASH1');
      expect(second.ledger_index).toBeUndefined();
      expect(second.marker).toBe('m1');
    });

    it('stops at Max Objects', async () => {
      setParams({
        operation: 'getAll',
        ledgerSelector: 'validated',
        ledgerDataReturnAll: true,
        ledgerDataPageSize: 2,
        ledgerDataMaxObjects: 1,
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', ledger_index: 100, state: [{ a: 1 }, { a: 2 }], marker: 'm1' },
      });
      const result = await run();
      expect(result).toHaveLength(1);
      expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledTimes(1);
    });

    it('throws on an error body', async () => {
      setParams({ operation: 'getAll', ledgerSelector: 'validated', ledgerDataReturnAll: false, ledgerDataLimit: 5 });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'error', error: 'tooBusy' } });
      await expect(run()).rejects.toThrow(/tooBusy/);
    });
  });

  describe('getEntry', () => {
    it('gets an account_root entry', async () => {
      setParams({
        operation: 'getEntry',
        entryType: 'account_root',
        entryAccount: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
        ledgerSelector: 'validated',
        entryBinary: false,
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', node: { LedgerEntryType: 'AccountRoot' }, index: 'X' },
      });
      const result = await run();
      expect(lastBody().method).toBe('ledger_entry');
      expect(lastBody().params[0]).toMatchObject({
        account_root: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
        ledger_index: 'validated',
        api_version: 2,
      });
      expect(result[0].json.node.LedgerEntryType).toBe('AccountRoot');
    });

    it('hex-encodes long currency codes for ripple_state', async () => {
      setParams({
        operation: 'getEntry',
        entryType: 'ripple_state',
        entryAccountA: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
        entryAccountB: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
        entryCurrency: 'SOLO',
        ledgerSelector: 'validated',
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'success', node: {} } });
      await run();
      expect(lastBody().params[0].ripple_state.currency).toBe('534F4C4F' + '0'.repeat(32));
    });

    it('builds an amm selector with an XRP asset', async () => {
      setParams({
        operation: 'getEntry',
        entryType: 'amm',
        entryAsset1Currency: 'XRP',
        entryAsset1Issuer: '',
        entryAsset2Currency: 'USD',
        entryAsset2Issuer: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
        ledgerSelector: 'validated',
      });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'success', node: {} } });
      await run();
      expect(lastBody().params[0].amm).toEqual({
        asset: { currency: 'XRP' },
        asset2: { currency: 'USD', issuer: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh' },
      });
    });

    it('rejects an invalid address', async () => {
      setParams({ operation: 'getEntry', entryType: 'account_root', entryAccount: 'notAnAddress', ledgerSelector: 'validated' });
      await expect(run()).rejects.toThrow(/classic XRPL address/);
    });

    it('throws entryNotFound from the server', async () => {
      setParams({ operation: 'getEntry', entryType: 'index', entryIndex: 'B'.repeat(64), ledgerSelector: 'validated' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'error', error: 'entryNotFound', error_message: 'Entry not found.' },
      });
      await expect(run()).rejects.toThrow(/entryNotFound/);
    });
  });

  describe('getServerInfo', () => {
    it('calls server_info with counters', async () => {
      setParams({ operation: 'getServerInfo', serverInfoCounters: true });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', info: { validated_ledger: { reserve_base_xrp: 1, reserve_inc_xrp: 0.2 } } },
      });
      const result = await run();
      expect(lastBody().method).toBe('server_info');
      expect(lastBody().params[0].counters).toBe(true);
      expect(result[0].json.info.validated_ledger.reserve_base_xrp).toBe(1);
    });

    it('resolves the network URL from credentials', async () => {
      mockExecuteFunctions.getCredentials.mockResolvedValue({ network: 'testnet' });
      setParams({ operation: 'getServerInfo', serverInfoCounters: false });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'success', info: {} } });
      await run();
      expect(mockExecuteFunctions.helpers.httpRequest.mock.calls[0][0].url).toBe('https://s.altnet.rippletest.net:51234/');
    });

    it('throws on a server error', async () => {
      setParams({ operation: 'getServerInfo' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'error', error: 'slowDown' } });
      await expect(run()).rejects.toThrow(/slowDown/);
    });
  });

  describe('getServerState', () => {
    it('calls server_state', async () => {
      setParams({ operation: 'getServerState' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', state: { validated_ledger: { reserve_base: 1000000 } } },
      });
      const result = await run();
      expect(lastBody().method).toBe('server_state');
      expect(result[0].json.state.validated_ledger.reserve_base).toBe(1000000);
    });

    it('throws on HTTP failure', async () => {
      setParams({ operation: 'getServerState' });
      mockExecuteFunctions.helpers.httpRequest.mockRejectedValue(Object.assign(new Error('Service Unavailable'), { httpCode: '503' }));
      await expect(run()).rejects.toThrow(/HTTP 503/);
    });
  });

  describe('getAmendments', () => {
    it('calls feature with a name', async () => {
      setParams({ operation: 'getAmendments', amendmentFeature: 'AMM' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({
        result: { status: 'success', ABC: { name: 'AMM', enabled: true } },
      });
      const result = await run();
      expect(lastBody().method).toBe('feature');
      expect(lastBody().params[0].feature).toBe('AMM');
      expect(result[0].json.ABC.enabled).toBe(true);
    });

    it('lists all amendments when no feature is given', async () => {
      setParams({ operation: 'getAmendments', amendmentFeature: '' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'success', features: {} } });
      await run();
      expect(lastBody().params[0].feature).toBeUndefined();
    });

    it('throws on a server error', async () => {
      setParams({ operation: 'getAmendments', amendmentFeature: 'Unknown' });
      mockExecuteFunctions.helpers.httpRequest.mockResolvedValue({ result: { status: 'error', error: 'badFeature' } });
      await expect(run()).rejects.toThrow(/badFeature/);
    });
  });

  it('throws on an unknown operation', async () => {
    setParams({ operation: 'nope' });
    await expect(run()).rejects.toThrow(/Unknown operation/);
  });
});
});
