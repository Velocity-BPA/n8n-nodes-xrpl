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

import {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  NodeOperationError,
  NodeApiError,
} from 'n8n-workflow';

import { Wallet } from 'xrpl';
import { createHash } from 'crypto';

/**
 * The resource sections below read the credential under different field names.
 * The credential itself has: network, customServerUrl, customHeaders, walletSeed, algorithm.
 * This maps those real fields onto every name the sections use, so the custom server
 * and the wallet seed work in all of them. See test/CredentialFields.test.ts.
 */
export function xrplNormalizeCredentials(raw: any): any {
	const c: any = { ...(raw || {}) };
	const seed = typeof c.walletSeed === 'string' ? c.walletSeed.trim() : '';
	if (seed) {
		for (const key of ['seed', 'secret', 'familySeed']) {
			if (!c[key]) c[key] = seed;
		}
	}
	const custom = typeof c.customServerUrl === 'string' ? c.customServerUrl.trim() : '';
	if (c.network === 'custom' && custom) {
		for (const key of ['customUrl', 'url', 'serverUrl', 'baseUrl']) {
			if (!c[key]) c[key] = custom;
		}
	}
	return c;
}

export class XRPL implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'XRPL',
    name: 'xrpl',
    icon: 'file:xrpl.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Interact with the XRPL API',
    defaults: {
      name: 'XRPL',
    },
    inputs: ['main'] as any,
    outputs: ['main'] as any,
    credentials: [
      {
        name: 'xrplApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'Account',
            value: 'account',
          },
          {
            name: 'Payment',
            value: 'payment',
          },
          {
            name: 'TrustLine',
            value: 'trustLine',
          },
          {
            name: 'Offer',
            value: 'offer',
          },
          {
            name: 'NFToken',
            value: 'nFToken',
          },
          {
            name: 'Escrow',
            value: 'escrow',
          },
          {
            name: 'Transaction',
            value: 'transaction',
          },
          {
            name: 'Ledger',
            value: 'ledger',
          }
        ],
        default: 'account',
      },
{
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['account'] } },
	options: [
		{
			name: 'Check Deposit Authorized',
			value: 'checkDepositAuthorized',
			description: 'Check whether a source account may deliver funds to a destination that uses DepositAuth',
			action: 'Check deposit authorization',
		},
		{
			name: 'Check Rippling',
			value: 'checkRippling',
			description: "Compare the account's rippling settings against recommended gateway or user settings, with suggested fix transactions",
			action: 'Check rippling settings',
		},
		{
			name: 'Delete',
			value: 'delete',
			description: 'Delete the account (AccountDelete) and send the remaining XRP to a destination. Costs one owner reserve as fee.',
			action: 'Delete an account',
		},
		{
			name: 'Get',
			value: 'get',
			description: 'Get account root data (Balance in drops, Sequence, Flags, OwnerCount), with optional queue data and signer lists',
			action: 'Get an account',
		},
		{
			name: 'Get Currencies',
			value: 'getCurrencies',
			description: 'List currencies the account can send and receive based on its trust lines',
			action: 'Get account currencies',
		},
		{
			name: 'Get Issuer Balances',
			value: 'getIssuerBalances',
			description: 'Get total obligations issued by an issuing account, excluding hot wallets',
			action: 'Get issuer balances',
		},
		{
			name: 'Get Objects',
			value: 'getObjects',
			description: 'List ledger objects owned by the account, with an optional type filter',
			action: 'Get account objects',
		},
		{
			name: 'Update',
			value: 'update',
			description: 'Change account settings with an AccountSet transaction (flags, Domain, EmailHash, TransferRate, TickSize, etc.). Signed locally.',
			action: 'Update account settings',
		},
	],
	default: 'get',
},
{
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: { show: { resource: ['payment'] } },
  options: [
    {
      name: 'Cancel Check',
      value: 'cancelCheck',
      description: 'Cancel an uncashed Check (CheckCancel transaction)',
      action: 'Cancel a check',
    },
    {
      name: 'Cash Check',
      value: 'cashCheck',
      description: 'Cash a Check for an exact amount or a minimum delivered amount (CheckCash transaction)',
      action: 'Cash a check',
    },
    {
      name: 'Create',
      value: 'create',
      description: 'Send XRP, an issued token or an MPT (Payment transaction). The transaction is autofilled, signed locally and submitted.',
      action: 'Create a payment',
    },
    {
      name: 'Create Check',
      value: 'createCheck',
      description: 'Create a deferred payment (Check) that the destination can cash later (CheckCreate transaction)',
      action: 'Create a check',
    },
    {
      name: 'Find Path',
      value: 'findPath',
      description: 'Find paths and source amounts for a cross-currency payment (ripple_path_find)',
      action: 'Find payment paths',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get a payment by transaction hash, including the delivered amount and final result',
      action: 'Get a payment',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: 'List payments sent and received by an account',
      action: 'Get many payments',
    },
  ],
  default: 'create',
},
{
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: { show: { resource: ['trustLine'] } },
  options: [
    {
      name: 'Create',
      value: 'create',
      description: 'Create a trust line to an issuer for a currency with a limit (TrustSet)',
      action: 'Create a trust line',
    },
    {
      name: 'Delete',
      value: 'delete',
      description: 'Remove a trust line by setting its limit to 0 and returning it to the default state. The balance must be 0.',
      action: 'Delete a trust line',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get a single trust line (RippleState) object between two accounts for a currency',
      action: 'Get a trust line',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: "List an account's trust lines (balance, limit, limit_peer, no_ripple, freeze, authorized)",
      action: 'Get many trust lines',
    },
    {
      name: 'Update',
      value: 'update',
      description: 'Change the limit, rippling, freeze or authorization flags of an existing trust line (TrustSet)',
      action: 'Update a trust line',
    },
  ],
  default: 'create',
},
{
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['offer'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			description: 'Place an offer on the XRPL DEX to trade TakerGets for TakerPays (OfferCreate)',
			action: 'Create an offer',
		},
		{
			name: 'Delete',
			value: 'delete',
			description: 'Cancel an open offer by its sequence number (OfferCancel)',
			action: 'Delete an offer',
		},
		{
			name: 'Get',
			value: 'get',
			description: 'Get a single Offer ledger object by owner and sequence, or by ledger object ID',
			action: 'Get an offer',
		},
		{
			name: 'Get Book Changes',
			value: 'getBookChanges',
			description: 'Get OHLC-style order book changes in a given ledger',
			action: 'Get order book changes',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			description: "List an account's open offers",
			action: 'Get many offers',
		},
		{
			name: 'Get Order Book',
			value: 'getOrderBook',
			description: 'Get the order book for a currency pair, including funded amounts',
			action: 'Get an order book',
		},
		{
			name: 'Update',
			value: 'update',
			description: 'Atomically replace an existing offer (OfferCreate with OfferSequence)',
			action: 'Update an offer',
		},
	],
	default: 'create',
},
{
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['nFToken'] } },
	options: [
		{
			name: 'Accept Offer',
			value: 'acceptOffer',
			description: 'Accept an NFT buy or sell offer, or broker a matching pair of offers (NFTokenAcceptOffer)',
			action: 'Accept an NFT offer',
		},
		{
			name: 'Burn',
			value: 'delete',
			description: 'Burn an NFT. Allowed for the owner, or for the issuer if the NFT is burnable (NFTokenBurn)',
			action: 'Burn an NFT',
		},
		{
			name: 'Cancel Offer',
			value: 'cancelOffer',
			description: 'Cancel one or more NFT offers (NFTokenCancelOffer)',
			action: 'Cancel NFT offers',
		},
		{
			name: 'Create Offer',
			value: 'createOffer',
			description: 'Create a sell offer or a buy offer for an NFT (NFTokenCreateOffer)',
			action: 'Create an NFT offer',
		},
		{
			name: 'Get',
			value: 'get',
			description: 'Get NFT details such as owner, issuer, URI, flags and burn status (nft_info, Clio only)',
			action: 'Get an NFT',
		},
		{
			name: 'Get Buy Offers',
			value: 'getBuyOffers',
			description: 'List buy offers for an NFT (nft_buy_offers)',
			action: 'Get buy offers for an NFT',
		},
		{
			name: 'Get by Issuer',
			value: 'getByIssuer',
			description: 'List NFTs minted by an issuer, optionally filtered by taxon (nfts_by_issuer, Clio only)',
			action: 'Get NFTs by issuer',
		},
		{
			name: 'Get History',
			value: 'getHistory',
			description: 'Get the transaction history of an NFT (nft_history, Clio only)',
			action: 'Get NFT history',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			description: 'List NFTs owned by an account (account_nfts)',
			action: 'Get many NFTs owned by an account',
		},
		{
			name: 'Get Sell Offers',
			value: 'getSellOffers',
			description: 'List sell offers for an NFT (nft_sell_offers)',
			action: 'Get sell offers for an NFT',
		},
		{
			name: 'Mint',
			value: 'create',
			description: 'Mint a new NFT (NFTokenMint). The NFTokenID is read from the validated transaction metadata.',
			action: 'Mint an NFT',
		},
		{
			name: 'Update',
			value: 'update',
			description: 'Update the URI of a mutable NFT (NFTokenModify, requires the DynamicNFT amendment)',
			action: 'Update an NFT',
		},
	],
	default: 'create',
},
{
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: { show: { resource: ['escrow'] } },
  options: [
    {
      name: 'Cancel',
      value: 'delete',
      description: 'Return escrowed funds to the owner after CancelAfter has passed (EscrowCancel)',
      action: 'Cancel an escrow',
    },
    {
      name: 'Create',
      value: 'create',
      description: 'Lock XRP, tokens or MPTs for a destination until a time and/or crypto-condition is met (EscrowCreate)',
      action: 'Create an escrow',
    },
    {
      name: 'Finish',
      value: 'finish',
      description: 'Release escrowed funds to the destination (EscrowFinish)',
      action: 'Finish an escrow',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get a single Escrow ledger object by owner and sequence, or by ledger object ID',
      action: 'Get an escrow',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: 'List escrows where the account is the sender or the destination',
      action: 'Get many escrows',
    },
  ],
  default: 'create',
},
{
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: { show: { resource: ['transaction'] } },
  options: [
    {
      name: 'Get',
      value: 'get',
      description: 'Get a transaction by hash or CTID, including validated flag, meta, TransactionResult and ledger_index',
      action: 'Get a transaction',
    },
    {
      name: 'Get Fee',
      value: 'getFee',
      description: 'Get the current transaction cost in drops (base, median and open ledger fee) and queue state',
      action: 'Get current transaction fee',
    },
    {
      name: 'Get From Ledger',
      value: 'getFromLedger',
      description: 'Get a transaction from a specific validated ledger',
      action: 'Get a transaction from a ledger',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: "List an account's transaction history with pagination and optional TransactionType filter",
      action: 'Get many transactions for an account',
    },
    {
      name: 'Submit',
      value: 'submit',
      description: 'Submit a pre-signed tx_blob, or sign transaction JSON locally with the credential seed and submit it',
      action: 'Submit a transaction',
    },
    {
      name: 'Submit Multisigned',
      value: 'submitMultisigned',
      description: 'Submit a multi-signed transaction that includes a Signers array',
      action: 'Submit a multisigned transaction',
    },
    {
      name: 'Wait for Validation',
      value: 'waitForValidation',
      description: 'Poll a transaction until it is validated or its LastLedgerSequence has passed, then return the final result',
      action: 'Wait for transaction validation',
    },
  ],
  default: 'submit',
},
{
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: { show: { resource: ['ledger'] } },
  options: [
    {
      name: 'Get',
      value: 'get',
      description: 'Get a ledger header, optionally with transactions or expanded data (ledger)',
      action: 'Get a ledger',
    },
    {
      name: 'Get Latest Closed',
      value: 'getLatestClosed',
      description: 'Get the index and hash of the most recently closed ledger (ledger_closed)',
      action: 'Get the latest closed ledger',
    },
    {
      name: 'Get Current Index',
      value: 'getCurrentIndex',
      description: 'Get the index of the in-progress (open) ledger (ledger_current)',
      action: 'Get the current ledger index',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: 'Page through ledger state objects with an optional type filter (ledger_data). This call is expensive.',
      action: 'Get many ledger state objects',
    },
    {
      name: 'Get Entry',
      value: 'getEntry',
      description: 'Get a single ledger object by index or by typed selector (ledger_entry)',
      action: 'Get a ledger entry',
    },
    {
      name: 'Get Server Info',
      value: 'getServerInfo',
      description: 'Get server and network status, reserves, fees, load and versions (server_info)',
      action: 'Get server info',
    },
    {
      name: 'Get Server State',
      value: 'getServerState',
      description: 'Get machine-readable server state with reserves and fees in drops (server_state)',
      action: 'Get server state',
    },
    {
      name: 'Get Amendments',
      value: 'getAmendments',
      description: 'List known amendments and whether they are enabled (feature)',
      action: 'Get amendments',
    },
  ],
  default: 'get',
},
{
	displayName: 'Account Address',
	name: 'account',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
	description: 'Classic XRPL address (starting with "r") of the account',
	displayOptions: {
		show: {
			resource: ['account'],
			operation: ['get', 'getObjects', 'getCurrencies', 'getIssuerBalances', 'checkRippling'],
		},
	},
},
{
	displayName: 'Source Account',
	name: 'sourceAccount',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
	description: 'Address of the account that would send the funds',
	displayOptions: { show: { resource: ['account'], operation: ['checkDepositAuthorized'] } },
},
{
	displayName: 'Destination Account',
	name: 'destinationAccount',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
	description: 'Address of the account that would receive the funds',
	displayOptions: { show: { resource: ['account'], operation: ['checkDepositAuthorized'] } },
},
{
	displayName: 'Credential IDs',
	name: 'depositCredentials',
	type: 'string',
	default: '',
	placeholder: 'A182EFBD154C9E80195082F86C1C8952FC0760A654B886F61BB0A59803B4387B',
	description: 'Optional comma-separated list of Credential ledger entry IDs (64-character hex) to use for authorization. Requires the Credentials amendment.',
	displayOptions: { show: { resource: ['account'], operation: ['checkDepositAuthorized'] } },
},
{
	displayName: 'Ledger',
	name: 'ledgerIndex',
	type: 'string',
	default: 'validated',
	description: 'Ledger to query: "validated" (default, recommended), "current" (unvalidated), "closed", a ledger sequence number, or a 64-character ledger hash',
	displayOptions: {
		show: {
			resource: ['account'],
			operation: ['get', 'getObjects', 'getCurrencies', 'getIssuerBalances', 'checkRippling', 'checkDepositAuthorized'],
		},
	},
},
{
	displayName: 'Convert Drops to XRP',
	name: 'convertDropsToXrp',
	type: 'boolean',
	default: true,
	description: 'Whether to add a "balanceXrp" field with the balance converted from drops to XRP (1 XRP = 1,000,000 drops)',
	displayOptions: { show: { resource: ['account'], operation: ['get'] } },
},
{
	displayName: 'Options',
	name: 'getOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['account'], operation: ['get'] } },
	options: [
		{
			displayName: 'Include Queue Data',
			name: 'queue',
			type: 'boolean',
			default: false,
			description: 'Whether to include queued transaction data. Forces the ledger to "current".',
		},
		{
			displayName: 'Include Reserve Info',
			name: 'includeReserveInfo',
			type: 'boolean',
			default: false,
			description: 'Whether to read live reserve values from server_info and compute the total reserve and spendable XRP',
		},
		{
			displayName: 'Include Signer Lists',
			name: 'signerLists',
			type: 'boolean',
			default: false,
			description: 'Whether to include the SignerList objects associated with the account',
		},
		{
			displayName: 'Strict',
			name: 'strict',
			type: 'boolean',
			default: true,
			description: 'Whether to accept only a strict address (no public key or other formats)',
		},
	],
},
{
	displayName: 'Object Type',
	name: 'objectType',
	type: 'options',
	default: 'all',
	description: 'Only return ledger objects of this type',
	displayOptions: { show: { resource: ['account'], operation: ['getObjects'] } },
	options: [
		{ name: 'All', value: 'all' },
		{ name: 'AMM', value: 'amm' },
		{ name: 'Check', value: 'check' },
		{ name: 'Deposit Preauth', value: 'deposit_preauth' },
		{ name: 'DID', value: 'did' },
		{ name: 'Escrow', value: 'escrow' },
		{ name: 'MPToken', value: 'mptoken' },
		{ name: 'NFT Offer', value: 'nft_offer' },
		{ name: 'NFT Page', value: 'nft_page' },
		{ name: 'Offer', value: 'offer' },
		{ name: 'Payment Channel', value: 'payment_channel' },
		{ name: 'Signer List', value: 'signer_list' },
		{ name: 'Ticket', value: 'ticket' },
		{ name: 'Trust Line (State)', value: 'state' },
	],
},
{
	displayName: 'Return All',
	name: 'returnAll',
	type: 'boolean',
	default: false,
	description: 'Whether to return all results or only up to a given limit (follows the pagination marker automatically)',
	displayOptions: { show: { resource: ['account'], operation: ['getObjects'] } },
},
{
	displayName: 'Limit',
	name: 'limit',
	type: 'number',
	typeOptions: { minValue: 10, maxValue: 400 },
	default: 50,
	description: 'Max number of results to return',
	displayOptions: { show: { resource: ['account'], operation: ['getObjects'], returnAll: [false] } },
},
{
	displayName: 'Options',
	name: 'objectsOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['account'], operation: ['getObjects'] } },
	options: [
		{
			displayName: 'Deletion Blockers Only',
			name: 'deletionBlockersOnly',
			type: 'boolean',
			default: false,
			description: 'Whether to only return objects that would block deletion of this account',
		},
		{
			displayName: 'Marker',
			name: 'marker',
			type: 'string',
			default: '',
			description: 'Pagination marker returned by a previous call. Must be used with the same ledger.',
		},
	],
},
{
	displayName: 'Hot Wallets',
	name: 'hotWallets',
	type: 'string',
	default: '',
	placeholder: 'rHotWallet1..., rHotWallet2...',
	description: 'Comma-separated list of operational (hot wallet) addresses whose balances are excluded from obligations',
	displayOptions: { show: { resource: ['account'], operation: ['getIssuerBalances'] } },
},
{
	displayName: 'Options',
	name: 'issuerBalancesOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['account'], operation: ['getIssuerBalances'] } },
	options: [
		{
			displayName: 'Strict',
			name: 'strict',
			type: 'boolean',
			default: true,
			description: 'Whether to accept only a strict address (no public key or other formats)',
		},
	],
},
{
	displayName: 'Role',
	name: 'role',
	type: 'options',
	required: true,
	default: 'user',
	description: 'Role the account plays, which determines the recommended settings',
	displayOptions: { show: { resource: ['account'], operation: ['checkRippling'] } },
	options: [
		{ name: 'Gateway', value: 'gateway', description: 'Issuing account: Default Ripple should be enabled, No Ripple disabled' },
		{ name: 'User', value: 'user', description: 'Regular account: Default Ripple disabled, No Ripple enabled on trust lines' },
	],
},
{
	displayName: 'Include Suggested Transactions',
	name: 'includeTransactions',
	type: 'boolean',
	default: true,
	description: 'Whether to include suggested transactions that would fix the detected problems',
	displayOptions: { show: { resource: ['account'], operation: ['checkRippling'] } },
},
{
	displayName: 'Problem Limit',
	name: 'problemLimit',
	type: 'number',
	typeOptions: { minValue: 1, maxValue: 300 },
	default: 300,
	description: 'Maximum number of trust line problems to report',
	displayOptions: { show: { resource: ['account'], operation: ['checkRippling'] } },
},
{
	displayName: 'Set Flag',
	name: 'setFlag',
	type: 'options',
	default: 0,
	description: 'Account flag to enable',
	displayOptions: { show: { resource: ['account'], operation: ['update'] } },
	options: [
		{ name: 'None', value: 0 },
		{ name: 'asfAccountTxnID (5)', value: 5, description: 'Track the ID of the account\'s most recent transaction' },
		{ name: 'asfAllowTrustLineClawback (16)', value: 16, description: 'Allow clawback of issued tokens (only on accounts with no trust lines)' },
		{ name: 'asfAuthorizedNFTokenMinter (10)', value: 10, description: 'Allow another account to mint NFTs for this account (requires NFToken Minter)' },
		{ name: 'asfDefaultRipple (8)', value: 8, description: 'Enable rippling on trust lines by default (recommended for issuers)' },
		{ name: 'asfDepositAuth (9)', value: 9, description: 'Require authorization for incoming payments' },
		{ name: 'asfDisableMaster (4)', value: 4, description: 'Disable the master key pair (requires a regular key or signer list)' },
		{ name: 'asfDisallowIncomingCheck (13)', value: 13, description: 'Block incoming Checks' },
		{ name: 'asfDisallowIncomingNFTokenOffer (12)', value: 12, description: 'Block incoming NFT offers' },
		{ name: 'asfDisallowIncomingPayChan (14)', value: 14, description: 'Block incoming payment channels' },
		{ name: 'asfDisallowIncomingTrustline (15)', value: 15, description: 'Block incoming trust lines' },
		{ name: 'asfDisallowXRP (3)', value: 3, description: 'XRP should not be sent to this account (advisory)' },
		{ name: 'asfGlobalFreeze (7)', value: 7, description: 'Freeze all tokens issued by this account' },
		{ name: 'asfNoFreeze (6)', value: 6, description: 'Permanently give up the ability to freeze trust lines' },
		{ name: 'asfRequireAuth (2)', value: 2, description: 'Require authorization for users to hold this account\'s tokens' },
		{ name: 'asfRequireDest (1)', value: 1, description: 'Require a destination tag for incoming payments' },
	],
},
{
	displayName: 'Clear Flag',
	name: 'clearFlag',
	type: 'options',
	default: 0,
	description: 'Account flag to disable',
	displayOptions: { show: { resource: ['account'], operation: ['update'] } },
	options: [
		{ name: 'None', value: 0 },
		{ name: 'asfAccountTxnID (5)', value: 5 },
		{ name: 'asfAllowTrustLineClawback (16)', value: 16 },
		{ name: 'asfAuthorizedNFTokenMinter (10)', value: 10 },
		{ name: 'asfDefaultRipple (8)', value: 8 },
		{ name: 'asfDepositAuth (9)', value: 9 },
		{ name: 'asfDisableMaster (4)', value: 4 },
		{ name: 'asfDisallowIncomingCheck (13)', value: 13 },
		{ name: 'asfDisallowIncomingNFTokenOffer (12)', value: 12 },
		{ name: 'asfDisallowIncomingPayChan (14)', value: 14 },
		{ name: 'asfDisallowIncomingTrustline (15)', value: 15 },
		{ name: 'asfDisallowXRP (3)', value: 3 },
		{ name: 'asfGlobalFreeze (7)', value: 7 },
		{ name: 'asfNoFreeze (6)', value: 6 },
		{ name: 'asfRequireAuth (2)', value: 2 },
		{ name: 'asfRequireDest (1)', value: 1 },
	],
},
{
	displayName: 'Update Fields',
	name: 'updateFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: { show: { resource: ['account'], operation: ['update'] } },
	options: [
		{
			displayName: 'Domain',
			name: 'domain',
			type: 'string',
			default: '',
			placeholder: 'example.com',
			description: 'Domain that owns this account, as plain text (automatically hex-encoded). Leave empty to clear the domain.',
		},
		{
			displayName: 'Email Hash',
			name: 'emailHash',
			type: 'string',
			default: '',
			description: 'Either a 32-character hex MD5 hash or an email address (hashed automatically, used for Gravatar). Leave empty to clear.',
		},
		{
			displayName: 'Message Key',
			name: 'messageKey',
			type: 'string',
			default: '',
			description: 'Public key (66 hex characters) for sending encrypted messages to this account. Leave empty to clear.',
		},
		{
			displayName: 'NFToken Minter',
			name: 'nfTokenMinter',
			type: 'string',
			default: '',
			description: 'Address allowed to mint NFTs on behalf of this account. Requires Set Flag asfAuthorizedNFTokenMinter (10).',
		},
		{
			displayName: 'Tick Size',
			name: 'tickSize',
			type: 'number',
			typeOptions: { minValue: 0, maxValue: 15 },
			default: 0,
			description: 'Significant digits for exchange rates of offers involving this issuer\'s tokens. Valid values are 3-15, or 0 to clear.',
		},
		{
			displayName: 'Transfer Rate',
			name: 'transferRate',
			type: 'number',
			default: 1000000000,
			description: 'Fee charged on transfers of issued tokens, in billionths: 1000000000 = 0%, 1005000000 = 0.5%, max 2000000000 = 100%. Use 0 to clear.',
		},
	],
},
{
	displayName: 'Destination',
	name: 'destination',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
	description: 'Funded account that receives the remaining XRP of the deleted account',
	displayOptions: { show: { resource: ['account'], operation: ['delete'] } },
},
{
	displayName: 'Options',
	name: 'deleteOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['account'], operation: ['delete'] } },
	options: [
		{
			displayName: 'Check Deletion Blockers',
			name: 'checkDeletionBlockers',
			type: 'boolean',
			default: true,
			description: 'Whether to check for objects that block deletion before submitting (avoids paying the high AccountDelete fee for a failing transaction)',
		},
		{
			displayName: 'Destination Tag',
			name: 'destinationTag',
			type: 'number',
			typeOptions: { minValue: 0, maxValue: 4294967295 },
			default: 0,
			description: 'Destination tag to identify the recipient (required by many exchanges)',
		},
	],
},
{
	displayName: 'Wait for Validation',
	name: 'waitForValidation',
	type: 'boolean',
	default: true,
	description: 'Whether to poll until the transaction is included in a validated ledger and return the final result. If disabled, only the preliminary submit result is returned.',
	displayOptions: { show: { resource: ['account'], operation: ['update', 'delete'] } },
},
{
	displayName: 'Transaction Options',
	name: 'transactionOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['account'], operation: ['update', 'delete'] } },
	options: [
		{
			displayName: 'Last Ledger Offset',
			name: 'ledgerOffset',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 20,
			description: 'LastLedgerSequence is set to the current ledger index plus this value',
		},
		{
			displayName: 'Max Fee (Drops)',
			name: 'maxFeeDrops',
			type: 'number',
			typeOptions: { minValue: 0 },
			default: 0,
			description: 'Upper limit for the auto-calculated fee in drops (0 = no limit). Ignored for AccountDelete, which always costs one owner reserve.',
		},
		{
			displayName: 'Validation Timeout (Seconds)',
			name: 'validationTimeout',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 30,
			description: 'How long to wait for validation before returning a pending status',
		},
	],
},
{
  displayName: 'Destination',
  name: 'destination',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
  description: 'Classic address of the account that receives the payment or check',
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'createCheck'] } },
},
{
  displayName: 'Amount Type',
  name: 'amountType',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp', description: 'Native XRP' },
    { name: 'Issued Token', value: 'issued', description: 'A token issued by an account (trust line)' },
    { name: 'MPT', value: 'mpt', description: 'A Multi-Purpose Token' },
  ],
  description: 'What kind of asset to send',
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
},
{
  displayName: 'XRP Unit',
  name: 'xrpUnit',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp', description: 'Amount is in XRP and will be converted to drops (1 XRP = 1,000,000 drops)' },
    { name: 'Drops', value: 'drops', description: 'Amount is already in drops' },
  ],
  displayOptions: { show: { resource: ['payment'], operation: ['create'], amountType: ['xrp'] } },
},
{
  displayName: 'Amount',
  name: 'amount',
  type: 'string',
  required: true,
  default: '',
  placeholder: '10',
  description: 'Amount to deliver. For XRP, in the selected unit. For tokens and MPTs, the decimal/integer value as a string.',
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
},
{
  displayName: 'Currency',
  name: 'currency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  description: 'Currency code. 3-character codes are used as-is; longer codes are automatically encoded to 40-character hex. "XRP" is not allowed.',
  displayOptions: { show: { resource: ['payment'], operation: ['create'], amountType: ['issued'] } },
},
{
  displayName: 'Issuer',
  name: 'issuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
  description: 'Address of the token issuer',
  displayOptions: { show: { resource: ['payment'], operation: ['create'], amountType: ['issued'] } },
},
{
  displayName: 'MPT Issuance ID',
  name: 'mptIssuanceId',
  type: 'string',
  required: true,
  default: '',
  description: 'The 48-character hex MPT issuance ID',
  displayOptions: { show: { resource: ['payment'], operation: ['create'], amountType: ['mpt'] } },
},
{
  displayName: 'Check Destination Tag Requirement',
  name: 'checkDestinationTag',
  type: 'boolean',
  default: true,
  description: 'Whether to look up the destination account and fail before sending if it requires a destination tag (e.g. exchanges) and none was provided',
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
},
{
  displayName: 'Send Max',
  name: 'sendMax',
  type: 'fixedCollection',
  placeholder: 'Add Send Max',
  default: {},
  description: 'Maximum amount to spend, including transfer fees and slippage. Required for cross-currency payments.',
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
  options: [
    {
      name: 'amount',
      displayName: 'Amount',
      values: [
        {
          displayName: 'Type',
          name: 'type',
          type: 'options',
          default: 'xrp',
          options: [
            { name: 'XRP', value: 'xrp' },
            { name: 'Issued Token', value: 'issued' },
            { name: 'MPT', value: 'mpt' },
          ],
        },
        {
          displayName: 'XRP Unit',
          name: 'xrpUnit',
          type: 'options',
          default: 'xrp',
          options: [
            { name: 'XRP', value: 'xrp' },
            { name: 'Drops', value: 'drops' },
          ],
          displayOptions: { show: { type: ['xrp'] } },
        },
        { displayName: 'Value', name: 'value', type: 'string', default: '' },
        {
          displayName: 'Currency',
          name: 'currency',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['issued'] } },
        },
        {
          displayName: 'Issuer',
          name: 'issuer',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['issued'] } },
        },
        {
          displayName: 'MPT Issuance ID',
          name: 'mptIssuanceId',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['mpt'] } },
        },
      ],
    },
  ],
},
{
  displayName: 'Deliver Min',
  name: 'deliverMin',
  type: 'fixedCollection',
  placeholder: 'Add Deliver Min',
  default: {},
  description: 'Minimum amount to deliver for a partial payment. Only valid together with the Partial Payment flag.',
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
  options: [
    {
      name: 'amount',
      displayName: 'Amount',
      values: [
        {
          displayName: 'Type',
          name: 'type',
          type: 'options',
          default: 'xrp',
          options: [
            { name: 'XRP', value: 'xrp' },
            { name: 'Issued Token', value: 'issued' },
            { name: 'MPT', value: 'mpt' },
          ],
        },
        {
          displayName: 'XRP Unit',
          name: 'xrpUnit',
          type: 'options',
          default: 'xrp',
          options: [
            { name: 'XRP', value: 'xrp' },
            { name: 'Drops', value: 'drops' },
          ],
          displayOptions: { show: { type: ['xrp'] } },
        },
        { displayName: 'Value', name: 'value', type: 'string', default: '' },
        {
          displayName: 'Currency',
          name: 'currency',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['issued'] } },
        },
        {
          displayName: 'Issuer',
          name: 'issuer',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['issued'] } },
        },
        {
          displayName: 'MPT Issuance ID',
          name: 'mptIssuanceId',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['mpt'] } },
        },
      ],
    },
  ],
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
  options: [
    {
      displayName: 'Destination Tag',
      name: 'destinationTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Arbitrary tag that identifies the recipient or reason at the destination (required by many exchanges)',
    },
    {
      displayName: 'Flags',
      name: 'flags',
      type: 'multiOptions',
      default: [],
      options: [
        { name: 'Limit Quality (tfLimitQuality)', value: 'tfLimitQuality', description: 'Only take paths where all conversions have an input:output ratio equal or better than Amount:SendMax' },
        { name: 'No Ripple Direct (tfNoRippleDirect)', value: 'tfNoRippleDirect', description: 'Do not use the default path; only use the provided paths' },
        { name: 'Partial Payment (tfPartialPayment)', value: 'tfPartialPayment', description: 'Allow delivering less than Amount. Always read delivered_amount for the result.' },
      ],
    },
    {
      displayName: 'Invoice ID',
      name: 'invoiceId',
      type: 'string',
      default: '',
      description: '64-character hex (256-bit) invoice identifier. Any other text is SHA-256 hashed automatically.',
    },
    {
      displayName: 'Memos',
      name: 'memos',
      type: 'fixedCollection',
      placeholder: 'Add Memo',
      default: {},
      typeOptions: { multipleValues: true },
      options: [
        {
          name: 'memo',
          displayName: 'Memo',
          values: [
            { displayName: 'Memo Type', name: 'memoType', type: 'string', default: '', description: 'Plain text, encoded to hex automatically (e.g. "text/plain" or a URL)' },
            { displayName: 'Memo Data', name: 'memoData', type: 'string', default: '', description: 'Plain text, encoded to hex automatically' },
            { displayName: 'Memo Format', name: 'memoFormat', type: 'string', default: '', description: 'MIME type, encoded to hex automatically' },
          ],
        },
      ],
    },
    {
      displayName: 'Paths (JSON)',
      name: 'paths',
      type: 'json',
      default: '',
      description: 'Array of paths, e.g. the paths_computed value from the Find Path operation',
    },
    {
      displayName: 'Source Tag',
      name: 'sourceTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Arbitrary tag identifying the reason for the payment or a hosted sender',
    },
  ],
},
{
  displayName: 'Send Max Type',
  name: 'checkSendMaxType',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Issued Token', value: 'issued' },
  ],
  description: 'Asset type of the maximum amount the check can debit',
  displayOptions: { show: { resource: ['payment'], operation: ['createCheck'] } },
},
{
  displayName: 'XRP Unit',
  name: 'checkSendMaxXrpUnit',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
  ],
  displayOptions: { show: { resource: ['payment'], operation: ['createCheck'], checkSendMaxType: ['xrp'] } },
},
{
  displayName: 'Send Max',
  name: 'checkSendMaxValue',
  type: 'string',
  required: true,
  default: '',
  description: 'Maximum amount the check can debit from the sender, including transfer fees',
  displayOptions: { show: { resource: ['payment'], operation: ['createCheck'] } },
},
{
  displayName: 'Currency',
  name: 'checkSendMaxCurrency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  description: 'Currency code. Codes longer than 3 characters are hex-encoded automatically.',
  displayOptions: { show: { resource: ['payment'], operation: ['createCheck'], checkSendMaxType: ['issued'] } },
},
{
  displayName: 'Issuer',
  name: 'checkSendMaxIssuer',
  type: 'string',
  required: true,
  default: '',
  description: 'Address of the token issuer',
  displayOptions: { show: { resource: ['payment'], operation: ['createCheck'], checkSendMaxType: ['issued'] } },
},
{
  displayName: 'Additional Fields',
  name: 'checkAdditionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['createCheck'] } },
  options: [
    {
      displayName: 'Destination Tag',
      name: 'destinationTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
    },
    {
      displayName: 'Expiration',
      name: 'expiration',
      type: 'dateTime',
      default: '',
      description: 'Time after which the check can no longer be cashed (converted to Ripple Epoch automatically)',
    },
    {
      displayName: 'Invoice ID',
      name: 'invoiceId',
      type: 'string',
      default: '',
      description: '64-character hex (256-bit) invoice identifier. Any other text is SHA-256 hashed automatically.',
    },
  ],
},
{
  displayName: 'Check ID',
  name: 'checkId',
  type: 'string',
  required: true,
  default: '',
  description: 'The 64-character hex ledger object ID of the Check',
  displayOptions: { show: { resource: ['payment'], operation: ['cashCheck', 'cancelCheck'] } },
},
{
  displayName: 'Cash Mode',
  name: 'cashMode',
  type: 'options',
  default: 'amount',
  options: [
    { name: 'Exact Amount', value: 'amount', description: 'Cash for exactly this amount (fails if not possible)' },
    { name: 'Deliver Min', value: 'deliverMin', description: 'Cash for as much as possible, but at least this amount' },
  ],
  displayOptions: { show: { resource: ['payment'], operation: ['cashCheck'] } },
},
{
  displayName: 'Amount Type',
  name: 'cashAmountType',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Issued Token', value: 'issued' },
  ],
  description: 'Must match the currency of the Check',
  displayOptions: { show: { resource: ['payment'], operation: ['cashCheck'] } },
},
{
  displayName: 'XRP Unit',
  name: 'cashXrpUnit',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
  ],
  displayOptions: { show: { resource: ['payment'], operation: ['cashCheck'], cashAmountType: ['xrp'] } },
},
{
  displayName: 'Value',
  name: 'cashValue',
  type: 'string',
  required: true,
  default: '',
  description: 'Exact amount or minimum amount to receive, depending on the Cash Mode',
  displayOptions: { show: { resource: ['payment'], operation: ['cashCheck'] } },
},
{
  displayName: 'Currency',
  name: 'cashCurrency',
  type: 'string',
  required: true,
  default: '',
  displayOptions: { show: { resource: ['payment'], operation: ['cashCheck'], cashAmountType: ['issued'] } },
},
{
  displayName: 'Issuer',
  name: 'cashIssuer',
  type: 'string',
  required: true,
  default: '',
  displayOptions: { show: { resource: ['payment'], operation: ['cashCheck'], cashAmountType: ['issued'] } },
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  default: true,
  description: 'Whether to poll the ledger until the transaction is validated and return the final result. If disabled, only the preliminary engine result is returned.',
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'createCheck', 'cashCheck', 'cancelCheck'] } },
},
{
  displayName: 'Transaction Options',
  name: 'transactionOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'createCheck', 'cashCheck', 'cancelCheck'] } },
  options: [
    {
      displayName: 'Fee (Drops)',
      name: 'fee',
      type: 'string',
      default: '',
      description: 'Fixed transaction fee in drops. Leave empty to autofill from the server fee method.',
    },
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      default: 20,
      typeOptions: { minValue: 1 },
      description: 'LastLedgerSequence is set to the current ledger index plus this value',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFee',
      type: 'number',
      default: 2000000,
      description: 'Fail instead of submitting if the autofilled fee exceeds this value',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      default: 30,
      typeOptions: { minValue: 1 },
      description: 'How long to wait for validation before returning a pending result',
    },
  ],
},
{
  displayName: 'Transaction Hash',
  name: 'transactionHash',
  type: 'string',
  required: true,
  default: '',
  description: 'The 64-character hex hash of the payment transaction',
  displayOptions: { show: { resource: ['payment'], operation: ['get'] } },
},
{
  displayName: 'Options',
  name: 'getOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['get'] } },
  options: [
    {
      displayName: 'Add XRP Amounts',
      name: 'addXrpAmounts',
      type: 'boolean',
      default: true,
      description: 'Whether to add XRP-denominated copies of drop amounts (e.g. delivered_amount_xrp)',
    },
    {
      displayName: 'API Version',
      name: 'apiVersion',
      type: 'options',
      default: 2,
      options: [
        { name: 'Version 1', value: 1 },
        { name: 'Version 2', value: 2 },
      ],
    },
    {
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return the transaction and metadata as hex blobs',
    },
  ],
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  required: true,
  default: '',
  description: 'Address whose sent and received payments are listed',
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'] } },
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  default: false,
  description: 'Whether to return all results or only up to a given limit',
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'] } },
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  default: 50,
  typeOptions: { minValue: 1 },
  description: 'Max number of results to return',
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'], returnAll: [false] } },
},
{
  displayName: 'Options',
  name: 'getAllOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'] } },
  options: [
    {
      displayName: 'Add XRP Amounts',
      name: 'addXrpAmounts',
      type: 'boolean',
      default: true,
      description: 'Whether to add XRP-denominated copies of drop amounts',
    },
    {
      displayName: 'Direction',
      name: 'direction',
      type: 'options',
      default: 'all',
      options: [
        { name: 'All', value: 'all' },
        { name: 'Received', value: 'received' },
        { name: 'Sent', value: 'sent' },
      ],
    },
    {
      displayName: 'Forward',
      name: 'forward',
      type: 'boolean',
      default: false,
      description: 'Whether to return the oldest transactions first',
    },
    {
      displayName: 'Ledger Index Max',
      name: 'ledgerIndexMax',
      type: 'number',
      default: -1,
      description: 'Most recent ledger to include (-1 = most recent validated ledger)',
    },
    {
      displayName: 'Ledger Index Min',
      name: 'ledgerIndexMin',
      type: 'number',
      default: -1,
      description: 'Earliest ledger to include (-1 = earliest available)',
    },
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'string',
      default: '',
      description: 'Pagination marker (JSON) returned by a previous account_tx call',
    },
  ],
},
{
  displayName: 'Source Account',
  name: 'sourceAccount',
  type: 'string',
  required: true,
  default: '',
  description: 'Address of the account that would send the payment',
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'] } },
},
{
  displayName: 'Destination Account',
  name: 'destinationAccount',
  type: 'string',
  required: true,
  default: '',
  description: 'Address of the account that would receive the payment',
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'] } },
},
{
  displayName: 'Destination Amount Type',
  name: 'pathAmountType',
  type: 'options',
  default: 'issued',
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Issued Token', value: 'issued' },
  ],
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'] } },
},
{
  displayName: 'XRP Unit',
  name: 'pathXrpUnit',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
  ],
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'], pathAmountType: ['xrp'] } },
},
{
  displayName: 'Destination Amount',
  name: 'pathAmountValue',
  type: 'string',
  required: true,
  default: '',
  description: 'Amount the destination should receive. Use -1 to deliver as much as possible (requires Send Max).',
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'] } },
},
{
  displayName: 'Currency',
  name: 'pathCurrency',
  type: 'string',
  required: true,
  default: '',
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'], pathAmountType: ['issued'] } },
},
{
  displayName: 'Issuer',
  name: 'pathIssuer',
  type: 'string',
  required: true,
  default: '',
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'], pathAmountType: ['issued'] } },
},
{
  displayName: 'Send Max',
  name: 'pathSendMax',
  type: 'fixedCollection',
  placeholder: 'Add Send Max',
  default: {},
  description: 'Maximum amount to spend. Cannot be combined with Source Currencies.',
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'] } },
  options: [
    {
      name: 'amount',
      displayName: 'Amount',
      values: [
        {
          displayName: 'Type',
          name: 'type',
          type: 'options',
          default: 'xrp',
          options: [
            { name: 'XRP', value: 'xrp' },
            { name: 'Issued Token', value: 'issued' },
          ],
        },
        {
          displayName: 'XRP Unit',
          name: 'xrpUnit',
          type: 'options',
          default: 'xrp',
          options: [
            { name: 'XRP', value: 'xrp' },
            { name: 'Drops', value: 'drops' },
          ],
          displayOptions: { show: { type: ['xrp'] } },
        },
        { displayName: 'Value', name: 'value', type: 'string', default: '' },
        {
          displayName: 'Currency',
          name: 'currency',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['issued'] } },
        },
        {
          displayName: 'Issuer',
          name: 'issuer',
          type: 'string',
          default: '',
          displayOptions: { show: { type: ['issued'] } },
        },
      ],
    },
  ],
},
{
  displayName: 'Options',
  name: 'findPathOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['findPath'] } },
  options: [
    {
      displayName: 'Ledger Index',
      name: 'ledgerIndex',
      type: 'string',
      default: 'validated',
      description: 'Ledger to use: "validated", "current", "closed" or a ledger index number',
    },
    {
      displayName: 'Source Currencies',
      name: 'sourceCurrencies',
      type: 'fixedCollection',
      placeholder: 'Add Source Currency',
      default: {},
      typeOptions: { multipleValues: true },
      options: [
        {
          name: 'currency',
          displayName: 'Currency',
          values: [
            { displayName: 'Currency', name: 'currency', type: 'string', default: '', description: 'Currency code, or XRP' },
            { displayName: 'Issuer', name: 'issuer', type: 'string', default: '', description: 'Optional issuer (not used for XRP)' },
          ],
        },
      ],
    },
  ],
},
{
  displayName: 'Currency',
  name: 'currency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  description: 'Currency code of the issued token. Codes of exactly 3 characters are used as-is. Longer codes are automatically hex-encoded to 40 characters. A 40-character hex code is also accepted. "XRP" cannot be used.',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update', 'delete', 'get'] } },
},
{
  displayName: 'Issuer',
  name: 'issuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rIssuerAddress...',
  description: 'Classic address of the token issuer (the counterparty of the trust line)',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update', 'delete'] } },
},
{
  displayName: 'Limit',
  name: 'limitValue',
  type: 'string',
  required: true,
  default: '',
  placeholder: '1000000',
  description: 'Maximum amount of the token this account is willing to hold, as a decimal string (LimitAmount.value)',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create'] } },
},
{
  displayName: 'New Limit',
  name: 'newLimitValue',
  type: 'string',
  default: '',
  placeholder: '1000000',
  description: 'New limit as a decimal string. Leave empty to keep the current limit of the existing trust line. The current limit is looked up automatically.',
  displayOptions: { show: { resource: ['trustLine'], operation: ['update'] } },
},
{
  displayName: 'Flags',
  name: 'flags',
  type: 'multiOptions',
  default: [],
  description: 'TrustSet flags to apply to the trust line',
  options: [
    { name: 'Clear Deep Freeze (tfClearDeepFreeze)', value: 'tfClearDeepFreeze', description: 'Clear a deep freeze on the trust line' },
    { name: 'Clear Freeze (tfClearFreeze)', value: 'tfClearFreeze', description: 'Clear a freeze on the trust line' },
    { name: 'Clear No Ripple (tfClearNoRipple)', value: 'tfClearNoRipple', description: 'Disable the No Ripple flag, allowing rippling through this line' },
    { name: 'Set Authorized (tfSetfAuth)', value: 'tfSetfAuth', description: 'Authorize the other party to hold tokens you issue. Requires RequireAuth on your account.' },
    { name: 'Set Deep Freeze (tfSetDeepFreeze)', value: 'tfSetDeepFreeze', description: 'Deep freeze the trust line. It must also be frozen.' },
    { name: 'Set Freeze (tfSetFreeze)', value: 'tfSetFreeze', description: 'Freeze the trust line' },
    { name: 'Set No Ripple (tfSetNoRipple)', value: 'tfSetNoRipple', description: 'Block rippling between this line and your other lines' },
  ],
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update'] } },
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update'] } },
  options: [
    {
      displayName: 'Quality In',
      name: 'qualityIn',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Value incoming balances on this line at a ratio of this number per 1,000,000,000 units. 0 means the default (1:1).',
    },
    {
      displayName: 'Quality Out',
      name: 'qualityOut',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Value outgoing balances on this line at a ratio of this number per 1,000,000,000 units. 0 means the default (1:1).',
    },
  ],
},
{
  displayName: 'Delete Options',
  name: 'deleteOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['trustLine'], operation: ['delete'] } },
  options: [
    {
      displayName: 'No Ripple Handling',
      name: 'noRippleMode',
      type: 'options',
      default: 'auto',
      description: "How to set the No Ripple flag so that it matches the account's default state. The line can only be removed when it is in its default state.",
      options: [
        { name: 'Auto (Match Account DefaultRipple Setting)', value: 'auto' },
        { name: 'Set No Ripple', value: 'set' },
        { name: 'Clear No Ripple', value: 'clear' },
        { name: 'Do Not Change', value: 'none' },
      ],
    },
    {
      displayName: 'Clear Freeze',
      name: 'clearFreeze',
      type: 'boolean',
      default: false,
      description: 'Whether to also clear a freeze that this account placed on the line (tfClearFreeze)',
    },
    {
      displayName: 'Verify Before Delete',
      name: 'verifyBeforeDelete',
      type: 'boolean',
      default: true,
      description: 'Whether to check that the trust line exists and has a zero balance before submitting. This avoids paying a fee for a transaction that cannot remove the line.',
    },
  ],
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  default: true,
  description: 'Whether to poll the ledger until the transaction is validated and return the final result. If disabled, only the preliminary submit result is returned.',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update', 'delete'] } },
},
{
  displayName: 'Transaction Options',
  name: 'transactionOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update', 'delete'] } },
  options: [
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      default: 20,
      typeOptions: { minValue: 1, maxValue: 1000 },
      description: 'Number of ledgers after the current ledger before the transaction expires (LastLedgerSequence)',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFee',
      type: 'number',
      default: 2000,
      typeOptions: { minValue: 10 },
      description: 'Maximum transaction fee in drops (1 XRP = 1,000,000 drops). The node fails instead of paying a higher fee.',
    },
    {
      displayName: 'Network ID',
      name: 'networkId',
      type: 'number',
      default: 0,
      description: 'NetworkID field. Only required for networks with an ID above 1024. Leave 0 for Mainnet, Testnet and Devnet.',
    },
    {
      displayName: 'Source Tag',
      name: 'sourceTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Optional SourceTag to identify the origin of this transaction. 0 means none.',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      default: 30,
      typeOptions: { minValue: 5, maxValue: 300 },
      description: 'Maximum time to wait for the transaction to be validated',
    },
  ],
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rAccountAddress...',
  description: 'Classic address of the account whose trust lines to list',
  displayOptions: { show: { resource: ['trustLine'], operation: ['getAll'] } },
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  default: false,
  description: 'Whether to return all results or only up to a given limit',
  displayOptions: { show: { resource: ['trustLine'], operation: ['getAll'] } },
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  default: 50,
  typeOptions: { minValue: 10, maxValue: 400 },
  description: 'Max number of results to return',
  displayOptions: { show: { resource: ['trustLine'], operation: ['getAll'], returnAll: [false] } },
},
{
  displayName: 'Options',
  name: 'getAllOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['trustLine'], operation: ['getAll'] } },
  options: [
    {
      displayName: 'Decode Currency Codes',
      name: 'decodeCurrency',
      type: 'boolean',
      default: true,
      description: 'Whether to add a human-readable "currency_code" field for hex-encoded currency codes',
    },
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'string',
      default: '',
      description: 'Pagination marker returned by a previous request. Leave empty to start at the beginning.',
    },
    {
      displayName: 'Peer',
      name: 'peer',
      type: 'string',
      default: '',
      placeholder: 'rPeerAddress...',
      description: 'Only return trust lines between the account and this counterparty',
    },
    {
      displayName: 'Split Into Items',
      name: 'splitIntoItems',
      type: 'boolean',
      default: true,
      description: 'Whether to output one item per trust line. If disabled, the raw response is returned, including the marker.',
    },
  ],
},
{
  displayName: 'Account 1',
  name: 'account1',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rFirstAccount...',
  description: 'One of the two accounts linked by the trust line',
  displayOptions: { show: { resource: ['trustLine'], operation: ['get'] } },
},
{
  displayName: 'Account 2',
  name: 'account2',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rSecondAccount...',
  description: 'The other account linked by the trust line',
  displayOptions: { show: { resource: ['trustLine'], operation: ['get'] } },
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndex',
  type: 'string',
  default: 'validated',
  description: 'Ledger to read from: "validated" (recommended), "current", "closed", or a specific ledger sequence number',
  displayOptions: { show: { resource: ['trustLine'], operation: ['getAll', 'get'] } },
},
{
	displayName: 'Offer Sequence',
	name: 'offerOfferSequence',
	type: 'number',
	required: true,
	default: 0,
	typeOptions: { minValue: 0 },
	description: 'Sequence number of the OfferCreate transaction that created the offer to replace or cancel',
	displayOptions: { show: { resource: ['offer'], operation: ['update', 'delete'] } },
},
{
	displayName: 'Taker Gets Asset Type',
	name: 'offerTakerGetsType',
	type: 'options',
	options: [
		{ name: 'XRP', value: 'xrp' },
		{ name: 'Issued Token', value: 'token' },
		{ name: 'MPT', value: 'mpt' },
	],
	default: 'xrp',
	description: 'Type of asset the offer creator gives away (what the taker gets)',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
},
{
	displayName: 'Taker Gets Amount',
	name: 'offerTakerGetsValue',
	type: 'string',
	required: true,
	default: '',
	placeholder: '10.5',
	description: 'Amount the offer creator gives away',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
},
{
	displayName: 'Taker Gets XRP Unit',
	name: 'offerTakerGetsXrpUnit',
	type: 'options',
	options: [
		{ name: 'XRP (Converted to Drops)', value: 'xrp' },
		{ name: 'Drops', value: 'drops' },
	],
	default: 'xrp',
	description: 'Whether the amount is given in XRP (automatically converted, 1 XRP = 1,000,000 drops) or drops',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerGetsType: ['xrp'] } },
},
{
	displayName: 'Taker Gets Currency',
	name: 'offerTakerGetsCurrency',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'USD',
	description: 'Currency code. Codes longer than 3 characters are automatically hex-encoded to 40 characters.',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerGetsType: ['token'] } },
},
{
	displayName: 'Taker Gets Issuer',
	name: 'offerTakerGetsIssuer',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
	description: 'Address of the token issuer',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerGetsType: ['token'] } },
},
{
	displayName: 'Taker Gets MPT Issuance ID',
	name: 'offerTakerGetsMptIssuanceId',
	type: 'string',
	required: true,
	default: '',
	description: '48-character hex MPT issuance ID',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerGetsType: ['mpt'] } },
},
{
	displayName: 'Taker Pays Asset Type',
	name: 'offerTakerPaysType',
	type: 'options',
	options: [
		{ name: 'XRP', value: 'xrp' },
		{ name: 'Issued Token', value: 'token' },
		{ name: 'MPT', value: 'mpt' },
	],
	default: 'token',
	description: 'Type of asset the offer creator wants to receive (what the taker pays)',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
},
{
	displayName: 'Taker Pays Amount',
	name: 'offerTakerPaysValue',
	type: 'string',
	required: true,
	default: '',
	placeholder: '5',
	description: 'Amount the offer creator wants to receive',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
},
{
	displayName: 'Taker Pays XRP Unit',
	name: 'offerTakerPaysXrpUnit',
	type: 'options',
	options: [
		{ name: 'XRP (Converted to Drops)', value: 'xrp' },
		{ name: 'Drops', value: 'drops' },
	],
	default: 'xrp',
	description: 'Whether the amount is given in XRP (automatically converted, 1 XRP = 1,000,000 drops) or drops',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerPaysType: ['xrp'] } },
},
{
	displayName: 'Taker Pays Currency',
	name: 'offerTakerPaysCurrency',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'USD',
	description: 'Currency code. Codes longer than 3 characters are automatically hex-encoded to 40 characters.',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerPaysType: ['token'] } },
},
{
	displayName: 'Taker Pays Issuer',
	name: 'offerTakerPaysIssuer',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
	description: 'Address of the token issuer',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerPaysType: ['token'] } },
},
{
	displayName: 'Taker Pays MPT Issuance ID',
	name: 'offerTakerPaysMptIssuanceId',
	type: 'string',
	required: true,
	default: '',
	description: '48-character hex MPT issuance ID',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], offerTakerPaysType: ['mpt'] } },
},
{
	displayName: 'Flags',
	name: 'offerFlags',
	type: 'multiOptions',
	options: [
		{ name: 'Fill or Kill', value: 'fillOrKill', description: 'Fill the full TakerPays amount immediately or cancel (tfFillOrKill)' },
		{ name: 'Immediate or Cancel', value: 'immediateOrCancel', description: 'Fill what is possible immediately and never place the remainder (tfImmediateOrCancel)' },
		{ name: 'Passive', value: 'passive', description: 'Do not consume offers that exactly match this offer (tfPassive)' },
		{ name: 'Sell', value: 'sell', description: 'Exchange the entire TakerGets amount even if it means receiving more than TakerPays (tfSell)' },
	],
	default: [],
	description: 'OfferCreate flags. Immediate or Cancel and Fill or Kill are mutually exclusive.',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
},
{
	displayName: 'Additional Fields',
	name: 'offerCreateAdditionalFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: { show: { resource: ['offer'], operation: ['create'] } },
	options: [
		{
			displayName: 'Domain ID',
			name: 'domainId',
			type: 'string',
			default: '',
			description: '64-character hex ID of a permissioned domain to place the offer in',
		},
		{
			displayName: 'Expiration',
			name: 'expiration',
			type: 'dateTime',
			default: '',
			description: 'Time after which the offer is no longer active (converted to Ripple Epoch time)',
		},
		{
			displayName: 'Offer Sequence (Replace)',
			name: 'offerSequence',
			type: 'number',
			default: 0,
			description: 'Sequence number of an existing offer to cancel before placing this one. Leave 0 to not replace any offer.',
		},
	],
},
{
	displayName: 'Additional Fields',
	name: 'offerUpdateAdditionalFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: { show: { resource: ['offer'], operation: ['update'] } },
	options: [
		{
			displayName: 'Expiration',
			name: 'expiration',
			type: 'dateTime',
			default: '',
			description: 'Time after which the new offer is no longer active (converted to Ripple Epoch time)',
		},
	],
},
{
	displayName: 'Wait for Validation',
	name: 'offerWaitForValidation',
	type: 'boolean',
	default: true,
	description: 'Whether to poll the ledger until the transaction is validated and return the final result. If disabled, only the preliminary result is returned.',
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update', 'delete'] } },
},
{
	displayName: 'Transaction Options',
	name: 'offerTransactionOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['offer'], operation: ['create', 'update', 'delete'] } },
	options: [
		{
			displayName: 'Fee (Drops)',
			name: 'fee',
			type: 'string',
			default: '',
			description: 'Fixed transaction fee in drops. Leave empty to use the current network fee.',
		},
		{
			displayName: 'Last Ledger Offset',
			name: 'lastLedgerOffset',
			type: 'number',
			default: 20,
			typeOptions: { minValue: 1 },
			description: 'Number of ledgers after the current one in which the transaction may still be included',
		},
		{
			displayName: 'Max Fee (Drops)',
			name: 'maxFee',
			type: 'string',
			default: '2000000',
			description: 'Upper bound for the automatically calculated fee, in drops',
		},
		{
			displayName: 'Validation Timeout (Seconds)',
			name: 'validationTimeout',
			type: 'number',
			default: 30,
			typeOptions: { minValue: 1 },
			description: 'Maximum time to wait for validation',
		},
	],
},
{
	displayName: 'Account',
	name: 'offerAccount',
	type: 'string',
	default: '',
	placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
	description: 'Account whose open offers to list. Leave empty to use the account from the credentials.',
	displayOptions: { show: { resource: ['offer'], operation: ['getAll'] } },
},
{
	displayName: 'Return All',
	name: 'offerReturnAll',
	type: 'boolean',
	default: false,
	description: 'Whether to return all results or only up to a given limit',
	displayOptions: { show: { resource: ['offer'], operation: ['getAll'] } },
},
{
	displayName: 'Limit',
	name: 'offerLimit',
	type: 'number',
	default: 50,
	typeOptions: { minValue: 10, maxValue: 400 },
	description: 'Max number of results to return',
	displayOptions: { show: { resource: ['offer'], operation: ['getAll'], offerReturnAll: [false] } },
},
{
	displayName: 'Options',
	name: 'offerGetAllOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['offer'], operation: ['getAll'] } },
	options: [
		{
			displayName: 'Marker',
			name: 'marker',
			type: 'string',
			default: '',
			description: 'Pagination marker returned by a previous call',
		},
	],
},
{
	displayName: 'Lookup By',
	name: 'offerLookupBy',
	type: 'options',
	options: [
		{ name: 'Owner and Sequence', value: 'ownerSequence' },
		{ name: 'Ledger Object ID', value: 'objectId' },
	],
	default: 'ownerSequence',
	description: 'How to identify the Offer object',
	displayOptions: { show: { resource: ['offer'], operation: ['get'] } },
},
{
	displayName: 'Owner',
	name: 'offerOwner',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
	description: 'Account that owns the offer',
	displayOptions: { show: { resource: ['offer'], operation: ['get'], offerLookupBy: ['ownerSequence'] } },
},
{
	displayName: 'Sequence',
	name: 'offerSeq',
	type: 'number',
	required: true,
	default: 0,
	typeOptions: { minValue: 0 },
	description: 'Sequence number of the transaction that created the offer',
	displayOptions: { show: { resource: ['offer'], operation: ['get'], offerLookupBy: ['ownerSequence'] } },
},
{
	displayName: 'Ledger Object ID',
	name: 'offerObjectId',
	type: 'string',
	required: true,
	default: '',
	description: '64-character hex ledger object ID (index) of the Offer',
	displayOptions: { show: { resource: ['offer'], operation: ['get'], offerLookupBy: ['objectId'] } },
},
{
	displayName: 'Taker Gets Asset Type',
	name: 'offerBookTakerGetsType',
	type: 'options',
	options: [
		{ name: 'XRP', value: 'xrp' },
		{ name: 'Issued Token', value: 'token' },
		{ name: 'MPT', value: 'mpt' },
	],
	default: 'xrp',
	description: 'Asset the taker would receive from offers in this book',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
},
{
	displayName: 'Taker Gets Currency',
	name: 'offerBookTakerGetsCurrency',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'USD',
	description: 'Currency code. Codes longer than 3 characters are automatically hex-encoded.',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'], offerBookTakerGetsType: ['token'] } },
},
{
	displayName: 'Taker Gets Issuer',
	name: 'offerBookTakerGetsIssuer',
	type: 'string',
	required: true,
	default: '',
	description: 'Address of the token issuer',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'], offerBookTakerGetsType: ['token'] } },
},
{
	displayName: 'Taker Gets MPT Issuance ID',
	name: 'offerBookTakerGetsMptIssuanceId',
	type: 'string',
	required: true,
	default: '',
	description: '48-character hex MPT issuance ID',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'], offerBookTakerGetsType: ['mpt'] } },
},
{
	displayName: 'Taker Pays Asset Type',
	name: 'offerBookTakerPaysType',
	type: 'options',
	options: [
		{ name: 'XRP', value: 'xrp' },
		{ name: 'Issued Token', value: 'token' },
		{ name: 'MPT', value: 'mpt' },
	],
	default: 'token',
	description: 'Asset the taker would pay to offers in this book',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
},
{
	displayName: 'Taker Pays Currency',
	name: 'offerBookTakerPaysCurrency',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'USD',
	description: 'Currency code. Codes longer than 3 characters are automatically hex-encoded.',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'], offerBookTakerPaysType: ['token'] } },
},
{
	displayName: 'Taker Pays Issuer',
	name: 'offerBookTakerPaysIssuer',
	type: 'string',
	required: true,
	default: '',
	description: 'Address of the token issuer',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'], offerBookTakerPaysType: ['token'] } },
},
{
	displayName: 'Taker Pays MPT Issuance ID',
	name: 'offerBookTakerPaysMptIssuanceId',
	type: 'string',
	required: true,
	default: '',
	description: '48-character hex MPT issuance ID',
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'], offerBookTakerPaysType: ['mpt'] } },
},
{
	displayName: 'Options',
	name: 'offerOrderBookOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
	options: [
		{
			displayName: 'Domain ID',
			name: 'domain',
			type: 'string',
			default: '',
			description: '64-character hex ID of a permissioned domain whose order book to read',
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			default: 50,
			typeOptions: { minValue: 1, maxValue: 400 },
			description: 'Max number of results to return',
		},
		{
			displayName: 'Taker',
			name: 'taker',
			type: 'string',
			default: '',
			description: 'Address of the account to use as the perspective of the taker (affects funded amounts)',
		},
	],
},
{
	displayName: 'Ledger Index',
	name: 'offerLedgerIndex',
	type: 'string',
	default: 'validated',
	description: 'Ledger to read from: "validated" (recommended), "current", "closed" or a ledger sequence number',
	displayOptions: { show: { resource: ['offer'], operation: ['getAll', 'get', 'getOrderBook'] } },
},
{
	displayName: 'Ledger By',
	name: 'offerBookChangesLedgerBy',
	type: 'options',
	options: [
		{ name: 'Ledger Index', value: 'index' },
		{ name: 'Ledger Hash', value: 'hash' },
	],
	default: 'index',
	description: 'How to select the ledger',
	displayOptions: { show: { resource: ['offer'], operation: ['getBookChanges'] } },
},
{
	displayName: 'Ledger Index',
	name: 'offerBookChangesLedgerIndex',
	type: 'string',
	default: 'validated',
	description: 'Ledger to read: "validated", "current", "closed" or a ledger sequence number',
	displayOptions: { show: { resource: ['offer'], operation: ['getBookChanges'], offerBookChangesLedgerBy: ['index'] } },
},
{
	displayName: 'Ledger Hash',
	name: 'offerBookChangesLedgerHash',
	type: 'string',
	required: true,
	default: '',
	description: '64-character hex hash of the ledger',
	displayOptions: { show: { resource: ['offer'], operation: ['getBookChanges'], offerBookChangesLedgerBy: ['hash'] } },
},
{
	displayName: 'NFToken Taxon',
	name: 'nftokenTaxon',
	type: 'number',
	required: true,
	default: 0,
	typeOptions: { minValue: 0, maxValue: 4294967295 },
	displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
	description: 'Issuer-defined taxon (collection identifier) for the NFT. Any 32-bit unsigned integer.',
},
{
	displayName: 'Additional Fields',
	name: 'nftMintFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
	options: [
		{
			displayName: 'Amount',
			name: 'amount',
			type: 'string',
			default: '',
			description: 'Optional amount for a sell offer created together with the mint. Requires the NFTokenMintOffer amendment.',
		},
		{
			displayName: 'Amount Currency',
			name: 'amountCurrency',
			type: 'string',
			default: '',
			description: 'Currency code for issued-token amounts. Codes longer than 3 characters are automatically hex-encoded.',
		},
		{
			displayName: 'Amount Issuer',
			name: 'amountIssuer',
			type: 'string',
			default: '',
			placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
			description: 'Issuer address for issued-token amounts',
		},
		{
			displayName: 'Amount Type',
			name: 'amountType',
			type: 'options',
			options: [
				{ name: 'XRP', value: 'xrp', description: 'Amount in XRP, converted to drops automatically' },
				{ name: 'Drops', value: 'drops', description: 'Amount in drops (1 XRP = 1,000,000 drops)' },
				{ name: 'Issued Token', value: 'issued', description: 'Amount in an issued token (currency + issuer)' },
			],
			default: 'xrp',
			description: 'How the Amount is expressed',
		},
		{
			displayName: 'Destination',
			name: 'destination',
			type: 'string',
			default: '',
			placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
			description: 'Only this account may accept the mint offer. Requires Amount.',
		},
		{
			displayName: 'Expiration',
			name: 'expiration',
			type: 'dateTime',
			default: '',
			description: 'When the mint offer expires. Converted to Ripple Epoch time. Requires Amount.',
		},
		{
			displayName: 'Flags',
			name: 'flags',
			type: 'multiOptions',
			options: [
				{ name: 'Burnable (tfBurnable)', value: 1, description: 'The issuer (or an authorized minter) can burn the NFT' },
				{ name: 'Only XRP (tfOnlyXRP)', value: 2, description: 'The NFT can only be traded for XRP' },
				{ name: 'Transferable (tfTransferable)', value: 8, description: 'The NFT can be transferred to accounts other than the issuer' },
				{ name: 'Mutable (tfMutable)', value: 16, description: 'The URI can later be updated with NFTokenModify' },
			],
			default: [],
			description: 'NFT flags',
		},
		{
			displayName: 'Issuer',
			name: 'issuer',
			type: 'string',
			default: '',
			placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
			description: 'Mint on behalf of this issuer. The signing account must be set as the NFTokenMinter of the issuer.',
		},
		{
			displayName: 'Transfer Fee',
			name: 'transferFee',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0, maxValue: 50000 },
			description: 'Secondary sale royalty in units of 1/100,000 (0–50000, i.e. 0%–50%). Requires the Transferable flag.',
		},
		{
			displayName: 'URI',
			name: 'uri',
			type: 'string',
			default: '',
			description: 'URI pointing to the NFT metadata (max 256 bytes)',
		},
		{
			displayName: 'URI Format',
			name: 'uriFormat',
			type: 'options',
			options: [
				{ name: 'Text (Auto Hex-Encode)', value: 'text' },
				{ name: 'Hex', value: 'hex' },
			],
			default: 'text',
			description: 'Whether the URI is plain text (encoded to hex automatically) or already hex',
		},
	],
},
{
	displayName: 'NFToken ID',
	name: 'nftokenId',
	type: 'string',
	required: true,
	default: '',
	placeholder: '000800006203F49C21D5D6E022CB16DE3538F248662FC73C29ABA6A90000000A',
	displayOptions: {
		show: {
			resource: ['nFToken'],
			operation: ['update', 'delete', 'createOffer', 'get', 'getHistory', 'getSellOffers', 'getBuyOffers'],
		},
	},
	description: 'The 64-character hex NFTokenID',
},
{
	displayName: 'Additional Fields',
	name: 'nftUpdateFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: { show: { resource: ['nFToken'], operation: ['update'] } },
	options: [
		{
			displayName: 'Owner',
			name: 'owner',
			type: 'string',
			default: '',
			placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
			description: 'Current owner of the NFT, if different from the signing account (issuer modifying a held NFT)',
		},
		{
			displayName: 'URI',
			name: 'uri',
			type: 'string',
			default: '',
			description: 'New URI (max 256 bytes). If omitted, the existing URI is removed.',
		},
		{
			displayName: 'URI Format',
			name: 'uriFormat',
			type: 'options',
			options: [
				{ name: 'Text (Auto Hex-Encode)', value: 'text' },
				{ name: 'Hex', value: 'hex' },
			],
			default: 'text',
			description: 'Whether the URI is plain text (encoded to hex automatically) or already hex',
		},
	],
},
{
	displayName: 'Additional Fields',
	name: 'nftBurnFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: { show: { resource: ['nFToken'], operation: ['delete'] } },
	options: [
		{
			displayName: 'Owner',
			name: 'owner',
			type: 'string',
			default: '',
			placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
			description: 'Current owner of the NFT. Required when the issuer burns a burnable NFT held by someone else.',
		},
	],
},
{
	displayName: 'Account',
	name: 'nftAccount',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
	displayOptions: { show: { resource: ['nFToken'], operation: ['getAll'] } },
	description: 'Account whose NFTs should be listed',
},
{
	displayName: 'Issuer',
	name: 'nftIssuer',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
	displayOptions: { show: { resource: ['nFToken'], operation: ['getByIssuer'] } },
	description: 'Issuer account whose minted NFTs should be listed',
},
{
	displayName: 'Filters',
	name: 'nftIssuerFilters',
	type: 'collection',
	placeholder: 'Add Filter',
	default: {},
	displayOptions: { show: { resource: ['nFToken'], operation: ['getByIssuer'] } },
	options: [
		{
			displayName: 'NFT Taxon',
			name: 'nftTaxon',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0 },
			description: 'Only return NFTs with this taxon',
		},
	],
},
{
	displayName: 'Offer Type',
	name: 'nftOfferType',
	type: 'options',
	options: [
		{ name: 'Sell', value: 'sell', description: 'Offer to sell an NFT you own (tfSellNFToken)' },
		{ name: 'Buy', value: 'buy', description: 'Offer to buy an NFT owned by another account' },
	],
	default: 'sell',
	displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'] } },
	description: 'Whether to create a sell offer or a buy offer',
},
{
	displayName: 'Owner',
	name: 'nftOfferOwner',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
	displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'], nftOfferType: ['buy'] } },
	description: 'Current owner of the NFT (required for buy offers)',
},
{
	displayName: 'Amount Type',
	name: 'nftAmountType',
	type: 'options',
	options: [
		{ name: 'XRP', value: 'xrp', description: 'Amount in XRP, converted to drops automatically' },
		{ name: 'Drops', value: 'drops', description: 'Amount in drops (1 XRP = 1,000,000 drops)' },
		{ name: 'Issued Token', value: 'issued', description: 'Amount in an issued token (currency + issuer)' },
	],
	default: 'xrp',
	displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'] } },
	description: 'How the offer amount is expressed',
},
{
	displayName: 'Amount',
	name: 'nftAmountValue',
	type: 'string',
	required: true,
	default: '',
	placeholder: '10',
	displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'] } },
	description: 'Offer amount. A sell offer of 0 XRP gives the NFT away. Buy offers must be greater than zero.',
},
{
	displayName: 'Currency',
	name: 'nftAmountCurrency',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'USD',
	displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'], nftAmountType: ['issued'] } },
	description: 'Currency code. Codes longer than 3 characters are automatically hex-encoded to 40 characters.',
},
{
	displayName: 'Currency Issuer',
	name: 'nftAmountIssuer',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
	displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'], nftAmountType: ['issued'] } },
	description: 'Issuer of the token',
},
{
	displayName: 'Additional Fields',
	name: 'nftOfferFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'] } },
	options: [
		{
			displayName: 'Destination',
			name: 'destination',
			type: 'string',
			default: '',
			placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
			description: 'Only this account may accept the offer (e.g. a broker or a specific buyer)',
		},
		{
			displayName: 'Expiration',
			name: 'expiration',
			type: 'dateTime',
			default: '',
			description: 'When the offer expires. Converted to Ripple Epoch time.',
		},
	],
},
{
	displayName: 'Accept Mode',
	name: 'nftAcceptMode',
	type: 'options',
	options: [
		{ name: 'Accept Sell Offer', value: 'sell', description: 'Buy the NFT by accepting a sell offer' },
		{ name: 'Accept Buy Offer', value: 'buy', description: 'Sell your NFT by accepting a buy offer' },
		{ name: 'Broker (Match Sell and Buy)', value: 'broker', description: 'Match a sell offer and a buy offer, optionally keeping a broker fee' },
	],
	default: 'sell',
	displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'] } },
	description: 'Which kind of offer to accept',
},
{
	displayName: 'Sell Offer ID',
	name: 'nftSellOfferId',
	type: 'string',
	required: true,
	default: '',
	displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'], nftAcceptMode: ['sell', 'broker'] } },
	description: 'Ledger index (ID) of the NFT sell offer',
},
{
	displayName: 'Buy Offer ID',
	name: 'nftBuyOfferId',
	type: 'string',
	required: true,
	default: '',
	displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'], nftAcceptMode: ['buy', 'broker'] } },
	description: 'Ledger index (ID) of the NFT buy offer',
},
{
	displayName: 'Broker Fee Type',
	name: 'nftBrokerFeeType',
	type: 'options',
	options: [
		{ name: 'None', value: 'none' },
		{ name: 'XRP', value: 'xrp' },
		{ name: 'Drops', value: 'drops' },
		{ name: 'Issued Token', value: 'issued' },
	],
	default: 'none',
	displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'], nftAcceptMode: ['broker'] } },
	description: 'Broker fee to keep. Must be in the same currency as the offers.',
},
{
	displayName: 'Broker Fee',
	name: 'nftBrokerFeeValue',
	type: 'string',
	required: true,
	default: '',
	displayOptions: {
		show: { resource: ['nFToken'], operation: ['acceptOffer'], nftAcceptMode: ['broker'], nftBrokerFeeType: ['xrp', 'drops', 'issued'] },
	},
	description: 'Broker fee amount',
},
{
	displayName: 'Broker Fee Currency',
	name: 'nftBrokerFeeCurrency',
	type: 'string',
	required: true,
	default: '',
	displayOptions: {
		show: { resource: ['nFToken'], operation: ['acceptOffer'], nftAcceptMode: ['broker'], nftBrokerFeeType: ['issued'] },
	},
	description: 'Currency code of the broker fee. Codes longer than 3 characters are automatically hex-encoded.',
},
{
	displayName: 'Broker Fee Issuer',
	name: 'nftBrokerFeeIssuer',
	type: 'string',
	required: true,
	default: '',
	displayOptions: {
		show: { resource: ['nFToken'], operation: ['acceptOffer'], nftAcceptMode: ['broker'], nftBrokerFeeType: ['issued'] },
	},
	description: 'Issuer of the broker fee currency',
},
{
	displayName: 'Offer IDs',
	name: 'nftOfferIds',
	type: 'string',
	required: true,
	default: '',
	typeOptions: { rows: 3 },
	displayOptions: { show: { resource: ['nFToken'], operation: ['cancelOffer'] } },
	description: 'One or more NFT offer IDs to cancel, separated by commas or new lines',
},
{
	displayName: 'Return All',
	name: 'returnAll',
	type: 'boolean',
	default: false,
	displayOptions: {
		show: { resource: ['nFToken'], operation: ['getAll', 'getHistory', 'getByIssuer', 'getSellOffers', 'getBuyOffers'] },
	},
	description: 'Whether to return all results by following markers or only up to a given limit',
},
{
	displayName: 'Limit',
	name: 'limit',
	type: 'number',
	default: 50,
	typeOptions: { minValue: 1 },
	displayOptions: {
		show: {
			resource: ['nFToken'],
			operation: ['getAll', 'getHistory', 'getByIssuer', 'getSellOffers', 'getBuyOffers'],
			returnAll: [false],
		},
	},
	description: 'Max number of results to return (servers may clamp this, e.g. account_nfts uses 20–400)',
},
{
	displayName: 'Options',
	name: 'nftListOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: {
		show: { resource: ['nFToken'], operation: ['getAll', 'getByIssuer', 'getSellOffers', 'getBuyOffers'] },
	},
	options: [
		{
			displayName: 'Ledger Index',
			name: 'ledgerIndex',
			type: 'string',
			default: 'validated',
			description: 'Ledger to query: "validated", "closed", "current" or a ledger sequence number',
		},
		{
			displayName: 'Marker',
			name: 'marker',
			type: 'string',
			default: '',
			description: 'Pagination marker from a previous response',
		},
		{
			displayName: 'Output',
			name: 'outputMode',
			type: 'options',
			options: [
				{ name: 'One Item per Entry', value: 'items' },
				{ name: 'Raw Response (Includes Marker)', value: 'raw' },
			],
			default: 'items',
			description: 'Whether to split the results into separate items or return the raw response',
		},
	],
},
{
	displayName: 'Options',
	name: 'nftReadOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['nFToken'], operation: ['get'] } },
	options: [
		{
			displayName: 'Ledger Index',
			name: 'ledgerIndex',
			type: 'string',
			default: 'validated',
			description: 'Ledger to query: "validated", "closed", "current" or a ledger sequence number',
		},
	],
},
{
	displayName: 'Options',
	name: 'nftHistoryOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: { show: { resource: ['nFToken'], operation: ['getHistory'] } },
	options: [
		{
			displayName: 'Forward',
			name: 'forward',
			type: 'boolean',
			default: false,
			description: 'Whether to return the oldest transactions first',
		},
		{
			displayName: 'Ledger Index Max',
			name: 'ledgerIndexMax',
			type: 'number',
			default: -1,
			description: 'Most recent ledger to include (-1 for the most recent validated ledger)',
		},
		{
			displayName: 'Ledger Index Min',
			name: 'ledgerIndexMin',
			type: 'number',
			default: -1,
			description: 'Earliest ledger to include (-1 for the earliest available ledger)',
		},
		{
			displayName: 'Marker',
			name: 'marker',
			type: 'string',
			default: '',
			description: 'Pagination marker from a previous response (JSON objects are accepted)',
		},
		{
			displayName: 'Output',
			name: 'outputMode',
			type: 'options',
			options: [
				{ name: 'One Item per Transaction', value: 'items' },
				{ name: 'Raw Response (Includes Marker)', value: 'raw' },
			],
			default: 'items',
			description: 'Whether to split the results into separate items or return the raw response',
		},
	],
},
{
	displayName: 'Wait for Validation',
	name: 'nftWaitForValidation',
	type: 'boolean',
	default: true,
	displayOptions: {
		show: { resource: ['nFToken'], operation: ['create', 'update', 'delete', 'createOffer', 'acceptOffer', 'cancelOffer'] },
	},
	description: 'Whether to poll the ledger until the transaction is validated and return the final result. When disabled, only the preliminary engine result is returned.',
},
{
	displayName: 'Validation Timeout (Seconds)',
	name: 'nftValidationTimeout',
	type: 'number',
	default: 30,
	typeOptions: { minValue: 1, maxValue: 300 },
	displayOptions: {
		show: {
			resource: ['nFToken'],
			operation: ['create', 'update', 'delete', 'createOffer', 'acceptOffer', 'cancelOffer'],
			nftWaitForValidation: [true],
		},
	},
	description: 'How long to wait for validation before returning a pending result',
},
{
	displayName: 'Transaction Options',
	name: 'nftTxOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	displayOptions: {
		show: { resource: ['nFToken'], operation: ['create', 'update', 'delete', 'createOffer', 'acceptOffer', 'cancelOffer'] },
	},
	options: [
		{
			displayName: 'Fee (Drops)',
			name: 'fee',
			type: 'string',
			default: '',
			description: 'Fixed transaction fee in drops. If empty, the fee is read from the server (fee method).',
		},
		{
			displayName: 'Last Ledger Offset',
			name: 'lastLedgerOffset',
			type: 'number',
			default: 20,
			typeOptions: { minValue: 1 },
			description: 'LastLedgerSequence is set to the current ledger plus this offset',
		},
		{
			displayName: 'Max Fee (Drops)',
			name: 'maxFee',
			type: 'number',
			default: 0,
			description: 'Abort if the autofilled fee exceeds this value (0 = no limit)',
		},
	],
},
{
  displayName: 'Destination',
  name: 'escrowDestination',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
  description: 'Classic address that receives the funds when the escrow is finished',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Amount Type',
  name: 'escrowAmountType',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp', description: 'Native XRP' },
    { name: 'Issued Token', value: 'token', description: 'Trust-line token (requires the TokenEscrow amendment)' },
    { name: 'MPT', value: 'mpt', description: 'Multi-Purpose Token (requires the TokenEscrow amendment)' },
  ],
  description: 'What kind of asset to lock in the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Amount',
  name: 'escrowAmount',
  type: 'string',
  required: true,
  default: '',
  placeholder: '10',
  description: 'Amount to lock. For XRP, interpreted according to the Amount Unit. For tokens, the decimal value. For MPTs, an integer value.',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Amount Unit',
  name: 'escrowAmountUnit',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp', description: 'Amount is in XRP and is converted to drops (1 XRP = 1,000,000 drops)' },
    { name: 'Drops', value: 'drops', description: 'Amount is already in drops' },
  ],
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], escrowAmountType: ['xrp'] } },
},
{
  displayName: 'Currency Code',
  name: 'escrowCurrency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  description: 'Token currency code. Codes longer than 3 characters are automatically hex-encoded to 40 characters. "XRP" is not allowed.',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], escrowAmountType: ['token'] } },
},
{
  displayName: 'Issuer',
  name: 'escrowIssuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'Classic address of the token issuer',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], escrowAmountType: ['token'] } },
},
{
  displayName: 'MPT Issuance ID',
  name: 'escrowMptIssuanceId',
  type: 'string',
  required: true,
  default: '',
  description: 'The 48-character hex MPT issuance ID',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], escrowAmountType: ['mpt'] } },
},
{
  displayName: 'Escrow Fields',
  name: 'escrowCreateFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  description: 'At least one of Finish After or Condition is required',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
  options: [
    {
      displayName: 'Cancel After',
      name: 'cancelAfter',
      type: 'dateTime',
      default: '',
      description: 'After this time the escrow can be cancelled and expires. Converted to the Ripple Epoch automatically. A purely numeric value is treated as Ripple Epoch seconds. Required for token and MPT escrows.',
    },
    {
      displayName: 'Condition',
      name: 'condition',
      type: 'string',
      default: '',
      description: 'PREIMAGE-SHA-256 crypto-condition as hex. The escrow can only be finished with the matching fulfillment.',
    },
    {
      displayName: 'Destination Tag',
      name: 'destinationTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Arbitrary tag identifying the beneficiary at the destination (often required by exchanges)',
    },
    {
      displayName: 'Finish After',
      name: 'finishAfter',
      type: 'dateTime',
      default: '',
      description: 'The escrow can be finished only after this time. Converted to the Ripple Epoch automatically. A purely numeric value is treated as Ripple Epoch seconds.',
    },
    {
      displayName: 'Verify Destination',
      name: 'verifyDestination',
      type: 'boolean',
      default: true,
      description: 'Whether to check that the destination account exists and whether it requires a destination tag before submitting',
    },
  ],
},
{
  displayName: 'Owner',
  name: 'escrowOwner',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'Address of the account that created the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['finish', 'delete'] } },
},
{
  displayName: 'Offer Sequence',
  name: 'escrowOfferSequence',
  type: 'number',
  required: true,
  default: 0,
  typeOptions: { minValue: 0 },
  description: 'Sequence number (or ticket sequence) of the EscrowCreate transaction that created the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['finish', 'delete'] } },
},
{
  displayName: 'Finish Fields',
  name: 'escrowFinishFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['escrow'], operation: ['finish'] } },
  options: [
    {
      displayName: 'Condition',
      name: 'condition',
      type: 'string',
      default: '',
      description: 'Hex crypto-condition matching the escrow. Must be provided together with Fulfillment.',
    },
    {
      displayName: 'Credential IDs',
      name: 'credentialIds',
      type: 'string',
      default: '',
      description: 'Comma-separated list of credential ledger entry IDs (64-character hex, max 8) used to satisfy Deposit Authorization',
    },
    {
      displayName: 'Fulfillment',
      name: 'fulfillment',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      description: 'Hex PREIMAGE-SHA-256 fulfillment. The transaction fee is increased automatically for conditional escrows.',
    },
  ],
},
{
  displayName: 'Wait for Validation',
  name: 'escrowWaitForValidation',
  type: 'boolean',
  default: true,
  description: 'Whether to poll the ledger until the transaction is validated and return the final result. If disabled, only the preliminary submit result is returned.',
  displayOptions: { show: { resource: ['escrow'], operation: ['create', 'finish', 'delete'] } },
},
{
  displayName: 'Transaction Options',
  name: 'escrowTransactionOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['escrow'], operation: ['create', 'finish', 'delete'] } },
  options: [
    {
      displayName: 'Fee (Drops)',
      name: 'fee',
      type: 'string',
      default: '',
      description: 'Override the automatically calculated transaction fee, in drops',
    },
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      default: 20,
      typeOptions: { minValue: 1 },
      description: 'LastLedgerSequence is set to the current ledger index plus this value',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFee',
      type: 'number',
      default: 100000,
      typeOptions: { minValue: 0 },
      description: 'Abort if the calculated fee exceeds this many drops. Use 0 for no limit.',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      default: 30,
      typeOptions: { minValue: 1 },
      description: 'How long to wait for validation before returning a pending result',
    },
  ],
},
{
  displayName: 'Account',
  name: 'escrowAccount',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'Account whose escrows (as sender or destination) should be listed',
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'] } },
},
{
  displayName: 'Return All',
  name: 'escrowReturnAll',
  type: 'boolean',
  default: false,
  description: 'Whether to return all results or only up to a given limit',
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'] } },
},
{
  displayName: 'Limit',
  name: 'escrowLimit',
  type: 'number',
  default: 50,
  typeOptions: { minValue: 1 },
  description: 'Max number of results to return',
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'], escrowReturnAll: [false] } },
},
{
  displayName: 'Options',
  name: 'escrowGetAllOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'] } },
  options: [
    {
      displayName: 'Ledger Index',
      name: 'ledgerIndex',
      type: 'string',
      default: 'validated',
      description: '"validated", "closed", "current", or a ledger sequence number',
    },
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'string',
      default: '',
      description: 'Pagination marker returned by a previous call (resume listing from here)',
    },
  ],
},
{
  displayName: 'Lookup By',
  name: 'escrowLookupBy',
  type: 'options',
  default: 'ownerSequence',
  options: [
    { name: 'Owner and Sequence', value: 'ownerSequence' },
    { name: 'Ledger Object ID', value: 'objectId' },
  ],
  displayOptions: { show: { resource: ['escrow'], operation: ['get'] } },
},
{
  displayName: 'Owner',
  name: 'escrowGetOwner',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'Address of the account that created the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['get'], escrowLookupBy: ['ownerSequence'] } },
},
{
  displayName: 'Sequence',
  name: 'escrowGetSequence',
  type: 'number',
  required: true,
  default: 0,
  typeOptions: { minValue: 0 },
  description: 'Sequence number of the EscrowCreate transaction',
  displayOptions: { show: { resource: ['escrow'], operation: ['get'], escrowLookupBy: ['ownerSequence'] } },
},
{
  displayName: 'Ledger Object ID',
  name: 'escrowObjectId',
  type: 'string',
  required: true,
  default: '',
  description: '64-character hex ID of the Escrow ledger entry',
  displayOptions: { show: { resource: ['escrow'], operation: ['get'], escrowLookupBy: ['objectId'] } },
},
{
  displayName: 'Options',
  name: 'escrowGetOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['escrow'], operation: ['get'] } },
  options: [
    {
      displayName: 'Ledger Index',
      name: 'ledgerIndex',
      type: 'string',
      default: 'validated',
      description: '"validated", "closed", "current", or a ledger sequence number',
    },
  ],
},
{
  displayName: 'Submit Mode',
  name: 'submitMode',
  type: 'options',
  noDataExpression: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'] } },
  options: [
    {
      name: 'Signed Blob (tx_blob)',
      value: 'txBlob',
      description: 'Submit an already-signed transaction in hex binary form',
    },
    {
      name: 'Transaction JSON (Sign Locally)',
      value: 'txJson',
      description: 'Autofill and sign arbitrary transaction JSON locally with the seed stored in the credential, then submit it',
    },
  ],
  default: 'txBlob',
},
{
  displayName: 'Signed Transaction Blob',
  name: 'tx_blob',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitMode: ['txBlob'] } },
  default: '',
  placeholder: '1200002280000000240000000361D4838D7EA4C6800000...',
  description: 'Hex-encoded signed transaction blob (tx_blob)',
},
{
  displayName: 'Transaction JSON',
  name: 'txJson',
  type: 'json',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitMode: ['txJson'] } },
  default: '{\n  "TransactionType": "Payment",\n  "Destination": "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",\n  "Amount": "1000000"\n}',
  description: 'Transaction JSON to sign locally. Account defaults to the credential wallet address. Currency codes longer than 3 characters are auto-encoded to 40-character hex. For Payments, DeliverMax is mapped to Amount before signing.',
},
{
  displayName: 'Autofill',
  name: 'autofill',
  type: 'boolean',
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitMode: ['txJson'] } },
  default: true,
  description: 'Whether to automatically fill Sequence (account_info), Fee (fee method, in drops) and LastLedgerSequence (current ledger + offset) when they are missing',
},
{
  displayName: 'LastLedgerSequence Offset',
  name: 'lastLedgerOffset',
  type: 'number',
  typeOptions: { minValue: 1, maxValue: 1000 },
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitMode: ['txJson'], autofill: [true] } },
  default: 20,
  description: 'Number of ledgers after the current ledger to use for LastLedgerSequence when autofilling',
},
{
  displayName: 'Max Fee (Drops)',
  name: 'maxFeeDrops',
  type: 'number',
  typeOptions: { minValue: 1 },
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitMode: ['txJson'], autofill: [true] } },
  default: 2000000,
  description: 'Abort if the autofilled fee exceeds this many drops (1 XRP = 1,000,000 drops)',
},
{
  displayName: 'Convert XRP Amounts to Drops',
  name: 'convertXrpToDrops',
  type: 'boolean',
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitMode: ['txJson'] } },
  default: false,
  description: 'Whether plain (non-object) amount fields such as Amount, SendMax, DeliverMin, TakerGets, TakerPays and Balance are given in XRP and should be converted to drops before signing',
},
{
  displayName: 'Fail Hard',
  name: 'fail_hard',
  type: 'boolean',
  displayOptions: { show: { resource: ['transaction'], operation: ['submit', 'submitMultisigned'] } },
  default: false,
  description: 'Whether to stop trying to submit the transaction if it fails to apply to the open ledger (it will not be retried or relayed)',
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'] } },
  default: true,
  description: 'Whether to poll "tx" until the transaction is validated (or its LastLedgerSequence has passed) and return the final meta.TransactionResult. The submit engine_result is only preliminary.',
},
{
  displayName: 'Validation Timeout (Seconds)',
  name: 'validationTimeoutSeconds',
  type: 'number',
  typeOptions: { minValue: 0, maxValue: 600 },
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], waitForValidation: [true] } },
  default: 30,
  description: 'Maximum time to wait for validation before returning a timeout status',
},
{
  displayName: 'Poll Interval (Ms)',
  name: 'submitPollIntervalMs',
  type: 'number',
  typeOptions: { minValue: 100, maxValue: 60000 },
  displayOptions: { show: { resource: ['transaction'], operation: ['submit'], waitForValidation: [true] } },
  default: 1000,
  description: 'Delay between validation polls in milliseconds',
},
{
  displayName: 'Multisigned Transaction JSON',
  name: 'tx_json',
  type: 'json',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['submitMultisigned'] } },
  default: '{\n  "TransactionType": "Payment",\n  "Account": "",\n  "Destination": "",\n  "Amount": "1000000",\n  "Fee": "30",\n  "Sequence": 1,\n  "SigningPubKey": "",\n  "Signers": []\n}',
  description: 'Fully prepared transaction JSON including a non-empty Signers array. SigningPubKey must be an empty string. The JSON is submitted unchanged so existing signatures stay valid.',
},
{
  displayName: 'Look Up By',
  name: 'lookupBy',
  type: 'options',
  displayOptions: { show: { resource: ['transaction'], operation: ['get'] } },
  options: [
    { name: 'Transaction Hash', value: 'hash' },
    { name: 'CTID (Compact Transaction ID)', value: 'ctid' },
  ],
  default: 'hash',
  description: 'How to identify the transaction',
},
{
  displayName: 'Transaction Hash',
  name: 'transaction',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['get'], lookupBy: ['hash'] } },
  default: '',
  placeholder: 'C53ECF838647FA5A4C780377025FEC7999AB4182590510CA461444B207AB74A9',
  description: '64-character hex identifying hash of the transaction',
},
{
  displayName: 'CTID',
  name: 'ctid',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['get'], lookupBy: ['ctid'] } },
  default: '',
  placeholder: 'C005523E00000000',
  description: 'Compact Transaction Identifier (16 hex characters starting with C)',
},
{
  displayName: 'Options',
  name: 'getOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['transaction'], operation: ['get'] } },
  default: {},
  options: [
    {
      displayName: 'API Version',
      name: 'api_version',
      type: 'options',
      options: [
        { name: 'Version 2 (Current)', value: 2 },
        { name: 'Version 1 (Legacy)', value: 1 },
      ],
      default: 2,
      description: 'Response format version. Version 2 returns tx_json, meta and hash separately.',
    },
    {
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return transaction data and metadata as hex strings instead of JSON',
    },
    {
      displayName: 'Min Ledger',
      name: 'min_ledger',
      type: 'number',
      typeOptions: { minValue: 0 },
      default: 0,
      description: 'Start of the ledger range to search. Must be used together with Max Ledger.',
    },
    {
      displayName: 'Max Ledger',
      name: 'max_ledger',
      type: 'number',
      typeOptions: { minValue: 0 },
      default: 0,
      description: 'End of the ledger range to search. Must be used together with Min Ledger.',
    },
  ],
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['getAll'] } },
  default: '',
  placeholder: 'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn',
  description: 'Classic address of the account whose transaction history to list',
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  displayOptions: { show: { resource: ['transaction'], operation: ['getAll'] } },
  default: false,
  description: 'Whether to return all results or only up to a given limit',
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  typeOptions: { minValue: 1, maxValue: 400 },
  displayOptions: { show: { resource: ['transaction'], operation: ['getAll'], returnAll: [false] } },
  default: 50,
  description: 'Max number of results to return. The TransactionType filter is applied after fetching, so fewer results may be returned.',
},
{
  displayName: 'Transaction Types',
  name: 'transactionTypes',
  type: 'multiOptions',
  displayOptions: { show: { resource: ['transaction'], operation: ['getAll'] } },
  options: [
    { name: 'AccountDelete', value: 'AccountDelete' },
    { name: 'AccountSet', value: 'AccountSet' },
    { name: 'AMMBid', value: 'AMMBid' },
    { name: 'AMMClawback', value: 'AMMClawback' },
    { name: 'AMMCreate', value: 'AMMCreate' },
    { name: 'AMMDelete', value: 'AMMDelete' },
    { name: 'AMMDeposit', value: 'AMMDeposit' },
    { name: 'AMMVote', value: 'AMMVote' },
    { name: 'AMMWithdraw', value: 'AMMWithdraw' },
    { name: 'CheckCancel', value: 'CheckCancel' },
    { name: 'CheckCash', value: 'CheckCash' },
    { name: 'CheckCreate', value: 'CheckCreate' },
    { name: 'Clawback', value: 'Clawback' },
    { name: 'CredentialAccept', value: 'CredentialAccept' },
    { name: 'CredentialCreate', value: 'CredentialCreate' },
    { name: 'CredentialDelete', value: 'CredentialDelete' },
    { name: 'DepositPreauth', value: 'DepositPreauth' },
    { name: 'DIDDelete', value: 'DIDDelete' },
    { name: 'DIDSet', value: 'DIDSet' },
    { name: 'EscrowCancel', value: 'EscrowCancel' },
    { name: 'EscrowCreate', value: 'EscrowCreate' },
    { name: 'EscrowFinish', value: 'EscrowFinish' },
    { name: 'MPTokenAuthorize', value: 'MPTokenAuthorize' },
    { name: 'MPTokenIssuanceCreate', value: 'MPTokenIssuanceCreate' },
    { name: 'MPTokenIssuanceDestroy', value: 'MPTokenIssuanceDestroy' },
    { name: 'MPTokenIssuanceSet', value: 'MPTokenIssuanceSet' },
    { name: 'NFTokenAcceptOffer', value: 'NFTokenAcceptOffer' },
    { name: 'NFTokenBurn', value: 'NFTokenBurn' },
    { name: 'NFTokenCancelOffer', value: 'NFTokenCancelOffer' },
    { name: 'NFTokenCreateOffer', value: 'NFTokenCreateOffer' },
    { name: 'NFTokenMint', value: 'NFTokenMint' },
    { name: 'NFTokenModify', value: 'NFTokenModify' },
    { name: 'OfferCancel', value: 'OfferCancel' },
    { name: 'OfferCreate', value: 'OfferCreate' },
    { name: 'OracleDelete', value: 'OracleDelete' },
    { name: 'OracleSet', value: 'OracleSet' },
    { name: 'Payment', value: 'Payment' },
    { name: 'PaymentChannelClaim', value: 'PaymentChannelClaim' },
    { name: 'PaymentChannelCreate', value: 'PaymentChannelCreate' },
    { name: 'PaymentChannelFund', value: 'PaymentChannelFund' },
    { name: 'SetRegularKey', value: 'SetRegularKey' },
    { name: 'SignerListSet', value: 'SignerListSet' },
    { name: 'TicketCreate', value: 'TicketCreate' },
    { name: 'TrustSet', value: 'TrustSet' },
  ],
  default: [],
  description: 'Only return transactions of these types (client-side filter). Leave empty for all types. Ignored when Binary is enabled.',
},
{
  displayName: 'Split Into Items',
  name: 'splitIntoItems',
  type: 'boolean',
  displayOptions: { show: { resource: ['transaction'], operation: ['getAll'] } },
  default: true,
  description: 'Whether to output one item per transaction. Disable to get a single item containing the transactions array and the pagination marker.',
},
{
  displayName: 'Options',
  name: 'getAllOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['transaction'], operation: ['getAll'] } },
  default: {},
  options: [
    {
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return transactions as hex strings instead of JSON',
    },
    {
      displayName: 'Forward',
      name: 'forward',
      type: 'boolean',
      default: false,
      description: 'Whether to return results sorted oldest ledger first',
    },
    {
      displayName: 'Ledger Index',
      name: 'ledger_index',
      type: 'string',
      default: '',
      placeholder: 'validated',
      description: 'Look in a single ledger only (number, "validated" or "current"). Overrides Ledger Index Min/Max.',
    },
    {
      displayName: 'Ledger Index Min',
      name: 'ledger_index_min',
      type: 'number',
      default: -1,
      description: 'Earliest ledger to include. -1 means the earliest validated ledger available.',
    },
    {
      displayName: 'Ledger Index Max',
      name: 'ledger_index_max',
      type: 'number',
      default: -1,
      description: 'Most recent ledger to include. -1 means the most recent validated ledger available.',
    },
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'json',
      default: '',
      placeholder: '{"ledger": 12345678, "seq": 5}',
      description: 'Pagination marker returned by a previous call to resume from',
    },
  ],
},
{
  displayName: 'Transaction Hash',
  name: 'tx_hash',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['getFromLedger'] } },
  default: '',
  placeholder: 'C53ECF838647FA5A4C780377025FEC7999AB4182590510CA461444B207AB74A9',
  description: '64-character hex hash of the transaction to look up',
},
{
  displayName: 'Ledger Index',
  name: 'ledger_index',
  type: 'string',
  displayOptions: { show: { resource: ['transaction'], operation: ['getFromLedger'] } },
  default: 'validated',
  description: 'Ledger sequence number or "validated". Ignored if Ledger Hash is set. "current" is not supported by transaction_entry.',
},
{
  displayName: 'Ledger Hash',
  name: 'ledger_hash',
  type: 'string',
  displayOptions: { show: { resource: ['transaction'], operation: ['getFromLedger'] } },
  default: '',
  description: 'Hash of the ledger to search. Takes precedence over Ledger Index when set.',
},
{
  displayName: 'Add XRP Values',
  name: 'addXrpValues',
  type: 'boolean',
  displayOptions: { show: { resource: ['transaction'], operation: ['getFee'] } },
  default: false,
  description: 'Whether to add an "xrp" object with every drops value converted to XRP (1 XRP = 1,000,000 drops)',
},
{
  displayName: 'Transaction Hash',
  name: 'hash',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['transaction'], operation: ['waitForValidation'] } },
  default: '',
  placeholder: 'C53ECF838647FA5A4C780377025FEC7999AB4182590510CA461444B207AB74A9',
  description: '64-character hex hash of the submitted transaction',
},
{
  displayName: 'Timeout (Seconds)',
  name: 'timeoutSeconds',
  type: 'number',
  typeOptions: { minValue: 0, maxValue: 600 },
  displayOptions: { show: { resource: ['transaction'], operation: ['waitForValidation'] } },
  default: 30,
  description: 'Maximum time to wait before returning a timeout status',
},
{
  displayName: 'Poll Interval (Ms)',
  name: 'pollIntervalMs',
  type: 'number',
  typeOptions: { minValue: 100, maxValue: 60000 },
  displayOptions: { show: { resource: ['transaction'], operation: ['waitForValidation'] } },
  default: 1000,
  description: 'Delay between polls in milliseconds',
},
{
  displayName: 'Ledger',
  name: 'ledgerSelector',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['get', 'getAll', 'getEntry'] } },
  options: [
    { name: 'Validated', value: 'validated', description: 'Most recent validated ledger. This is the recommended choice.' },
    { name: 'Closed', value: 'closed', description: 'Most recently closed ledger. It may not be validated yet.' },
    { name: 'Current', value: 'current', description: 'In-progress open ledger. Its data is unvalidated.' },
    { name: 'Specific Index', value: 'index', description: 'A ledger identified by its sequence number' },
    { name: 'Specific Hash', value: 'hash', description: 'A ledger identified by its 64-character hex hash' },
  ],
  default: 'validated',
  description: 'Which ledger version to read from. Old ledgers may need a full-history server (for example, s2.ripple.com).',
},
{
  displayName: 'Ledger Index',
  name: 'ledgerSpecificIndex',
  type: 'number',
  required: true,
  typeOptions: { minValue: 1, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['get', 'getAll', 'getEntry'], ledgerSelector: ['index'] } },
  default: 1,
  description: 'Sequence number of the ledger to read',
},
{
  displayName: 'Ledger Hash',
  name: 'ledgerSpecificHash',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['get', 'getAll', 'getEntry'], ledgerSelector: ['hash'] } },
  default: '',
  placeholder: '4BC50C9B0D8515D3EAAE1E74B29A95804346C491EE1A95BF25E4AAB854A6A652',
  description: 'The 64-character hex hash of the ledger to read',
},
{
  displayName: 'Options',
  name: 'ledgerGetOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['ledger'], operation: ['get'] } },
  default: {},
  options: [
    {
      displayName: 'Include Transactions',
      name: 'transactions',
      type: 'boolean',
      default: false,
      description: 'Whether to include the transactions in this ledger. Without Expand, only the transaction hashes are returned.',
    },
    {
      displayName: 'Expand',
      name: 'expand',
      type: 'boolean',
      default: false,
      description: 'Whether to return full transaction data instead of hashes. Requires Include Transactions.',
    },
    {
      displayName: 'Include Owner Funds',
      name: 'ownerFunds',
      type: 'boolean',
      default: false,
      description: 'Whether to add the owner_funds field to OfferCreate transactions. Requires Include Transactions and Expand.',
    },
    {
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return ledger data and transactions as hex-encoded binary blobs instead of JSON',
    },
    {
      displayName: 'Include Queue',
      name: 'queue',
      type: 'boolean',
      default: false,
      description: 'Whether to include queued transactions. Only valid when Ledger is set to Current.',
    },
  ],
},
{
  displayName: 'Return All',
  name: 'ledgerDataReturnAll',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'] } },
  default: false,
  description: 'Whether to page automatically and output every matching object as its own item. Mainnet holds millions of objects, so set a type filter and a maximum.',
},
{
  displayName: 'Limit',
  name: 'ledgerDataLimit',
  type: 'number',
  typeOptions: { minValue: 1, maxValue: 2048, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'], ledgerDataReturnAll: [false] } },
  default: 50,
  description: 'Max number of results to return. Servers cap this at 256 for JSON and 2048 for binary.',
},
{
  displayName: 'Marker',
  name: 'ledgerDataMarker',
  type: 'string',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'], ledgerDataReturnAll: [false] } },
  default: '',
  description: 'Paging marker from a previous response. A marker is only valid for the same ledger, so set Ledger to that specific hash or index.',
},
{
  displayName: 'Page Size',
  name: 'ledgerDataPageSize',
  type: 'number',
  typeOptions: { minValue: 1, maxValue: 2048, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'], ledgerDataReturnAll: [true] } },
  default: 256,
  description: 'Number of objects to request per page',
},
{
  displayName: 'Max Objects',
  name: 'ledgerDataMaxObjects',
  type: 'number',
  typeOptions: { minValue: 0, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'], ledgerDataReturnAll: [true] } },
  default: 1000,
  description: 'Stop paging after this many objects. Set to 0 for no limit, which is not recommended on Mainnet.',
},
{
  displayName: 'Type Filter',
  name: 'ledgerDataType',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'] } },
  options: [
    { name: 'All Types', value: '' },
    { name: 'Account Root', value: 'account' },
    { name: 'AMM', value: 'amm' },
    { name: 'Amendments', value: 'amendments' },
    { name: 'Check', value: 'check' },
    { name: 'Credential', value: 'credential' },
    { name: 'Deposit Preauth', value: 'deposit_preauth' },
    { name: 'DID', value: 'did' },
    { name: 'Directory', value: 'directory' },
    { name: 'Escrow', value: 'escrow' },
    { name: 'Fee Settings', value: 'fee' },
    { name: 'Ledger Hashes', value: 'hashes' },
    { name: 'MPT Issuance', value: 'mpt_issuance' },
    { name: 'MPToken', value: 'mptoken' },
    { name: 'NFT Offer', value: 'nft_offer' },
    { name: 'NFT Page', value: 'nft_page' },
    { name: 'Offer', value: 'offer' },
    { name: 'Oracle', value: 'oracle' },
    { name: 'Payment Channel', value: 'payment_channel' },
    { name: 'Signer List', value: 'signer_list' },
    { name: 'Ticket', value: 'ticket' },
    { name: 'Trust Line (RippleState)', value: 'state' },
  ],
  default: '',
  description: 'Only return ledger objects of this type',
},
{
  displayName: 'Binary',
  name: 'ledgerDataBinary',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'] } },
  default: false,
  description: 'Whether to return objects as hex-encoded binary blobs ({data, index}) instead of JSON',
},
{
  displayName: 'Entry Type',
  name: 'entryType',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'] } },
  options: [
    { name: 'By Object ID (Index)', value: 'index' },
    { name: 'Account Root', value: 'account_root' },
    { name: 'AMM', value: 'amm' },
    { name: 'Check', value: 'check' },
    { name: 'Credential', value: 'credential' },
    { name: 'Deposit Preauth', value: 'deposit_preauth' },
    { name: 'DID', value: 'did' },
    { name: 'Directory', value: 'directory' },
    { name: 'Escrow', value: 'escrow' },
    { name: 'MPT Issuance', value: 'mpt_issuance' },
    { name: 'MPToken', value: 'mptoken' },
    { name: 'NFT Page', value: 'nft_page' },
    { name: 'Offer', value: 'offer' },
    { name: 'Oracle', value: 'oracle' },
    { name: 'Payment Channel', value: 'payment_channel' },
    { name: 'Ticket', value: 'ticket' },
    { name: 'Trust Line (RippleState)', value: 'ripple_state' },
  ],
  default: 'index',
  description: 'How to identify the ledger object to retrieve',
},
{
  displayName: 'Object ID',
  name: 'entryIndex',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['index'] } },
  default: '',
  description: 'The 64-character hex ledger object ID (index) of any object type',
},
{
  displayName: 'Account',
  name: 'entryAccount',
  type: 'string',
  required: true,
  displayOptions: {
    show: {
      resource: ['ledger'],
      operation: ['getEntry'],
      entryType: ['account_root', 'offer', 'ticket', 'did', 'mptoken', 'oracle'],
    },
  },
  default: '',
  placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
  description: 'Classic address that owns the object. For MPToken, this is the holder.',
},
{
  displayName: 'Object ID',
  name: 'entryObjectId',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['check', 'payment_channel', 'nft_page'] } },
  default: '',
  description: 'The 64-character hex ID of the Check, Payment Channel or NFT Page',
},
{
  displayName: 'Owner',
  name: 'entryOwner',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['deposit_preauth', 'escrow'] } },
  default: '',
  description: 'Classic address of the account that owns the object',
},
{
  displayName: 'Authorized Account',
  name: 'entryAuthorized',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['deposit_preauth'] } },
  default: '',
  description: 'Classic address of the preauthorized sender',
},
{
  displayName: 'Directory By',
  name: 'entryDirectoryBy',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['directory'] } },
  options: [
    { name: 'Owner Address', value: 'owner' },
    { name: 'Directory Root ID', value: 'dirRoot' },
  ],
  default: 'owner',
  description: 'Whether to identify the directory by its owner (owner directory) or by root ID (for example, an offer book)',
},
{
  displayName: 'Directory Owner',
  name: 'entryDirectoryOwner',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['directory'], entryDirectoryBy: ['owner'] } },
  default: '',
  description: 'Classic address whose owner directory to retrieve',
},
{
  displayName: 'Directory Root',
  name: 'entryDirectoryRoot',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['directory'], entryDirectoryBy: ['dirRoot'] } },
  default: '',
  description: 'The 64-character hex ID of the directory root',
},
{
  displayName: 'Sub Index (Page)',
  name: 'entrySubIndex',
  type: 'number',
  typeOptions: { minValue: 0, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['directory'] } },
  default: 0,
  description: 'Directory page number to retrieve. 0 is the first page.',
},
{
  displayName: 'Sequence',
  name: 'entrySequence',
  type: 'number',
  required: true,
  typeOptions: { minValue: 0, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['offer', 'escrow', 'ticket'] } },
  default: 0,
  description: 'Sequence (or TicketSequence) of the transaction that created the offer, escrow or ticket',
},
{
  displayName: 'Account A',
  name: 'entryAccountA',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['ripple_state'] } },
  default: '',
  description: 'Classic address of one side of the trust line',
},
{
  displayName: 'Account B',
  name: 'entryAccountB',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['ripple_state'] } },
  default: '',
  description: 'Classic address of the other side of the trust line',
},
{
  displayName: 'Currency',
  name: 'entryCurrency',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['ripple_state'] } },
  default: '',
  placeholder: 'USD',
  description: 'Currency code of the trust line. Codes longer than 3 characters are encoded to 40-character hex automatically. XRP is not allowed.',
},
{
  displayName: 'Asset 1 Currency',
  name: 'entryAsset1Currency',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['amm'] } },
  default: 'XRP',
  description: 'Currency of the first pool asset. Enter XRP for XRP. Long codes are hex-encoded automatically.',
},
{
  displayName: 'Asset 1 Issuer',
  name: 'entryAsset1Issuer',
  type: 'string',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['amm'] } },
  default: '',
  description: 'Issuer of the first pool asset. Leave empty for XRP.',
},
{
  displayName: 'Asset 2 Currency',
  name: 'entryAsset2Currency',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['amm'] } },
  default: '',
  placeholder: 'USD',
  description: 'Currency of the second pool asset. Enter XRP for XRP. Long codes are hex-encoded automatically.',
},
{
  displayName: 'Asset 2 Issuer',
  name: 'entryAsset2Issuer',
  type: 'string',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['amm'] } },
  default: '',
  description: 'Issuer of the second pool asset. Leave empty for XRP.',
},
{
  displayName: 'MPT Issuance ID',
  name: 'entryMptIssuanceId',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['mpt_issuance', 'mptoken'] } },
  default: '',
  description: 'The 48-character hex MPT issuance ID',
},
{
  displayName: 'Subject',
  name: 'entrySubject',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['credential'] } },
  default: '',
  description: 'Classic address of the account the credential is about',
},
{
  displayName: 'Issuer',
  name: 'entryIssuer',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['credential'] } },
  default: '',
  description: 'Classic address of the credential issuer',
},
{
  displayName: 'Credential Type',
  name: 'entryCredentialType',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['credential'] } },
  default: '',
  description: 'Type of the credential, as plain text or hex depending on Credential Type Encoding',
},
{
  displayName: 'Credential Type Encoding',
  name: 'entryCredentialTypeEncoding',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['credential'] } },
  options: [
    { name: 'Plain Text (Auto-Encode to Hex)', value: 'text' },
    { name: 'Hex', value: 'hex' },
  ],
  default: 'text',
  description: 'How the Credential Type value is provided',
},
{
  displayName: 'Oracle Document ID',
  name: 'entryOracleDocumentId',
  type: 'number',
  required: true,
  typeOptions: { minValue: 0, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], entryType: ['oracle'] } },
  default: 0,
  description: 'OracleDocumentID of the price oracle',
},
{
  displayName: 'Binary',
  name: 'entryBinary',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'] } },
  default: false,
  description: 'Whether to return the object as a hex-encoded binary blob instead of JSON',
},
{
  displayName: 'Include Counters',
  name: 'serverInfoCounters',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getServerInfo'] } },
  default: false,
  description: 'Whether to include performance counters. Many public servers ignore this or restrict it.',
},
{
  displayName: 'Amendment',
  name: 'amendmentFeature',
  type: 'string',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAmendments'] } },
  default: '',
  placeholder: 'AMM',
  description: 'Optional amendment name or 64-character hex ID. Leave empty to list all known amendments.',
},
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const resource = this.getNodeParameter('resource', 0) as string;

    switch (resource) {
      case 'account':
        return [await executeAccountOperations.call(this, items)];
      case 'payment':
        return [await executePaymentOperations.call(this, items)];
      case 'trustLine':
        return [await executeTrustLineOperations.call(this, items)];
      case 'offer':
        return [await executeOfferOperations.call(this, items)];
      case 'nFToken':
        return [await executeNFTokenOperations.call(this, items)];
      case 'escrow':
        return [await executeEscrowOperations.call(this, items)];
      case 'transaction':
        return [await executeTransactionOperations.call(this, items)];
      case 'ledger':
        return [await executeLedgerOperations.call(this, items)];
      default:
        throw new NodeOperationError(this.getNode(), `The resource "${resource}" is not supported`);
    }
  }
}

// ============================================================
// Resource Handler Functions
// ============================================================

const ACCOUNT_XRPL_NETWORKS: Record<string, string> = {
	mainnet: 'https://s1.ripple.com:51234/',
	mainnetS1: 'https://s1.ripple.com:51234/',
	mainnetFullHistory: 'https://s2.ripple.com:51234/',
	mainnetS2: 'https://s2.ripple.com:51234/',
	mainnetCluster: 'https://xrplcluster.com/',
	xrplcluster: 'https://xrplcluster.com/',
	testnet: 'https://s.altnet.rippletest.net:51234/',
	devnet: 'https://s.devnet.rippletest.net:51234/',
};

type AccountXrplTxOptions = {
	waitForValidation: boolean;
	timeoutSeconds: number;
	maxFeeDrops?: number;
	ledgerOffset: number;
	feeOverrideDrops?: string;
};

function accountResolveXrplUrl(credentials: any): string {
	const network = credentials?.network as string | undefined;
	let url = '';
	if (network === 'custom') {
		url = credentials?.customUrl || credentials?.url || credentials?.baseUrl || '';
	} else if (network && ACCOUNT_XRPL_NETWORKS[network]) {
		url = ACCOUNT_XRPL_NETWORKS[network];
	} else {
		url = credentials?.customUrl || credentials?.baseUrl || credentials?.url || ACCOUNT_XRPL_NETWORKS.mainnet;
	}
	url = String(url || '').trim();
	if (!url) url = ACCOUNT_XRPL_NETWORKS.mainnet;
	if (!url.endsWith('/')) url += '/';
	return url;
}

function accountBuildXrplHeaders(credentials: any): Record<string, string> {
	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
		Accept: 'application/json',
	};
	if (credentials?.headerName && credentials?.headerValue) {
		headers[String(credentials.headerName)] = String(credentials.headerValue);
	} else if (credentials?.apiKey) {
		headers.Authorization = `Bearer ${credentials.apiKey}`;
	}
	return headers;
}

function accountDropsToXrp(drops: string | number): string {
	const raw = String(drops ?? '').trim();
	if (!/^-?\d+$/.test(raw)) return raw;
	const negative = raw.startsWith('-');
	let digits = negative ? raw.slice(1) : raw;
	digits = digits.replace(/^0+/, '').padStart(7, '0');
	const whole = digits.slice(0, -6);
	const fraction = digits.slice(-6).replace(/0+$/, '');
	return (negative ? '-' : '') + whole + (fraction ? '.' + fraction : '');
}

function accountXrpToDropsNumber(xrp: number | string): number {
	return Math.round(Number(xrp) * 1000000);
}

function accountValidateAddress(value: any, field: string): string {
	const address = String(value ?? '').trim();
	if (!/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(address)) {
		throw new Error(`Invalid XRPL classic address for "${field}": "${address}"`);
	}
	return address;
}

function accountLedgerSelector(value: any): Record<string, any> {
	const v = String(value ?? '').trim();
	if (!v) return { ledger_index: 'validated' };
	if (/^\d+$/.test(v)) return { ledger_index: parseInt(v, 10) };
	if (/^[0-9A-Fa-f]{64}$/.test(v)) return { ledger_hash: v.toUpperCase() };
	return { ledger_index: v };
}

function accountToHex(value: string): string {
	return Buffer.from(value, 'utf8').toString('hex').toUpperCase();
}

function accountEmailHash(value: string): string {
	const v = String(value ?? '').trim();
	if (v === '') return '0'.repeat(32);
	if (/^[0-9A-Fa-f]{32}$/.test(v)) return v.toUpperCase();
	if (v.includes('@')) {
		return createHash('md5').update(v.toLowerCase()).digest('hex').toUpperCase();
	}
	throw new Error('Email Hash must be a 32-character hex MD5 hash or an email address');
}

function accountParseList(value: any): string[] {
	if (Array.isArray(value)) return value.map((v: any) => String(v).trim()).filter((v: string) => v !== '');
	return String(value ?? '')
		.split(/[\s,]+/)
		.map((v: string) => v.trim())
		.filter((v: string) => v !== '');
}

function accountParseMarker(value: any): any {
	if (value === undefined || value === null || value === '') return undefined;
	if (typeof value !== 'string') return value;
	const trimmed = value.trim();
	if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
		try {
			return JSON.parse(trimmed);
		} catch (error: any) {
			return trimmed;
		}
	}
	return trimmed;
}

async function accountXrplRpc(
	this: IExecuteFunctions,
	credentials: any,
	method: string,
	params: Record<string, any>,
	itemIndex: number,
	throwOnError: boolean = true,
): Promise<any> {
	const options: any = {
		method: 'POST',
		url: accountResolveXrplUrl(credentials),
		headers: accountBuildXrplHeaders(credentials),
		body: { method, params: [{ api_version: 2, ...params }] },
		json: true,
	};
	let response: any;
	try {
		response = (await this.helpers.httpRequest(options)) as any;
	} catch (error: any) {
		throw new NodeOperationError(this.getNode(), `XRPL request "${method}" failed: ${error.message}`, {
			itemIndex,
		});
	}
	if (typeof response === 'string') {
		try {
			response = JSON.parse(response) as any;
		} catch (error: any) {
			throw new NodeOperationError(this.getNode(), `XRPL "${method}" returned a non-JSON response`, { itemIndex });
		}
	}
	const result: any = response && response.result !== undefined ? response.result : response;
	if (throwOnError && (!result || result.status === 'error' || result.error)) {
		const code = result?.error ?? 'unknownError';
		const message = result?.error_message || result?.error_exception || 'Unknown XRPL error';
		throw new NodeOperationError(this.getNode(), `XRPL ${method} error [${code}]: ${message}`, {
			itemIndex,
			description: result?.request ? `Request: ${JSON.stringify(result.request)}` : undefined,
		});
	}
	return result;
}

function accountGetWallet(this: IExecuteFunctions, credentials: any, itemIndex: number): any {
	const seed = credentials?.seed || credentials?.secret || credentials?.familySeed || credentials?.walletSeed;
	if (!seed) {
		throw new NodeOperationError(
			this.getNode(),
			'No wallet seed configured in the XRPL credentials. A seed is required to sign transactions locally.',
			{ itemIndex },
		);
	}
	const walletOptions: any = {};
	if (credentials?.algorithm) {
		const algo = String(credentials.algorithm);
		walletOptions.algorithm = algo === 'secp256k1' ? 'ecdsa-secp256k1' : algo;
	}
	if (credentials?.masterAddress || credentials?.accountAddress) {
		walletOptions.masterAddress = String(credentials.masterAddress || credentials.accountAddress).trim();
	}
	try {
		return (Wallet as any).fromSeed(String(seed).trim(), walletOptions) as any;
	} catch (error: any) {
		throw new NodeOperationError(this.getNode(), `Invalid XRPL seed in credentials: ${error.message}`, { itemIndex });
	}
}

function accountGetTxOptions(ctx: IExecuteFunctions, itemIndex: number): AccountXrplTxOptions {
	const waitForValidation = ctx.getNodeParameter('waitForValidation', itemIndex, true) as boolean;
	const t = ctx.getNodeParameter('transactionOptions', itemIndex, {}) as any;
	return {
		waitForValidation,
		timeoutSeconds: Number(t.validationTimeout ?? 30) || 30,
		maxFeeDrops: t.maxFeeDrops ? Number(t.maxFeeDrops) : undefined,
		ledgerOffset: Number(t.ledgerOffset ?? 20) || 20,
	};
}

async function accountWaitForValidation(
	this: IExecuteFunctions,
	credentials: any,
	hash: string,
	lastLedgerSequence: number,
	timeoutSeconds: number,
	itemIndex: number,
): Promise<any> {
	const deadline = Date.now() + Math.max(1, timeoutSeconds) * 1000;
	for (;;) {
		const txResult = (await accountXrplRpc.call(
			this,
			credentials,
			'tx',
			{ transaction: hash, binary: false },
			itemIndex,
			false,
		)) as any;
		if (txResult && txResult.validated === true) return txResult;
		if (txResult && txResult.status === 'error' && txResult.error !== 'txnNotFound') {
			throw new NodeOperationError(
				this.getNode(),
				`Error while polling transaction ${hash}: [${txResult.error}] ${txResult.error_message || ''}`,
				{ itemIndex },
			);
		}
		const ledgerResult = (await accountXrplRpc.call(
			this,
			credentials,
			'ledger',
			{ ledger_index: 'validated' },
			itemIndex,
			false,
		)) as any;
		const validatedIndex = Number(ledgerResult?.ledger_index ?? ledgerResult?.ledger?.ledger_index ?? 0);
		if (validatedIndex && lastLedgerSequence && validatedIndex > lastLedgerSequence) {
			const finalCheck = (await accountXrplRpc.call(
				this,
				credentials,
				'tx',
				{ transaction: hash, binary: false },
				itemIndex,
				false,
			)) as any;
			if (finalCheck && finalCheck.validated === true) return finalCheck;
			throw new NodeOperationError(
				this.getNode(),
				`Transaction ${hash} was not included in a validated ledger before LastLedgerSequence ${lastLedgerSequence}. It has expired and will never be applied.`,
				{ itemIndex },
			);
		}
		if (Date.now() >= deadline) return null;
		await new Promise<void>((resolve) => setTimeout(resolve, 1000));
	}
}

async function accountSignAndSubmit(
	this: IExecuteFunctions,
	credentials: any,
	wallet: any,
	tx: Record<string, any>,
	itemIndex: number,
	opts: AccountXrplTxOptions,
): Promise<any> {
	const address: string = wallet.classicAddress || wallet.address;
	const prepared: Record<string, any> = { ...tx, Account: address };

	const info = (await accountXrplRpc.call(
		this,
		credentials,
		'account_info',
		{ account: address, ledger_index: 'current' },
		itemIndex,
	)) as any;
	if (info?.account_data?.Sequence === undefined) {
		throw new NodeOperationError(this.getNode(), `Could not read the Sequence of account ${address}`, { itemIndex });
	}
	prepared.Sequence = Number(info.account_data.Sequence);

	const feeResult = (await accountXrplRpc.call(this, credentials, 'fee', {}, itemIndex)) as any;
	const currentLedger = Number(feeResult?.ledger_current_index ?? info?.ledger_current_index ?? 0);
	if (!currentLedger) {
		throw new NodeOperationError(this.getNode(), 'Could not determine the current ledger index', { itemIndex });
	}

	if (opts.feeOverrideDrops) {
		prepared.Fee = String(opts.feeOverrideDrops);
	} else {
		const baseFee = Number(feeResult?.drops?.base_fee ?? 10) || 10;
		const openLedgerFee = Number(feeResult?.drops?.open_ledger_fee ?? baseFee) || baseFee;
		let fee = Math.max(baseFee, openLedgerFee, 10);
		if (opts.maxFeeDrops && fee > opts.maxFeeDrops) fee = opts.maxFeeDrops;
		prepared.Fee = String(Math.ceil(fee));
	}
	prepared.LastLedgerSequence = currentLedger + opts.ledgerOffset;

	const serverInfo = (await accountXrplRpc.call(this, credentials, 'server_info', {}, itemIndex, false)) as any;
	const networkId = Number(serverInfo?.info?.network_id ?? 0);
	if (networkId > 1024) prepared.NetworkID = networkId;

	let signed: any;
	try {
		signed = wallet.sign(prepared as any) as any;
	} catch (error: any) {
		throw new NodeOperationError(this.getNode(), `Failed to sign ${prepared.TransactionType} transaction: ${error.message}`, {
			itemIndex,
		});
	}

	const submitResult = (await accountXrplRpc.call(
		this,
		credentials,
		'submit',
		{ tx_blob: signed.tx_blob },
		itemIndex,
	)) as any;
	const engineResult = String(submitResult?.engine_result ?? '');
	const hash: string = signed.hash || submitResult?.tx_json?.hash;

	const output: Record<string, any> = {
		hash,
		account: address,
		transactionType: prepared.TransactionType,
		feeDrops: prepared.Fee,
		feeXrp: accountDropsToXrp(prepared.Fee),
		sequence: prepared.Sequence,
		lastLedgerSequence: prepared.LastLedgerSequence,
		engine_result: engineResult,
		engine_result_code: submitResult?.engine_result_code,
		engine_result_message: submitResult?.engine_result_message,
		preliminary: true,
		tx_json: submitResult?.tx_json ?? prepared,
	};

	if (/^(tem|tef|tel)/.test(engineResult)) {
		throw new NodeOperationError(
			this.getNode(),
			`Transaction rejected (${engineResult}): ${submitResult?.engine_result_message || 'no message'}. It was not applied and no fee was charged.`,
			{ itemIndex },
		);
	}

	if (!opts.waitForValidation) {
		return { ...output, validated: false, status: 'submitted' };
	}

	const validatedTx = (await accountWaitForValidation.call(
		this,
		credentials,
		hash,
		prepared.LastLedgerSequence,
		opts.timeoutSeconds,
		itemIndex,
	)) as any;

	if (!validatedTx) {
		return {
			...output,
			validated: false,
			status: 'pending',
			message: `Transaction not validated within ${opts.timeoutSeconds}s. It may still be validated up to ledger ${prepared.LastLedgerSequence}.`,
		};
	}

	const finalResult = validatedTx?.meta?.TransactionResult;
	const finalOutput: Record<string, any> = {
		...output,
		preliminary: false,
		validated: true,
		status: finalResult === 'tesSUCCESS' ? 'success' : 'failed',
		transactionResult: finalResult,
		ledger_index: validatedTx.ledger_index,
		close_time_iso: validatedTx.close_time_iso,
		tx_json: validatedTx.tx_json ?? output.tx_json,
		meta: validatedTx.meta,
	};

	if (finalResult !== 'tesSUCCESS') {
		throw new NodeOperationError(
			this.getNode(),
			`Transaction ${hash} failed with result ${finalResult}.` +
				(String(finalResult).startsWith('tec') ? ' tec results are final and the fee was charged.' : ''),
			{ itemIndex },
		);
	}
	return finalOutput;
}

export async function executeAccountOperations(
	this: IExecuteFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const returnData: INodeExecutionData[] = [];
	const operation = this.getNodeParameter('operation', 0) as string;
	const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));
	let wallet: any = null;

	for (let i = 0; i < items.length; i++) {
		try {
			let result: any;
			switch (operation) {
				case 'get': {
					const account = accountValidateAddress(this.getNodeParameter('account', i), 'Account Address');
					const ledgerIndex = this.getNodeParameter('ledgerIndex', i, 'validated') as string;
					const convert = this.getNodeParameter('convertDropsToXrp', i, true) as boolean;
					const opts = this.getNodeParameter('getOptions', i, {}) as any;
					const params: Record<string, any> = { account, ...accountLedgerSelector(ledgerIndex) };
					if (opts.queue) {
						delete params.ledger_hash;
						params.ledger_index = 'current';
						params.queue = true;
					}
					if (opts.signerLists) params.signer_lists = true;
					if (opts.strict !== undefined) params.strict = opts.strict;
					result = (await accountXrplRpc.call(this, credentials, 'account_info', params, i)) as any;
					if (convert && result?.account_data?.Balance !== undefined) {
						result.balanceXrp = accountDropsToXrp(result.account_data.Balance);
					}
					if (opts.includeReserveInfo) {
						const si = (await accountXrplRpc.call(this, credentials, 'server_info', {}, i)) as any;
						const vl = si?.info?.validated_ledger ?? {};
						const baseDrops = accountXrpToDropsNumber(vl.reserve_base_xrp ?? 1);
						const incDrops = accountXrpToDropsNumber(vl.reserve_inc_xrp ?? 0.2);
						const ownerCount = Number(result?.account_data?.OwnerCount ?? 0);
						const balanceDrops = Number(result?.account_data?.Balance ?? 0);
						const reserveDrops = baseDrops + incDrops * ownerCount;
						const availableDrops = Math.max(0, balanceDrops - reserveDrops);
						result.reserve = {
							baseReserveXrp: accountDropsToXrp(String(baseDrops)),
							ownerReserveXrp: accountDropsToXrp(String(incDrops)),
							ownerCount,
							totalReserveDrops: String(reserveDrops),
							totalReserveXrp: accountDropsToXrp(String(reserveDrops)),
							availableDrops: String(availableDrops),
							availableXrp: accountDropsToXrp(String(availableDrops)),
						};
					}
					break;
				}

				case 'getObjects': {
					const account = accountValidateAddress(this.getNodeParameter('account', i), 'Account Address');
					const ledgerIndex = this.getNodeParameter('ledgerIndex', i, 'validated') as string;
					const objectType = this.getNodeParameter('objectType', i, 'all') as string;
					const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
					const opts = this.getNodeParameter('objectsOptions', i, {}) as any;
					const base: Record<string, any> = { account, ...accountLedgerSelector(ledgerIndex) };
					if (objectType && objectType !== 'all') base.type = objectType;
					if (opts.deletionBlockersOnly) base.deletion_blockers_only = true;
					let marker = accountParseMarker(opts.marker);

					if (returnAll) {
						const all: any[] = [];
						let last: any = null;
						let pages = 0;
						do {
							const pageParams: Record<string, any> = { ...base, limit: 400 };
							if (marker !== undefined) pageParams.marker = marker;
							last = (await accountXrplRpc.call(this, credentials, 'account_objects', pageParams, i)) as any;
							all.push(...((last?.account_objects as any[]) || []));
							marker = last?.marker;
							if (pages === 0 && last?.ledger_index !== undefined) {
								delete base.ledger_hash;
								base.ledger_index = last.ledger_index;
							}
							pages++;
						} while (marker !== undefined && marker !== null && pages < 10000);
						result = { ...(last || {}), account_objects: all, count: all.length };
						delete result.marker;
						delete result.limit;
					} else {
						const limit = this.getNodeParameter('limit', i, 50) as number;
						const params: Record<string, any> = { ...base, limit };
						if (marker !== undefined) params.marker = marker;
						result = (await accountXrplRpc.call(this, credentials, 'account_objects', params, i)) as any;
					}
					break;
				}

				case 'getCurrencies': {
					const account = accountValidateAddress(this.getNodeParameter('account', i), 'Account Address');
					const ledgerIndex = this.getNodeParameter('ledgerIndex', i, 'validated') as string;
					result = (await accountXrplRpc.call(
						this,
						credentials,
						'account_currencies',
						{ account, ...accountLedgerSelector(ledgerIndex) },
						i,
					)) as any;
					break;
				}

				case 'getIssuerBalances': {
					const account = accountValidateAddress(this.getNodeParameter('account', i), 'Account Address');
					const ledgerIndex = this.getNodeParameter('ledgerIndex', i, 'validated') as string;
					const hotWallets = accountParseList(this.getNodeParameter('hotWallets', i, '')).map((w: string) =>
						accountValidateAddress(w, 'Hot Wallets'),
					);
					const opts = this.getNodeParameter('issuerBalancesOptions', i, {}) as any;
					const params: Record<string, any> = { account, ...accountLedgerSelector(ledgerIndex) };
					if (hotWallets.length) params.hotwallet = hotWallets;
					if (opts.strict !== undefined) params.strict = opts.strict;
					result = (await accountXrplRpc.call(this, credentials, 'gateway_balances', params, i)) as any;
					break;
				}

				case 'checkRippling': {
					const account = accountValidateAddress(this.getNodeParameter('account', i), 'Account Address');
					const ledgerIndex = this.getNodeParameter('ledgerIndex', i, 'validated') as string;
					const role = this.getNodeParameter('role', i, 'user') as string;
					const transactions = this.getNodeParameter('includeTransactions', i, true) as boolean;
					const limit = this.getNodeParameter('problemLimit', i, 300) as number;
					result = (await accountXrplRpc.call(
						this,
						credentials,
						'noripple_check',
						{ account, role, transactions, limit, ...accountLedgerSelector(ledgerIndex) },
						i,
					)) as any;
					break;
				}

				case 'checkDepositAuthorized': {
					const source = accountValidateAddress(this.getNodeParameter('sourceAccount', i), 'Source Account');
					const destination = accountValidateAddress(
						this.getNodeParameter('destinationAccount', i),
						'Destination Account',
					);
					const ledgerIndex = this.getNodeParameter('ledgerIndex', i, 'validated') as string;
					const credentialIds = accountParseList(this.getNodeParameter('depositCredentials', i, ''));
					for (const id of credentialIds) {
						if (!/^[0-9A-Fa-f]{64}$/.test(id)) {
							throw new Error(`Invalid credential ID "${id}": must be 64 hex characters`);
						}
					}
					const params: Record<string, any> = {
						source_account: source,
						destination_account: destination,
						...accountLedgerSelector(ledgerIndex),
					};
					if (credentialIds.length) params.credentials = credentialIds.map((c: string) => c.toUpperCase());
					result = (await accountXrplRpc.call(this, credentials, 'deposit_authorized', params, i)) as any;
					break;
				}

				case 'update': {
					if (!wallet) wallet = accountGetWallet.call(this, credentials, i);
					const setFlag = Number(this.getNodeParameter('setFlag', i, 0)) || 0;
					const clearFlag = Number(this.getNodeParameter('clearFlag', i, 0)) || 0;
					const fields = this.getNodeParameter('updateFields', i, {}) as any;
					if (setFlag && clearFlag && setFlag === clearFlag) {
						throw new Error('Set Flag and Clear Flag cannot be the same flag');
					}
					const tx: Record<string, any> = { TransactionType: 'AccountSet' };
					if (setFlag) tx.SetFlag = setFlag;
					if (clearFlag) tx.ClearFlag = clearFlag;

					if (fields.domain !== undefined) {
						const domain = String(fields.domain).trim();
						if (Buffer.byteLength(domain, 'utf8') > 256) {
							throw new Error('Domain must be at most 256 bytes');
						}
						tx.Domain = domain ? accountToHex(domain) : '';
					}
					if (fields.emailHash !== undefined) {
						tx.EmailHash = accountEmailHash(String(fields.emailHash));
					}
					if (fields.messageKey !== undefined) {
						const messageKey = String(fields.messageKey).trim();
						if (messageKey && !/^[0-9A-Fa-f]{66}$/.test(messageKey)) {
							throw new Error('Message Key must be a 33-byte public key (66 hex characters)');
						}
						tx.MessageKey = messageKey.toUpperCase();
					}
					if (fields.transferRate !== undefined && fields.transferRate !== '') {
						const rate = Number(fields.transferRate);
						if (!Number.isInteger(rate) || !(rate === 0 || (rate >= 1000000000 && rate <= 2000000000))) {
							throw new Error('Transfer Rate must be 0 or an integer between 1000000000 and 2000000000');
						}
						tx.TransferRate = rate;
					}
					if (fields.tickSize !== undefined && fields.tickSize !== '') {
						const tickSize = Number(fields.tickSize);
						if (!Number.isInteger(tickSize) || !(tickSize === 0 || (tickSize >= 3 && tickSize <= 15))) {
							throw new Error('Tick Size must be 0 or an integer between 3 and 15');
						}
						tx.TickSize = tickSize;
					}
					if (fields.nfTokenMinter !== undefined && String(fields.nfTokenMinter).trim() !== '') {
						if (setFlag !== 10) {
							throw new Error('NFToken Minter requires Set Flag asfAuthorizedNFTokenMinter (10)');
						}
						tx.NFTokenMinter = accountValidateAddress(fields.nfTokenMinter, 'NFToken Minter');
					} else if (setFlag === 10) {
						throw new Error('Set Flag asfAuthorizedNFTokenMinter (10) requires the NFToken Minter field');
					}
					if (Object.keys(tx).length === 1) {
						throw new Error('No account settings specified. Choose a flag to set/clear or add at least one update field.');
					}
					const txOptions = accountGetTxOptions(this, i);
					result = (await accountSignAndSubmit.call(this, credentials, wallet, tx, i, txOptions)) as any;
					break;
				}

				case 'delete': {
					if (!wallet) wallet = accountGetWallet.call(this, credentials, i);
					const address: string = wallet.classicAddress || wallet.address;
					const destination = accountValidateAddress(this.getNodeParameter('destination', i), 'Destination');
					if (destination === address) {
						throw new Error('Destination must be different from the account being deleted');
					}
					const deleteOptions = this.getNodeParameter('deleteOptions', i, {}) as any;
					const tx: Record<string, any> = { TransactionType: 'AccountDelete', Destination: destination };
					if (
						deleteOptions.destinationTag !== undefined &&
						deleteOptions.destinationTag !== null &&
						deleteOptions.destinationTag !== ''
					) {
						const tag = Number(deleteOptions.destinationTag);
						if (!Number.isInteger(tag) || tag < 0 || tag > 4294967295) {
							throw new Error('Destination Tag must be an integer between 0 and 4294967295');
						}
						tx.DestinationTag = tag;
					}

					const info = (await accountXrplRpc.call(
						this,
						credentials,
						'account_info',
						{ account: address, ledger_index: 'current' },
						i,
					)) as any;
					const sequence = Number(info?.account_data?.Sequence ?? 0);
					const currentLedger = Number(info?.ledger_current_index ?? 0);
					if (currentLedger && sequence + 256 > currentLedger) {
						const remaining = sequence + 256 - currentLedger;
						throw new Error(
							`Cannot delete account yet: requires Sequence (${sequence}) + 256 ≤ current ledger index (${currentLedger}). Wait about ${remaining} more ledgers (~${remaining * 4} seconds).`,
						);
					}

					if (deleteOptions.checkDeletionBlockers !== false) {
						const blockers = (await accountXrplRpc.call(
							this,
							credentials,
							'account_objects',
							{ account: address, ledger_index: 'validated', deletion_blockers_only: true, limit: 10 },
							i,
						)) as any;
						const blockerObjects: any[] = blockers?.account_objects || [];
						if (blockerObjects.length > 0) {
							const types = Array.from(new Set(blockerObjects.map((o: any) => o.LedgerEntryType))).join(', ');
							throw new Error(
								`Account has objects that block deletion (${types}). Remove them before deleting the account.`,
							);
						}
					}

					const destInfo = (await accountXrplRpc.call(
						this,
						credentials,
						'account_info',
						{ account: destination, ledger_index: 'validated' },
						i,
					)) as any;
					const requiresTag =
						destInfo?.account_flags?.requireDestinationTag === true ||
						(Number(destInfo?.account_data?.Flags ?? 0) & 0x00020000) !== 0;
					if (requiresTag && tx.DestinationTag === undefined) {
						throw new Error(`Destination ${destination} requires a Destination Tag`);
					}

					const si = (await accountXrplRpc.call(this, credentials, 'server_info', {}, i)) as any;
					const reserveInc = si?.info?.validated_ledger?.reserve_inc_xrp;
					const feeDrops = reserveInc !== undefined ? String(accountXrpToDropsNumber(reserveInc)) : '200000';

					const txOptions: AccountXrplTxOptions = { ...accountGetTxOptions(this, i), feeOverrideDrops: feeDrops };
					result = (await accountSignAndSubmit.call(this, credentials, wallet, tx, i, txOptions)) as any;
					break;
				}

				default:
					throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
			}
			returnData.push({ json: result, pairedItem: { item: i } });
		} catch (error: any) {
			if (this.continueOnFail()) {
				returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
				continue;
			}
			if (error instanceof NodeOperationError) throw error;
			throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
		}
	}
	return returnData;
}

const PAYMENT_XRPL_NETWORK_URLS: Record<string, string> = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  mainnetCommunity: 'https://xrplcluster.com/',
  xrplcluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const PAYMENT_RIPPLE_EPOCH_OFFSET = 946684800;

function paymentResolveUrl(credentials: any): string {
  const network = credentials ? (credentials.network as string | undefined) : undefined;
  let url = '';
  if (network === 'custom') {
    url = credentials.customUrl || credentials.baseUrl || '';
  } else if (network && PAYMENT_XRPL_NETWORK_URLS[network]) {
    url = PAYMENT_XRPL_NETWORK_URLS[network];
  } else if (credentials) {
    url = credentials.baseUrl || credentials.url || credentials.customUrl || '';
  }
  if (!url) {
    url = PAYMENT_XRPL_NETWORK_URLS.mainnet;
  }
  url = String(url).trim();
  return url.endsWith('/') ? url : url + '/';
}

function paymentGetSeed(credentials: any): string {
  if (!credentials) return '';
  const seed = credentials.seed || credentials.secret || credentials.walletSeed || credentials.familySeed || '';
  return String(seed).trim();
}

function paymentXrpToDrops(xrp: string): string {
  const value = String(xrp).trim();
  if (!/^\d+(\.\d+)?$/.test(value)) {
    throw new Error(`Invalid XRP amount "${value}". Use a positive decimal number such as 12.5`);
  }
  const parts = value.split('.');
  const whole = parts[0];
  const fraction = parts[1] || '';
  if (fraction.length > 6) {
    throw new Error(`XRP amount "${value}" has more than 6 decimal places (1 drop = 0.000001 XRP)`);
  }
  return (whole + fraction.padEnd(6, '0')).replace(/^0+(?=\d)/, '');
}

function paymentDropsToXrp(drops: string): string {
  const value = String(drops).trim();
  const negative = value.startsWith('-');
  const digits = negative ? value.slice(1) : value;
  if (!/^\d+$/.test(digits)) return value;
  const padded = digits.padStart(7, '0');
  const whole = padded.slice(0, -6).replace(/^0+(?=\d)/, '');
  const fraction = padded.slice(-6).replace(/0+$/, '');
  return (negative ? '-' : '') + whole + (fraction ? '.' + fraction : '');
}

function paymentNormalizeDrops(drops: string): string {
  const value = String(drops).trim();
  if (!/^\d+$/.test(value)) {
    throw new Error(`Invalid drops amount "${value}". Drops must be a positive integer`);
  }
  return value.replace(/^0+(?=\d)/, '');
}

function paymentEncodeCurrency(code: string): string {
  const value = String(code || '').trim();
  if (!value) {
    throw new Error('Currency code is required for issued tokens');
  }
  if (value.toUpperCase() === 'XRP') {
    throw new Error('"XRP" cannot be used as an issued currency code. Choose the XRP amount type instead');
  }
  if (/^[0-9A-Fa-f]{40}$/.test(value)) {
    return value.toUpperCase();
  }
  if (value.length === 3) {
    return value;
  }
  const hex = Buffer.from(value, 'utf8').toString('hex').toUpperCase();
  if (hex.length > 40) {
    throw new Error(`Currency code "${value}" is too long (maximum 20 bytes)`);
  }
  return hex.padEnd(40, '0');
}

function paymentTextToHex(text: string): string {
  return Buffer.from(String(text), 'utf8').toString('hex').toUpperCase();
}

function paymentInvoiceId(value: string): string {
  const text = String(value).trim();
  if (/^[0-9A-Fa-f]{64}$/.test(text)) {
    return text.toUpperCase();
  }
  return createHash('sha256').update(text, 'utf8').digest('hex').toUpperCase();
}

function paymentToRippleTime(date: string): number {
  const ms = new Date(date).getTime();
  if (isNaN(ms)) {
    throw new Error(`Invalid date "${date}"`);
  }
  const rippleTime = Math.floor(ms / 1000) - PAYMENT_RIPPLE_EPOCH_OFFSET;
  if (rippleTime < 0) {
    throw new Error('Dates before 2000-01-01T00:00:00Z cannot be represented in Ripple Epoch time');
  }
  return rippleTime;
}

function paymentBuildAmount(
  type: string,
  value: string,
  xrpUnit: string,
  currency?: string,
  issuer?: string,
  mptIssuanceId?: string,
): any {
  const raw = value === undefined || value === null ? '' : String(value).trim();
  if (raw === '') {
    throw new Error('Amount value is required');
  }
  if (type === 'xrp') {
    if (raw === '-1') return '-1';
    return xrpUnit === 'drops' ? paymentNormalizeDrops(raw) : paymentXrpToDrops(raw);
  }
  if (type === 'issued') {
    if (!issuer || !String(issuer).trim()) {
      throw new Error('Issuer is required for issued token amounts');
    }
    return { currency: paymentEncodeCurrency(String(currency || '')), issuer: String(issuer).trim(), value: raw };
  }
  if (type === 'mpt') {
    if (!mptIssuanceId || !String(mptIssuanceId).trim()) {
      throw new Error('MPT Issuance ID is required for MPT amounts');
    }
    return { mpt_issuance_id: String(mptIssuanceId).trim(), value: raw };
  }
  throw new Error(`Unknown amount type "${type}"`);
}

function paymentAmountFromCollection(collection: any): any {
  if (!collection) return undefined;
  const entryRaw = collection.amount !== undefined ? collection.amount : collection.values;
  const entry = Array.isArray(entryRaw) ? entryRaw[0] : entryRaw;
  if (!entry || entry.value === undefined || entry.value === null || String(entry.value).trim() === '') {
    return undefined;
  }
  return paymentBuildAmount(
    entry.type || 'xrp',
    String(entry.value),
    entry.xrpUnit || 'xrp',
    entry.currency,
    entry.issuer,
    entry.mptIssuanceId,
  );
}

function paymentAddXrpAmounts(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;
  if (typeof obj.delivered_amount === 'string' && /^\d+$/.test(obj.delivered_amount)) {
    obj.delivered_amount_xrp = paymentDropsToXrp(obj.delivered_amount);
  }
  const tx = obj.tx_json || obj.tx;
  if (tx && typeof tx === 'object') {
    const amount = tx.DeliverMax !== undefined ? tx.DeliverMax : tx.Amount;
    if (typeof amount === 'string' && /^\d+$/.test(amount)) {
      obj.amount_xrp = paymentDropsToXrp(amount);
    }
    if (typeof tx.Fee === 'string' && /^\d+$/.test(tx.Fee)) {
      obj.fee_xrp = paymentDropsToXrp(tx.Fee);
    }
  }
  return obj;
}

async function paymentRpcRequest(
  this: IExecuteFunctions,
  url: string,
  rpcMethod: string,
  params: Record<string, any>,
  throwOnError: boolean = true,
): Promise<any> {
  const options: any = {
    method: 'POST',
    url,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: { method: rpcMethod, params: [{ api_version: 2, ...params }] },
    json: true,
  };
  let response = await this.helpers.httpRequest(options) as any;
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(this.getNode(), `XRPL ${rpcMethod} returned a non-JSON response: ${response.slice(0, 200)}`);
    }
  }
  const result = response && response.result !== undefined ? response.result : response;
  if (throwOnError && result && result.status === 'error') {
    throw new NodeOperationError(
      this.getNode(),
      `XRPL ${rpcMethod} failed: ${result.error_message || result.error || 'Unknown error'}`,
      { description: `Error code: ${result.error || 'unknown'}` },
    );
  }
  return result;
}

async function paymentSignAndSubmit(
  this: IExecuteFunctions,
  url: string,
  credentials: any,
  tx: Record<string, any>,
  waitForValidation: boolean,
  txOptions: Record<string, any>,
): Promise<any> {
  const seed = paymentGetSeed(credentials);
  if (!seed) {
    throw new NodeOperationError(this.getNode(), 'A wallet seed is required in the XRPL credentials to sign transactions');
  }
  let wallet: any;
  try {
    wallet = Wallet.fromSeed(seed) as any;
  } catch (error: any) {
    throw new NodeOperationError(this.getNode(), 'Invalid wallet seed in XRPL credentials: ' + error.message);
  }
  if (!wallet) {
    throw new NodeOperationError(this.getNode(), 'Could not derive a wallet from the configured seed');
  }
  const account = wallet.classicAddress || wallet.address;
  const prepared: Record<string, any> = { ...tx, Account: account };

  // Sequence
  const accountInfo = await paymentRpcRequest.call(this, url, 'account_info', { account, ledger_index: 'current' }) as any;
  if (!accountInfo || !accountInfo.account_data || accountInfo.account_data.Sequence === undefined) {
    throw new NodeOperationError(this.getNode(), `Could not read Sequence for account ${account}`);
  }
  prepared.Sequence = Number(accountInfo.account_data.Sequence);

  // Fee
  if (txOptions.fee !== undefined && txOptions.fee !== null && String(txOptions.fee).trim() !== '') {
    prepared.Fee = paymentNormalizeDrops(String(txOptions.fee));
  } else {
    const feeResult = await paymentRpcRequest.call(this, url, 'fee', {}) as any;
    const drops = (feeResult && feeResult.drops) || {};
    const baseFee = parseInt(drops.base_fee || '10', 10) || 10;
    const openLedgerFee = parseInt(drops.open_ledger_fee || String(baseFee), 10) || baseFee;
    const minimumFee = parseInt(drops.minimum_fee || String(baseFee), 10) || baseFee;
    const fee = Math.max(baseFee, openLedgerFee, minimumFee);
    const maxFee = txOptions.maxFee !== undefined && txOptions.maxFee !== '' ? Number(txOptions.maxFee) : 2000000;
    if (fee > maxFee) {
      throw new NodeOperationError(
        this.getNode(),
        `Autofilled fee of ${fee} drops exceeds the configured maximum of ${maxFee} drops`,
        { description: 'The network is congested. Increase "Max Fee (Drops)" or retry later.' },
      );
    }
    prepared.Fee = String(fee);
  }

  // LastLedgerSequence
  const offset = txOptions.lastLedgerOffset !== undefined && txOptions.lastLedgerOffset !== '' ? Number(txOptions.lastLedgerOffset) : 20;
  const ledgerCurrent = await paymentRpcRequest.call(this, url, 'ledger_current', {}) as any;
  prepared.LastLedgerSequence = Number(ledgerCurrent.ledger_current_index) + offset;

  // NetworkID is required only on chains with a network ID above 1024
  if (credentials && credentials.networkId !== undefined && Number(credentials.networkId) > 1024) {
    prepared.NetworkID = Number(credentials.networkId);
  }

  const signed = wallet.sign(prepared) as any;
  if (!signed || !signed.tx_blob) {
    throw new NodeOperationError(this.getNode(), 'Local signing failed: no tx_blob produced');
  }

  const submitResult = await paymentRpcRequest.call(this, url, 'submit', { tx_blob: signed.tx_blob }) as any;
  const engineResult = String(submitResult.engine_result || '');
  const hash = signed.hash || (submitResult.tx_json && submitResult.tx_json.hash);

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(
      this.getNode(),
      `Transaction rejected with ${engineResult}: ${submitResult.engine_result_message || ''}`.trim(),
      { description: `The transaction was not applied to the ledger. Hash: ${hash}` },
    );
  }

  const base: Record<string, any> = {
    hash,
    account,
    engine_result: engineResult,
    engine_result_code: submitResult.engine_result_code,
    engine_result_message: submitResult.engine_result_message,
    accepted: submitResult.accepted,
    applied: submitResult.applied,
    broadcast: submitResult.broadcast,
    queued: submitResult.queued,
    Sequence: prepared.Sequence,
    Fee: prepared.Fee,
    LastLedgerSequence: prepared.LastLedgerSequence,
  };

  if (!waitForValidation) {
    return { ...base, validated: false, tx_json: submitResult.tx_json };
  }

  const timeoutSeconds = txOptions.validationTimeout !== undefined && txOptions.validationTimeout !== '' ? Number(txOptions.validationTimeout) : 30;
  const deadline = Date.now() + timeoutSeconds * 1000;

  for (;;) {
    const txResult = await paymentRpcRequest.call(this, url, 'tx', { transaction: hash, binary: false }, false) as any;
    if (txResult && txResult.validated === true) {
      const meta = txResult.meta || {};
      const finalResult = meta.TransactionResult;
      const output: Record<string, any> = {
        ...base,
        validated: true,
        ledger_index: txResult.ledger_index,
        close_time_iso: txResult.close_time_iso,
        TransactionResult: finalResult,
        delivered_amount: meta.delivered_amount,
        tx_json: txResult.tx_json || txResult.tx || undefined,
        meta,
      };
      if (finalResult !== 'tesSUCCESS') {
        const isTec = typeof finalResult === 'string' && finalResult.startsWith('tec');
        throw new NodeOperationError(
          this.getNode(),
          `Transaction ${hash} failed with ${finalResult}`,
          {
            description: isTec
              ? 'tec results are final failures. The transaction fee was still consumed.'
              : 'The transaction did not succeed.',
          },
        );
      }
      return output;
    }
    if (Date.now() >= deadline) {
      return {
        ...base,
        validated: false,
        status: 'pending',
        message: `Transaction was not validated within ${timeoutSeconds} seconds. It may still be validated before ledger ${prepared.LastLedgerSequence}. Use the Get operation with the hash to check later.`,
      };
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 1000));
  }
}

function paymentFindCreatedCheckId(meta: any): string | undefined {
  if (!meta || !Array.isArray(meta.AffectedNodes)) return undefined;
  for (const node of meta.AffectedNodes) {
    if (node && node.CreatedNode && node.CreatedNode.LedgerEntryType === 'Check') {
      return node.CreatedNode.LedgerIndex;
    }
  }
  return undefined;
}

export async function executePaymentOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));
  const url = paymentResolveUrl(credentials);

  for (let i = 0; i < items.length; i++) {
    try {
      let result: any;

      switch (operation) {
        case 'create': {
          const destination = String(this.getNodeParameter('destination', i) as string).trim();
          const amountType = this.getNodeParameter('amountType', i, 'xrp') as string;
          const xrpUnit = amountType === 'xrp' ? (this.getNodeParameter('xrpUnit', i, 'xrp') as string) : 'xrp';
          const amountValue = this.getNodeParameter('amount', i) as string;
          const currency = amountType === 'issued' ? (this.getNodeParameter('currency', i, '') as string) : undefined;
          const issuer = amountType === 'issued' ? (this.getNodeParameter('issuer', i, '') as string) : undefined;
          const mptIssuanceId = amountType === 'mpt' ? (this.getNodeParameter('mptIssuanceId', i, '') as string) : undefined;
          const checkDestinationTag = this.getNodeParameter('checkDestinationTag', i, true) as boolean;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          if (!destination) {
            throw new NodeOperationError(this.getNode(), 'Destination is required', { itemIndex: i });
          }

          const tx: Record<string, any> = {
            TransactionType: 'Payment',
            Destination: destination,
            Amount: paymentBuildAmount(amountType, amountValue, xrpUnit, currency, issuer, mptIssuanceId),
          };

          if (additionalFields.destinationTag !== undefined && additionalFields.destinationTag !== '' && additionalFields.destinationTag !== null) {
            tx.DestinationTag = Number(additionalFields.destinationTag);
          }
          if (additionalFields.sourceTag !== undefined && additionalFields.sourceTag !== '' && additionalFields.sourceTag !== null) {
            tx.SourceTag = Number(additionalFields.sourceTag);
          }
          if (additionalFields.invoiceId) {
            tx.InvoiceID = paymentInvoiceId(additionalFields.invoiceId);
          }
          if (additionalFields.memos && Array.isArray(additionalFields.memos.memo)) {
            const memos: any[] = [];
            for (const memo of additionalFields.memos.memo) {
              const memoObj: Record<string, any> = {};
              if (memo.memoType) memoObj.MemoType = paymentTextToHex(memo.memoType);
              if (memo.memoData) memoObj.MemoData = paymentTextToHex(memo.memoData);
              if (memo.memoFormat) memoObj.MemoFormat = paymentTextToHex(memo.memoFormat);
              if (Object.keys(memoObj).length > 0) memos.push({ Memo: memoObj });
            }
            if (memos.length > 0) tx.Memos = memos;
          }
          if (additionalFields.paths !== undefined && additionalFields.paths !== '' && additionalFields.paths !== null) {
            let paths: any = additionalFields.paths;
            if (typeof paths === 'string') {
              try {
                paths = JSON.parse(paths) as any;
              } catch (error: any) {
                throw new NodeOperationError(this.getNode(), 'Paths must be valid JSON: ' + error.message, { itemIndex: i });
              }
            }
            if (!Array.isArray(paths)) {
              throw new NodeOperationError(this.getNode(), 'Paths must be a JSON array of paths', { itemIndex: i });
            }
            if (paths.length > 0) tx.Paths = paths;
          }

          let flags = 0;
          const flagList: string[] = Array.isArray(additionalFields.flags) ? additionalFields.flags : [];
          if (flagList.includes('tfNoRippleDirect')) flags |= 0x00010000;
          if (flagList.includes('tfPartialPayment')) flags |= 0x00020000;
          if (flagList.includes('tfLimitQuality')) flags |= 0x00040000;
          if (flags !== 0) tx.Flags = flags;

          const sendMax = paymentAmountFromCollection(this.getNodeParameter('sendMax', i, {}));
          if (sendMax !== undefined) tx.SendMax = sendMax;
          const deliverMin = paymentAmountFromCollection(this.getNodeParameter('deliverMin', i, {}));
          if (deliverMin !== undefined) {
            if ((flags & 0x00020000) === 0) {
              throw new NodeOperationError(
                this.getNode(),
                'Deliver Min can only be used with the Partial Payment (tfPartialPayment) flag',
                { itemIndex: i },
              );
            }
            tx.DeliverMin = deliverMin;
          }

          if (checkDestinationTag && tx.DestinationTag === undefined) {
            const destInfo = await paymentRpcRequest.call(this, url, 'account_info', { account: destination, ledger_index: 'validated' }, false) as any;
            if (destInfo && destInfo.status !== 'error') {
              const requiresTag =
                (destInfo.account_flags && destInfo.account_flags.requireDestinationTag === true) ||
                ((Number((destInfo.account_data && destInfo.account_data.Flags) || 0) & 0x00020000) !== 0);
              if (requiresTag) {
                throw new NodeOperationError(
                  this.getNode(),
                  `Destination ${destination} requires a destination tag, but none was provided`,
                  { itemIndex: i, description: 'Add a Destination Tag in Additional Fields, or disable "Check Destination Tag Requirement".' },
                );
              }
            }
          }

          result = await paymentSignAndSubmit.call(this, url, credentials, tx, waitForValidation, txOptions) as any;
          result = paymentAddXrpAmounts(result);
          break;
        }

        case 'get': {
          const transactionHash = String(this.getNodeParameter('transactionHash', i) as string).trim();
          const getOptions = this.getNodeParameter('getOptions', i, {}) as any;
          if (!transactionHash) {
            throw new NodeOperationError(this.getNode(), 'Transaction Hash is required', { itemIndex: i });
          }
          const binary = getOptions.binary === true;
          const apiVersion = getOptions.apiVersion !== undefined ? Number(getOptions.apiVersion) : 2;
          const response = await paymentRpcRequest.call(this, url, 'tx', {
            transaction: transactionHash,
            binary,
            api_version: apiVersion,
          }) as any;
          result = { ...response };
          if (!binary && result.meta && typeof result.meta === 'object') {
            result.TransactionResult = result.meta.TransactionResult;
            if (result.meta.delivered_amount !== undefined) {
              result.delivered_amount = result.meta.delivered_amount;
            }
          }
          if (getOptions.addXrpAmounts !== false && !binary) {
            result = paymentAddXrpAmounts(result);
          }
          break;
        }

        case 'getAll': {
          const account = String(this.getNodeParameter('account', i) as string).trim();
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : (this.getNodeParameter('limit', i, 50) as number);
          const opts = this.getNodeParameter('getAllOptions', i, {}) as any;
          const direction = (opts.direction as string) || 'all';
          const addXrp = opts.addXrpAmounts !== false;

          let marker: any = undefined;
          if (opts.marker) {
            try {
              marker = JSON.parse(opts.marker) as any;
            } catch (error: any) {
              marker = opts.marker;
            }
          }

          const pageSize = returnAll ? 400 : Math.min(400, Math.max(limit * 2, 50));
          const collected: any[] = [];

          do {
            const params: Record<string, any> = {
              account,
              ledger_index_min: opts.ledgerIndexMin !== undefined && opts.ledgerIndexMin !== '' ? Number(opts.ledgerIndexMin) : -1,
              ledger_index_max: opts.ledgerIndexMax !== undefined && opts.ledgerIndexMax !== '' ? Number(opts.ledgerIndexMax) : -1,
              limit: pageSize,
              binary: false,
              forward: opts.forward === true,
            };
            if (marker !== undefined) params.marker = marker;

            const page = await paymentRpcRequest.call(this, url, 'account_tx', params) as any;
            const transactions: any[] = Array.isArray(page.transactions) ? page.transactions : [];

            for (const entry of transactions) {
              const txData = entry.tx_json || entry.tx || {};
              if (txData.TransactionType !== 'Payment') continue;
              const isSent = txData.Account === account;
              const isReceived = txData.Destination === account;
              if (direction === 'sent' && !isSent) continue;
              if (direction === 'received' && !isReceived) continue;
              const meta = entry.meta || {};
              let record: any = {
                hash: entry.hash || txData.hash,
                ledger_index: entry.ledger_index !== undefined ? entry.ledger_index : txData.ledger_index,
                close_time_iso: entry.close_time_iso,
                validated: entry.validated,
                direction: isSent ? 'sent' : 'received',
                TransactionResult: meta.TransactionResult,
                delivered_amount: meta.delivered_amount,
                tx_json: txData,
                meta,
              };
              if (addXrp) record = paymentAddXrpAmounts(record);
              collected.push(record);
              if (!returnAll && collected.length >= limit) break;
            }

            if (!returnAll && collected.length >= limit) break;
            const nextMarker = page.marker;
            if (nextMarker === undefined || nextMarker === null || JSON.stringify(nextMarker) === JSON.stringify(marker)) {
              marker = undefined;
            } else {
              marker = nextMarker;
            }
          } while (marker !== undefined);

          for (const record of collected) {
            returnData.push({ json: record, pairedItem: { item: i } });
          }
          continue;
        }

        case 'findPath': {
          const sourceAccount = String(this.getNodeParameter('sourceAccount', i) as string).trim();
          const destinationAccount = String(this.getNodeParameter('destinationAccount', i) as string).trim();
          const pathAmountType = this.getNodeParameter('pathAmountType', i, 'issued') as string;
          const pathXrpUnit = pathAmountType === 'xrp' ? (this.getNodeParameter('pathXrpUnit', i, 'xrp') as string) : 'xrp';
          const pathAmountValue = this.getNodeParameter('pathAmountValue', i) as string;
          const pathCurrency = pathAmountType === 'issued' ? (this.getNodeParameter('pathCurrency', i, '') as string) : undefined;
          const pathIssuer = pathAmountType === 'issued' ? (this.getNodeParameter('pathIssuer', i, '') as string) : undefined;
          const findOpts = this.getNodeParameter('findPathOptions', i, {}) as any;

          const params: Record<string, any> = {
            source_account: sourceAccount,
            destination_account: destinationAccount,
            destination_amount: paymentBuildAmount(pathAmountType, pathAmountValue, pathXrpUnit, pathCurrency, pathIssuer),
          };

          const sendMax = paymentAmountFromCollection(this.getNodeParameter('pathSendMax', i, {}));
          if (sendMax !== undefined) params.send_max = sendMax;

          if (findOpts.sourceCurrencies && Array.isArray(findOpts.sourceCurrencies.currency)) {
            const sourceCurrencies: any[] = [];
            for (const entry of findOpts.sourceCurrencies.currency) {
              if (!entry || !entry.currency) continue;
              const code = String(entry.currency).trim();
              if (code.toUpperCase() === 'XRP') {
                sourceCurrencies.push({ currency: 'XRP' });
              } else {
                const sc: Record<string, any> = { currency: paymentEncodeCurrency(code) };
                if (entry.issuer) sc.issuer = String(entry.issuer).trim();
                sourceCurrencies.push(sc);
              }
            }
            if (sourceCurrencies.length > 0) {
              if (params.send_max !== undefined) {
                throw new NodeOperationError(this.getNode(), 'Send Max and Source Currencies cannot be used together', { itemIndex: i });
              }
              params.source_currencies = sourceCurrencies;
            }
          }

          if (params.destination_amount === '-1' || (typeof params.destination_amount === 'object' && params.destination_amount.value === '-1')) {
            if (params.send_max === undefined) {
              throw new NodeOperationError(this.getNode(), 'A destination amount of -1 requires Send Max', { itemIndex: i });
            }
          }

          const ledgerIndex = findOpts.ledgerIndex !== undefined && String(findOpts.ledgerIndex).trim() !== '' ? String(findOpts.ledgerIndex).trim() : 'validated';
          params.ledger_index = /^\d+$/.test(ledgerIndex) ? Number(ledgerIndex) : ledgerIndex;

          result = await paymentRpcRequest.call(this, url, 'ripple_path_find', params) as any;
          break;
        }

        case 'createCheck': {
          const destination = String(this.getNodeParameter('destination', i) as string).trim();
          const sendMaxType = this.getNodeParameter('checkSendMaxType', i, 'xrp') as string;
          const sendMaxXrpUnit = sendMaxType === 'xrp' ? (this.getNodeParameter('checkSendMaxXrpUnit', i, 'xrp') as string) : 'xrp';
          const sendMaxValue = this.getNodeParameter('checkSendMaxValue', i) as string;
          const sendMaxCurrency = sendMaxType === 'issued' ? (this.getNodeParameter('checkSendMaxCurrency', i, '') as string) : undefined;
          const sendMaxIssuer = sendMaxType === 'issued' ? (this.getNodeParameter('checkSendMaxIssuer', i, '') as string) : undefined;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const fields = this.getNodeParameter('checkAdditionalFields', i, {}) as any;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          if (!destination) {
            throw new NodeOperationError(this.getNode(), 'Destination is required', { itemIndex: i });
          }

          const tx: Record<string, any> = {
            TransactionType: 'CheckCreate',
            Destination: destination,
            SendMax: paymentBuildAmount(sendMaxType, sendMaxValue, sendMaxXrpUnit, sendMaxCurrency, sendMaxIssuer),
          };
          if (fields.destinationTag !== undefined && fields.destinationTag !== '' && fields.destinationTag !== null) {
            tx.DestinationTag = Number(fields.destinationTag);
          }
          if (fields.expiration) {
            tx.Expiration = paymentToRippleTime(fields.expiration);
          }
          if (fields.invoiceId) {
            tx.InvoiceID = paymentInvoiceId(fields.invoiceId);
          }

          result = await paymentSignAndSubmit.call(this, url, credentials, tx, waitForValidation, txOptions) as any;
          const checkId = paymentFindCreatedCheckId(result.meta);
          if (checkId) result.CheckID = checkId;
          result = paymentAddXrpAmounts(result);
          break;
        }

        case 'cashCheck': {
          const checkId = String(this.getNodeParameter('checkId', i) as string).trim();
          const cashMode = this.getNodeParameter('cashMode', i, 'amount') as string;
          const cashAmountType = this.getNodeParameter('cashAmountType', i, 'xrp') as string;
          const cashXrpUnit = cashAmountType === 'xrp' ? (this.getNodeParameter('cashXrpUnit', i, 'xrp') as string) : 'xrp';
          const cashValue = this.getNodeParameter('cashValue', i) as string;
          const cashCurrency = cashAmountType === 'issued' ? (this.getNodeParameter('cashCurrency', i, '') as string) : undefined;
          const cashIssuer = cashAmountType === 'issued' ? (this.getNodeParameter('cashIssuer', i, '') as string) : undefined;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          if (!/^[0-9A-Fa-f]{64}$/.test(checkId)) {
            throw new NodeOperationError(this.getNode(), 'Check ID must be a 64-character hex string', { itemIndex: i });
          }

          const amount = paymentBuildAmount(cashAmountType, cashValue, cashXrpUnit, cashCurrency, cashIssuer);
          const tx: Record<string, any> = { TransactionType: 'CheckCash', CheckID: checkId.toUpperCase() };
          if (cashMode === 'deliverMin') {
            tx.DeliverMin = amount;
          } else {
            tx.Amount = amount;
          }

          result = await paymentSignAndSubmit.call(this, url, credentials, tx, waitForValidation, txOptions) as any;
          result = paymentAddXrpAmounts(result);
          break;
        }

        case 'cancelCheck': {
          const checkId = String(this.getNodeParameter('checkId', i) as string).trim();
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          if (!/^[0-9A-Fa-f]{64}$/.test(checkId)) {
            throw new NodeOperationError(this.getNode(), 'Check ID must be a 64-character hex string', { itemIndex: i });
          }

          const tx: Record<string, any> = { TransactionType: 'CheckCancel', CheckID: checkId.toUpperCase() };
          result = await paymentSignAndSubmit.call(this, url, credentials, tx, waitForValidation, txOptions) as any;
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation);
      }

      returnData.push({ json: result, pairedItem: { item: i } });
    } catch (error: any) {
      if (this.continueOnFail()) {
        returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
      } else {
        throw error;
      }
    }
  }

  return returnData;
}

const TRUST_LINE_NETWORK_URLS: { [key: string]: string } = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  mainnetCommunity: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const TRUST_LINE_TX_FLAGS: { [key: string]: number } = {
  tfSetfAuth: 0x00010000,
  tfSetNoRipple: 0x00020000,
  tfClearNoRipple: 0x00040000,
  tfSetFreeze: 0x00100000,
  tfClearFreeze: 0x00200000,
  tfSetDeepFreeze: 0x00400000,
  tfClearDeepFreeze: 0x00800000,
};

const TRUST_LINE_LSF_DEFAULT_RIPPLE = 0x00800000;

function trustLineResolveUrl(credentials: any): string {
  const network = credentials?.network as string | undefined;
  if (network && network !== 'custom' && TRUST_LINE_NETWORK_URLS[network]) {
    return TRUST_LINE_NETWORK_URLS[network];
  }
  const custom = (credentials?.customUrl || credentials?.baseUrl || '') as string;
  if (custom && String(custom).trim() !== '') {
    return String(custom).trim();
  }
  return TRUST_LINE_NETWORK_URLS.mainnet;
}

function trustLineSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function trustLineEncodeCurrency(node: any, rawCode: string): string {
  const code = String(rawCode ?? '').trim();
  if (code === '') {
    throw new NodeOperationError(node, 'Currency code is required');
  }
  if (code.toUpperCase() === 'XRP') {
    throw new NodeOperationError(node, '"XRP" cannot be used as an issued currency code. Trust lines are only for issued tokens.');
  }
  if (code.length === 3) {
    return code;
  }
  if (/^[0-9A-Fa-f]{40}$/.test(code)) {
    if (code.substring(0, 2) === '00' && /^0+$/.test(code)) {
      throw new NodeOperationError(node, 'The all-zero currency code is reserved for XRP');
    }
    return code.toUpperCase();
  }
  const hex = Buffer.from(code, 'utf8').toString('hex').toUpperCase();
  if (hex.length > 40) {
    throw new NodeOperationError(node, `Currency code "${code}" is too long. It must be at most 20 bytes.`);
  }
  return hex.padEnd(40, '0');
}

function trustLineDecodeCurrency(code: string): string {
  if (typeof code !== 'string') return code;
  if (!/^[0-9A-Fa-f]{40}$/.test(code)) return code;
  if (code.substring(0, 2) === '00') return code;
  let hex = code.toUpperCase();
  while (hex.endsWith('00')) {
    hex = hex.substring(0, hex.length - 2);
  }
  if (hex.length === 0) return code;
  const text = Buffer.from(hex, 'hex').toString('utf8');
  if (/^[\x20-\x7E]+$/.test(text)) return text;
  return code;
}

function trustLineValidateValue(node: any, value: string, fieldName: string): string {
  const v = String(value ?? '').trim();
  if (!/^\d+(\.\d+)?([eE][-+]?\d+)?$/.test(v)) {
    throw new NodeOperationError(node, `${fieldName} must be a non-negative decimal number string, e.g. "1000" or "0.5". Received: "${value}"`);
  }
  return v;
}

function trustLineParseLedgerIndex(value: any): string | number {
  const v = String(value ?? '').trim();
  if (v === '') return 'validated';
  if (/^\d+$/.test(v)) return Number(v);
  return v;
}

function trustLineComputeFlags(node: any, selected: string[]): number {
  const list = Array.isArray(selected) ? selected : [];
  const conflicts: Array<[string, string]> = [
    ['tfSetNoRipple', 'tfClearNoRipple'],
    ['tfSetFreeze', 'tfClearFreeze'],
    ['tfSetDeepFreeze', 'tfClearDeepFreeze'],
  ];
  for (const [a, b] of conflicts) {
    if (list.includes(a) && list.includes(b)) {
      throw new NodeOperationError(node, `Flags ${a} and ${b} cannot be used together`);
    }
  }
  let flags = 0;
  for (const flag of list) {
    if (TRUST_LINE_TX_FLAGS[flag] === undefined) {
      throw new NodeOperationError(node, `Unknown TrustSet flag: ${flag}`);
    }
    flags = (flags | TRUST_LINE_TX_FLAGS[flag]) >>> 0;
  }
  return flags >>> 0;
}

function trustLineGetWallet(node: any, credentials: any): any {
  const seed = String(credentials?.seed ?? credentials?.secret ?? credentials?.familySeed ?? '').trim();
  if (!seed) {
    throw new NodeOperationError(node, 'An account seed (family secret) is required in the XRPL credentials to sign transactions');
  }
  try {
    return Wallet.fromSeed(seed) as any;
  } catch (error: any) {
    throw new NodeOperationError(node, 'Invalid XRPL seed: ' + (error?.message ?? 'unable to derive keys'));
  }
}

function trustLineSignerAccount(credentials: any, wallet: any): string {
  const configured = String(credentials?.address ?? '').trim();
  // A configured address that differs from the seed's address means the seed is a regular key for that account
  return configured !== '' ? configured : (wallet.classicAddress ?? wallet.address);
}

async function trustLineRpc(
  ctx: IExecuteFunctions,
  url: string,
  method: string,
  params: { [key: string]: any },
  allowError: boolean = false,
): Promise<any> {
  const options: any = {
    method: 'POST',
    url,
    headers: { 'Content-Type': 'application/json' },
    body: { method, params: [{ api_version: 2, ...params }] },
    json: true,
  };
  const response = (await ctx.helpers.httpRequest(options)) as any;
  const result = (response && response.result !== undefined ? response.result : response) as any;
  if (!result || typeof result !== 'object') {
    throw new NodeOperationError(ctx.getNode(), `Unexpected response from XRPL method "${method}"`);
  }
  if (result.status === 'error' && !allowError) {
    const code = result.error ?? 'unknownError';
    const message = result.error_message ?? result.error_exception ?? '';
    throw new NodeOperationError(
      ctx.getNode(),
      `XRPL ${method} error: ${code}${message ? ' - ' + message : ''}`,
      { description: JSON.stringify(result.request ?? {}, null, 2) },
    );
  }
  return result;
}

async function trustLineFindLine(
  ctx: IExecuteFunctions,
  url: string,
  account: string,
  issuer: string,
  currency: string,
): Promise<any> {
  let marker: any;
  let ledgerIndex: any = 'validated';
  let pages = 0;
  do {
    const params: { [key: string]: any } = { account, peer: issuer, ledger_index: ledgerIndex, limit: 400 };
    if (marker !== undefined) params.marker = marker;
    const result = (await trustLineRpc(ctx, url, 'account_lines', params)) as any;
    if (result.ledger_index !== undefined) ledgerIndex = result.ledger_index;
    const lines = Array.isArray(result.lines) ? result.lines : [];
    const match = lines.find(
      (line: any) =>
        String(line.currency).toUpperCase() === currency.toUpperCase() &&
        (line.account === undefined || line.account === issuer),
    );
    if (match) return match;
    marker = result.marker;
    pages++;
  } while (marker !== undefined && marker !== null && pages < 100);
  return undefined;
}

async function trustLineSubmitTransaction(
  ctx: IExecuteFunctions,
  url: string,
  wallet: any,
  account: string,
  tx: { [key: string]: any },
  itemIndex: number,
  prefetchedAccountInfo?: any,
): Promise<any> {
  const node = ctx.getNode();
  const txOptions = ctx.getNodeParameter('transactionOptions', itemIndex, {}) as any;
  const waitForValidation = ctx.getNodeParameter('waitForValidation', itemIndex, true) as boolean;
  const maxFee = Number(txOptions.maxFee ?? 2000);
  const lastLedgerOffset = Number(txOptions.lastLedgerOffset ?? 20);
  const timeoutSeconds = Number(txOptions.validationTimeout ?? 30);

  // Autofill: Sequence
  const accountInfo =
    prefetchedAccountInfo ??
    ((await trustLineRpc(ctx, url, 'account_info', { account, ledger_index: 'current' })) as any);
  const sequence = accountInfo?.account_data?.Sequence;
  if (sequence === undefined) {
    throw new NodeOperationError(node, `Could not read the Sequence for account ${account}`);
  }

  // Autofill: Fee and LastLedgerSequence
  const feeResult = (await trustLineRpc(ctx, url, 'fee', {})) as any;
  const drops = feeResult.drops ?? {};
  const baseFee = Number(drops.base_fee ?? drops.minimum_fee ?? 10);
  const openLedgerFee = Number(drops.open_ledger_fee ?? baseFee);
  const fee = Math.max(baseFee || 10, openLedgerFee || 0);
  if (fee > maxFee) {
    throw new NodeOperationError(
      node,
      `Current network fee (${fee} drops) exceeds the configured Max Fee (${maxFee} drops)`,
      { description: 'Increase "Max Fee (Drops)" in Transaction Options or retry later when the network is less busy.' },
    );
  }
  const currentLedger = Number(feeResult.ledger_current_index);
  if (!currentLedger) {
    throw new NodeOperationError(node, 'Could not determine the current ledger index from the fee method');
  }
  const lastLedgerSequence = currentLedger + lastLedgerOffset;

  const fullTx: { [key: string]: any } = {
    ...tx,
    Account: account,
    Sequence: Number(sequence),
    Fee: String(fee),
    LastLedgerSequence: lastLedgerSequence,
  };
  if (txOptions.networkId && Number(txOptions.networkId) > 0) fullTx.NetworkID = Number(txOptions.networkId);
  if (txOptions.sourceTag && Number(txOptions.sourceTag) > 0) fullTx.SourceTag = Number(txOptions.sourceTag);

  let signed: any;
  try {
    signed = wallet.sign(fullTx as any) as any;
  } catch (error: any) {
    throw new NodeOperationError(node, 'Failed to sign transaction: ' + (error?.message ?? 'unknown error'));
  }
  const hash = signed.hash as string;

  const submitResult = (await trustLineRpc(ctx, url, 'submit', { tx_blob: signed.tx_blob })) as any;
  const engineResult = String(submitResult.engine_result ?? '');
  const engineMessage = String(submitResult.engine_result_message ?? '');

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(node, `Transaction rejected: ${engineResult}${engineMessage ? ' - ' + engineMessage : ''}`, {
      description: engineResult.startsWith('tel')
        ? 'tel results are local server rejections. The transaction was not applied.'
        : 'tem and tef results are not applied to the ledger. No fee was charged.',
    });
  }

  if (!waitForValidation) {
    return {
      hash,
      validated: false,
      engine_result: engineResult,
      engine_result_message: engineMessage,
      accepted: submitResult.accepted,
      applied: submitResult.applied,
      queued: submitResult.queued,
      tx_json: submitResult.tx_json ?? fullTx,
      last_ledger_sequence: lastLedgerSequence,
    };
  }

  const deadline = Date.now() + timeoutSeconds * 1000;
  while (true) {
    const txResult = (await trustLineRpc(
      ctx,
      url,
      'tx',
      { transaction: hash, min_ledger: currentLedger, max_ledger: lastLedgerSequence },
      true,
    )) as any;

    if (txResult.status !== 'error' && txResult.validated === true) {
      const finalResult = String(txResult.meta?.TransactionResult ?? '');
      if (finalResult !== 'tesSUCCESS') {
        throw new NodeOperationError(node, `Transaction failed with result ${finalResult} (hash ${hash})`, {
          description: finalResult.startsWith('tec')
            ? 'tec results are final failures. The transaction fee was still consumed.'
            : 'The transaction was validated but did not succeed.',
        });
      }
      return {
        hash,
        validated: true,
        result: finalResult,
        engine_result: engineResult,
        engine_result_message: engineMessage,
        ledger_index: txResult.ledger_index,
        close_time_iso: txResult.close_time_iso,
        tx_json: txResult.tx_json ?? fullTx,
        meta: txResult.meta,
      };
    }

    if (txResult.status === 'error') {
      if (txResult.error === 'txnNotFound') {
        if (txResult.searched_all === true) {
          throw new NodeOperationError(
            node,
            `Transaction ${hash} expired: it was not included in a validated ledger before LastLedgerSequence ${lastLedgerSequence}`,
          );
        }
      } else {
        throw new NodeOperationError(
          node,
          `XRPL tx error while waiting for validation: ${txResult.error}${txResult.error_message ? ' - ' + txResult.error_message : ''}`,
        );
      }
    }

    if (Date.now() >= deadline) {
      throw new NodeOperationError(
        node,
        `Transaction ${hash} was not validated within ${timeoutSeconds} seconds (preliminary result: ${engineResult})`,
        { description: 'The transaction may still be validated later. Check it by hash before retrying.' },
      );
    }
    await trustLineSleep(1000);
  }
}

export async function executeTrustLineOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));
  const url = trustLineResolveUrl(credentials);

  let cachedWallet: any = null;
  const getWallet = (): any => {
    if (!cachedWallet) cachedWallet = trustLineGetWallet(this.getNode(), credentials);
    return cachedWallet;
  };

  for (let i = 0; i < items.length; i++) {
    try {
      let result: any;
      switch (operation) {
        case 'create': {
          const currency = trustLineEncodeCurrency(this.getNode(), this.getNodeParameter('currency', i) as string);
          const issuer = String(this.getNodeParameter('issuer', i) as string).trim();
          const value = trustLineValidateValue(this.getNode(), this.getNodeParameter('limitValue', i) as string, 'Limit');
          const flags = trustLineComputeFlags(this.getNode(), this.getNodeParameter('flags', i, []) as string[]);
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;

          const wallet = getWallet();
          const account = trustLineSignerAccount(credentials, wallet);
          if (issuer === account) {
            throw new NodeOperationError(this.getNode(), 'The issuer cannot be the same as the signing account');
          }

          const tx: { [key: string]: any } = {
            TransactionType: 'TrustSet',
            LimitAmount: { currency, issuer, value },
            Flags: flags,
          };
          if (additionalFields.qualityIn !== undefined) tx.QualityIn = Number(additionalFields.qualityIn);
          if (additionalFields.qualityOut !== undefined) tx.QualityOut = Number(additionalFields.qualityOut);

          result = (await trustLineSubmitTransaction(this, url, wallet, account, tx, i)) as any;
          break;
        }

        case 'update': {
          const currency = trustLineEncodeCurrency(this.getNode(), this.getNodeParameter('currency', i) as string);
          const issuer = String(this.getNodeParameter('issuer', i) as string).trim();
          const rawLimit = String((this.getNodeParameter('newLimitValue', i, '') as string) ?? '').trim();
          const flags = trustLineComputeFlags(this.getNode(), this.getNodeParameter('flags', i, []) as string[]);
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;

          const wallet = getWallet();
          const account = trustLineSignerAccount(credentials, wallet);

          let value: string;
          if (rawLimit === '') {
            const existing = (await trustLineFindLine(this, url, account, issuer, currency)) as any;
            if (!existing) {
              throw new NodeOperationError(
                this.getNode(),
                `No existing trust line found between ${account} and ${issuer} for currency ${currency}. Use the Create operation instead.`,
              );
            }
            value = String(existing.limit);
          } else {
            value = trustLineValidateValue(this.getNode(), rawLimit, 'New Limit');
          }

          const tx: { [key: string]: any } = {
            TransactionType: 'TrustSet',
            LimitAmount: { currency, issuer, value },
            Flags: flags,
          };
          if (additionalFields.qualityIn !== undefined) tx.QualityIn = Number(additionalFields.qualityIn);
          if (additionalFields.qualityOut !== undefined) tx.QualityOut = Number(additionalFields.qualityOut);

          result = (await trustLineSubmitTransaction(this, url, wallet, account, tx, i)) as any;
          break;
        }

        case 'delete': {
          const currency = trustLineEncodeCurrency(this.getNode(), this.getNodeParameter('currency', i) as string);
          const issuer = String(this.getNodeParameter('issuer', i) as string).trim();
          const deleteOptions = this.getNodeParameter('deleteOptions', i, {}) as any;
          const noRippleMode = (deleteOptions.noRippleMode ?? 'auto') as string;
          const verify = deleteOptions.verifyBeforeDelete !== false;

          const wallet = getWallet();
          const account = trustLineSignerAccount(credentials, wallet);

          if (verify) {
            const existing = (await trustLineFindLine(this, url, account, issuer, currency)) as any;
            if (!existing) {
              throw new NodeOperationError(
                this.getNode(),
                `No trust line found between ${account} and ${issuer} for currency ${currency}`,
              );
            }
            if (Number(existing.balance) !== 0) {
              throw new NodeOperationError(
                this.getNode(),
                `Cannot delete the trust line: its balance is ${existing.balance}. The balance must be 0.`,
                { description: 'Send the remaining tokens back to the issuer or sell them before deleting the line.' },
              );
            }
          }

          const accountInfo = (await trustLineRpc(this, url, 'account_info', {
            account,
            ledger_index: 'current',
          })) as any;

          let flags = 0;
          if (noRippleMode === 'auto') {
            const accountFlags = Number(accountInfo?.account_data?.Flags ?? 0);
            const defaultRipple =
              accountInfo?.account_flags?.defaultRipple === true ||
              (accountFlags & TRUST_LINE_LSF_DEFAULT_RIPPLE) !== 0;
            flags |= defaultRipple ? TRUST_LINE_TX_FLAGS.tfClearNoRipple : TRUST_LINE_TX_FLAGS.tfSetNoRipple;
          } else if (noRippleMode === 'set') {
            flags |= TRUST_LINE_TX_FLAGS.tfSetNoRipple;
          } else if (noRippleMode === 'clear') {
            flags |= TRUST_LINE_TX_FLAGS.tfClearNoRipple;
          }
          if (deleteOptions.clearFreeze === true) {
            flags |= TRUST_LINE_TX_FLAGS.tfClearFreeze;
          }

          const tx: { [key: string]: any } = {
            TransactionType: 'TrustSet',
            LimitAmount: { currency, issuer, value: '0' },
            Flags: flags >>> 0,
            QualityIn: 0,
            QualityOut: 0,
          };

          const submitted = (await trustLineSubmitTransaction(this, url, wallet, account, tx, i, accountInfo)) as any;
          result = { deleted: submitted.validated === true, ...submitted };
          break;
        }

        case 'getAll': {
          const account = String(this.getNodeParameter('account', i) as string).trim();
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = Number(this.getNodeParameter('limit', i, 50));
          const ledgerIndexParam = trustLineParseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated'));
          const options = this.getNodeParameter('getAllOptions', i, {}) as any;
          const splitIntoItems = options.splitIntoItems !== false;
          const decodeCurrency = options.decodeCurrency !== false;

          let ledgerIndex: any = ledgerIndexParam;
          let marker: any = options.marker ? String(options.marker) : undefined;
          let lines: any[] = [];
          let lastResult: any = {};
          let pages = 0;

          do {
            const params: { [key: string]: any } = {
              account,
              ledger_index: ledgerIndex,
              limit: returnAll ? 400 : Math.min(Math.max(limit, 10), 400),
            };
            if (options.peer) params.peer = String(options.peer).trim();
            if (marker !== undefined) params.marker = marker;

            lastResult = (await trustLineRpc(this, url, 'account_lines', params)) as any;
            if (lastResult.ledger_index !== undefined) ledgerIndex = lastResult.ledger_index;
            const pageLines = Array.isArray(lastResult.lines) ? lastResult.lines : [];
            lines = lines.concat(pageLines);
            marker = lastResult.marker;
            pages++;
          } while (returnAll && marker !== undefined && marker !== null && pages < 1000);

          if (!returnAll && lines.length > limit) lines = lines.slice(0, limit);
          if (decodeCurrency) {
            lines = lines.map((line: any) => ({ ...line, currency_code: trustLineDecodeCurrency(line.currency) }));
          }

          if (splitIntoItems) {
            result = lines.map((line: any) => ({ account, ...line }));
          } else {
            result = {
              account,
              ledger_index: lastResult.ledger_index,
              ledger_hash: lastResult.ledger_hash,
              validated: lastResult.validated,
              lines,
              marker: returnAll ? undefined : lastResult.marker,
            };
          }
          break;
        }

        case 'get': {
          const account1 = String(this.getNodeParameter('account1', i) as string).trim();
          const account2 = String(this.getNodeParameter('account2', i) as string).trim();
          const currency = trustLineEncodeCurrency(this.getNode(), this.getNodeParameter('currency', i) as string);
          const ledgerIndex = trustLineParseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated'));

          if (account1 === account2) {
            throw new NodeOperationError(this.getNode(), 'Account 1 and Account 2 must be different');
          }

          const entry = (await trustLineRpc(this, url, 'ledger_entry', {
            ripple_state: { accounts: [account1, account2], currency },
            ledger_index: ledgerIndex,
          })) as any;

          const nodeData = (entry.node ?? {}) as any;
          result = {
            ...nodeData,
            index: entry.index ?? nodeData.index,
            ledger_index: entry.ledger_index,
            validated: entry.validated,
            currency_code: trustLineDecodeCurrency(nodeData?.Balance?.currency ?? currency),
          };
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation);
      }

      if (Array.isArray(result)) {
        for (const entry of result) {
          returnData.push({ json: entry, pairedItem: { item: i } });
        }
      } else {
        returnData.push({ json: result, pairedItem: { item: i } });
      }
    } catch (error: any) {
      if (this.continueOnFail()) {
        returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
      } else {
        throw error;
      }
    }
  }

  return returnData;
}

export async function executeOfferOperations(
	this: IExecuteFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const returnData: INodeExecutionData[] = [];
	const operation = this.getNodeParameter('operation', 0) as string;
	const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));

	const RIPPLE_EPOCH_OFFSET = 946684800;
	const OFFER_FLAG_VALUES: Record<string, number> = {
		passive: 0x00010000,
		immediateOrCancel: 0x00020000,
		fillOrKill: 0x00040000,
		sell: 0x00080000,
	};
	const NETWORK_URLS: Record<string, string> = {
		mainnet: 'https://s1.ripple.com:51234/',
		mainnetFullHistory: 'https://s2.ripple.com:51234/',
		mainnetCluster: 'https://xrplcluster.com/',
		community: 'https://xrplcluster.com/',
		testnet: 'https://s.altnet.rippletest.net:51234/',
		devnet: 'https://s.devnet.rippletest.net:51234/',
	};

	const resolveEndpoint = (): string => {
		const network = credentials.network as string | undefined;
		const custom = (credentials.customUrl || credentials.url || credentials.serverUrl || credentials.baseUrl) as
			| string
			| undefined;
		if (network === 'custom') {
			if (!custom) {
				throw new NodeOperationError(this.getNode(), 'A custom XRPL server URL must be set in the credentials');
			}
			return custom;
		}
		if (network && NETWORK_URLS[network]) {
			return NETWORK_URLS[network];
		}
		return custom || NETWORK_URLS.mainnet;
	};
	const endpoint = resolveEndpoint();

	const rpc = async (method: string, params: Record<string, any>, allowedErrors: string[] = []): Promise<any> => {
		const headers: Record<string, string> = {
			'Content-Type': 'application/json',
			Accept: 'application/json',
		};
		if (credentials.apiKey) {
			headers.Authorization = 'Bearer ' + credentials.apiKey;
		}
		const options: any = {
			method: 'POST',
			url: endpoint,
			headers,
			body: { method, params: [{ ...params, api_version: 2 }] },
			json: true,
		};
		let response: any;
		try {
			response = (await this.helpers.httpRequest(options)) as any;
		} catch (error: any) {
			throw new NodeOperationError(this.getNode(), `XRPL request "${method}" failed: ${error.message}`);
		}
		if (typeof response === 'string') {
			try {
				response = JSON.parse(response) as any;
			} catch (error: any) {
				throw new NodeOperationError(this.getNode(), `XRPL request "${method}" returned a non-JSON response`);
			}
		}
		const result = response?.result as any;
		if (!result || typeof result !== 'object') {
			throw new NodeOperationError(this.getNode(), `XRPL request "${method}" returned an unexpected response`);
		}
		if (result.status === 'error' || result.error) {
			if (result.error && allowedErrors.includes(result.error)) {
				return result;
			}
			throw new NodeOperationError(
				this.getNode(),
				`XRPL error in "${method}": ${result.error || 'unknown'}${result.error_message ? ' - ' + result.error_message : ''}`,
			);
		}
		return result;
	};

	let cachedWallet: any;
	const getWallet = (): any => {
		if (cachedWallet) return cachedWallet;
		const seed = credentials.seed || credentials.secret || credentials.familySeed;
		if (!seed) {
			throw new NodeOperationError(
				this.getNode(),
				'No secret/seed configured in the XRPL credentials. A seed is required to sign transactions.',
			);
		}
		const opts: any = {};
		if (credentials.algorithm) {
			opts.algorithm = credentials.algorithm === 'secp256k1' ? 'ecdsa-secp256k1' : credentials.algorithm;
		}
		try {
			cachedWallet = (Wallet as any).fromSeed(String(seed).trim(), opts) as any;
		} catch (error: any) {
			throw new NodeOperationError(this.getNode(), `Invalid XRPL seed in credentials: ${error.message}`);
		}
		return cachedWallet;
	};
	const getWalletAddress = (): string => {
		const w = getWallet();
		return (w.classicAddress || w.address) as string;
	};
	const getDefaultAccount = (): string => {
		if (credentials.address) return String(credentials.address).trim();
		if (credentials.account) return String(credentials.account).trim();
		// A read only needs an account to look up. Say so, instead of the signing error from getWallet().
		if (!(credentials.seed || credentials.secret || credentials.familySeed)) {
			throw new NodeOperationError(
				this.getNode(),
				'No account given. Enter an account in the node, or set a wallet seed in the XRPL credentials.',
			);
		}
		return getWalletAddress();
	};

	const validateAddress = (value: string, label: string): string => {
		const v = String(value || '').trim();
		if (!/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(v)) {
			throw new NodeOperationError(this.getNode(), `${label} "${v}" is not a valid XRPL classic address`);
		}
		return v;
	};
	const validateHash256 = (value: string, label: string): string => {
		const v = String(value || '').trim();
		if (!/^[0-9A-Fa-f]{64}$/.test(v)) {
			throw new NodeOperationError(this.getNode(), `${label} must be a 64-character hex string`);
		}
		return v.toUpperCase();
	};
	const validateMptId = (value: string): string => {
		const v = String(value || '').trim();
		if (!/^[0-9A-Fa-f]{48}$/.test(v)) {
			throw new NodeOperationError(this.getNode(), 'MPT issuance ID must be a 48-character hex string');
		}
		return v.toUpperCase();
	};

	const toDrops = (value: string, unit: string, label: string): string => {
		const v = String(value ?? '').trim();
		let drops: string;
		if (unit === 'drops') {
			if (!/^\d+$/.test(v)) {
				throw new NodeOperationError(this.getNode(), `${label} must be a whole number of drops`);
			}
			drops = v.replace(/^0+(?=\d)/, '');
		} else {
			if (!/^\d+(\.\d+)?$/.test(v)) {
				throw new NodeOperationError(this.getNode(), `${label} must be a positive XRP amount (e.g. 10.5)`);
			}
			const [whole, fraction = ''] = v.split('.');
			if (fraction.length > 6) {
				throw new NodeOperationError(this.getNode(), `${label} cannot have more than 6 decimal places in XRP`);
			}
			drops = (whole + fraction.padEnd(6, '0')).replace(/^0+(?=\d)/, '');
		}
		if (/^0+$/.test(drops)) {
			throw new NodeOperationError(this.getNode(), `${label} must be greater than zero`);
		}
		return drops;
	};

	const encodeCurrency = (code: string): string => {
		const c = String(code || '').trim();
		if (!c) {
			throw new NodeOperationError(this.getNode(), 'Currency code is required');
		}
		if (c.toUpperCase() === 'XRP') {
			throw new NodeOperationError(this.getNode(), '"XRP" cannot be used as an issued currency code. Use the XRP asset type instead.');
		}
		if (/^[0-9A-Fa-f]{40}$/.test(c)) {
			const upper = c.toUpperCase();
			if (/^0{40}$/.test(upper)) {
				throw new NodeOperationError(this.getNode(), 'The all-zero currency code is reserved for XRP');
			}
			return upper;
		}
		if (c.length === 3 && /^[A-Za-z0-9?!@#$%^&*<>(){}[\]|]{3}$/.test(c)) {
			return c;
		}
		const hex = Buffer.from(c, 'utf8').toString('hex').toUpperCase();
		if (hex.length > 40) {
			throw new NodeOperationError(this.getNode(), `Currency code "${c}" is too long (max 20 bytes)`);
		}
		return hex.padEnd(40, '0');
	};

	const buildAmount = (prefix: string, i: number, label: string): any => {
		const type = this.getNodeParameter(`${prefix}Type`, i) as string;
		const value = String(this.getNodeParameter(`${prefix}Value`, i, '') ?? '').trim();
		if (type === 'xrp') {
			const unit = this.getNodeParameter(`${prefix}XrpUnit`, i, 'xrp') as string;
			return toDrops(value, unit, label);
		}
		if (type === 'mpt') {
			if (!/^\d+$/.test(value) || /^0+$/.test(value)) {
				throw new NodeOperationError(this.getNode(), `${label} must be a positive whole number for MPTs`);
			}
			return {
				mpt_issuance_id: validateMptId(this.getNodeParameter(`${prefix}MptIssuanceId`, i, '') as string),
				value: value.replace(/^0+(?=\d)/, ''),
			};
		}
		if (!/^\d+(\.\d+)?([eE][-+]?\d+)?$/.test(value) || Number(value) <= 0) {
			throw new NodeOperationError(this.getNode(), `${label} must be a positive number`);
		}
		return {
			currency: encodeCurrency(this.getNodeParameter(`${prefix}Currency`, i, '') as string),
			issuer: validateAddress(this.getNodeParameter(`${prefix}Issuer`, i, '') as string, `${label} issuer`),
			value,
		};
	};

	const buildBookAsset = (prefix: string, i: number, label: string): any => {
		const type = this.getNodeParameter(`${prefix}Type`, i) as string;
		if (type === 'xrp') return { currency: 'XRP' };
		if (type === 'mpt') {
			return { mpt_issuance_id: validateMptId(this.getNodeParameter(`${prefix}MptIssuanceId`, i, '') as string) };
		}
		return {
			currency: encodeCurrency(this.getNodeParameter(`${prefix}Currency`, i, '') as string),
			issuer: validateAddress(this.getNodeParameter(`${prefix}Issuer`, i, '') as string, `${label} issuer`),
		};
	};

	const parseLedgerIndex = (value: any): string | number => {
		const v = String(value ?? '').trim();
		if (!v) return 'validated';
		if (/^\d+$/.test(v)) return parseInt(v, 10);
		const lower = v.toLowerCase();
		if (['validated', 'current', 'closed'].includes(lower)) return lower;
		throw new NodeOperationError(
			this.getNode(),
			`Invalid ledger index "${v}". Use "validated", "current", "closed" or a ledger sequence number.`,
		);
	};

	const parseMarker = (value: any): any => {
		if (value === undefined || value === null || value === '') return undefined;
		if (typeof value !== 'string') return value;
		const t = value.trim();
		if (!t) return undefined;
		if (t.startsWith('{') || t.startsWith('[')) {
			try {
				return JSON.parse(t) as any;
			} catch (error: any) {
				return t;
			}
		}
		return t;
	};

	const toRippleTime = (value: any): number => {
		const raw = value && typeof value === 'object' && typeof value.toISO === 'function' ? value.toISO() : value;
		const ms = new Date(raw as string).getTime();
		if (isNaN(ms)) {
			throw new NodeOperationError(this.getNode(), `Invalid expiration date: ${String(raw)}`);
		}
		const rippleTime = Math.floor(ms / 1000) - RIPPLE_EPOCH_OFFSET;
		if (rippleTime <= 0) {
			throw new NodeOperationError(this.getNode(), 'Expiration must be after 2000-01-01T00:00:00Z');
		}
		return rippleTime;
	};
	const rippleTimeToIso = (value: any): string | undefined => {
		if (typeof value !== 'number') return undefined;
		return new Date((value + RIPPLE_EPOCH_OFFSET) * 1000).toISOString();
	};
	const withExpirationIso = (offer: any): any => {
		if (!offer || typeof offer !== 'object') return offer;
		const exp = offer.expiration !== undefined ? offer.expiration : offer.Expiration;
		const iso = rippleTimeToIso(exp);
		return iso ? { ...offer, expiration_iso: iso } : offer;
	};

	const buildFlags = (list: string[]): number => {
		const selected = Array.isArray(list) ? list : [];
		if (selected.includes('immediateOrCancel') && selected.includes('fillOrKill')) {
			throw new NodeOperationError(this.getNode(), 'Immediate or Cancel and Fill or Kill cannot be combined');
		}
		let flags = 0;
		for (const f of selected) {
			if (OFFER_FLAG_VALUES[f] !== undefined) flags |= OFFER_FLAG_VALUES[f];
		}
		return flags;
	};

	const submitTransaction = async (tx: Record<string, any>, i: number): Promise<any> => {
		const wallet = getWallet();
		const account = getWalletAddress();
		const txOptions = this.getNodeParameter('offerTransactionOptions', i, {}) as any;
		const waitForValidation = this.getNodeParameter('offerWaitForValidation', i, true) as boolean;
		const lastLedgerOffset =
			txOptions.lastLedgerOffset !== undefined && txOptions.lastLedgerOffset !== null
				? Number(txOptions.lastLedgerOffset)
				: 20;
		const timeoutSeconds =
			txOptions.validationTimeout !== undefined && txOptions.validationTimeout !== null
				? Number(txOptions.validationTimeout)
				: 30;

		const accountInfo = await rpc('account_info', { account, ledger_index: 'current' });
		const sequence = accountInfo?.account_data?.Sequence;
		const currentLedger = accountInfo?.ledger_current_index;
		if (typeof sequence !== 'number' || typeof currentLedger !== 'number') {
			throw new NodeOperationError(this.getNode(), 'Could not determine account Sequence or current ledger index');
		}

		let fee: string;
		if (txOptions.fee !== undefined && String(txOptions.fee).trim() !== '') {
			fee = toDrops(String(txOptions.fee), 'drops', 'Fee');
		} else {
			const feeResult = await rpc('fee', {});
			const drops = feeResult?.drops || {};
			const baseFee = parseInt(String(drops.base_fee ?? '10'), 10);
			const openFee = parseInt(String(drops.open_ledger_fee ?? drops.base_fee ?? '10'), 10);
			let computed = Math.max(isNaN(baseFee) ? 10 : baseFee, isNaN(openFee) ? 10 : openFee);
			const maxFee = parseInt(String(txOptions.maxFee ?? '2000000'), 10);
			if (!isNaN(maxFee) && maxFee > 0) computed = Math.min(computed, maxFee);
			fee = String(computed);
		}

		const lastLedgerSequence = currentLedger + lastLedgerOffset;
		const prepared: Record<string, any> = {
			...tx,
			Account: account,
			Sequence: sequence,
			Fee: fee,
			LastLedgerSequence: lastLedgerSequence,
		};

		let signed: any;
		try {
			signed = wallet.sign(prepared) as any;
		} catch (error: any) {
			throw new NodeOperationError(this.getNode(), `Failed to sign transaction: ${error.message}`);
		}

		const submitResult = await rpc('submit', { tx_blob: signed.tx_blob });
		const engineResult = String(submitResult.engine_result || '');
		const hash = (signed.hash || submitResult?.tx_json?.hash) as string;

		if (/^(tem|tef|tel)/.test(engineResult)) {
			throw new NodeOperationError(
				this.getNode(),
				`Transaction rejected (${engineResult}): ${submitResult.engine_result_message || ''}. The transaction was not applied.`,
			);
		}

		const base: Record<string, any> = {
			hash,
			account,
			sequence,
			fee,
			lastLedgerSequence,
			engine_result: engineResult,
			engine_result_message: submitResult.engine_result_message,
			tx_json: submitResult.tx_json || prepared,
		};

		if (!waitForValidation) {
			return { ...base, validated: false };
		}

		const deadline = Date.now() + Math.max(1, timeoutSeconds) * 1000;
		for (;;) {
			const txParams: Record<string, any> = { transaction: hash };
			if (lastLedgerOffset <= 1000) {
				txParams.min_ledger = currentLedger;
				txParams.max_ledger = lastLedgerSequence;
			}
			const txResult = await rpc('tx', txParams, ['txnNotFound']);
			if (!txResult.error && txResult.validated === true) {
				const meta = txResult.meta || txResult.metaData || {};
				const code = meta.TransactionResult as string;
				if (code !== 'tesSUCCESS') {
					const note = /^tec/.test(code || '')
						? ' The transaction was included in a validated ledger and the fee was consumed.'
						: '';
					throw new NodeOperationError(
						this.getNode(),
						`Transaction ${hash} failed with result ${code || 'unknown'}.${note}`,
					);
				}
				return {
					...base,
					validated: true,
					ledger_index: txResult.ledger_index,
					close_time_iso: txResult.close_time_iso,
					transaction_result: code,
					tx_json: txResult.tx_json || base.tx_json,
					meta,
				};
			}
			if (txResult.error === 'txnNotFound' && txResult.searched_all === true) {
				throw new NodeOperationError(
					this.getNode(),
					`Transaction ${hash} was not included in any ledger up to LastLedgerSequence ${lastLedgerSequence} and has expired.`,
				);
			}
			if (Date.now() >= deadline) {
				throw new NodeOperationError(
					this.getNode(),
					`Transaction ${hash} was not validated within ${timeoutSeconds}s (preliminary result ${engineResult}). It may still be validated before ledger ${lastLedgerSequence}.`,
				);
			}
			await new Promise<void>((resolve) => setTimeout(resolve, 1000));
		}
	};

	const analyzeOfferCreate = (submitted: any, replacedSequence?: number): Record<string, any> => {
		if (!submitted.validated) {
			return { offerStatus: 'pending', offerSequence: submitted.sequence };
		}
		const account = submitted.account as string;
		const nodes: any[] = Array.isArray(submitted.meta?.AffectedNodes) ? submitted.meta.AffectedNodes : [];
		let createdOffer: any = null;
		let crossedOffers = 0;
		let traded = false;
		let replacedOfferCancelled = false;
		for (const wrapper of nodes) {
			const kind = Object.keys(wrapper || {})[0];
			const node = (wrapper && wrapper[kind]) || {};
			const type = node.LedgerEntryType;
			const fields = node.NewFields || node.FinalFields || {};
			const previous = node.PreviousFields;
			if (type === 'Offer') {
				if (kind === 'CreatedNode' && fields.Account === account) {
					createdOffer = {
						index: node.LedgerIndex,
						sequence: fields.Sequence,
						taker_gets: fields.TakerGets,
						taker_pays: fields.TakerPays,
						flags: fields.Flags,
						expiration: fields.Expiration,
						expiration_iso: rippleTimeToIso(fields.Expiration),
					};
					continue;
				}
				if (fields.Account === account) {
					if (kind === 'DeletedNode' && replacedSequence !== undefined && fields.Sequence === replacedSequence) {
						replacedOfferCancelled = true;
					}
					continue;
				}
				if (previous && (previous.TakerGets !== undefined || previous.TakerPays !== undefined)) {
					crossedOffers++;
					traded = true;
				}
			} else if (type === 'AccountRoot') {
				if (fields.Account !== account && previous && previous.Balance !== undefined) traded = true;
			} else if (type === 'RippleState' || type === 'MPToken') {
				if (kind === 'ModifiedNode' && previous && (previous.Balance !== undefined || previous.MPTAmount !== undefined)) {
					traded = true;
				}
			}
		}
		let offerStatus: string;
		if (createdOffer) offerStatus = traded ? 'partiallyFilled' : 'placed';
		else offerStatus = traded ? 'filled' : 'notFilled';
		const analysis: Record<string, any> = {
			offerStatus,
			offerSequence: submitted.sequence,
			offerPlaced: !!createdOffer,
			createdOffer,
			crossedOffers,
		};
		if (replacedSequence !== undefined) analysis.replacedOfferCancelled = replacedOfferCancelled;
		return analysis;
	};

	for (let i = 0; i < items.length; i++) {
		try {
			let result: any;
			switch (operation) {
				case 'create': {
					const tx: Record<string, any> = {
						TransactionType: 'OfferCreate',
						TakerGets: buildAmount('offerTakerGets', i, 'Taker Gets'),
						TakerPays: buildAmount('offerTakerPays', i, 'Taker Pays'),
					};
					const flags = buildFlags(this.getNodeParameter('offerFlags', i, []) as string[]);
					if (flags) tx.Flags = flags;
					const add = this.getNodeParameter('offerCreateAdditionalFields', i, {}) as any;
					if (add.expiration) tx.Expiration = toRippleTime(add.expiration);
					let replaced: number | undefined;
					if (add.offerSequence !== undefined && add.offerSequence !== null && Number(add.offerSequence) > 0) {
						replaced = Number(add.offerSequence);
						tx.OfferSequence = replaced;
					}
					if (add.domainId) tx.DomainID = validateHash256(add.domainId as string, 'Domain ID');
					const submitted = await submitTransaction(tx, i);
					result = { ...submitted, ...analyzeOfferCreate(submitted, replaced) };
					break;
				}
				case 'update': {
					const offerSequence = Number(this.getNodeParameter('offerOfferSequence', i));
					if (!Number.isInteger(offerSequence) || offerSequence <= 0) {
						throw new NodeOperationError(this.getNode(), 'Offer Sequence must be a positive integer', { itemIndex: i });
					}
					const tx: Record<string, any> = {
						TransactionType: 'OfferCreate',
						OfferSequence: offerSequence,
						TakerGets: buildAmount('offerTakerGets', i, 'Taker Gets'),
						TakerPays: buildAmount('offerTakerPays', i, 'Taker Pays'),
					};
					const flags = buildFlags(this.getNodeParameter('offerFlags', i, []) as string[]);
					if (flags) tx.Flags = flags;
					const add = this.getNodeParameter('offerUpdateAdditionalFields', i, {}) as any;
					if (add.expiration) tx.Expiration = toRippleTime(add.expiration);
					const submitted = await submitTransaction(tx, i);
					result = { ...submitted, ...analyzeOfferCreate(submitted, offerSequence) };
					break;
				}
				case 'delete': {
					const offerSequence = Number(this.getNodeParameter('offerOfferSequence', i));
					if (!Number.isInteger(offerSequence) || offerSequence <= 0) {
						throw new NodeOperationError(this.getNode(), 'Offer Sequence must be a positive integer', { itemIndex: i });
					}
					const submitted = await submitTransaction({ TransactionType: 'OfferCancel', OfferSequence: offerSequence }, i);
					let offerCancelled: boolean | null = null;
					if (submitted.validated) {
						const nodes: any[] = Array.isArray(submitted.meta?.AffectedNodes) ? submitted.meta.AffectedNodes : [];
						offerCancelled = nodes.some((w: any) => {
							const n = w?.DeletedNode;
							return (
								n &&
								n.LedgerEntryType === 'Offer' &&
								n.FinalFields?.Account === submitted.account &&
								n.FinalFields?.Sequence === offerSequence
							);
						});
					}
					result = {
						...submitted,
						cancelledOfferSequence: offerSequence,
						offerCancelled,
						...(offerCancelled === false ? { note: 'No open offer with this sequence existed; nothing was removed.' } : {}),
					};
					break;
				}
				case 'getAll': {
					const accountParam = String(this.getNodeParameter('offerAccount', i, '') ?? '').trim();
					const account = validateAddress(accountParam || getDefaultAccount(), 'Account');
					let ledgerIndex = parseLedgerIndex(this.getNodeParameter('offerLedgerIndex', i, 'validated'));
					const returnAll = this.getNodeParameter('offerReturnAll', i, false) as boolean;
					const options = this.getNodeParameter('offerGetAllOptions', i, {}) as any;
					let marker = parseMarker(options.marker);
					if (returnAll) {
						const offers: any[] = [];
						let last: any;
						let pages = 0;
						do {
							const params: Record<string, any> = { account, ledger_index: ledgerIndex, limit: 400 };
							if (marker !== undefined) params.marker = marker;
							last = await rpc('account_offers', params);
							if (Array.isArray(last.offers)) offers.push(...last.offers.map((o: any) => withExpirationIso(o)));
							if (typeof last.ledger_index === 'number') ledgerIndex = last.ledger_index;
							marker = last.marker;
							pages++;
						} while (marker !== undefined && marker !== null && pages < 1000);
						result = {
							account: last.account,
							ledger_index: last.ledger_index,
							ledger_hash: last.ledger_hash,
							validated: last.validated,
							count: offers.length,
							offers,
						};
					} else {
						const limit = this.getNodeParameter('offerLimit', i, 50) as number;
						const params: Record<string, any> = { account, ledger_index: ledgerIndex, limit };
						if (marker !== undefined) params.marker = marker;
						const res = await rpc('account_offers', params);
						const offers = Array.isArray(res.offers) ? res.offers.map((o: any) => withExpirationIso(o)) : [];
						result = { ...res, count: offers.length, offers };
					}
					break;
				}
				case 'get': {
					const lookupBy = this.getNodeParameter('offerLookupBy', i, 'ownerSequence') as string;
					const ledgerIndex = parseLedgerIndex(this.getNodeParameter('offerLedgerIndex', i, 'validated'));
					const params: Record<string, any> = { ledger_index: ledgerIndex };
					if (lookupBy === 'objectId') {
						params.index = validateHash256(this.getNodeParameter('offerObjectId', i) as string, 'Ledger Object ID');
					} else {
						const seq = Number(this.getNodeParameter('offerSeq', i));
						if (!Number.isInteger(seq) || seq <= 0) {
							throw new NodeOperationError(this.getNode(), 'Sequence must be a positive integer', { itemIndex: i });
						}
						params.offer = {
							account: validateAddress(this.getNodeParameter('offerOwner', i) as string, 'Owner'),
							seq,
						};
					}
					const res = await rpc('ledger_entry', params);
					if (res.node && res.node.LedgerEntryType && res.node.LedgerEntryType !== 'Offer') {
						throw new NodeOperationError(
							this.getNode(),
							`Ledger object ${res.index} is a ${res.node.LedgerEntryType}, not an Offer`,
							{ itemIndex: i },
						);
					}
					result = { ...res, node: withExpirationIso(res.node) };
					break;
				}
				case 'getOrderBook': {
					const params: Record<string, any> = {
						taker_gets: buildBookAsset('offerBookTakerGets', i, 'Taker Gets'),
						taker_pays: buildBookAsset('offerBookTakerPays', i, 'Taker Pays'),
						ledger_index: parseLedgerIndex(this.getNodeParameter('offerLedgerIndex', i, 'validated')),
					};
					const options = this.getNodeParameter('offerOrderBookOptions', i, {}) as any;
					if (options.taker) params.taker = validateAddress(options.taker as string, 'Taker');
					if (options.limit) params.limit = Number(options.limit);
					if (options.domain) params.domain = validateHash256(options.domain as string, 'Domain ID');
					const res = await rpc('book_offers', params);
					const offers = Array.isArray(res.offers) ? res.offers.map((o: any) => withExpirationIso(o)) : [];
					result = { ...res, count: offers.length, offers };
					break;
				}
				case 'getBookChanges': {
					const by = this.getNodeParameter('offerBookChangesLedgerBy', i, 'index') as string;
					const params: Record<string, any> = {};
					if (by === 'hash') {
						params.ledger_hash = validateHash256(this.getNodeParameter('offerBookChangesLedgerHash', i) as string, 'Ledger Hash');
					} else {
						params.ledger_index = parseLedgerIndex(this.getNodeParameter('offerBookChangesLedgerIndex', i, 'validated'));
					}
					result = await rpc('book_changes', params);
					break;
				}
				default:
					throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation);
			}
			returnData.push({ json: result, pairedItem: { item: i } });
		} catch (error: any) {
			if (this.continueOnFail()) {
				returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
			} else {
				throw error;
			}
		}
	}
	return returnData;
}

export async function executeNFTokenOperations(
	this: IExecuteFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const returnData: INodeExecutionData[] = [];
	const operation = this.getNodeParameter('operation', 0) as string;
	const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));

	const RIPPLE_EPOCH_OFFSET = 946684800;
	const CLIO_ONLY_METHODS: string[] = ['nft_info', 'nft_history', 'nfts_by_issuer'];
	const NETWORK_URLS: Record<string, string> = {
		mainnet: 'https://s1.ripple.com:51234/',
		mainnetFullHistory: 'https://s2.ripple.com:51234/',
		mainnetCluster: 'https://xrplcluster.com/',
		testnet: 'https://s.altnet.rippletest.net:51234/',
		devnet: 'https://s.devnet.rippletest.net:51234/',
	};

	// ---------- Endpoint resolution ----------
	let baseUrl = '';
	const network: string | undefined = credentials?.network;
	if (network === 'custom') {
		baseUrl = String(credentials?.customUrl || '');
	} else if (network && NETWORK_URLS[network]) {
		baseUrl = NETWORK_URLS[network];
	}
	if (!baseUrl) {
		baseUrl = String(credentials?.customUrl || credentials?.baseUrl || credentials?.url || NETWORK_URLS.mainnet);
	}
	baseUrl = baseUrl.trim();
	if (!baseUrl.endsWith('/')) baseUrl += '/';

	// ---------- Generic helpers ----------
	const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

	const isValidAddress = (address: string): boolean => /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(address);

	const requireAddress = (value: any, label: string, i: number): string => {
		const address = String(value ?? '').trim();
		if (!isValidAddress(address)) {
			throw new NodeOperationError(this.getNode(), `${label} "${address}" is not a valid XRPL classic address`, { itemIndex: i });
		}
		return address;
	};

	const requireHash256 = (value: any, label: string, i: number): string => {
		const hash = String(value ?? '').trim();
		if (!/^[0-9A-Fa-f]{64}$/.test(hash)) {
			throw new NodeOperationError(this.getNode(), `${label} must be a 64-character hex string, got "${hash}"`, { itemIndex: i });
		}
		return hash.toUpperCase();
	};

	const toRippleTime = (value: any, label: string, i: number): number => {
		const ms = new Date(value).getTime();
		if (isNaN(ms)) {
			throw new NodeOperationError(this.getNode(), `${label} is not a valid date: "${value}"`, { itemIndex: i });
		}
		const rippleTime = Math.floor(ms / 1000) - RIPPLE_EPOCH_OFFSET;
		if (rippleTime <= 0) {
			throw new NodeOperationError(this.getNode(), `${label} must be after 2000-01-01T00:00:00Z`, { itemIndex: i });
		}
		return rippleTime;
	};

	const xrpToDrops = (value: any, label: string, i: number): string => {
		const str = String(value ?? '').trim();
		if (!/^\d+(\.\d{1,6})?$/.test(str)) {
			throw new NodeOperationError(
				this.getNode(),
				`${label} "${str}" is not a valid XRP amount (non-negative, max 6 decimal places)`,
				{ itemIndex: i },
			);
		}
		const parts = str.split('.');
		const whole = parts[0];
		const frac = (parts[1] || '').padEnd(6, '0');
		const drops = (whole + frac).replace(/^0+(?=\d)/, '');
		return drops;
	};

	const encodeCurrency = (code: any, i: number): string => {
		const c = String(code ?? '').trim();
		if (!c) {
			throw new NodeOperationError(this.getNode(), 'Currency code is required for issued token amounts', { itemIndex: i });
		}
		if (c.toUpperCase() === 'XRP') {
			throw new NodeOperationError(
				this.getNode(),
				'"XRP" cannot be used as an issued currency code. Use the XRP or Drops amount type instead.',
				{ itemIndex: i },
			);
		}
		if (/^[0-9A-Fa-f]{40}$/.test(c)) {
			if (/^0{40}$/.test(c)) {
				throw new NodeOperationError(this.getNode(), 'An all-zero currency code is not allowed', { itemIndex: i });
			}
			return c.toUpperCase();
		}
		if (c.length === 3) return c;
		if (c.length < 3) {
			throw new NodeOperationError(this.getNode(), `Currency code "${c}" is too short`, { itemIndex: i });
		}
		const hex = Buffer.from(c, 'utf8').toString('hex').toUpperCase();
		if (hex.length > 40) {
			throw new NodeOperationError(this.getNode(), `Currency code "${c}" is too long (max 20 bytes)`, { itemIndex: i });
		}
		return hex.padEnd(40, '0');
	};

	const buildAmount = (type: string, value: any, currency: any, issuer: any, label: string, i: number): any => {
		const raw = String(value ?? '').trim();
		if (raw === '') {
			throw new NodeOperationError(this.getNode(), `${label} is required`, { itemIndex: i });
		}
		switch (type) {
			case 'xrp':
				return xrpToDrops(raw, label, i);
			case 'drops':
				if (!/^\d+$/.test(raw)) {
					throw new NodeOperationError(this.getNode(), `${label} in drops must be a non-negative integer`, { itemIndex: i });
				}
				return raw.replace(/^0+(?=\d)/, '');
			case 'issued': {
				if (!/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(raw) || Number(raw) < 0) {
					throw new NodeOperationError(this.getNode(), `${label} "${raw}" is not a valid token amount`, { itemIndex: i });
				}
				return {
					currency: encodeCurrency(currency, i),
					issuer: requireAddress(issuer, `${label} issuer`, i),
					value: raw,
				};
			}
			default:
				throw new NodeOperationError(this.getNode(), `Unsupported amount type "${type}"`, { itemIndex: i });
		}
	};

	const isZeroAmount = (amount: any): boolean => {
		if (typeof amount === 'string') return /^0+$/.test(amount);
		return Number(amount?.value) === 0;
	};

	const toHexUri = (uri: any, format: string, i: number): string => {
		const value = String(uri ?? '').trim();
		let hex: string;
		if (format === 'hex') {
			hex = value.replace(/^0x/i, '');
			if (!/^[0-9A-Fa-f]*$/.test(hex) || hex.length % 2 !== 0) {
				throw new NodeOperationError(this.getNode(), 'URI is not valid hex (even number of 0-9/A-F characters)', { itemIndex: i });
			}
		} else {
			hex = Buffer.from(value, 'utf8').toString('hex');
		}
		hex = hex.toUpperCase();
		if (hex.length > 512) {
			throw new NodeOperationError(this.getNode(), 'URI exceeds the maximum length of 256 bytes', { itemIndex: i });
		}
		return hex;
	};

	const parseLedgerIndex = (value: any): any => {
		if (value === undefined || value === null || String(value).trim() === '') return 'validated';
		const str = String(value).trim();
		if (/^\d+$/.test(str)) return Number(str);
		return str.toLowerCase();
	};

	const parseMarker = (value: any): any => {
		if (value === undefined || value === null) return undefined;
		if (typeof value === 'object') return value;
		const str = String(value).trim();
		if (str === '') return undefined;
		if (str.startsWith('{') || str.startsWith('[')) {
			try {
				return JSON.parse(str);
			} catch (error: any) {
				return str;
			}
		}
		return str;
	};

	// ---------- JSON-RPC ----------
	const isRpcError = (result: any): boolean =>
		!!result && typeof result === 'object' && (result.status === 'error' || typeof result.error === 'string');

	const rpcErrorMessage = (method: string, result: any): string => {
		let message = `XRPL "${method}" failed: ${result?.error || 'unknown error'}`;
		if (result?.error_message) message += ` - ${result.error_message}`;
		else if (result?.error_exception) message += ` - ${result.error_exception}`;
		if (result?.error === 'unknownCmd' && CLIO_ONLY_METHODS.includes(method)) {
			message += `. "${method}" is a Clio-only method. Use s1.ripple.com / s2.ripple.com or another Clio server.`;
		}
		return message;
	};

	const rawRpc = async (method: string, params: Record<string, any> = {}): Promise<any> => {
		const options: any = {
			method: 'POST',
			url: baseUrl,
			headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
			body: { method, params: [{ api_version: 2, ...params }] },
			json: true,
		};
		const response = (await this.helpers.httpRequest(options)) as any;
		let parsed: any = response;
		if (typeof parsed === 'string') {
			try {
				parsed = JSON.parse(parsed);
			} catch (error: any) {
				throw new NodeOperationError(this.getNode(), `Invalid JSON response from XRPL server for "${method}"`);
			}
		}
		if (!parsed || typeof parsed !== 'object') {
			throw new NodeOperationError(this.getNode(), `Empty response from XRPL server for "${method}"`);
		}
		return parsed.result !== undefined ? parsed.result : parsed;
	};

	const rpc = async (method: string, params: Record<string, any>, i: number): Promise<any> => {
		const result = await rawRpc(method, params);
		if (isRpcError(result)) {
			throw new NodeOperationError(this.getNode(), rpcErrorMessage(method, result), { itemIndex: i });
		}
		return result;
	};

	// ---------- Listing / pagination ----------
	const listRequest = async (
		method: string,
		params: Record<string, any>,
		key: string,
		i: number,
		notFoundIsEmpty: boolean,
	): Promise<any> => {
		const result = await rawRpc(method, params);
		if (isRpcError(result)) {
			if (notFoundIsEmpty && result.error === 'objectNotFound') {
				return { [key]: [] };
			}
			throw new NodeOperationError(this.getNode(), rpcErrorMessage(method, result), { itemIndex: i });
		}
		return result;
	};

	const fetchList = async (
		method: string,
		baseParams: Record<string, any>,
		key: string,
		i: number,
		notFoundIsEmpty: boolean = false,
	): Promise<{ entries: any[]; result: any }> => {
		const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
		if (!returnAll) {
			const limit = this.getNodeParameter('limit', i, 50) as number;
			const result = await listRequest(method, { ...baseParams, limit }, key, i, notFoundIsEmpty);
			return { entries: Array.isArray(result[key]) ? result[key] : [], result };
		}
		const entries: any[] = [];
		let marker: any = baseParams.marker;
		let last: any = {};
		let pages = 0;
		do {
			const params: Record<string, any> = { ...baseParams };
			if (marker !== undefined && marker !== null && marker !== '') params.marker = marker;
			else delete params.marker;
			last = await listRequest(method, params, key, i, notFoundIsEmpty);
			if (Array.isArray(last[key])) entries.push(...last[key]);
			marker = last.marker;
			pages++;
			if (pages >= 10000) break;
		} while (marker !== undefined && marker !== null && marker !== '');
		const combined: Record<string, any> = { ...last, [key]: entries };
		delete combined.marker;
		return { entries, result: combined };
	};

	const emitList = (list: { entries: any[]; result: any }, outputMode: string, outputs: any[]): void => {
		if (outputMode === 'raw') {
			outputs.push(list.result);
		} else {
			for (const entry of list.entries) {
				outputs.push(entry && typeof entry === 'object' ? entry : { value: entry });
			}
		}
	};

	// ---------- Wallet / signing ----------
	let wallet: any = null;
	const getWallet = (i: number): any => {
		if (wallet) return wallet;
		const seed = credentials?.seed || credentials?.secret || credentials?.familySeed;
		if (!seed) {
			throw new NodeOperationError(
				this.getNode(),
				'No wallet seed configured in the XRPL credentials. A seed is required to sign transactions.',
				{ itemIndex: i },
			);
		}
		let algorithm: string | undefined = credentials?.algorithm;
		if (algorithm === 'secp256k1') algorithm = 'ecdsa-secp256k1';
		try {
			wallet = algorithm
				? (Wallet as any).fromSeed(String(seed).trim(), { algorithm } as any)
				: (Wallet as any).fromSeed(String(seed).trim());
		} catch (error: any) {
			throw new NodeOperationError(this.getNode(), `Invalid wallet seed: ${error.message}`, { itemIndex: i });
		}
		if (!wallet || !wallet.address) {
			throw new NodeOperationError(this.getNode(), 'Unable to derive a wallet from the configured seed', { itemIndex: i });
		}
		return wallet;
	};

	const waitForValidatedTx = async (hash: string, lastLedger: number, timeoutSec: number, i: number): Promise<any> => {
		const deadline = Date.now() + Math.max(1, timeoutSec) * 1000;
		while (true) {
			const txRes = await rawRpc('tx', { transaction: hash, binary: false });
			if (!isRpcError(txRes)) {
				if (txRes.validated === true) return txRes;
			} else if (txRes.error !== 'txnNotFound') {
				throw new NodeOperationError(this.getNode(), rpcErrorMessage('tx', txRes), { itemIndex: i });
			} else {
				const ledgerRes = await rawRpc('ledger', { ledger_index: 'validated' });
				const validatedIndex = Number(ledgerRes?.ledger_index ?? ledgerRes?.ledger?.ledger_index);
				if (!isRpcError(ledgerRes) && !isNaN(validatedIndex) && validatedIndex > lastLedger) {
					const recheck = await rawRpc('tx', { transaction: hash, binary: false });
					if (!isRpcError(recheck) && recheck.validated === true) return recheck;
					throw new NodeOperationError(
						this.getNode(),
						`Transaction ${hash} expired: it was not included before LastLedgerSequence ${lastLedger}`,
						{ itemIndex: i },
					);
				}
			}
			if (Date.now() >= deadline) return null;
			await sleep(1000);
		}
	};

	const submitTransaction = async (tx: Record<string, any>, i: number): Promise<Record<string, any>> => {
		const signer = getWallet(i);
		const txOptions = this.getNodeParameter('nftTxOptions', i, {}) as Record<string, any>;
		const waitForValidation = this.getNodeParameter('nftWaitForValidation', i, true) as boolean;
		const timeoutSec = waitForValidation ? (this.getNodeParameter('nftValidationTimeout', i, 30) as number) : 0;

		const prepared: Record<string, any> = { ...tx, Account: signer.address };

		// Autofill Sequence + current ledger
		const accountInfo = await rpc('account_info', { account: signer.address, ledger_index: 'current' }, i);
		if (accountInfo?.account_data?.Sequence === undefined) {
			throw new NodeOperationError(this.getNode(), 'Could not read account Sequence from account_info', { itemIndex: i });
		}
		prepared.Sequence = accountInfo.account_data.Sequence;
		let currentLedger: number = Number(accountInfo.ledger_current_index);
		if (!currentLedger || isNaN(currentLedger)) {
			const lc = await rpc('ledger_current', {}, i);
			currentLedger = Number(lc.ledger_current_index);
		}

		// Autofill Fee
		if (txOptions.fee !== undefined && String(txOptions.fee).trim() !== '') {
			const fixedFee = String(txOptions.fee).trim();
			if (!/^\d+$/.test(fixedFee)) {
				throw new NodeOperationError(this.getNode(), 'Fee must be an integer number of drops', { itemIndex: i });
			}
			prepared.Fee = fixedFee;
		} else {
			const feeRes = await rpc('fee', {}, i);
			const drops = feeRes?.drops || {};
			const openLedgerFee = Number(drops.open_ledger_fee || 0);
			const baseFee = Number(drops.base_fee || drops.minimum_fee || 10);
			const fee = Math.max(openLedgerFee, baseFee, 10);
			const maxFee = Number(txOptions.maxFee || 0);
			if (maxFee > 0 && fee > maxFee) {
				throw new NodeOperationError(
					this.getNode(),
					`Current network fee (${fee} drops) exceeds the configured maximum (${maxFee} drops)`,
					{ itemIndex: i },
				);
			}
			prepared.Fee = String(fee);
		}

		const offset = Number(txOptions.lastLedgerOffset || 20);
		prepared.LastLedgerSequence = currentLedger + offset;

		let signed: any;
		try {
			signed = signer.sign(prepared as any);
		} catch (error: any) {
			throw new NodeOperationError(this.getNode(), `Failed to sign transaction: ${error.message}`, { itemIndex: i });
		}
		if (!signed || !signed.tx_blob) {
			throw new NodeOperationError(this.getNode(), 'Signing did not produce a tx_blob', { itemIndex: i });
		}

		const submitRes = await rpc('submit', { tx_blob: signed.tx_blob }, i);
		const engineResult: string = submitRes.engine_result || '';
		const engineMessage: string = submitRes.engine_result_message || '';
		const hash: string = signed.hash || submitRes?.tx_json?.hash || '';

		if (/^(tem|tef|tel)/.test(engineResult)) {
			throw new NodeOperationError(
				this.getNode(),
				`Transaction rejected (${engineResult}): ${engineMessage}`,
				{ itemIndex: i, description: 'tem/tef/tel results are not applied to the ledger and no fee is charged.' },
			);
		}

		const output: Record<string, any> = {
			hash,
			account: signer.address,
			transactionType: prepared.TransactionType,
			engine_result: engineResult,
			engine_result_message: engineMessage,
			sequence: prepared.Sequence,
			fee: prepared.Fee,
			lastLedgerSequence: prepared.LastLedgerSequence,
			validated: false,
		};

		if (!waitForValidation) {
			output.status = engineResult === 'terQUEUED' ? 'queued' : 'submitted';
			output.tx_json = submitRes.tx_json;
			return output;
		}

		const txRes = await waitForValidatedTx(hash, prepared.LastLedgerSequence, timeoutSec, i);
		if (!txRes) {
			output.status = 'pending';
			output.message = `Transaction not validated within ${timeoutSec}s. It may still be validated before ledger ${prepared.LastLedgerSequence}.`;
			output.tx_json = submitRes.tx_json;
			return output;
		}

		const meta = txRes.meta || {};
		const transactionResult: string = meta.TransactionResult || '';
		output.validated = true;
		output.transactionResult = transactionResult;
		output.status = transactionResult === 'tesSUCCESS' ? 'success' : 'failed';
		output.ledger_index = txRes.ledger_index;
		if (txRes.close_time_iso) output.close_time_iso = txRes.close_time_iso;
		if (meta.nftoken_id) output.nftokenId = meta.nftoken_id;
		if (meta.offer_id) output.offerId = meta.offer_id;
		if (meta.nftoken_ids) output.nftokenIds = meta.nftoken_ids;
		output.tx_json = txRes.tx_json;
		output.meta = meta;

		if (transactionResult !== 'tesSUCCESS') {
			const feeNote = transactionResult.startsWith('tec') ? ' The transaction fee was consumed.' : '';
			throw new NodeOperationError(
				this.getNode(),
				`Transaction ${hash} failed with ${transactionResult || 'unknown result'}.${feeNote}`,
				{ itemIndex: i, description: `Validated in ledger ${txRes.ledger_index}` },
			);
		}
		return output;
	};

	// ---------- Main loop ----------
	for (let i = 0; i < items.length; i++) {
		try {
			const outputs: any[] = [];

			switch (operation) {
				case 'create': {
					const taxon = Number(this.getNodeParameter('nftokenTaxon', i));
					const fields = this.getNodeParameter('nftMintFields', i, {}) as Record<string, any>;
					if (!Number.isInteger(taxon) || taxon < 0 || taxon > 4294967295) {
						throw new NodeOperationError(this.getNode(), 'NFToken Taxon must be an integer between 0 and 4294967295', { itemIndex: i });
					}
					const tx: Record<string, any> = { TransactionType: 'NFTokenMint', NFTokenTaxon: taxon };

					let flags = 0;
					if (Array.isArray(fields.flags)) {
						for (const flag of fields.flags) flags |= Number(flag);
					}
					if (flags > 0) tx.Flags = flags;

					if (fields.transferFee !== undefined && fields.transferFee !== null && String(fields.transferFee) !== '') {
						const transferFee = Number(fields.transferFee);
						if (!Number.isInteger(transferFee) || transferFee < 0 || transferFee > 50000) {
							throw new NodeOperationError(this.getNode(), 'Transfer Fee must be an integer between 0 and 50000', { itemIndex: i });
						}
						if (transferFee > 0 && (flags & 8) === 0) {
							throw new NodeOperationError(
								this.getNode(),
								'A Transfer Fee requires the Transferable (tfTransferable) flag',
								{ itemIndex: i },
							);
						}
						if (transferFee > 0) tx.TransferFee = transferFee;
					}

					if (fields.uri !== undefined && String(fields.uri).trim() !== '') {
						tx.URI = toHexUri(fields.uri, fields.uriFormat || 'text', i);
					}
					if (fields.issuer) tx.Issuer = requireAddress(fields.issuer, 'Issuer', i);

					if (fields.amount !== undefined && String(fields.amount).trim() !== '') {
						tx.Amount = buildAmount(fields.amountType || 'xrp', fields.amount, fields.amountCurrency, fields.amountIssuer, 'Amount', i);
					}
					if (fields.destination) tx.Destination = requireAddress(fields.destination, 'Destination', i);
					if (fields.expiration) tx.Expiration = toRippleTime(fields.expiration, 'Expiration', i);
					if ((tx.Destination || tx.Expiration) && tx.Amount === undefined) {
						throw new NodeOperationError(this.getNode(), 'Destination and Expiration require an Amount when minting', { itemIndex: i });
					}

					outputs.push(await submitTransaction(tx, i));
					break;
				}

				case 'update': {
					const nftokenId = requireHash256(this.getNodeParameter('nftokenId', i), 'NFToken ID', i);
					const fields = this.getNodeParameter('nftUpdateFields', i, {}) as Record<string, any>;
					const tx: Record<string, any> = { TransactionType: 'NFTokenModify', NFTokenID: nftokenId };
					if (fields.owner) tx.Owner = requireAddress(fields.owner, 'Owner', i);
					if (fields.uri !== undefined && String(fields.uri).trim() !== '') {
						tx.URI = toHexUri(fields.uri, fields.uriFormat || 'text', i);
					}
					outputs.push(await submitTransaction(tx, i));
					break;
				}

				case 'delete': {
					const nftokenId = requireHash256(this.getNodeParameter('nftokenId', i), 'NFToken ID', i);
					const fields = this.getNodeParameter('nftBurnFields', i, {}) as Record<string, any>;
					const tx: Record<string, any> = { TransactionType: 'NFTokenBurn', NFTokenID: nftokenId };
					if (fields.owner) tx.Owner = requireAddress(fields.owner, 'Owner', i);
					outputs.push(await submitTransaction(tx, i));
					break;
				}

				case 'getAll': {
					const account = requireAddress(this.getNodeParameter('nftAccount', i), 'Account', i);
					const opts = this.getNodeParameter('nftListOptions', i, {}) as Record<string, any>;
					const params: Record<string, any> = { account, ledger_index: parseLedgerIndex(opts.ledgerIndex) };
					const marker = parseMarker(opts.marker);
					if (marker !== undefined) params.marker = marker;
					const list = await fetchList('account_nfts', params, 'account_nfts', i);
					emitList(list, opts.outputMode || 'items', outputs);
					break;
				}

				case 'get': {
					const nftId = requireHash256(this.getNodeParameter('nftokenId', i), 'NFToken ID', i);
					const opts = this.getNodeParameter('nftReadOptions', i, {}) as Record<string, any>;
					const result = await rpc('nft_info', { nft_id: nftId, ledger_index: parseLedgerIndex(opts.ledgerIndex) }, i);
					outputs.push(result);
					break;
				}

				case 'getHistory': {
					const nftId = requireHash256(this.getNodeParameter('nftokenId', i), 'NFToken ID', i);
					const opts = this.getNodeParameter('nftHistoryOptions', i, {}) as Record<string, any>;
					const params: Record<string, any> = {
						nft_id: nftId,
						ledger_index_min: opts.ledgerIndexMin !== undefined ? Number(opts.ledgerIndexMin) : -1,
						ledger_index_max: opts.ledgerIndexMax !== undefined ? Number(opts.ledgerIndexMax) : -1,
						binary: false,
					};
					if (opts.forward !== undefined) params.forward = !!opts.forward;
					const marker = parseMarker(opts.marker);
					if (marker !== undefined) params.marker = marker;
					const list = await fetchList('nft_history', params, 'transactions', i);
					emitList(list, opts.outputMode || 'items', outputs);
					break;
				}

				case 'getByIssuer': {
					const issuer = requireAddress(this.getNodeParameter('nftIssuer', i), 'Issuer', i);
					const opts = this.getNodeParameter('nftListOptions', i, {}) as Record<string, any>;
					const filters = this.getNodeParameter('nftIssuerFilters', i, {}) as Record<string, any>;
					const params: Record<string, any> = { issuer, ledger_index: parseLedgerIndex(opts.ledgerIndex) };
					if (filters.nftTaxon !== undefined && filters.nftTaxon !== null && String(filters.nftTaxon) !== '') {
						params.nft_taxon = Number(filters.nftTaxon);
					}
					const marker = parseMarker(opts.marker);
					if (marker !== undefined) params.marker = marker;
					const list = await fetchList('nfts_by_issuer', params, 'nfts', i);
					emitList(list, opts.outputMode || 'items', outputs);
					break;
				}

				case 'createOffer': {
					const nftokenId = requireHash256(this.getNodeParameter('nftokenId', i), 'NFToken ID', i);
					const offerType = this.getNodeParameter('nftOfferType', i, 'sell') as string;
					const amountType = this.getNodeParameter('nftAmountType', i, 'xrp') as string;
					const amountValue = this.getNodeParameter('nftAmountValue', i, '') as string;
					const amountCurrency = this.getNodeParameter('nftAmountCurrency', i, '') as string;
					const amountIssuer = this.getNodeParameter('nftAmountIssuer', i, '') as string;
					const fields = this.getNodeParameter('nftOfferFields', i, {}) as Record<string, any>;

					const amount = buildAmount(amountType, amountValue, amountCurrency, amountIssuer, 'Amount', i);
					const tx: Record<string, any> = { TransactionType: 'NFTokenCreateOffer', NFTokenID: nftokenId, Amount: amount };

					if (offerType === 'sell') {
						tx.Flags = 1; // tfSellNFToken
					} else {
						const ownerRaw = this.getNodeParameter('nftOfferOwner', i, '') as string;
						if (!ownerRaw || String(ownerRaw).trim() === '') {
							throw new NodeOperationError(this.getNode(), 'Owner is required when creating a buy offer', { itemIndex: i });
						}
						tx.Owner = requireAddress(ownerRaw, 'Owner', i);
						if (isZeroAmount(amount)) {
							throw new NodeOperationError(this.getNode(), 'Buy offers must have an amount greater than zero', { itemIndex: i });
						}
					}
					if (fields.destination) tx.Destination = requireAddress(fields.destination, 'Destination', i);
					if (fields.expiration) tx.Expiration = toRippleTime(fields.expiration, 'Expiration', i);

					outputs.push(await submitTransaction(tx, i));
					break;
				}

				case 'acceptOffer': {
					const mode = this.getNodeParameter('nftAcceptMode', i, 'sell') as string;
					const tx: Record<string, any> = { TransactionType: 'NFTokenAcceptOffer' };
					if (mode === 'sell' || mode === 'broker') {
						tx.NFTokenSellOffer = requireHash256(this.getNodeParameter('nftSellOfferId', i, ''), 'Sell Offer ID', i);
					}
					if (mode === 'buy' || mode === 'broker') {
						tx.NFTokenBuyOffer = requireHash256(this.getNodeParameter('nftBuyOfferId', i, ''), 'Buy Offer ID', i);
					}
					if (mode === 'broker') {
						const feeType = this.getNodeParameter('nftBrokerFeeType', i, 'none') as string;
						if (feeType !== 'none') {
							const brokerFee = buildAmount(
								feeType,
								this.getNodeParameter('nftBrokerFeeValue', i, ''),
								this.getNodeParameter('nftBrokerFeeCurrency', i, ''),
								this.getNodeParameter('nftBrokerFeeIssuer', i, ''),
								'Broker Fee',
								i,
							);
							if (!isZeroAmount(brokerFee)) tx.NFTokenBrokerFee = brokerFee;
						}
					}
					outputs.push(await submitTransaction(tx, i));
					break;
				}

				case 'cancelOffer': {
					const rawIds = this.getNodeParameter('nftOfferIds', i) as any;
					const idList: string[] = Array.isArray(rawIds)
						? rawIds.map((v: any) => String(v))
						: String(rawIds ?? '').split(/[\s,;]+/);
					const offerIds = idList
						.map((id: string) => id.trim())
						.filter((id: string) => id !== '')
						.map((id: string) => requireHash256(id, 'Offer ID', i));
					if (offerIds.length === 0) {
						throw new NodeOperationError(this.getNode(), 'At least one offer ID is required', { itemIndex: i });
					}
					const tx: Record<string, any> = {
						TransactionType: 'NFTokenCancelOffer',
						NFTokenOffers: Array.from(new Set(offerIds)),
					};
					outputs.push(await submitTransaction(tx, i));
					break;
				}

				case 'getSellOffers':
				case 'getBuyOffers': {
					const nftId = requireHash256(this.getNodeParameter('nftokenId', i), 'NFToken ID', i);
					const opts = this.getNodeParameter('nftListOptions', i, {}) as Record<string, any>;
					const params: Record<string, any> = { nft_id: nftId, ledger_index: parseLedgerIndex(opts.ledgerIndex) };
					const marker = parseMarker(opts.marker);
					if (marker !== undefined) params.marker = marker;
					const method = operation === 'getSellOffers' ? 'nft_sell_offers' : 'nft_buy_offers';
					const list = await fetchList(method, params, 'offers', i, true);
					if (opts.outputMode === 'raw' && list.result && list.result.nft_id === undefined) {
						list.result.nft_id = nftId;
					}
					emitList(list, opts.outputMode || 'items', outputs);
					break;
				}

				default:
					throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
			}

			for (const out of outputs) {
				returnData.push({ json: out, pairedItem: { item: i } });
			}
		} catch (error: any) {
			if (this.continueOnFail()) {
				returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
			} else {
				throw error;
			}
		}
	}

	return returnData;
}

const ESCROW_RIPPLE_EPOCH_OFFSET = 946684800;

const ESCROW_NETWORK_URLS: { [key: string]: string } = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  mainnetCluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

interface EscrowSubmitOptions {
  waitForValidation: boolean;
  timeoutSeconds: number;
  lastLedgerOffset: number;
  feeOverride: string;
  maxFeeDrops: number;
  fulfillmentHex?: string;
}

function escrowResolveUrl(credentials: any): string {
  let url = '';
  const network = credentials?.network as string | undefined;
  if (network === 'custom') {
    url = String(credentials.customUrl || credentials.baseUrl || '');
  } else if (network && ESCROW_NETWORK_URLS[network]) {
    url = ESCROW_NETWORK_URLS[network];
  } else {
    url = String(credentials?.baseUrl || credentials?.customUrl || credentials?.url || ESCROW_NETWORK_URLS.mainnet);
  }
  url = url.trim();
  if (!url) url = ESCROW_NETWORK_URLS.mainnet;
  return url.replace(/\/+$/, '') + '/';
}

function escrowSleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function escrowRpc(
  ctx: IExecuteFunctions,
  url: string,
  method: string,
  params: any,
  allowErrors: string[] = [],
): Promise<any> {
  const body = { method, params: [{ api_version: 2, ...params }] };
  let response: any;
  try {
    response = await ctx.helpers.httpRequest({
      method: 'POST',
      url,
      body,
      json: true,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    } as any) as any;
  } catch (error: any) {
    const errBody: any = error?.response?.body ?? error?.cause?.response?.body ?? error?.response?.data;
    let detail = '';
    if (errBody) {
      try {
        const parsed: any = typeof errBody === 'string' ? JSON.parse(errBody) : errBody;
        const r: any = parsed?.result ?? parsed;
        if (r?.error) detail = ` (${r.error}${r.error_message ? ': ' + r.error_message : ''})`;
      } catch (parseError: any) {
        detail = ` (${String(errBody).slice(0, 200)})`;
      }
    }
    throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" failed: ${error.message}${detail}`);
  }

  if (typeof response === 'string') {
    try {
      response = JSON.parse(response);
    } catch (error: any) {
      throw new NodeOperationError(ctx.getNode(), `XRPL "${method}" returned a non-JSON response`);
    }
  }

  const result: any = response?.result;
  if (!result || typeof result !== 'object') {
    throw new NodeOperationError(ctx.getNode(), `XRPL "${method}" returned an unexpected response without "result"`);
  }

  if (result.status === 'error' || (result.error && result.status !== 'success')) {
    const code = String(result.error || 'unknownError');
    if (allowErrors.includes(code)) return result;
    const message = result.error_message || result.error_exception || '';
    throw new NodeOperationError(
      ctx.getNode(),
      `XRPL "${method}" error: ${code}${message ? ' - ' + message : ''}`,
    );
  }
  return result;
}

function escrowValidateAddress(ctx: IExecuteFunctions, value: string, field: string, itemIndex: number): string {
  const v = String(value ?? '').trim();
  if (!/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(v)) {
    throw new NodeOperationError(ctx.getNode(), `${field} "${v}" is not a valid XRPL classic address`, { itemIndex });
  }
  return v;
}

function escrowParseHex(
  ctx: IExecuteFunctions,
  value: string,
  field: string,
  itemIndex: number,
  exactLength?: number,
): string {
  const v = String(value ?? '').trim().replace(/^0x/i, '');
  if (!/^[0-9A-Fa-f]+$/.test(v) || v.length % 2 !== 0) {
    throw new NodeOperationError(ctx.getNode(), `${field} must be an even-length hex string`, { itemIndex });
  }
  if (exactLength !== undefined && v.length !== exactLength) {
    throw new NodeOperationError(ctx.getNode(), `${field} must be exactly ${exactLength} hex characters`, { itemIndex });
  }
  return v.toUpperCase();
}

function escrowXrpToDrops(ctx: IExecuteFunctions, value: string, itemIndex: number): string {
  const s = String(value ?? '').trim();
  if (!/^\d+(\.\d+)?$/.test(s)) {
    throw new NodeOperationError(ctx.getNode(), `Invalid XRP amount "${s}"`, { itemIndex });
  }
  const parts = s.split('.');
  const whole = parts[0];
  const frac = parts[1] || '';
  if (frac.length > 6) {
    throw new NodeOperationError(ctx.getNode(), `XRP amount "${s}" has more than 6 decimal places`, { itemIndex });
  }
  const drops = (whole + frac.padEnd(6, '0')).replace(/^0+/, '') || '0';
  if (drops === '0') {
    throw new NodeOperationError(ctx.getNode(), 'Escrow amount must be greater than zero', { itemIndex });
  }
  return drops;
}

function escrowDropsToXrp(drops: string): string {
  const s = String(drops).replace(/^0+/, '') || '0';
  const padded = s.padStart(7, '0');
  const whole = padded.slice(0, -6);
  const frac = padded.slice(-6).replace(/0+$/, '');
  return frac ? `${whole}.${frac}` : whole;
}

function escrowEncodeCurrency(ctx: IExecuteFunctions, code: string, itemIndex: number): string {
  const c = String(code ?? '').trim();
  if (!c) throw new NodeOperationError(ctx.getNode(), 'Currency code is required', { itemIndex });
  if (c.toUpperCase() === 'XRP') {
    throw new NodeOperationError(ctx.getNode(), '"XRP" cannot be used as an issued currency code', { itemIndex });
  }
  if (/^[0-9A-Fa-f]{40}$/.test(c)) return c.toUpperCase();
  if (c.length === 3) return c;
  const hex = Buffer.from(c, 'utf8').toString('hex').toUpperCase();
  if (hex.length > 40) {
    throw new NodeOperationError(ctx.getNode(), `Currency code "${c}" is too long (max 20 bytes)`, { itemIndex });
  }
  return hex.padEnd(40, '0');
}

function escrowToRippleTime(ctx: IExecuteFunctions, value: any, field: string, itemIndex: number): number {
  let v: any = value;
  if (v && typeof v === 'object' && typeof v.toISO === 'function') v = v.toISO();
  if (v instanceof Date) v = v.toISOString();
  if (typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v.trim()))) {
    const n = Number(v);
    if (!Number.isInteger(n) || n <= 0) {
      throw new NodeOperationError(ctx.getNode(), `${field} is not a valid Ripple Epoch time`, { itemIndex });
    }
    return n;
  }
  const ms = Date.parse(String(v));
  if (Number.isNaN(ms)) {
    throw new NodeOperationError(ctx.getNode(), `${field} "${v}" is not a valid date`, { itemIndex });
  }
  const rippleTime = Math.floor(ms / 1000) - ESCROW_RIPPLE_EPOCH_OFFSET;
  if (rippleTime <= 0) {
    throw new NodeOperationError(ctx.getNode(), `${field} must be after 2000-01-01T00:00:00Z`, { itemIndex });
  }
  return rippleTime;
}

function escrowRippleTimeToIso(value: any): string | undefined {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return new Date((n + ESCROW_RIPPLE_EPOCH_OFFSET) * 1000).toISOString();
}

function escrowParseLedgerIndex(ctx: IExecuteFunctions, value: any, itemIndex: number): string | number {
  const v = String(value ?? '').trim();
  if (!v) return 'validated';
  if (/^\d+$/.test(v)) return Number(v);
  if (['validated', 'closed', 'current'].includes(v)) return v;
  throw new NodeOperationError(
    ctx.getNode(),
    `Invalid ledger index "${v}". Use "validated", "closed", "current" or a ledger sequence number.`,
    { itemIndex },
  );
}

function escrowEnrich(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;
  const out: any = { ...obj };
  const finishIso = escrowRippleTimeToIso(obj.FinishAfter);
  const cancelIso = escrowRippleTimeToIso(obj.CancelAfter);
  if (finishIso) out.finishAfterIso = finishIso;
  if (cancelIso) out.cancelAfterIso = cancelIso;
  if (typeof obj.Amount === 'string' && /^\d+$/.test(obj.Amount)) out.amountXrp = escrowDropsToXrp(obj.Amount);
  return out;
}

function escrowGetWallet(ctx: IExecuteFunctions, credentials: any): any {
  const seed = credentials?.seed || credentials?.secret || credentials?.familySeed;
  if (!seed) {
    throw new NodeOperationError(ctx.getNode(), 'The XRPL credentials do not contain a seed/secret, which is required to sign transactions');
  }
  const opts: any = {};
  const algorithm = String(credentials?.algorithm || '').toLowerCase();
  if (algorithm === 'ed25519') opts.algorithm = 'ed25519';
  if (algorithm === 'secp256k1' || algorithm === 'ecdsa-secp256k1') opts.algorithm = 'ecdsa-secp256k1';
  let wallet: any;
  try {
    wallet = Wallet.fromSeed(String(seed).trim(), opts) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `Unable to derive wallet from seed: ${error.message}`);
  }
  if (!wallet) throw new NodeOperationError(ctx.getNode(), 'Unable to derive wallet from seed');
  return wallet;
}

async function escrowSignAndSubmit(
  ctx: IExecuteFunctions,
  url: string,
  wallet: any,
  tx: any,
  opts: EscrowSubmitOptions,
  itemIndex: number,
): Promise<any> {
  const account: string = wallet.classicAddress || wallet.address;
  tx.Account = account;

  // Autofill: Sequence
  const info = await escrowRpc(ctx, url, 'account_info', { account, ledger_index: 'current' }, ['actNotFound']);
  if (info.error === 'actNotFound') {
    throw new NodeOperationError(ctx.getNode(), `Signing account ${account} is not funded / does not exist on this network`, { itemIndex });
  }
  const sequence = Number(info.account_data?.Sequence);
  if (!Number.isInteger(sequence)) {
    throw new NodeOperationError(ctx.getNode(), 'Could not determine account Sequence from account_info', { itemIndex });
  }
  tx.Sequence = sequence;

  // Autofill: Fee
  if (opts.feeOverride) {
    if (!/^\d+$/.test(opts.feeOverride)) {
      throw new NodeOperationError(ctx.getNode(), 'Fee override must be an integer number of drops', { itemIndex });
    }
    tx.Fee = opts.feeOverride;
  } else {
    const feeRes = await escrowRpc(ctx, url, 'fee', {});
    const drops: any = feeRes.drops || {};
    const baseFee = Number(drops.base_fee) || 10;
    const openFee = Number(drops.open_ledger_fee) || baseFee;
    const loadFactor = Math.max(1, openFee / baseFee);
    let units = 1;
    if (opts.fulfillmentHex) {
      const bytes = opts.fulfillmentHex.length / 2;
      units = 33 + Math.ceil(bytes / 16);
    }
    tx.Fee = String(Math.ceil(baseFee * units * loadFactor));
  }
  if (opts.maxFeeDrops > 0 && Number(tx.Fee) > opts.maxFeeDrops) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Calculated fee ${tx.Fee} drops exceeds the configured maximum of ${opts.maxFeeDrops} drops`,
      { itemIndex },
    );
  }

  // Autofill: LastLedgerSequence
  const lc = await escrowRpc(ctx, url, 'ledger_current', {});
  const currentLedger = Number(lc.ledger_current_index);
  if (!Number.isInteger(currentLedger)) {
    throw new NodeOperationError(ctx.getNode(), 'Could not determine the current ledger index', { itemIndex });
  }
  tx.LastLedgerSequence = currentLedger + opts.lastLedgerOffset;

  // Sign locally
  let signed: any;
  try {
    signed = wallet.sign(tx) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `Failed to sign transaction: ${error.message}`, { itemIndex });
  }
  if (!signed?.tx_blob) {
    throw new NodeOperationError(ctx.getNode(), 'Signing did not produce a tx_blob', { itemIndex });
  }

  const submitRes = await escrowRpc(ctx, url, 'submit', { tx_blob: signed.tx_blob });
  const engineResult = String(submitRes.engine_result || '');
  const hash: string = signed.hash || submitRes.tx_json?.hash;

  const output: any = {
    hash,
    account,
    sequence,
    fee: tx.Fee,
    lastLedgerSequence: tx.LastLedgerSequence,
    engineResult,
    engineResultCode: submitRes.engine_result_code,
    engineResultMessage: submitRes.engine_result_message,
    accepted: submitRes.accepted,
    applied: submitRes.applied,
    broadcast: submitRes.broadcast,
    queued: submitRes.queued,
    validated: false,
    tx_json: submitRes.tx_json || tx,
  };

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Transaction rejected (${engineResult}): ${submitRes.engine_result_message || ''}`.trim(),
      {
        itemIndex,
        description: 'tem/tef results are not applied to the ledger and tel results are local server rejections. No fee was charged.',
      },
    );
  }

  if (!opts.waitForValidation) {
    output.status = 'submitted';
    return output;
  }

  const deadline = Date.now() + opts.timeoutSeconds * 1000;
  for (;;) {
    const txRes = await escrowRpc(ctx, url, 'tx', { transaction: hash, binary: false }, ['txnNotFound']);
    if (txRes.validated === true) {
      const meta: any = txRes.meta || {};
      const txResult = meta.TransactionResult;
      output.validated = true;
      output.status = 'validated';
      output.transactionResult = txResult;
      output.ledgerIndex = txRes.ledger_index;
      if (txRes.close_time_iso) output.closeTimeIso = txRes.close_time_iso;
      output.tx_json = txRes.tx_json || output.tx_json;
      output.meta = meta;
      if (txResult !== 'tesSUCCESS') {
        const consumed = String(txResult || '').startsWith('tec');
        throw new NodeOperationError(
          ctx.getNode(),
          `Transaction ${hash} failed with ${txResult}`,
          {
            itemIndex,
            description: consumed
              ? 'tec results are final failures. The transaction fee was still consumed.'
              : 'The transaction did not succeed.',
          },
        );
      }
      return output;
    }

    const ledgerRes = await escrowRpc(ctx, url, 'ledger', { ledger_index: 'validated' });
    const validatedIndex = Number(ledgerRes.ledger_index ?? ledgerRes.ledger?.ledger_index);
    if (Number.isFinite(validatedIndex) && validatedIndex > tx.LastLedgerSequence) {
      throw new NodeOperationError(
        ctx.getNode(),
        `Transaction ${hash} expired: not validated by LastLedgerSequence ${tx.LastLedgerSequence}`,
        { itemIndex },
      );
    }

    if (Date.now() >= deadline) {
      output.status = 'pending';
      output.message = `Not validated within ${opts.timeoutSeconds}s. The transaction may still be validated before ledger ${tx.LastLedgerSequence}.`;
      return output;
    }
    await escrowSleep(1000);
  }
}

function escrowGetSubmitOptions(ctx: IExecuteFunctions, itemIndex: number, fulfillmentHex?: string): EscrowSubmitOptions {
  const waitForValidation = ctx.getNodeParameter('escrowWaitForValidation', itemIndex, true) as boolean;
  const txOptions = ctx.getNodeParameter('escrowTransactionOptions', itemIndex, {}) as any;
  return {
    waitForValidation: waitForValidation !== false,
    timeoutSeconds: Number(txOptions.validationTimeout) > 0 ? Number(txOptions.validationTimeout) : 30,
    lastLedgerOffset: Number(txOptions.lastLedgerOffset) > 0 ? Math.floor(Number(txOptions.lastLedgerOffset)) : 20,
    feeOverride: String(txOptions.fee ?? '').trim(),
    maxFeeDrops: txOptions.maxFee !== undefined && txOptions.maxFee !== '' ? Number(txOptions.maxFee) : 100000,
    fulfillmentHex,
  };
}

function escrowParseSequence(ctx: IExecuteFunctions, value: any, field: string, itemIndex: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 4294967295) {
    throw new NodeOperationError(ctx.getNode(), `${field} must be a non-negative integer`, { itemIndex });
  }
  return n;
}

export async function executeEscrowOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));
  const url = escrowResolveUrl(credentials);
  let wallet: any = null;

  for (let i = 0; i < items.length; i++) {
    try {
      let result: any;
      switch (operation) {
        case 'create': {
          const destination = escrowValidateAddress(this, this.getNodeParameter('escrowDestination', i) as string, 'Destination', i);
          const amountType = this.getNodeParameter('escrowAmountType', i, 'xrp') as string;
          const amountRaw = String(this.getNodeParameter('escrowAmount', i) ?? '').trim();
          const fields = this.getNodeParameter('escrowCreateFields', i, {}) as any;

          let amount: any;
          if (amountType === 'xrp') {
            const unit = this.getNodeParameter('escrowAmountUnit', i, 'xrp') as string;
            if (unit === 'drops') {
              if (!/^\d+$/.test(amountRaw) || /^0+$/.test(amountRaw)) {
                throw new NodeOperationError(this.getNode(), `Invalid drops amount "${amountRaw}"`, { itemIndex: i });
              }
              amount = amountRaw.replace(/^0+/, '');
            } else {
              amount = escrowXrpToDrops(this, amountRaw, i);
            }
          } else if (amountType === 'token') {
            if (!/^\d+(\.\d+)?([eE][-+]?\d+)?$/.test(amountRaw) || Number(amountRaw) <= 0) {
              throw new NodeOperationError(this.getNode(), `Invalid token amount "${amountRaw}"`, { itemIndex: i });
            }
            amount = {
              currency: escrowEncodeCurrency(this, this.getNodeParameter('escrowCurrency', i) as string, i),
              issuer: escrowValidateAddress(this, this.getNodeParameter('escrowIssuer', i) as string, 'Issuer', i),
              value: amountRaw,
            };
          } else if (amountType === 'mpt') {
            if (!/^\d+$/.test(amountRaw) || /^0+$/.test(amountRaw)) {
              throw new NodeOperationError(this.getNode(), `MPT amount must be a positive integer, got "${amountRaw}"`, { itemIndex: i });
            }
            amount = {
              mpt_issuance_id: escrowParseHex(this, this.getNodeParameter('escrowMptIssuanceId', i) as string, 'MPT Issuance ID', i, 48),
              value: amountRaw,
            };
          } else {
            throw new NodeOperationError(this.getNode(), `Unknown amount type: ${amountType}`, { itemIndex: i });
          }

          const tx: any = { TransactionType: 'EscrowCreate', Destination: destination, Amount: amount };

          if (fields.finishAfter !== undefined && fields.finishAfter !== '' && fields.finishAfter !== null) {
            tx.FinishAfter = escrowToRippleTime(this, fields.finishAfter, 'Finish After', i);
          }
          if (fields.cancelAfter !== undefined && fields.cancelAfter !== '' && fields.cancelAfter !== null) {
            tx.CancelAfter = escrowToRippleTime(this, fields.cancelAfter, 'Cancel After', i);
          }
          if (fields.condition) {
            tx.Condition = escrowParseHex(this, fields.condition as string, 'Condition', i);
          }
          if (tx.FinishAfter === undefined && tx.Condition === undefined) {
            throw new NodeOperationError(this.getNode(), 'An escrow requires Finish After and/or Condition', { itemIndex: i });
          }
          if (tx.FinishAfter !== undefined && tx.CancelAfter !== undefined && tx.CancelAfter <= tx.FinishAfter) {
            throw new NodeOperationError(this.getNode(), 'Cancel After must be later than Finish After', { itemIndex: i });
          }
          if (amountType !== 'xrp' && tx.CancelAfter === undefined) {
            throw new NodeOperationError(this.getNode(), 'Token and MPT escrows require Cancel After', { itemIndex: i });
          }
          const hasDestTag = fields.destinationTag !== undefined && fields.destinationTag !== '' && fields.destinationTag !== null;
          if (hasDestTag) {
            const tag = Number(fields.destinationTag);
            if (!Number.isInteger(tag) || tag < 0 || tag > 4294967295) {
              throw new NodeOperationError(this.getNode(), 'Destination Tag must be an integer between 0 and 4294967295', { itemIndex: i });
            }
            tx.DestinationTag = tag;
          }

          if (fields.verifyDestination !== false) {
            const destInfo = await escrowRpc(this, url, 'account_info', { account: destination, ledger_index: 'validated' }, ['actNotFound']);
            if (destInfo.error === 'actNotFound') {
              throw new NodeOperationError(this.getNode(), `Destination account ${destination} does not exist on this network`, { itemIndex: i });
            }
            const flags = Number(destInfo.account_data?.Flags || 0);
            const requiresTag = destInfo.account_flags?.requireDestinationTag === true || (flags & 0x00020000) !== 0;
            if (requiresTag && !hasDestTag) {
              throw new NodeOperationError(this.getNode(), `Destination ${destination} requires a Destination Tag`, { itemIndex: i });
            }
          }

          if (!wallet) wallet = escrowGetWallet(this, credentials);
          result = await escrowSignAndSubmit(this, url, wallet, tx, escrowGetSubmitOptions(this, i), i);
          result.escrow = {
            owner: result.account,
            offerSequence: result.sequence,
            destination,
            amount,
            finishAfter: tx.FinishAfter,
            finishAfterIso: escrowRippleTimeToIso(tx.FinishAfter),
            cancelAfter: tx.CancelAfter,
            cancelAfterIso: escrowRippleTimeToIso(tx.CancelAfter),
            condition: tx.Condition,
          };
          break;
        }

        case 'finish': {
          const owner = escrowValidateAddress(this, this.getNodeParameter('escrowOwner', i) as string, 'Owner', i);
          const offerSequence = escrowParseSequence(this, this.getNodeParameter('escrowOfferSequence', i), 'Offer Sequence', i);
          const fields = this.getNodeParameter('escrowFinishFields', i, {}) as any;
          const tx: any = { TransactionType: 'EscrowFinish', Owner: owner, OfferSequence: offerSequence };

          const hasCondition = !!fields.condition;
          const hasFulfillment = !!fields.fulfillment;
          if (hasCondition !== hasFulfillment) {
            throw new NodeOperationError(this.getNode(), 'Condition and Fulfillment must be provided together', { itemIndex: i });
          }
          let fulfillmentHex: string | undefined;
          if (hasCondition) {
            tx.Condition = escrowParseHex(this, fields.condition as string, 'Condition', i);
            fulfillmentHex = escrowParseHex(this, fields.fulfillment as string, 'Fulfillment', i);
            tx.Fulfillment = fulfillmentHex;
          }
          if (fields.credentialIds) {
            const ids = String(fields.credentialIds)
              .split(/[\s,]+/)
              .filter((s: string) => s.length > 0)
              .map((s: string) => escrowParseHex(this, s, 'Credential ID', i, 64));
            if (ids.length > 8) {
              throw new NodeOperationError(this.getNode(), 'A maximum of 8 Credential IDs is allowed', { itemIndex: i });
            }
            if (ids.length > 0) tx.CredentialIDs = ids;
          }

          if (!wallet) wallet = escrowGetWallet(this, credentials);
          result = await escrowSignAndSubmit(this, url, wallet, tx, escrowGetSubmitOptions(this, i, fulfillmentHex), i);
          result.escrow = { owner, offerSequence };
          break;
        }

        case 'delete': {
          const owner = escrowValidateAddress(this, this.getNodeParameter('escrowOwner', i) as string, 'Owner', i);
          const offerSequence = escrowParseSequence(this, this.getNodeParameter('escrowOfferSequence', i), 'Offer Sequence', i);
          const tx: any = { TransactionType: 'EscrowCancel', Owner: owner, OfferSequence: offerSequence };
          if (!wallet) wallet = escrowGetWallet(this, credentials);
          result = await escrowSignAndSubmit(this, url, wallet, tx, escrowGetSubmitOptions(this, i), i);
          result.escrow = { owner, offerSequence };
          break;
        }

        case 'getAll': {
          const account = escrowValidateAddress(this, this.getNodeParameter('escrowAccount', i) as string, 'Account', i);
          const returnAll = this.getNodeParameter('escrowReturnAll', i, false) as boolean;
          const limit = returnAll ? 0 : Math.max(1, Number(this.getNodeParameter('escrowLimit', i, 50)));
          const options = this.getNodeParameter('escrowGetAllOptions', i, {}) as any;
          let ledgerIndex: string | number = escrowParseLedgerIndex(this, options.ledgerIndex, i);

          let marker: any;
          if (options.marker) {
            try {
              marker = JSON.parse(String(options.marker));
            } catch (error: any) {
              marker = String(options.marker);
            }
          }

          const collected: any[] = [];
          let nextMarker: any;
          for (;;) {
            const pageSize = returnAll ? 400 : Math.min(400, Math.max(10, limit - collected.length));
            const params: any = { account, type: 'escrow', ledger_index: ledgerIndex, limit: pageSize };
            if (marker !== undefined) params.marker = marker;
            const res = await escrowRpc(this, url, 'account_objects', params);
            const objects: any[] = Array.isArray(res.account_objects) ? res.account_objects : [];
            for (const obj of objects) collected.push(escrowEnrich(obj));
            nextMarker = res.marker;
            // Keep subsequent pages on the same ledger for consistency.
            if (typeof res.ledger_index === 'number') ledgerIndex = res.ledger_index;
            if (!nextMarker) break;
            if (!returnAll && collected.length >= limit) break;
            marker = nextMarker;
          }

          const finalList = returnAll ? collected : collected.slice(0, limit);
          if (finalList.length > 0 && nextMarker && !returnAll) {
            finalList[finalList.length - 1] = { ...finalList[finalList.length - 1], _nextMarker: nextMarker };
          }
          result = finalList;
          break;
        }

        case 'get': {
          const lookupBy = this.getNodeParameter('escrowLookupBy', i, 'ownerSequence') as string;
          const options = this.getNodeParameter('escrowGetOptions', i, {}) as any;
          const ledgerIndex = escrowParseLedgerIndex(this, options.ledgerIndex, i);
          const params: any = { ledger_index: ledgerIndex };
          if (lookupBy === 'objectId') {
            params.index = escrowParseHex(this, this.getNodeParameter('escrowObjectId', i) as string, 'Ledger Object ID', i, 64);
          } else {
            params.escrow = {
              owner: escrowValidateAddress(this, this.getNodeParameter('escrowGetOwner', i) as string, 'Owner', i),
              seq: escrowParseSequence(this, this.getNodeParameter('escrowGetSequence', i), 'Sequence', i),
            };
          }
          const res = await escrowRpc(this, url, 'ledger_entry', params);
          result = {
            ...escrowEnrich(res.node || {}),
            ledgerEntryIndex: res.index,
            ledgerIndex: res.ledger_index,
            validated: res.validated,
          };
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation);
      }

      if (Array.isArray(result)) {
        for (const entry of result) {
          returnData.push({ json: entry, pairedItem: { item: i } });
        }
      } else {
        returnData.push({ json: result, pairedItem: { item: i } });
      }
    } catch (error: any) {
      if (this.continueOnFail()) {
        returnData.push({ json: { error: error.message, description: error.description }, pairedItem: { item: i } });
      } else {
        throw error;
      }
    }
  }
  return returnData;
}

const TRANSACTION_XRPL_NETWORK_URLS: { [key: string]: string } = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  mainnetCommunity: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const TRANSACTION_AMOUNT_FIELDS: string[] = [
  'Amount',
  'Amount2',
  'DeliverMax',
  'DeliverMin',
  'SendMax',
  'TakerGets',
  'TakerPays',
  'LimitAmount',
  'EPrice',
  'LPTokenIn',
  'LPTokenOut',
  'BidMin',
  'BidMax',
  'Balance',
];

const TRANSACTION_HASH_REGEX = /^[0-9A-Fa-f]{64}$/;
const TRANSACTION_CTID_REGEX = /^C[0-9A-Fa-f]{15}$/;
const TRANSACTION_CLASSIC_ADDRESS_REGEX = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;

function transactionResolveXrplUrl(credentials: any): string {
  let url = '';
  if (credentials && typeof credentials.baseUrl === 'string' && credentials.baseUrl.trim() !== '') {
    url = credentials.baseUrl;
  } else if (credentials && credentials.network === 'custom' && credentials.customUrl) {
    url = String(credentials.customUrl);
  } else if (credentials && credentials.network && TRANSACTION_XRPL_NETWORK_URLS[credentials.network]) {
    url = TRANSACTION_XRPL_NETWORK_URLS[credentials.network];
  } else if (credentials && credentials.customUrl) {
    url = String(credentials.customUrl);
  } else if (credentials && credentials.url) {
    url = String(credentials.url);
  } else {
    url = TRANSACTION_XRPL_NETWORK_URLS.mainnet;
  }
  url = url.trim();
  if (!url.endsWith('/')) {
    url += '/';
  }
  return url;
}

function transactionGetSeed(credentials: any): string | undefined {
  if (!credentials) return undefined;
  const seed = credentials.seed ?? credentials.secret ?? credentials.walletSeed ?? credentials.familySeed;
  if (typeof seed === 'string' && seed.trim() !== '') {
    return seed.trim();
  }
  return undefined;
}

function transactionSleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(() => resolve(), ms);
  });
}

async function transactionXrplRpc(
  ctx: IExecuteFunctions,
  url: string,
  method: string,
  params: Record<string, any>,
  allowError: boolean = false,
): Promise<any> {
  const options: any = {
    method: 'POST',
    url,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: { method, params: [params] },
    json: true,
  };
  let response: any;
  try {
    response = (await ctx.helpers.httpRequest(options)) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" failed: ${error.message}`);
  }
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" returned a non-JSON response`);
    }
  }
  const result: any = response && response.result !== undefined ? response.result : undefined;
  if (!result) {
    throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" returned an unexpected response without "result"`);
  }
  const isError = result.status === 'error' || (result.error !== undefined && result.status !== 'success');
  if (isError) {
    if (allowError) {
      return result;
    }
    const code = result.error ?? 'unknownError';
    const message = result.error_message ?? result.error_exception ?? code;
    throw new NodeOperationError(ctx.getNode(), `XRPL error (${method}): ${code} - ${message}`, {
      description: result.request ? `Request: ${JSON.stringify(result.request)}` : undefined,
    });
  }
  return result;
}

function transactionClassifyResult(code: string | undefined): Record<string, any> {
  if (!code || typeof code !== 'string') {
    return { resultCategory: 'unknown', final: false, applied: false, feeClaimed: false };
  }
  const prefix = code.substring(0, 3);
  switch (prefix) {
    case 'tes':
      return { resultCategory: 'success', final: true, applied: true, feeClaimed: true };
    case 'tec':
      return {
        resultCategory: 'claimedCostFailure',
        final: true,
        applied: true,
        feeClaimed: true,
        note: 'tec results are final failures that still consume the transaction fee',
      };
    case 'tef':
      return {
        resultCategory: 'failure',
        final: true,
        applied: false,
        feeClaimed: false,
        note: 'tef results were not applied to the ledger',
      };
    case 'tem':
      return {
        resultCategory: 'malformed',
        final: true,
        applied: false,
        feeClaimed: false,
        note: 'tem results indicate a malformed transaction that was not applied',
      };
    case 'ter':
      return {
        resultCategory: 'retry',
        final: false,
        applied: false,
        feeClaimed: false,
        note: 'ter results may still succeed in a later ledger',
      };
    case 'tel':
      return {
        resultCategory: 'localError',
        final: false,
        applied: false,
        feeClaimed: false,
        note: 'tel results are local server rejections',
      };
    default:
      return { resultCategory: 'unknown', final: false, applied: false, feeClaimed: false };
  }
}

function transactionXrpToDrops(value: string | number): string {
  const str = String(value).trim();
  if (!/^\d+(\.\d+)?$/.test(str)) {
    throw new Error(`Invalid XRP amount "${str}". Use a positive decimal number such as 1.5`);
  }
  const parts = str.split('.');
  const whole = parts[0] ?? '0';
  const fraction = parts[1] ?? '';
  if (fraction.length > 6) {
    throw new Error(`XRP amount "${str}" has more than 6 decimal places (1 drop = 0.000001 XRP)`);
  }
  const drops = (whole + fraction.padEnd(6, '0')).replace(/^0+(?=\d)/, '');
  return drops;
}

function transactionDropsToXrp(drops: string | number): string {
  const str = String(drops).trim();
  if (!/^\d+$/.test(str)) {
    return str;
  }
  const padded = str.padStart(7, '0');
  const whole = padded.slice(0, -6).replace(/^0+(?=\d)/, '');
  const fraction = padded.slice(-6).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}

function transactionEncodeCurrency(code: string): string {
  const trimmed = code.trim();
  if (trimmed.length === 3) {
    if (trimmed.toUpperCase() === 'XRP') {
      throw new Error('"XRP" cannot be used as an issued currency code. Use a drops string for XRP amounts.');
    }
    return trimmed;
  }
  if (/^[0-9A-Fa-f]{40}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  const hex = Buffer.from(trimmed, 'utf8').toString('hex').toUpperCase();
  if (hex.length > 40) {
    throw new Error(`Currency code "${trimmed}" is too long (maximum 20 bytes)`);
  }
  return hex.padEnd(40, '0');
}

function transactionNormalizeTxJson(tx: Record<string, any>, convertXrp: boolean): Record<string, any> {
  const out: Record<string, any> = { ...tx };
  if (out.TransactionType === 'Payment' && out.DeliverMax !== undefined) {
    if (out.Amount === undefined) {
      out.Amount = out.DeliverMax;
    } else if (JSON.stringify(out.Amount) !== JSON.stringify(out.DeliverMax)) {
      throw new Error('Payment has both Amount and DeliverMax with different values');
    }
    delete out.DeliverMax;
  }
  for (const field of TRANSACTION_AMOUNT_FIELDS) {
    const value = out[field];
    if (value === undefined || value === null) continue;
    if (typeof value === 'object' && !Array.isArray(value)) {
      const amount: Record<string, any> = { ...value };
      if (typeof amount.currency === 'string') {
        amount.currency = transactionEncodeCurrency(amount.currency);
      }
      if (typeof amount.value === 'number') {
        amount.value = String(amount.value);
      }
      out[field] = amount;
    } else if (convertXrp && (typeof value === 'string' || typeof value === 'number')) {
      out[field] = transactionXrpToDrops(value);
    } else if (typeof value === 'number') {
      out[field] = String(value);
    }
  }
  return out;
}

function transactionParseJsonParam(
  ctx: IExecuteFunctions,
  value: any,
  label: string,
  itemIndex: number,
): Record<string, any> {
  if (value === null || value === undefined || value === '') {
    throw new NodeOperationError(ctx.getNode(), `${label} is required`, { itemIndex });
  }
  if (typeof value === 'object') {
    if (Array.isArray(value)) {
      throw new NodeOperationError(ctx.getNode(), `${label} must be a JSON object, not an array`, { itemIndex });
    }
    return { ...value };
  }
  let parsed: any;
  try {
    parsed = JSON.parse(String(value)) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `${label} is not valid JSON: ${error.message}`, { itemIndex });
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new NodeOperationError(ctx.getNode(), `${label} must be a JSON object`, { itemIndex });
  }
  return parsed as Record<string, any>;
}

function transactionParseLedgerIndex(value: any): number | string {
  if (typeof value === 'number') return value;
  const str = String(value).trim();
  if (/^\d+$/.test(str)) return Number(str);
  return str;
}

async function transactionAutofill(
  ctx: IExecuteFunctions,
  url: string,
  tx: Record<string, any>,
  lastLedgerOffset: number,
  maxFeeDrops: number,
  itemIndex: number,
): Promise<Record<string, any>> {
  const out: Record<string, any> = { ...tx };
  if (out.Sequence === undefined) {
    if (out.TicketSequence !== undefined) {
      out.Sequence = 0;
    } else {
      const info = (await transactionXrplRpc(ctx, url, 'account_info', {
        account: out.Account,
        ledger_index: 'current',
        api_version: 2,
      })) as any;
      const sequence = Number(info?.account_data?.Sequence);
      if (!Number.isFinite(sequence)) {
        throw new NodeOperationError(ctx.getNode(), 'Could not determine account Sequence from account_info', { itemIndex });
      }
      out.Sequence = sequence;
    }
  }
  if (out.Fee === undefined) {
    let feeDrops: number;
    if (out.TransactionType === 'AccountDelete' || out.TransactionType === 'AMMCreate') {
      const info = (await transactionXrplRpc(ctx, url, 'server_info', { api_version: 2 })) as any;
      const reserveIncXrp = info?.info?.validated_ledger?.reserve_inc_xrp;
      if (reserveIncXrp === undefined) {
        throw new NodeOperationError(ctx.getNode(), `Could not read owner reserve for ${out.TransactionType} fee. Set Fee manually.`, { itemIndex });
      }
      feeDrops = Number(transactionXrpToDrops(String(reserveIncXrp)));
    } else {
      const fee = (await transactionXrplRpc(ctx, url, 'fee', { api_version: 2 })) as any;
      const base = Number(fee?.drops?.base_fee ?? 10);
      const open = Number(fee?.drops?.open_ledger_fee ?? base);
      feeDrops = Math.max(Number.isFinite(base) ? base : 10, Number.isFinite(open) ? open : 10);
    }
    if (feeDrops > maxFeeDrops) {
      throw new NodeOperationError(
        ctx.getNode(),
        `Autofilled fee of ${feeDrops} drops exceeds the configured maximum of ${maxFeeDrops} drops`,
        { itemIndex },
      );
    }
    out.Fee = String(feeDrops);
  }
  if (out.LastLedgerSequence === undefined) {
    const current = (await transactionXrplRpc(ctx, url, 'ledger_current', { api_version: 2 })) as any;
    const currentIndex = Number(current?.ledger_current_index);
    if (!Number.isFinite(currentIndex)) {
      throw new NodeOperationError(ctx.getNode(), 'Could not determine current ledger index', { itemIndex });
    }
    out.LastLedgerSequence = currentIndex + lastLedgerOffset;
  }
  return out;
}

function transactionBuildValidatedResult(
  hash: string,
  txRes: any,
  attempts: number,
  startedAt: number,
): Record<string, any> {
  const meta: any = txRes && typeof txRes.meta === 'object' ? txRes.meta : undefined;
  const code: string | undefined = meta?.TransactionResult;
  return {
    hash,
    status: 'validated',
    validated: true,
    TransactionResult: code,
    ...transactionClassifyResult(code),
    ledger_index: txRes?.ledger_index,
    ctid: txRes?.ctid,
    close_time_iso: txRes?.close_time_iso,
    delivered_amount: meta?.delivered_amount,
    attempts,
    elapsedMs: Date.now() - startedAt,
    tx: txRes,
  };
}

async function transactionPollValidation(
  ctx: IExecuteFunctions,
  url: string,
  hash: string,
  timeoutSeconds: number,
  pollIntervalMs: number,
  lastLedgerSequence?: number,
): Promise<Record<string, any>> {
  const startedAt = Date.now();
  const deadline = startedAt + Math.max(0, Number(timeoutSeconds) || 0) * 1000;
  const interval = Math.max(100, Number(pollIntervalMs) || 1000);
  let lls: number | undefined =
    lastLedgerSequence !== undefined && Number.isFinite(Number(lastLedgerSequence)) ? Number(lastLedgerSequence) : undefined;
  let attempts = 0;
  let lastSeen: any;

  for (;;) {
    attempts++;
    const txRes = (await transactionXrplRpc(ctx, url, 'tx', { transaction: hash, binary: false, api_version: 2 }, true)) as any;
    if (txRes.status === 'error' || (txRes.error !== undefined && txRes.status !== 'success')) {
      if (txRes.error !== 'txnNotFound') {
        throw new NodeOperationError(
          ctx.getNode(),
          `XRPL error (tx): ${txRes.error} - ${txRes.error_message ?? txRes.error}`,
        );
      }
    } else {
      lastSeen = txRes;
      const txJson: any = txRes.tx_json ?? txRes;
      if (lls === undefined && txJson && txJson.LastLedgerSequence !== undefined) {
        lls = Number(txJson.LastLedgerSequence);
      }
      if (txRes.validated === true) {
        return transactionBuildValidatedResult(hash, txRes, attempts, startedAt);
      }
    }

    if (lls !== undefined) {
      const ledger = (await transactionXrplRpc(ctx, url, 'ledger', { ledger_index: 'validated', api_version: 2 })) as any;
      const validatedIndex = Number(ledger?.ledger_index ?? ledger?.ledger?.ledger_index);
      if (Number.isFinite(validatedIndex) && validatedIndex > lls) {
        attempts++;
        const finalRes = (await transactionXrplRpc(ctx, url, 'tx', { transaction: hash, binary: false, api_version: 2 }, true)) as any;
        if (finalRes && finalRes.status !== 'error' && finalRes.validated === true) {
          return transactionBuildValidatedResult(hash, finalRes, attempts, startedAt);
        }
        return {
          hash,
          status: 'expired',
          validated: false,
          TransactionResult: undefined,
          final: true,
          applied: false,
          message: `LastLedgerSequence ${lls} has passed (validated ledger ${validatedIndex}) without the transaction being validated. It will never be included.`,
          lastLedgerSequence: lls,
          validatedLedgerIndex: validatedIndex,
          attempts,
          elapsedMs: Date.now() - startedAt,
          tx: lastSeen,
        };
      }
    }

    if (Date.now() >= deadline) {
      return {
        hash,
        status: 'timeout',
        validated: false,
        TransactionResult: undefined,
        final: false,
        message: 'Timed out waiting for validation. The transaction may still be validated later.',
        lastLedgerSequence: lls,
        attempts,
        elapsedMs: Date.now() - startedAt,
        tx: lastSeen,
      };
    }
    await transactionSleep(interval);
  }
}

export async function executeTransactionOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));
  const url = transactionResolveXrplUrl(credentials);

  for (let i = 0; i < items.length; i++) {
    try {
      let result: any;

      switch (operation) {
        case 'submit': {
          const submitMode = this.getNodeParameter('submitMode', i, 'txBlob') as string;
          const failHard = this.getNodeParameter('fail_hard', i, false) as boolean;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;

          let txBlob = '';
          let localHash: string | undefined;
          let preparedTx: any;

          if (submitMode === 'txJson') {
            const seed = transactionGetSeed(credentials);
            if (!seed) {
              throw new NodeOperationError(
                this.getNode(),
                'A wallet seed must be configured in the XRPL credential to sign transactions locally',
                { itemIndex: i },
              );
            }
            const rawJson = this.getNodeParameter('txJson', i) as any;
            const parsed = transactionParseJsonParam(this, rawJson, 'Transaction JSON', i);
            const convertXrp = this.getNodeParameter('convertXrpToDrops', i, false) as boolean;
            const autofill = this.getNodeParameter('autofill', i, true) as boolean;

            let wallet: any;
            try {
              wallet = Wallet.fromSeed(seed) as any;
            } catch (error: any) {
              throw new NodeOperationError(this.getNode(), `Invalid wallet seed in credential: ${error.message}`, { itemIndex: i });
            }

            let tx: Record<string, any>;
            try {
              tx = transactionNormalizeTxJson(parsed, convertXrp);
            } catch (error: any) {
              throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i });
            }
            if (!tx.TransactionType) {
              throw new NodeOperationError(this.getNode(), 'Transaction JSON must include a TransactionType', { itemIndex: i });
            }
            if (!tx.Account) {
              tx.Account = wallet.classicAddress ?? wallet.address;
            }
            if (autofill) {
              const lastLedgerOffset = this.getNodeParameter('lastLedgerOffset', i, 20) as number;
              const maxFeeDrops = this.getNodeParameter('maxFeeDrops', i, 2000000) as number;
              tx = await transactionAutofill(this, url, tx, Number(lastLedgerOffset) || 20, Number(maxFeeDrops) || 2000000, i);
            }

            let signed: any;
            try {
              signed = wallet.sign(tx as any) as any;
            } catch (error: any) {
              throw new NodeOperationError(this.getNode(), `Failed to sign transaction: ${error.message}`, { itemIndex: i });
            }
            if (!signed || !signed.tx_blob) {
              throw new NodeOperationError(this.getNode(), 'Signing did not produce a tx_blob', { itemIndex: i });
            }
            txBlob = signed.tx_blob;
            localHash = signed.hash;
            preparedTx = tx;
          } else {
            txBlob = String(this.getNodeParameter('tx_blob', i) ?? '').trim();
            if (!txBlob || !/^[0-9A-Fa-f]+$/.test(txBlob)) {
              throw new NodeOperationError(this.getNode(), 'tx_blob must be a non-empty hex string', { itemIndex: i });
            }
          }

          const submitResult = (await transactionXrplRpc(this, url, 'submit', {
            tx_blob: txBlob,
            fail_hard: failHard,
            api_version: 2,
          })) as any;

          const engineResult: string | undefined = submitResult.engine_result;
          const hash: string | undefined = submitResult.tx_json?.hash ?? submitResult.hash ?? localHash;
          const llsRaw = submitResult.tx_json?.LastLedgerSequence ?? preparedTx?.LastLedgerSequence;
          const lls: number | undefined = llsRaw !== undefined ? Number(llsRaw) : undefined;

          result = {
            hash,
            engine_result: engineResult,
            engine_result_code: submitResult.engine_result_code,
            engine_result_message: submitResult.engine_result_message,
            preliminary: transactionClassifyResult(engineResult),
            accepted: submitResult.accepted,
            applied: submitResult.applied,
            broadcast: submitResult.broadcast,
            queued: submitResult.queued,
            kept: submitResult.kept,
            tx_blob: submitResult.tx_blob ?? txBlob,
            tx_json: submitResult.tx_json ?? preparedTx,
          };

          if (waitForValidation) {
            const prefix = (engineResult ?? '').substring(0, 3);
            const notApplied = prefix === 'tem' || prefix === 'tef' || (prefix === 'tel' && submitResult.kept !== true);
            if (!hash) {
              result.validation = { status: 'skipped', validated: false, message: 'No transaction hash available to poll' };
              result.validated = false;
            } else if (notApplied) {
              result.validation = {
                status: 'notApplied',
                validated: false,
                message: `Preliminary result ${engineResult} means the transaction was not applied; skipping validation polling`,
              };
              result.validated = false;
              result.TransactionResult = engineResult;
            } else {
              const timeoutSeconds = this.getNodeParameter('validationTimeoutSeconds', i, 30) as number;
              const pollIntervalMs = this.getNodeParameter('submitPollIntervalMs', i, 1000) as number;
              const validation = await transactionPollValidation(this, url, hash, timeoutSeconds, pollIntervalMs, lls);
              result.validation = validation;
              result.validated = validation.validated === true;
              result.TransactionResult = validation.TransactionResult;
              if (validation.validated === true) {
                result.ledger_index = validation.ledger_index;
                result.delivered_amount = validation.delivered_amount;
                result.final = transactionClassifyResult(validation.TransactionResult);
              }
            }
          }
          break;
        }

        case 'submitMultisigned': {
          const rawJson = this.getNodeParameter('tx_json', i) as any;
          const txJson = transactionParseJsonParam(this, rawJson, 'Multisigned Transaction JSON', i);
          const failHard = this.getNodeParameter('fail_hard', i, false) as boolean;

          if (!txJson.TransactionType) {
            throw new NodeOperationError(this.getNode(), 'Transaction JSON must include a TransactionType', { itemIndex: i });
          }
          if (!Array.isArray(txJson.Signers) || txJson.Signers.length === 0) {
            throw new NodeOperationError(
              this.getNode(),
              'Multisigned transaction must include a non-empty Signers array',
              { itemIndex: i },
            );
          }
          if (txJson.SigningPubKey === undefined) {
            txJson.SigningPubKey = '';
          } else if (txJson.SigningPubKey !== '') {
            throw new NodeOperationError(
              this.getNode(),
              'SigningPubKey must be an empty string for multisigned transactions',
              { itemIndex: i },
            );
          }

          const response = (await transactionXrplRpc(this, url, 'submit_multisigned', {
            tx_json: txJson,
            fail_hard: failHard,
            api_version: 2,
          })) as any;

          result = {
            hash: response.tx_json?.hash,
            ...response,
            preliminary: transactionClassifyResult(response.engine_result),
          };
          break;
        }

        case 'get': {
          const lookupBy = this.getNodeParameter('lookupBy', i, 'hash') as string;
          const opts = this.getNodeParameter('getOptions', i, {}) as any;
          const apiVersion = Number(opts.api_version ?? 2) || 2;
          const params: Record<string, any> = { api_version: apiVersion, binary: opts.binary === true };

          if (lookupBy === 'ctid') {
            const ctid = String(this.getNodeParameter('ctid', i) ?? '').trim().toUpperCase();
            if (!TRANSACTION_CTID_REGEX.test(ctid)) {
              throw new NodeOperationError(this.getNode(), `Invalid CTID "${ctid}". Expected 16 hex characters starting with C.`, { itemIndex: i });
            }
            params.ctid = ctid;
          } else {
            const txHash = String(this.getNodeParameter('transaction', i) ?? '').trim();
            if (!TRANSACTION_HASH_REGEX.test(txHash)) {
              throw new NodeOperationError(this.getNode(), `Invalid transaction hash "${txHash}". Expected 64 hex characters.`, { itemIndex: i });
            }
            params.transaction = txHash.toUpperCase();
          }

          const hasMin = opts.min_ledger !== undefined && opts.min_ledger !== null && opts.min_ledger !== '';
          const hasMax = opts.max_ledger !== undefined && opts.max_ledger !== null && opts.max_ledger !== '';
          if (hasMin !== hasMax) {
            throw new NodeOperationError(this.getNode(), 'Min Ledger and Max Ledger must be provided together', { itemIndex: i });
          }
          if (hasMin && hasMax) {
            params.min_ledger = Number(opts.min_ledger);
            params.max_ledger = Number(opts.max_ledger);
          }

          const response = (await transactionXrplRpc(this, url, 'tx', params)) as any;
          result = { ...response };
          if (response.meta && typeof response.meta === 'object') {
            result.TransactionResult = response.meta.TransactionResult;
            result.resultClassification = transactionClassifyResult(response.meta.TransactionResult);
            if (response.meta.delivered_amount !== undefined) {
              result.delivered_amount = response.meta.delivered_amount;
            }
          }
          break;
        }

        case 'getAll': {
          const account = String(this.getNodeParameter('account', i) ?? '').trim();
          if (!TRANSACTION_CLASSIC_ADDRESS_REGEX.test(account)) {
            throw new NodeOperationError(this.getNode(), `Invalid XRPL classic address "${account}"`, { itemIndex: i });
          }
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 400 : Math.min(400, Math.max(1, Number(this.getNodeParameter('limit', i, 50)) || 50));
          const transactionTypes = (this.getNodeParameter('transactionTypes', i, []) as string[]) || [];
          const splitIntoItems = this.getNodeParameter('splitIntoItems', i, true) as boolean;
          const opts = this.getNodeParameter('getAllOptions', i, {}) as any;
          const binary = opts.binary === true;

          const baseParams: Record<string, any> = {
            account,
            api_version: 2,
            binary,
            forward: opts.forward === true,
          };
          if (opts.ledger_index !== undefined && opts.ledger_index !== null && String(opts.ledger_index).trim() !== '') {
            baseParams.ledger_index = transactionParseLedgerIndex(opts.ledger_index);
          } else {
            baseParams.ledger_index_min = opts.ledger_index_min !== undefined ? Number(opts.ledger_index_min) : -1;
            baseParams.ledger_index_max = opts.ledger_index_max !== undefined ? Number(opts.ledger_index_max) : -1;
          }

          let marker: any;
          if (opts.marker !== undefined && opts.marker !== null && opts.marker !== '') {
            if (typeof opts.marker === 'object') {
              marker = opts.marker;
            } else {
              try {
                marker = JSON.parse(String(opts.marker)) as any;
              } catch (error: any) {
                throw new NodeOperationError(this.getNode(), `Marker is not valid JSON: ${error.message}`, { itemIndex: i });
              }
            }
          }

          const collected: any[] = [];
          let lastResponse: any;
          let pages = 0;
          do {
            const params: Record<string, any> = { ...baseParams, limit };
            if (marker !== undefined) params.marker = marker;
            const response = (await transactionXrplRpc(this, url, 'account_tx', params)) as any;
            lastResponse = response;
            const pageTx: any[] = Array.isArray(response.transactions) ? response.transactions : [];
            collected.push(...pageTx);
            marker = response.marker;
            pages++;
            if (!returnAll) break;
          } while (marker !== undefined && marker !== null && pages < 10000);

          let filtered = collected;
          if (transactionTypes.length > 0 && !binary) {
            filtered = collected.filter((entry: any) => {
              const txType = entry?.tx_json?.TransactionType ?? entry?.tx?.TransactionType;
              return typeof txType === 'string' && transactionTypes.includes(txType);
            });
          }

          if (splitIntoItems) {
            for (const entry of filtered) {
              returnData.push({ json: entry, pairedItem: { item: i } });
            }
          } else {
            returnData.push({
              json: {
                account,
                ledger_index_min: lastResponse?.ledger_index_min,
                ledger_index_max: lastResponse?.ledger_index_max,
                validated: lastResponse?.validated,
                marker: marker ?? null,
                count: filtered.length,
                fetched: collected.length,
                transactions: filtered,
              },
              pairedItem: { item: i },
            });
          }
          continue;
        }

        case 'getFromLedger': {
          const txHash = String(this.getNodeParameter('tx_hash', i) ?? '').trim();
          if (!TRANSACTION_HASH_REGEX.test(txHash)) {
            throw new NodeOperationError(this.getNode(), `Invalid transaction hash "${txHash}". Expected 64 hex characters.`, { itemIndex: i });
          }
          const ledgerHash = String(this.getNodeParameter('ledger_hash', i, '') ?? '').trim();
          const ledgerIndexRaw = this.getNodeParameter('ledger_index', i, 'validated') as any;
          const params: Record<string, any> = { tx_hash: txHash.toUpperCase(), api_version: 2 };
          if (ledgerHash) {
            if (!TRANSACTION_HASH_REGEX.test(ledgerHash)) {
              throw new NodeOperationError(this.getNode(), `Invalid ledger hash "${ledgerHash}". Expected 64 hex characters.`, { itemIndex: i });
            }
            params.ledger_hash = ledgerHash.toUpperCase();
          } else {
            const ledgerIndex = transactionParseLedgerIndex(
              ledgerIndexRaw === undefined || ledgerIndexRaw === null || String(ledgerIndexRaw).trim() === '' ? 'validated' : ledgerIndexRaw,
            );
            if (ledgerIndex === 'current') {
              throw new NodeOperationError(this.getNode(), 'transaction_entry does not support the "current" ledger. Use "validated" or a ledger number.', { itemIndex: i });
            }
            params.ledger_index = ledgerIndex;
          }
          const response = (await transactionXrplRpc(this, url, 'transaction_entry', params)) as any;
          result = { ...response };
          const meta: any = response.metadata ?? response.meta;
          if (meta && typeof meta === 'object') {
            result.TransactionResult = meta.TransactionResult;
            result.resultClassification = transactionClassifyResult(meta.TransactionResult);
            if (meta.delivered_amount !== undefined) {
              result.delivered_amount = meta.delivered_amount;
            }
          }
          break;
        }

        case 'getFee': {
          const addXrpValues = this.getNodeParameter('addXrpValues', i, false) as boolean;
          const response = (await transactionXrplRpc(this, url, 'fee', { api_version: 2 })) as any;
          result = { ...response };
          if (addXrpValues && response.drops && typeof response.drops === 'object') {
            const xrp: Record<string, string> = {};
            for (const key of Object.keys(response.drops)) {
              xrp[key] = transactionDropsToXrp(response.drops[key]);
            }
            result.xrp = xrp;
          }
          break;
        }

        case 'waitForValidation': {
          const hash = String(this.getNodeParameter('hash', i) ?? '').trim();
          if (!TRANSACTION_HASH_REGEX.test(hash)) {
            throw new NodeOperationError(this.getNode(), `Invalid transaction hash "${hash}". Expected 64 hex characters.`, { itemIndex: i });
          }
          const timeoutSeconds = this.getNodeParameter('timeoutSeconds', i, 30) as number;
          const pollIntervalMs = this.getNodeParameter('pollIntervalMs', i, 1000) as number;
          result = await transactionPollValidation(this, url, hash.toUpperCase(), timeoutSeconds, pollIntervalMs);
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation);
      }

      returnData.push({ json: result, pairedItem: { item: i } });
    } catch (error: any) {
      if (this.continueOnFail()) {
        returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
      } else {
        throw error;
      }
    }
  }

  return returnData;
}

const LEDGER_RESOURCE_NETWORK_URLS: Record<string, string> = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  mainnetCluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const LEDGER_RESOURCE_DEFAULT_URL = 'https://s1.ripple.com:51234/';

const LEDGER_RESOURCE_ERROR_HINTS: Record<string, string> = {
  lgrNotFound:
    'The ledger is not available on this server. Older ledgers may need a full-history server such as https://s2.ripple.com:51234/.',
  entryNotFound: 'No ledger object matches the given selector in the chosen ledger version.',
  actNotFound: 'The account does not exist in the chosen ledger. It may not be funded yet.',
  lgrIdxMalformed: 'The ledger index is malformed. Use validated, closed, current or a positive integer.',
  lgrIdxInvalid: 'The ledger index is invalid or out of range.',
  invalidParams: 'One or more parameters are invalid for this method.',
  malformedRequest: 'The request is malformed. Check the selector fields.',
  unknownCmd: 'This server does not support the method. Try another server or network.',
  noPermission: 'This method or parameter needs admin access, which public servers do not grant.',
  noNetwork: 'The server is not synced with the network yet. Try again later or use another server.',
  noCurrent: 'The server does not know the current ledger yet. Try again later.',
  noClosed: 'The server has no closed ledger yet. Try again later.',
  tooBusy: 'The server is too busy. Retry later or use another server.',
  slowDown: 'Rate limited by the server. Slow down requests or use another server.',
};

function ledgerResolveRpcUrl(credentials: any): string {
  const network = credentials && typeof credentials.network === 'string' ? (credentials.network as string) : '';
  let url: string | undefined;
  if (network === 'custom') {
    url = credentials.customUrl || credentials.baseUrl;
  } else if (network && LEDGER_RESOURCE_NETWORK_URLS[network]) {
    url = LEDGER_RESOURCE_NETWORK_URLS[network];
  } else {
    url = credentials?.customUrl || credentials?.baseUrl || credentials?.url;
  }
  let resolved = String(url || LEDGER_RESOURCE_DEFAULT_URL).trim();
  if (!resolved.endsWith('/')) resolved += '/';
  return resolved;
}

async function ledgerRpcRequest(
  this: IExecuteFunctions,
  credentials: any,
  method: string,
  params: Record<string, any>,
  itemIndex: number,
): Promise<any> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (credentials && credentials.apiKey) {
    headers.Authorization = 'Bearer ' + String(credentials.apiKey);
  }

  const options: any = {
    method: 'POST',
    url: ledgerResolveRpcUrl(credentials),
    headers,
    body: { method, params: [{ ...params, api_version: 2 }] },
    json: true,
    timeout: 30000,
  };

  let response: any;
  try {
    response = (await this.helpers.httpRequest(options)) as any;
  } catch (error: any) {
    const status = error?.httpCode ?? error?.response?.status ?? error?.statusCode;
    throw new NodeOperationError(
      this.getNode(),
      'XRPL ' + method + ' request failed' + (status ? ' (HTTP ' + status + ')' : '') + ': ' + (error?.message || String(error)),
      { itemIndex },
    );
  }

  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(this.getNode(), 'XRPL ' + method + ' returned a non-JSON response', {
        itemIndex,
        description: response.slice(0, 500),
      });
    }
  }

  if (!response || typeof response !== 'object') {
    throw new NodeOperationError(this.getNode(), 'XRPL ' + method + ' returned an empty response', { itemIndex });
  }

  const result: any = response.result !== undefined ? response.result : response;

  // JSON-RPC errors usually arrive with HTTP 200, so the body has to be inspected.
  if (result && (result.status === 'error' || (result.error && result.status !== 'success'))) {
    const code = String(result.error || 'unknownError');
    const message = result.error_message || result.error_exception || code;
    throw new NodeOperationError(this.getNode(), 'XRPL error [' + code + '] in ' + method + ': ' + message, {
      itemIndex,
      description: LEDGER_RESOURCE_ERROR_HINTS[code] || 'See https://xrpl.org/docs/references/http-websocket-apis for error details.',
    });
  }

  return result;
}

function ledgerIsHex(value: string, length?: number): boolean {
  if (!/^[0-9A-Fa-f]+$/.test(value)) return false;
  return length === undefined ? value.length % 2 === 0 : value.length === length;
}

function ledgerRequireHex(
  this: IExecuteFunctions,
  value: string,
  length: number,
  label: string,
  itemIndex: number,
): string {
  const trimmed = String(value || '').trim();
  if (!ledgerIsHex(trimmed, length)) {
    throw new NodeOperationError(
      this.getNode(),
      label + ' must be a ' + length + '-character hex string, got "' + trimmed + '"',
      { itemIndex },
    );
  }
  return trimmed.toUpperCase();
}

function ledgerRequireAddress(this: IExecuteFunctions, value: string, label: string, itemIndex: number): string {
  const trimmed = String(value || '').trim();
  if (!/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(trimmed)) {
    throw new NodeOperationError(
      this.getNode(),
      label + ' must be a classic XRPL address (starting with "r"), got "' + trimmed + '"',
      { itemIndex },
    );
  }
  return trimmed;
}

function ledgerEncodeCurrency(this: IExecuteFunctions, code: string, allowXrp: boolean, itemIndex: number): string {
  const trimmed = String(code || '').trim();
  if (!trimmed) {
    throw new NodeOperationError(this.getNode(), 'Currency code is required', { itemIndex });
  }
  if (trimmed.toUpperCase() === 'XRP') {
    if (allowXrp) return 'XRP';
    throw new NodeOperationError(this.getNode(), '"XRP" cannot be used as an issued currency code', { itemIndex });
  }
  if (ledgerIsHex(trimmed, 40)) {
    const upper = trimmed.toUpperCase();
    if (/^0{40}$/.test(upper)) {
      throw new NodeOperationError(this.getNode(), 'The all-zero currency code is reserved for XRP', { itemIndex });
    }
    return upper;
  }
  if (trimmed.length === 3) return trimmed;
  const hex = Buffer.from(trimmed, 'utf8').toString('hex').toUpperCase();
  if (hex.length > 40) {
    throw new NodeOperationError(
      this.getNode(),
      'Currency code "' + trimmed + '" is too long. The maximum is 20 bytes.',
      { itemIndex },
    );
  }
  return hex.padEnd(40, '0');
}

function ledgerApplyLedgerSelector(
  this: IExecuteFunctions,
  params: Record<string, any>,
  itemIndex: number,
): string {
  const selector = this.getNodeParameter('ledgerSelector', itemIndex, 'validated') as string;
  switch (selector) {
    case 'validated':
    case 'closed':
    case 'current':
      params.ledger_index = selector;
      break;
    case 'index': {
      const idx = Number(this.getNodeParameter('ledgerSpecificIndex', itemIndex));
      if (!Number.isInteger(idx) || idx < 1) {
        throw new NodeOperationError(this.getNode(), 'Ledger Index must be a positive integer', { itemIndex });
      }
      params.ledger_index = idx;
      break;
    }
    case 'hash': {
      const hash = this.getNodeParameter('ledgerSpecificHash', itemIndex) as string;
      params.ledger_hash = ledgerRequireHex.call(this, hash, 64, 'Ledger Hash', itemIndex);
      break;
    }
    default:
      params.ledger_index = 'validated';
  }
  return selector;
}

function ledgerBuildAmmAsset(
  this: IExecuteFunctions,
  currencyRaw: string,
  issuerRaw: string,
  label: string,
  itemIndex: number,
): Record<string, any> {
  const currency = ledgerEncodeCurrency.call(this, currencyRaw, true, itemIndex);
  if (currency === 'XRP') return { currency: 'XRP' };
  const issuer = ledgerRequireAddress.call(this, issuerRaw, label + ' Issuer', itemIndex);
  return { currency, issuer };
}

function ledgerBuildEntrySelector(
  this: IExecuteFunctions,
  params: Record<string, any>,
  itemIndex: number,
): void {
  const entryType = this.getNodeParameter('entryType', itemIndex) as string;
  const getStr = (name: string): string => String(this.getNodeParameter(name, itemIndex, '') ?? '').trim();
  const getInt = (name: string, label: string, min: number): number => {
    const n = Number(this.getNodeParameter(name, itemIndex));
    if (!Number.isInteger(n) || n < min) {
      throw new NodeOperationError(this.getNode(), label + ' must be an integer >= ' + min, { itemIndex });
    }
    return n;
  };

  switch (entryType) {
    case 'index':
      params.index = ledgerRequireHex.call(this, getStr('entryIndex'), 64, 'Object ID', itemIndex);
      break;
    case 'account_root':
      params.account_root = ledgerRequireAddress.call(this, getStr('entryAccount'), 'Account', itemIndex);
      break;
    case 'check':
      params.check = ledgerRequireHex.call(this, getStr('entryObjectId'), 64, 'Check ID', itemIndex);
      break;
    case 'payment_channel':
      params.payment_channel = ledgerRequireHex.call(this, getStr('entryObjectId'), 64, 'Payment Channel ID', itemIndex);
      break;
    case 'nft_page':
      params.nft_page = ledgerRequireHex.call(this, getStr('entryObjectId'), 64, 'NFT Page ID', itemIndex);
      break;
    case 'deposit_preauth':
      params.deposit_preauth = {
        owner: ledgerRequireAddress.call(this, getStr('entryOwner'), 'Owner', itemIndex),
        authorized: ledgerRequireAddress.call(this, getStr('entryAuthorized'), 'Authorized Account', itemIndex),
      };
      break;
    case 'directory': {
      const by = this.getNodeParameter('entryDirectoryBy', itemIndex, 'owner') as string;
      const dir: Record<string, any> = {};
      if (by === 'dirRoot') {
        dir.dir_root = ledgerRequireHex.call(this, getStr('entryDirectoryRoot'), 64, 'Directory Root', itemIndex);
      } else {
        dir.owner = ledgerRequireAddress.call(this, getStr('entryDirectoryOwner'), 'Directory Owner', itemIndex);
      }
      const subIndex = Number(this.getNodeParameter('entrySubIndex', itemIndex, 0));
      if (Number.isInteger(subIndex) && subIndex > 0) dir.sub_index = subIndex;
      params.directory = dir;
      break;
    }
    case 'offer':
      params.offer = {
        account: ledgerRequireAddress.call(this, getStr('entryAccount'), 'Account', itemIndex),
        seq: getInt('entrySequence', 'Sequence', 0),
      };
      break;
    case 'escrow':
      params.escrow = {
        owner: ledgerRequireAddress.call(this, getStr('entryOwner'), 'Owner', itemIndex),
        seq: getInt('entrySequence', 'Sequence', 0),
      };
      break;
    case 'ticket':
      params.ticket = {
        account: ledgerRequireAddress.call(this, getStr('entryAccount'), 'Account', itemIndex),
        ticket_seq: getInt('entrySequence', 'Ticket Sequence', 0),
      };
      break;
    case 'ripple_state':
      params.ripple_state = {
        accounts: [
          ledgerRequireAddress.call(this, getStr('entryAccountA'), 'Account A', itemIndex),
          ledgerRequireAddress.call(this, getStr('entryAccountB'), 'Account B', itemIndex),
        ],
        currency: ledgerEncodeCurrency.call(this, getStr('entryCurrency'), false, itemIndex),
      };
      break;
    case 'amm':
      params.amm = {
        asset: ledgerBuildAmmAsset.call(this, getStr('entryAsset1Currency'), getStr('entryAsset1Issuer'), 'Asset 1', itemIndex),
        asset2: ledgerBuildAmmAsset.call(this, getStr('entryAsset2Currency'), getStr('entryAsset2Issuer'), 'Asset 2', itemIndex),
      };
      break;
    case 'did':
      params.did = ledgerRequireAddress.call(this, getStr('entryAccount'), 'Account', itemIndex);
      break;
    case 'mpt_issuance':
      params.mpt_issuance = ledgerRequireHex.call(this, getStr('entryMptIssuanceId'), 48, 'MPT Issuance ID', itemIndex);
      break;
    case 'mptoken':
      params.mptoken = {
        mpt_issuance_id: ledgerRequireHex.call(this, getStr('entryMptIssuanceId'), 48, 'MPT Issuance ID', itemIndex),
        account: ledgerRequireAddress.call(this, getStr('entryAccount'), 'Account', itemIndex),
      };
      break;
    case 'credential': {
      const rawType = getStr('entryCredentialType');
      if (!rawType) {
        throw new NodeOperationError(this.getNode(), 'Credential Type is required', { itemIndex });
      }
      const encoding = this.getNodeParameter('entryCredentialTypeEncoding', itemIndex, 'text') as string;
      let credentialType: string;
      if (encoding === 'hex') {
        if (!ledgerIsHex(rawType)) {
          throw new NodeOperationError(this.getNode(), 'Credential Type must be an even-length hex string', { itemIndex });
        }
        credentialType = rawType.toUpperCase();
      } else {
        credentialType = Buffer.from(rawType, 'utf8').toString('hex').toUpperCase();
      }
      if (credentialType.length > 128) {
        throw new NodeOperationError(this.getNode(), 'Credential Type cannot exceed 64 bytes', { itemIndex });
      }
      params.credential = {
        subject: ledgerRequireAddress.call(this, getStr('entrySubject'), 'Subject', itemIndex),
        issuer: ledgerRequireAddress.call(this, getStr('entryIssuer'), 'Issuer', itemIndex),
        credential_type: credentialType,
      };
      break;
    }
    case 'oracle':
      params.oracle = {
        account: ledgerRequireAddress.call(this, getStr('entryAccount'), 'Account', itemIndex),
        oracle_document_id: getInt('entryOracleDocumentId', 'Oracle Document ID', 0),
      };
      break;
    default:
      throw new NodeOperationError(this.getNode(), 'Unknown entry type: ' + entryType, { itemIndex });
  }
}

export async function executeLedgerOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = xrplNormalizeCredentials(await this.getCredentials('xrplApi'));

  for (let i = 0; i < items.length; i++) {
    try {
      const outputs: any[] = [];

      switch (operation) {
        case 'get': {
          const params: Record<string, any> = {};
          const selector = ledgerApplyLedgerSelector.call(this, params, i);
          const opts = this.getNodeParameter('ledgerGetOptions', i, {}) as Record<string, any>;
          if (opts.transactions !== undefined) params.transactions = !!opts.transactions;
          if (opts.expand !== undefined) params.expand = !!opts.expand;
          if (opts.ownerFunds !== undefined) params.owner_funds = !!opts.ownerFunds;
          if (opts.binary !== undefined) params.binary = !!opts.binary;
          if (opts.queue) {
            if (selector !== 'current') {
              throw new NodeOperationError(this.getNode(), 'Include Queue is only valid when Ledger is set to Current', {
                itemIndex: i,
              });
            }
            params.queue = true;
          }
          outputs.push((await ledgerRpcRequest.call(this, credentials, 'ledger', params, i)) as any);
          break;
        }

        case 'getLatestClosed': {
          outputs.push((await ledgerRpcRequest.call(this, credentials, 'ledger_closed', {}, i)) as any);
          break;
        }

        case 'getCurrentIndex': {
          outputs.push((await ledgerRpcRequest.call(this, credentials, 'ledger_current', {}, i)) as any);
          break;
        }

        case 'getAll': {
          const returnAll = this.getNodeParameter('ledgerDataReturnAll', i, false) as boolean;
          const binary = this.getNodeParameter('ledgerDataBinary', i, false) as boolean;
          const type = this.getNodeParameter('ledgerDataType', i, '') as string;
          const params: Record<string, any> = {};
          ledgerApplyLedgerSelector.call(this, params, i);
          if (binary) params.binary = true;
          if (type) params.type = type;

          if (!returnAll) {
            params.limit = Number(this.getNodeParameter('ledgerDataLimit', i, 50));
            const markerRaw = String(this.getNodeParameter('ledgerDataMarker', i, '') ?? '').trim();
            if (markerRaw) {
              let marker: any = markerRaw;
              if (markerRaw.startsWith('{') || markerRaw.startsWith('[')) {
                try {
                  marker = JSON.parse(markerRaw);
                } catch (error: any) {
                  throw new NodeOperationError(this.getNode(), 'Marker looks like JSON but could not be parsed: ' + error.message, {
                    itemIndex: i,
                  });
                }
              }
              params.marker = marker;
            }
            outputs.push((await ledgerRpcRequest.call(this, credentials, 'ledger_data', params, i)) as any);
          } else {
            const pageSize = Number(this.getNodeParameter('ledgerDataPageSize', i, 256));
            const maxObjects = Number(this.getNodeParameter('ledgerDataMaxObjects', i, 1000));
            const collected: any[] = [];
            let marker: any;
            let pinned = false;
            do {
              const pageParams: Record<string, any> = { ...params, limit: pageSize };
              if (marker !== undefined) pageParams.marker = marker;
              const page = (await ledgerRpcRequest.call(this, credentials, 'ledger_data', pageParams, i)) as any;
              const state: any[] = Array.isArray(page?.state) ? page.state : [];
              collected.push(...state);
              marker = page?.marker;
              // A marker is only valid for the same ledger, so pin every later page to that ledger.
              if (!pinned) {
                if (page?.ledger_hash) {
                  params.ledger_hash = page.ledger_hash;
                  delete params.ledger_index;
                } else if (page?.ledger_index !== undefined) {
                  params.ledger_index = page.ledger_index;
                  delete params.ledger_hash;
                }
                pinned = true;
              }
            } while (marker !== undefined && marker !== null && (maxObjects <= 0 || collected.length < maxObjects));

            const limited = maxObjects > 0 ? collected.slice(0, maxObjects) : collected;
            for (const obj of limited) outputs.push(obj);
          }
          break;
        }

        case 'getEntry': {
          const params: Record<string, any> = {};
          ledgerBuildEntrySelector.call(this, params, i);
          const binary = this.getNodeParameter('entryBinary', i, false) as boolean;
          if (binary) params.binary = true;
          ledgerApplyLedgerSelector.call(this, params, i);
          outputs.push((await ledgerRpcRequest.call(this, credentials, 'ledger_entry', params, i)) as any);
          break;
        }

        case 'getServerInfo': {
          const params: Record<string, any> = {};
          const counters = this.getNodeParameter('serverInfoCounters', i, false) as boolean;
          if (counters) params.counters = true;
          outputs.push((await ledgerRpcRequest.call(this, credentials, 'server_info', params, i)) as any);
          break;
        }

        case 'getServerState': {
          outputs.push((await ledgerRpcRequest.call(this, credentials, 'server_state', {}, i)) as any);
          break;
        }

        case 'getAmendments': {
          const params: Record<string, any> = {};
          const feature = String(this.getNodeParameter('amendmentFeature', i, '') ?? '').trim();
          if (feature) params.feature = ledgerIsHex(feature, 64) ? feature.toUpperCase() : feature;
          outputs.push((await ledgerRpcRequest.call(this, credentials, 'feature', params, i)) as any);
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
      }

      for (const out of outputs) {
        const json = out !== null && typeof out === 'object' && !Array.isArray(out) ? out : { value: out };
        returnData.push({ json, pairedItem: { item: i } });
      }
    } catch (error: any) {
      if (this.continueOnFail()) {
        returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
      } else {
        throw error;
      }
    }
  }

  return returnData;
}
