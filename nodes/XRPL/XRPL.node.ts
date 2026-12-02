/**
 * Copyright (c) 2026 Velocity BPA
 * 
 * Licensed under the Business Source License 1.1 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 * 
 *     https://github.com/VelocityBPA/n8n-nodes-xrpl/blob/main/LICENSE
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
import { Wallet, xrpToDrops, isValidClassicAddress } from 'xrpl';
import { Wallet as XrplNFTokenWallet } from 'xrpl';
import { Wallet, xrpToDrops, dropsToXrp, convertStringToHex, isValidClassicAddress } from 'xrpl';
import {
Wallet,
decode,
hashes,
isValidClassicAddress,
isValidXAddress,
multisign,
xAddressToClassicAddress,
} from 'xrpl';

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
            name: 'Trust Line',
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
      name: 'Check Rippling',
      value: 'checkRippling',
      description: 'Check Default Ripple / No Ripple settings and get suggested fix transactions (noripple_check)',
      action: 'Check rippling settings of an account',
    },
    {
      name: 'Create',
      value: 'create',
      description: 'Generate a new account and fund it via the Testnet/Devnet faucet, or generate a keypair for Mainnet',
      action: 'Create an account',
    },
    {
      name: 'Delete',
      value: 'delete',
      description: 'Delete the credential account and send remaining XRP to a destination (AccountDelete)',
      action: 'Delete an account',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get account root data: balance, sequence, flags, owner count (account_info)',
      action: 'Get an account',
    },
    {
      name: 'Get Currencies',
      value: 'getCurrencies',
      description: 'List currencies the account can send or receive based on its trust lines (account_currencies)',
      action: 'Get currencies of an account',
    },
    {
      name: 'Get Gateway Balances',
      value: 'getGatewayBalances',
      description: 'Get total obligations, balances and assets of an issuing account (gateway_balances)',
      action: 'Get gateway balances of an account',
    },
    {
      name: 'Get Objects',
      value: 'getObjects',
      description: 'List ledger objects owned by an account, optionally filtered by type (account_objects)',
      action: 'Get objects owned by an account',
    },
    {
      name: 'Update',
      value: 'update',
      description: 'Update account settings such as Domain, TransferRate, TickSize and flags (AccountSet)',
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
      name: 'Check Deposit Authorized',
      value: 'checkDepositAuthorized',
      description: 'Check whether a sender may deliver funds to a destination that has DepositAuth enabled',
      action: 'Check deposit authorization',
    },
    {
      name: 'Create',
      value: 'create',
      description: 'Send XRP or an issued currency, including cross-currency and partial payments. The transaction is signed locally.',
      action: 'Send a payment',
    },
    {
      name: 'Find Paths',
      value: 'findPaths',
      description: 'Find cross-currency payment paths and the source amounts needed for a desired delivery',
      action: 'Find payment paths',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get a payment by transaction hash, including its validated status, delivered amount and result',
      action: 'Get a payment',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: 'List payments sent or received by an account',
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
      description: 'Remove a trust line by setting its limit to 0. The balance must be 0 and flags must be at their defaults.',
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
      description: 'List the trust lines of an account, including balances, limits and flags',
      action: 'Get many trust lines',
    },
    {
      name: 'Update',
      value: 'update',
      description: 'Change the limit, quality or flags (NoRipple, Freeze, Auth) on an existing trust line',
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
      description: 'Place a DEX offer (OfferCreate) to trade Taker Gets for Taker Pays',
      action: 'Create an offer',
    },
    {
      name: 'Delete',
      value: 'delete',
      description: 'Cancel an existing DEX offer (OfferCancel)',
      action: 'Cancel an offer',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get a specific offer object by owner and sequence or by ledger object ID',
      action: 'Get an offer',
    },
    {
      name: 'Get Book Changes',
      value: 'getBookChanges',
      description: 'Get OHLC-style order book changes for a ledger',
      action: 'Get order book changes',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: "List an account's open DEX offers",
      action: 'Get many offers',
    },
    {
      name: 'Get Order Book',
      value: 'getOrderBook',
      description: 'Get offers in an order book between two currencies, with funded amounts and quality',
      action: 'Get an order book',
    },
    {
      name: 'Update',
      value: 'update',
      description: 'Atomically replace an existing offer (cancel the old offer and place a new one in one transaction)',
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
      description: 'Permanently destroy an NFT (NFTokenBurn)',
      action: 'Burn an NFT',
    },
    {
      name: 'Cancel Offers',
      value: 'cancelOffer',
      description: 'Cancel one or more NFT offers (NFTokenCancelOffer)',
      action: 'Cancel NFT offers',
    },
    {
      name: 'Create Offer',
      value: 'createOffer',
      description: 'Create a buy or sell offer for an NFT (NFTokenCreateOffer)',
      action: 'Create an NFT offer',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get current details of an NFT by ID (Clio servers only)',
      action: 'Get an NFT',
    },
    {
      name: 'Get Buy Offers',
      value: 'getBuyOffers',
      description: 'List buy offers for an NFT',
      action: 'Get NFT buy offers',
    },
    {
      name: 'Get by Issuer',
      value: 'getByIssuer',
      description: 'List NFTs minted by an issuer, optionally filtered by taxon (Clio servers only)',
      action: 'Get NFTs by issuer',
    },
    {
      name: 'Get History',
      value: 'getHistory',
      description: 'Get all transactions that affected an NFT (Clio servers only)',
      action: 'Get NFT history',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: 'List NFTs owned by an account',
      action: 'Get many NFTs',
    },
    {
      name: 'Get Sell Offers',
      value: 'getSellOffers',
      description: 'List sell offers for an NFT',
      action: 'Get NFT sell offers',
    },
    {
      name: 'Mint',
      value: 'create',
      description: 'Mint a new NFT (NFTokenMint), optionally creating a sell offer in the same transaction',
      action: 'Mint an NFT',
    },
    {
      name: 'Update URI',
      value: 'update',
      description: 'Update the URI of a mutable NFT (NFTokenModify, requires the DynamicNFT amendment)',
      action: 'Update an NFT URI',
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
      description: 'Cancel an expired escrow and return the funds to the owner (only after CancelAfter has passed)',
      action: 'Cancel an escrow',
    },
    {
      name: 'Create',
      value: 'create',
      description: 'Lock XRP (or tokens where TokenEscrow is enabled) in escrow for a destination',
      action: 'Create an escrow',
    },
    {
      name: 'Finish',
      value: 'finish',
      description: 'Release escrowed funds to the destination once the time and/or condition requirements are met',
      action: 'Finish an escrow',
    },
    {
      name: 'Get',
      value: 'get',
      description: 'Get an escrow object by owner and creation sequence, or by ledger object ID',
      action: 'Get an escrow',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: 'List escrows involving an account',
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
			description: 'Get a transaction by hash or CTID, including metadata and validated status',
			action: 'Get a transaction',
		},
		{
			name: 'Get Fee',
			value: 'getFee',
			description: 'Get current transaction cost levels (in drops and XRP) and queue state',
			action: 'Get current transaction fee',
		},
		{
			name: 'Get In Ledger',
			value: 'getInLedger',
			description: 'Get a transaction from a specific ledger version',
			action: 'Get a transaction in a specific ledger',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			description: 'List transactions affecting an account, with pagination and ledger range',
			action: 'Get many transactions for an account',
		},
		{
			name: 'Simulate',
			value: 'simulate',
			description: 'Dry-run an unsigned transaction to get its expected result and metadata (rippled 2.4.0+)',
			action: 'Simulate a transaction',
		},
		{
			name: 'Submit',
			value: 'submit',
			description: 'Submit a signed transaction blob, or autofill, sign and submit a transaction JSON with the credential wallet',
			action: 'Submit a transaction',
		},
		{
			name: 'Submit Multisigned',
			value: 'submitMultisigned',
			description: 'Submit a multi-signed transaction in JSON form',
			action: 'Submit a multisigned transaction',
		},
	],
	default: 'get',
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
      description: 'Get a ledger version header, optionally with its transactions and expanded data (method: ledger)',
      action: 'Get a ledger',
    },
    {
      name: 'Get Amendments',
      value: 'getAmendments',
      description: 'List known amendments and whether they are enabled (method: feature)',
      action: 'Get amendments',
    },
    {
      name: 'Get Closed',
      value: 'getClosed',
      description: 'Get the hash and index of the most recently closed ledger (method: ledger_closed)',
      action: 'Get the closed ledger',
    },
    {
      name: 'Get Current',
      value: 'getCurrent',
      description: 'Get the index of the current in-progress ledger (method: ledger_current)',
      action: 'Get the current ledger index',
    },
    {
      name: 'Get Entry',
      value: 'getEntry',
      description: 'Get a single ledger object by ID or by a type-specific selector (method: ledger_entry)',
      action: 'Get a ledger entry',
    },
    {
      name: 'Get Many',
      value: 'getAll',
      description: 'Page through ledger state objects, optionally filtered by type (method: ledger_data — heavy call)',
      action: 'Get many ledger objects',
    },
    {
      name: 'Get Server Info',
      value: 'getServerInfo',
      description: 'Get server and network status: version, validated ledger, reserves, load, network ID (method: server_info)',
      action: 'Get server info',
    },
    {
      name: 'Get Server State',
      value: 'getServerState',
      description: 'Get server state with machine-readable values, reserves in drops (method: server_state)',
      action: 'Get server state',
    },
  ],
  default: 'get',
},
{
  displayName: 'Network',
  name: 'network',
  type: 'options',
  displayOptions: { show: { resource: ['account'], operation: ['create'] } },
  options: [
    { name: 'Testnet (Faucet Funded)', value: 'testnet' },
    { name: 'Devnet (Faucet Funded)', value: 'devnet' },
    { name: 'Mainnet (Generate Keypair Only)', value: 'mainnet' },
  ],
  default: 'testnet',
  description: 'Testnet/Devnet accounts are funded by the public faucet. On Mainnet a keypair is generated locally and the address must be funded with at least the base reserve via a Payment.',
},
{
  displayName: 'Existing Address to Fund',
  name: 'fundDestination',
  type: 'string',
  displayOptions: { show: { resource: ['account'], operation: ['create'], network: ['testnet', 'devnet'] } },
  default: '',
  placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
  description: 'Optional existing classic address to fund with faucet XRP. Leave empty to generate a new keypair.',
},
{
  displayName: 'XRP Amount',
  name: 'xrpAmount',
  type: 'string',
  displayOptions: { show: { resource: ['account'], operation: ['create'], network: ['testnet', 'devnet'] } },
  default: '',
  placeholder: '100',
  description: 'Amount of test XRP to request from the faucet. Leave empty to use the faucet default.',
},
{
  displayName: 'Key Algorithm',
  name: 'keyAlgorithm',
  type: 'options',
  displayOptions: { show: { resource: ['account'], operation: ['create'] } },
  options: [
    { name: 'Ed25519', value: 'ed25519' },
    { name: 'Secp256k1', value: 'ecdsa-secp256k1' },
  ],
  default: 'ed25519',
  description: 'Signing algorithm used when generating a new keypair',
},
{
  displayName: 'Include Seed in Output',
  name: 'includeSecret',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['create'] } },
  default: false,
  description: 'Whether to include the generated seed in the output. Off by default: seeds grant full control of the account and would be stored in execution data.',
},
{
  displayName: 'The seed will be stored in the workflow execution data. Anyone with access to executions can control this account. Never enable this for Mainnet accounts holding value.',
  name: 'secretNotice',
  type: 'notice',
  displayOptions: { show: { resource: ['account'], operation: ['create'], includeSecret: [true] } },
  default: '',
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['get', 'getObjects', 'getCurrencies', 'getGatewayBalances', 'checkRippling'],
    },
  },
  default: '',
  placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
  description: 'Classic address of the account. Leave empty to use the wallet configured in the credentials.',
},
{
  displayName: 'Ledger',
  name: 'ledgerIndex',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['get', 'getObjects', 'getCurrencies', 'getGatewayBalances', 'checkRippling'],
    },
  },
  default: 'validated',
  description: 'Ledger to read from: "validated" (recommended), "current", "closed", a ledger index number, or a 64-character ledger hash',
},
{
  displayName: 'Include Signer Lists',
  name: 'signerLists',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['get'] } },
  default: false,
  description: 'Whether to include the SignerList objects associated with the account',
},
{
  displayName: 'Include Queued Transactions',
  name: 'queue',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['get'] } },
  default: false,
  description: 'Whether to include information about queued transactions. Requires Ledger set to "current".',
},
{
  displayName: 'Strict',
  name: 'strict',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['get', 'getGatewayBalances'] } },
  default: true,
  description: 'Whether to accept only a classic address or public key for the account (no other identifiers)',
},
{
  displayName: 'Object Type',
  name: 'objectType',
  type: 'options',
  displayOptions: { show: { resource: ['account'], operation: ['getObjects'] } },
  options: [
    { name: 'All', value: 'all' },
    { name: 'AMM', value: 'amm' },
    { name: 'Check', value: 'check' },
    { name: 'Deposit Preauth', value: 'deposit_preauth' },
    { name: 'DID', value: 'did' },
    { name: 'Escrow', value: 'escrow' },
    { name: 'NFT Offer', value: 'nft_offer' },
    { name: 'NFT Page', value: 'nft_page' },
    { name: 'Offer', value: 'offer' },
    { name: 'Payment Channel', value: 'payment_channel' },
    { name: 'Signer List', value: 'signer_list' },
    { name: 'State (Trust Line)', value: 'state' },
    { name: 'Ticket', value: 'ticket' },
  ],
  default: 'all',
  description: 'Only return objects of this type',
},
{
  displayName: 'Deletion Blockers Only',
  name: 'deletionBlockersOnly',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['getObjects'] } },
  default: false,
  description: 'Whether to return only objects that would block deleting this account',
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['getObjects'] } },
  default: false,
  description: 'Whether to return all results (one item per object) or only one page (single item including the marker for manual pagination)',
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  displayOptions: { show: { resource: ['account'], operation: ['getObjects'], returnAll: [false] } },
  typeOptions: { minValue: 10, maxValue: 400 },
  default: 50,
  description: 'Max number of results to return',
},
{
  displayName: 'Marker',
  name: 'marker',
  type: 'string',
  displayOptions: { show: { resource: ['account'], operation: ['getObjects'], returnAll: [false] } },
  default: '',
  description: 'Marker from a previous page. Must be used with the same ledger as the previous request.',
},
{
  displayName: 'Hot Wallets',
  name: 'hotwallet',
  type: 'string',
  displayOptions: { show: { resource: ['account'], operation: ['getGatewayBalances'] } },
  default: '',
  placeholder: 'rHotWallet1..., rHotWallet2...',
  description: 'Comma-separated operational addresses whose balances should be excluded from obligations',
},
{
  displayName: 'Role',
  name: 'role',
  type: 'options',
  required: true,
  displayOptions: { show: { resource: ['account'], operation: ['checkRippling'] } },
  options: [
    { name: 'Gateway', value: 'gateway', description: 'Issuing account: Default Ripple should be enabled' },
    { name: 'User', value: 'user', description: 'Regular account: No Ripple should be set on trust lines' },
  ],
  default: 'user',
  description: 'Role of the account, which determines the recommended settings',
},
{
  displayName: 'Include Fix Transactions',
  name: 'includeTransactions',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['checkRippling'] } },
  default: true,
  description: 'Whether to include suggested transactions that fix the reported problems',
},
{
  displayName: 'Problem Limit',
  name: 'problemLimit',
  type: 'number',
  displayOptions: { show: { resource: ['account'], operation: ['checkRippling'] } },
  typeOptions: { minValue: 1, maxValue: 500 },
  default: 300,
  description: 'Max number of trust line problems to return',
},
{
  displayName: 'Update Fields',
  name: 'updateFields',
  type: 'collection',
  placeholder: 'Add Field',
  displayOptions: { show: { resource: ['account'], operation: ['update'] } },
  default: {},
  options: [
    {
      displayName: 'Clear Domain',
      name: 'clearDomain',
      type: 'boolean',
      default: false,
      description: 'Whether to remove the Domain field from the account',
    },
    {
      displayName: 'Clear Flag',
      name: 'clearFlag',
      type: 'options',
      options: [
        { name: 'None', value: 0 },
        { name: 'asfAccountTxnID (5)', value: 5 },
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
        { name: 'asfRequireAuth (2)', value: 2 },
        { name: 'asfRequireDest (1)', value: 1 },
      ],
      default: 0,
      description: 'Account flag to disable',
    },
    {
      displayName: 'Domain',
      name: 'domain',
      type: 'string',
      default: '',
      placeholder: 'example.com',
      description: 'Domain that owns this account (automatically converted to hex)',
    },
    {
      displayName: 'Email Hash',
      name: 'emailHash',
      type: 'string',
      default: '',
      description: 'Email address (MD5-hashed automatically) or a 32-character hex MD5 hash, used for Gravatar',
    },
    {
      displayName: 'Message Key',
      name: 'messageKey',
      type: 'string',
      default: '',
      description: 'Hex-encoded public key for sending encrypted messages to this account',
    },
    {
      displayName: 'NFToken Minter',
      name: 'nfTokenMinter',
      type: 'string',
      default: '',
      description: 'Address authorized to mint NFTokens on behalf of this account (requires Set Flag asfAuthorizedNFTokenMinter, set automatically)',
    },
    {
      displayName: 'Set Flag',
      name: 'setFlag',
      type: 'options',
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
      default: 0,
      description: 'Account flag to enable',
    },
    {
      displayName: 'Tick Size',
      name: 'tickSize',
      type: 'number',
      typeOptions: { minValue: 0, maxValue: 15 },
      default: 0,
      description: 'Significant digits for exchange rates of offers involving this issuer (3-15, or 0 to disable)',
    },
    {
      displayName: 'Transfer Fee (%)',
      name: 'transferRate',
      type: 'number',
      typeOptions: { minValue: 0, maxValue: 100, numberPrecision: 7 },
      default: 0,
      description: 'Fee charged when users transfer this issuer\'s tokens, in percent (0-100). 0 removes the fee. Converted to the on-ledger TransferRate.',
    },
  ],
},
{
  displayName: 'Memos',
  name: 'memos',
  type: 'fixedCollection',
  placeholder: 'Add Memo',
  typeOptions: { multipleValues: true },
  displayOptions: { show: { resource: ['account'], operation: ['update'] } },
  default: {},
  options: [
    {
      displayName: 'Memo',
      name: 'memo',
      values: [
        { displayName: 'Memo Type', name: 'memoType', type: 'string', default: '', description: 'Plain text, converted to hex (e.g. "text/plain" or a URL)' },
        { displayName: 'Memo Data', name: 'memoData', type: 'string', default: '', description: 'Plain text, converted to hex' },
        { displayName: 'Memo Format', name: 'memoFormat', type: 'string', default: '', description: 'Plain text MIME type, converted to hex' },
      ],
    },
  ],
},
{
  displayName: 'Destination',
  name: 'destination',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['account'], operation: ['delete'] } },
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'Funded address that receives the remaining XRP of the deleted account',
},
{
  displayName: 'Destination Tag',
  name: 'destinationTag',
  type: 'string',
  displayOptions: { show: { resource: ['account'], operation: ['delete'] } },
  default: '',
  description: 'Optional destination tag (0-4294967295), often required by exchanges',
},
{
  displayName: 'Check Deletion Blockers First',
  name: 'checkDeletionBlockers',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['delete'] } },
  default: true,
  description: 'Whether to verify there are no deletion blockers and that Sequence + 256 is below the current ledger index before submitting (avoids paying the 0.2 XRP fee for a doomed transaction)',
},
{
  displayName: 'This deletes the account configured in the credentials. The transaction fee equals the owner reserve (currently 0.2 XRP) and is destroyed even on failure.',
  name: 'deleteNotice',
  type: 'notice',
  displayOptions: { show: { resource: ['account'], operation: ['delete'] } },
  default: '',
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  displayOptions: { show: { resource: ['account'], operation: ['update', 'delete'] } },
  default: true,
  description: 'Whether to wait until the transaction is included in a validated ledger and return the final result. If disabled, only the preliminary submit result is returned.',
},
{
  displayName: 'Transaction Options',
  name: 'transactionOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['account'], operation: ['update', 'delete'] } },
  default: {},
  options: [
    {
      displayName: 'Fee (Drops)',
      name: 'fee',
      type: 'number',
      typeOptions: { minValue: 0 },
      default: 0,
      description: 'Fixed fee in drops. 0 = automatic (open ledger fee, or owner reserve for AccountDelete).',
    },
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      typeOptions: { minValue: 1, maxValue: 1000 },
      default: 20,
      description: 'LastLedgerSequence = current ledger index + this offset. The transaction expires after that ledger.',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFee',
      type: 'number',
      typeOptions: { minValue: 10 },
      default: 2000,
      description: 'Upper bound for the automatic fee (ignored for AccountDelete)',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      typeOptions: { minValue: 5, maxValue: 300 },
      default: 30,
      description: 'How long to poll for validation before returning a pending result',
    },
  ],
},
{
  displayName: 'Destination',
  name: 'destination',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
  description: 'Classic address (r...) of the account that receives the payment. Exchanges and custodial wallets usually also require a Destination Tag.',
},
{
  displayName: 'Amount Type',
  name: 'amountType',
  type: 'options',
  options: [
    { name: 'XRP', value: 'xrp', description: 'Native XRP' },
    { name: 'Issued Currency (Token)', value: 'issued', description: 'A token issued by an XRPL account, such as USD or EUR' },
  ],
  default: 'xrp',
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'findPaths'] } },
  description: 'Whether the amount to deliver is XRP or an issued currency',
},
{
  displayName: 'Amount',
  name: 'amount',
  type: 'string',
  required: true,
  default: '',
  placeholder: '10.5',
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'findPaths'] } },
  description: 'Amount to deliver. For XRP, enter it in XRP or in drops, depending on the unit you choose (1 XRP = 1,000,000 drops). For issued currencies, enter a decimal value. For Find Paths, enter -1 to deliver as much as possible.',
},
{
  displayName: 'XRP Amount Unit',
  name: 'xrpAmountUnit',
  type: 'options',
  options: [
    { name: 'XRP', value: 'xrp', description: 'The amount is in XRP and is converted to drops automatically' },
    { name: 'Drops', value: 'drops', description: 'The amount is already in drops (an integer string)' },
  ],
  default: 'xrp',
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'findPaths'], amountType: ['xrp'] } },
  description: 'Unit of the XRP amount',
},
{
  displayName: 'Currency',
  name: 'currency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'findPaths'], amountType: ['issued'] } },
  description: 'Currency code. Use a 3-character standard code (anything except XRP) or a 40-character hex code. Longer names, such as "SOLO2025", are converted to hex automatically.',
},
{
  displayName: 'Issuer',
  name: 'issuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
  displayOptions: { show: { resource: ['payment'], operation: ['create', 'findPaths'], amountType: ['issued'] } },
  description: 'Address of the account that issues the currency',
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  default: true,
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
  description: 'Whether to poll until the transaction is included in a validated ledger and return the final result. When off, the node returns the preliminary engine_result from submit, which is not final.',
},
{
  displayName: 'Validation Timeout (Seconds)',
  name: 'validationTimeout',
  type: 'number',
  typeOptions: { minValue: 5, maxValue: 300 },
  default: 30,
  displayOptions: { show: { resource: ['payment'], operation: ['create'], waitForValidation: [true] } },
  description: 'Maximum time to wait for validation. If the timeout is reached, the node returns status "pending" with the transaction hash.',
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
      displayName: 'Deliver Min',
      name: 'deliverMin',
      type: 'string',
      default: '',
      placeholder: '5 USD rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
      description: 'Minimum amount to deliver for a partial payment. Requires Partial Payment to be on. Accepts drops ("1000000"), "1.5 XRP", "VALUE CURRENCY ISSUER", or a JSON amount object.',
    },
    {
      displayName: 'Destination Tag',
      name: 'destinationTag',
      type: 'number',
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      default: 0,
      description: 'Arbitrary 32-bit tag that identifies the beneficiary or reason for the payment at the destination',
    },
    {
      displayName: 'Fee (Drops)',
      name: 'feeDrops',
      type: 'string',
      default: '',
      placeholder: '12',
      description: 'Manual transaction fee in drops. Leave empty to use the current open-ledger fee reported by the server.',
    },
    {
      displayName: 'Invoice ID',
      name: 'invoiceId',
      type: 'string',
      default: '',
      description: '256-bit hash (64 hex characters) that identifies the reason for the payment',
    },
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      typeOptions: { minValue: 1, maxValue: 1000 },
      default: 20,
      description: 'LastLedgerSequence is set to the latest validated ledger plus this offset. The transaction expires if it is not validated by then.',
    },
    {
      displayName: 'Limit Quality',
      name: 'limitQuality',
      type: 'boolean',
      default: false,
      description: 'Whether to set tfLimitQuality, which only takes paths where every conversion meets the Amount:SendMax ratio',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFeeDrops',
      type: 'number',
      typeOptions: { minValue: 10 },
      default: 100000,
      description: 'Safety limit. The node refuses to submit if the calculated fee is higher than this value.',
    },
    {
      displayName: 'No Ripple Direct',
      name: 'noRippleDirect',
      type: 'boolean',
      default: false,
      description: 'Whether to set tfNoDirectRipple, which skips the default path and uses only the paths you provide',
    },
    {
      displayName: 'Partial Payment',
      name: 'partialPayment',
      type: 'boolean',
      default: false,
      description: 'Whether to set tfPartialPayment. The delivered amount may then be less than Amount, so always read deliveredAmount (meta.delivered_amount).',
    },
    {
      displayName: 'Paths',
      name: 'paths',
      type: 'json',
      default: '',
      description: 'JSON array of payment paths, for example "paths_computed" from the Find Paths operation',
    },
    {
      displayName: 'Send Max',
      name: 'sendMax',
      type: 'string',
      default: '',
      placeholder: '12 USD rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
      description: 'Maximum amount to spend, including transfer fees and slippage. Required for cross-currency payments. Accepts drops ("1000000"), "1.5 XRP", "VALUE CURRENCY ISSUER", or a JSON amount object.',
    },
    {
      displayName: 'Source Tag',
      name: 'sourceTag',
      type: 'number',
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      default: 0,
      description: 'Arbitrary 32-bit tag that identifies the sender or reason for the payment',
    },
  ],
},
{
  displayName: 'Memos',
  name: 'memos',
  type: 'fixedCollection',
  typeOptions: { multipleValues: true },
  placeholder: 'Add Memo',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['create'] } },
  options: [
    {
      name: 'memo',
      displayName: 'Memo',
      values: [
        {
          displayName: 'Memo Data',
          name: 'memoData',
          type: 'string',
          default: '',
          description: 'Content of the memo. It is hex-encoded automatically unless Data Is Hex is on.',
        },
        {
          displayName: 'Memo Type',
          name: 'memoType',
          type: 'string',
          default: '',
          placeholder: 'text/plain',
          description: 'Describes the memo content, for example a MIME type or URL. It is hex-encoded automatically.',
        },
        {
          displayName: 'Memo Format',
          name: 'memoFormat',
          type: 'string',
          default: '',
          placeholder: 'text/plain',
          description: 'Encoding of the memo data, for example a MIME type. It is hex-encoded automatically.',
        },
        {
          displayName: 'Data Is Hex',
          name: 'dataIsHex',
          type: 'boolean',
          default: false,
          description: 'Whether Memo Data is already hex-encoded',
        },
      ],
    },
  ],
},
{
  displayName: 'Source Account',
  name: 'sourceAccount',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
  displayOptions: { show: { resource: ['payment'], operation: ['findPaths', 'checkDepositAuthorized'] } },
  description: 'Address of the account that would send the funds',
},
{
  displayName: 'Destination Account',
  name: 'destinationAccount',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  displayOptions: { show: { resource: ['payment'], operation: ['findPaths', 'checkDepositAuthorized'] } },
  description: 'Address of the account that would receive the funds',
},
{
  displayName: 'Options',
  name: 'findPathsOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['payment'], operation: ['findPaths'] } },
  options: [
    {
      displayName: 'Ledger Index',
      name: 'ledgerIndex',
      type: 'string',
      default: 'validated',
      description: 'Ledger to search: "validated", "current", "closed", or a ledger sequence number',
    },
    {
      displayName: 'Send Max',
      name: 'sendMax',
      type: 'string',
      default: '',
      description: 'Maximum amount the sender is willing to spend. Accepts drops, "1.5 XRP", "VALUE CURRENCY ISSUER", or JSON. Cannot be combined with Source Currencies.',
    },
    {
      displayName: 'Source Currencies',
      name: 'sourceCurrencies',
      type: 'string',
      default: '',
      placeholder: 'XRP, USD:rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
      description: 'Comma-separated currencies the sender may spend, as CURRENCY or CURRENCY:ISSUER (maximum 18), or a JSON array of {currency, issuer} objects',
    },
  ],
},
{
  displayName: 'Transaction Hash',
  name: 'transactionHash',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'E08D6E9754025BA2534A78707605E0601F03ACE063687A0CA1BDDACFCD1698C7',
  displayOptions: { show: { resource: ['payment'], operation: ['get'] } },
  description: 'Hash of the payment transaction (64 hex characters)',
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
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return the transaction and metadata as hex binary instead of JSON',
    },
    {
      displayName: 'Max Ledger',
      name: 'maxLedger',
      type: 'number',
      typeOptions: { minValue: 1 },
      default: 1,
      description: 'Last ledger of the range to search. Must be used together with Min Ledger.',
    },
    {
      displayName: 'Min Ledger',
      name: 'minLedger',
      type: 'number',
      typeOptions: { minValue: 1 },
      default: 1,
      description: 'First ledger of the range to search. Must be used together with Max Ledger.',
    },
  ],
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'] } },
  description: 'Address of the account whose payments to list',
},
{
  displayName: 'Direction',
  name: 'direction',
  type: 'options',
  options: [
    { name: 'All', value: 'all', description: 'All payments that affect the account' },
    { name: 'Received', value: 'received', description: 'Payments where the account is the destination' },
    { name: 'Sent', value: 'sent', description: 'Payments sent by the account' },
  ],
  default: 'all',
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'] } },
  description: 'Which payments to return. Filtering happens in the node.',
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  default: false,
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'] } },
  description: 'Whether to return all results or only up to a given limit',
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  typeOptions: { minValue: 1 },
  default: 50,
  displayOptions: { show: { resource: ['payment'], operation: ['getAll'], returnAll: [false] } },
  description: 'Max number of results to return',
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
      displayName: 'Forward',
      name: 'forward',
      type: 'boolean',
      default: false,
      description: 'Whether to return the oldest transactions first',
    },
    {
      displayName: 'Include Raw Transaction',
      name: 'includeRaw',
      type: 'boolean',
      default: false,
      description: 'Whether to include the full transaction and metadata in each item',
    },
    {
      displayName: 'Ledger Index Max',
      name: 'ledgerIndexMax',
      type: 'number',
      default: -1,
      description: 'Newest ledger to include. Use -1 for the most recent validated ledger.',
    },
    {
      displayName: 'Ledger Index Min',
      name: 'ledgerIndexMin',
      type: 'number',
      default: -1,
      description: 'Oldest ledger to include. Use -1 for the earliest ledger available on the server.',
    },
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'string',
      default: '',
      description: 'Pagination marker (JSON) from a previous run\'s "nextMarker". Use the same ledger range you used for that run.',
    },
  ],
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndex',
  type: 'string',
  default: 'validated',
  displayOptions: { show: { resource: ['payment'], operation: ['checkDepositAuthorized'] } },
  description: 'Ledger to check: "validated", "current", "closed", or a ledger sequence number',
},
{
  displayName: 'Currency',
  name: 'currency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  description: 'Currency code of the issued token. Use a 3-character standard code (not "XRP") or a 40-character hex code. Longer names, such as "SOLO", are converted to hex automatically.',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update', 'delete', 'get'] } },
},
{
  displayName: 'Issuer',
  name: 'issuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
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
  description: 'Maximum amount of the token this account is willing to hold, as a decimal string',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create'] } },
},
{
  displayName: 'Limit',
  name: 'limitValue',
  type: 'string',
  default: '',
  placeholder: '1000000',
  description: 'New limit as a decimal string. Leave this empty to keep the current limit. The current limit is read from the ledger automatically.',
  displayOptions: { show: { resource: ['trustLine'], operation: ['update'] } },
},
{
  displayName: 'Flags',
  name: 'flags',
  type: 'multiOptions',
  default: [],
  description: 'Trust line flags to set or clear with this TrustSet transaction',
  options: [
    { name: 'Clear Deep Freeze', value: 'clearDeepFreeze', description: 'Clear Deep Freeze on the trust line (tfClearDeepFreeze)' },
    { name: 'Clear Freeze', value: 'clearFreeze', description: 'Unfreeze the trust line (tfClearFreeze)' },
    { name: 'Clear No Ripple', value: 'clearNoRipple', description: 'Disable the No Ripple flag (tfClearNoRipple)' },
    { name: 'Set Auth', value: 'setAuth', description: 'Authorize the counterparty to hold your tokens (tfSetfAuth, issuer with RequireAuth only)' },
    { name: 'Set Deep Freeze', value: 'setDeepFreeze', description: 'Deep-freeze the trust line (tfSetDeepFreeze, requires the DeepFreeze amendment)' },
    { name: 'Set Freeze', value: 'setFreeze', description: 'Freeze the trust line (tfSetFreeze)' },
    { name: 'Set No Ripple', value: 'setNoRipple', description: 'Enable the No Ripple flag (tfSetNoRipple)' },
  ],
  displayOptions: { show: { resource: ['trustLine'], operation: ['update'] } },
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  default: true,
  description: 'Whether to wait until the transaction is included in a validated ledger and return the final result. When this is off, only the preliminary engine result is returned.',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update', 'delete'] } },
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['trustLine'], operation: ['create'] } },
  options: [
    {
      displayName: 'Clear Freeze',
      name: 'clearFreeze',
      type: 'boolean',
      default: false,
      description: 'Whether to unfreeze the trust line (tfClearFreeze)',
    },
    {
      displayName: 'Clear No Ripple',
      name: 'clearNoRipple',
      type: 'boolean',
      default: false,
      description: 'Whether to disable the No Ripple flag (tfClearNoRipple)',
    },
    {
      displayName: 'Fee (Drops)',
      name: 'feeDrops',
      type: 'string',
      default: '',
      description: 'Override the transaction fee in drops (1 XRP = 1,000,000 drops). If you leave this empty, the fee is read from the server.',
    },
    {
      displayName: 'Quality In',
      name: 'qualityIn',
      type: 'number',
      typeOptions: { numberPrecision: 9, minValue: 0 },
      default: 1,
      description: 'Value incoming balances on this line at this ratio (1 = face value, 0.99 = 1% discount). 0 resets to default.',
    },
    {
      displayName: 'Quality Out',
      name: 'qualityOut',
      type: 'number',
      typeOptions: { numberPrecision: 9, minValue: 0 },
      default: 1,
      description: 'Value outgoing balances on this line at this ratio (1 = face value). 0 resets to default.',
    },
    {
      displayName: 'Set Auth',
      name: 'setAuth',
      type: 'boolean',
      default: false,
      description: 'Whether to authorize the counterparty to hold your issued tokens (tfSetfAuth)',
    },
    {
      displayName: 'Set Freeze',
      name: 'setFreeze',
      type: 'boolean',
      default: false,
      description: 'Whether to freeze the trust line (tfSetFreeze)',
    },
    {
      displayName: 'Set No Ripple',
      name: 'setNoRipple',
      type: 'boolean',
      default: false,
      description: 'Whether to enable the No Ripple flag (tfSetNoRipple)',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      typeOptions: { minValue: 5, maxValue: 300 },
      default: 30,
      description: 'Maximum time to wait for the transaction to be validated',
    },
  ],
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['trustLine'], operation: ['update'] } },
  options: [
    {
      displayName: 'Fee (Drops)',
      name: 'feeDrops',
      type: 'string',
      default: '',
      description: 'Override the transaction fee in drops. If you leave this empty, the fee is read from the server.',
    },
    {
      displayName: 'Quality In',
      name: 'qualityIn',
      type: 'number',
      typeOptions: { numberPrecision: 9, minValue: 0 },
      default: 1,
      description: 'Value incoming balances at this ratio (1 = face value). 0 resets to default.',
    },
    {
      displayName: 'Quality Out',
      name: 'qualityOut',
      type: 'number',
      typeOptions: { numberPrecision: 9, minValue: 0 },
      default: 1,
      description: 'Value outgoing balances at this ratio (1 = face value). 0 resets to default.',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      typeOptions: { minValue: 5, maxValue: 300 },
      default: 30,
      description: 'Maximum time to wait for the transaction to be validated',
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
      displayName: 'Check Balance First',
      name: 'checkBalance',
      type: 'boolean',
      default: true,
      description: 'Whether to verify that the trust line exists and has a zero balance before submitting',
    },
    {
      displayName: 'Fee (Drops)',
      name: 'feeDrops',
      type: 'string',
      default: '',
      description: 'Override the transaction fee in drops. If you leave this empty, the fee is read from the server.',
    },
    {
      displayName: 'Reset Flags to Default',
      name: 'resetToDefault',
      type: 'boolean',
      default: true,
      description: 'Whether to reset quality to 0, clear your freeze and set No Ripple to the account default so that the trust line can actually be removed and its reserve released',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      typeOptions: { minValue: 5, maxValue: 300 },
      default: 30,
      description: 'Maximum time to wait for the transaction to be validated',
    },
  ],
},
{
  displayName: 'Memos',
  name: 'memos',
  type: 'fixedCollection',
  placeholder: 'Add Memo',
  typeOptions: { multipleValues: true },
  default: {},
  description: 'Optional memos to attach to the transaction. The values are hex-encoded automatically.',
  displayOptions: { show: { resource: ['trustLine'], operation: ['create', 'update', 'delete'] } },
  options: [
    {
      displayName: 'Memo',
      name: 'memo',
      values: [
        { displayName: 'Memo Type', name: 'memoType', type: 'string', default: '', description: 'For example "text" or a URL that defines the memo type' },
        { displayName: 'Memo Data', name: 'memoData', type: 'string', default: '', description: 'Content of the memo' },
        { displayName: 'Memo Format', name: 'memoFormat', type: 'string', default: '', description: 'MIME type, such as "text/plain"' },
      ],
    },
  ],
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'Address whose trust lines should be listed. If you leave this empty, the address of the credential wallet is used.',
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
  typeOptions: { minValue: 1 },
  default: 50,
  description: 'Max number of results to return',
  displayOptions: { show: { resource: ['trustLine'], operation: ['getAll'], returnAll: [false] } },
},
{
  displayName: 'Options',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['trustLine'], operation: ['getAll'] } },
  options: [
    {
      displayName: 'Ledger Index',
      name: 'ledgerIndex',
      type: 'string',
      default: 'validated',
      description: '"validated", "current", "closed", a ledger sequence number, or a 64-character ledger hash',
    },
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'json',
      default: '',
      description: 'Pagination marker from a previous call. You must use it with the same ledger index.',
    },
    {
      displayName: 'Peer',
      name: 'peer',
      type: 'string',
      default: '',
      description: 'Only return trust lines with this counterparty address',
    },
    {
      displayName: 'Split Into Items',
      name: 'splitIntoItems',
      type: 'boolean',
      default: true,
      description: 'Whether to output each trust line as a separate item. When this is off, a single item with the list and the marker is returned.',
    },
  ],
},
{
  displayName: 'Account 1',
  name: 'account1',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'First account of the trust line',
  displayOptions: { show: { resource: ['trustLine'], operation: ['get'] } },
},
{
  displayName: 'Account 2',
  name: 'account2',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
  description: 'Second account of the trust line (usually the issuer)',
  displayOptions: { show: { resource: ['trustLine'], operation: ['get'] } },
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndex',
  type: 'string',
  default: 'validated',
  description: '"validated", "current", "closed", a ledger sequence number, or a 64-character ledger hash',
  displayOptions: { show: { resource: ['trustLine'], operation: ['get'] } },
},
{
  displayName: 'Taker Gets Type',
  name: 'takerGetsType',
  type: 'options',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Issued Currency', value: 'issued' },
  ],
  default: 'xrp',
  description: 'What the counterparty (taker) receives from you, i.e. what you are selling',
},
{
  displayName: 'Taker Gets Amount',
  name: 'takerGetsValue',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
  default: '',
  placeholder: '10.5',
  description: 'Amount the taker gets. For XRP, entered in the unit selected below; for issued currencies, a decimal string.',
},
{
  displayName: 'Taker Gets XRP Unit',
  name: 'takerGetsXrpUnit',
  type: 'options',
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], takerGetsType: ['xrp'] } },
  options: [
    { name: 'XRP (Converted to Drops)', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
  ],
  default: 'xrp',
  description: 'Unit of the XRP amount. 1 XRP = 1,000,000 drops.',
},
{
  displayName: 'Taker Gets Currency',
  name: 'takerGetsCurrency',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], takerGetsType: ['issued'] } },
  default: '',
  placeholder: 'USD',
  description: '3-character currency code or 40-character hex code. Longer names (up to 20 bytes) are converted to hex automatically.',
},
{
  displayName: 'Taker Gets Issuer',
  name: 'takerGetsIssuer',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], takerGetsType: ['issued'] } },
  default: '',
  placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
  description: 'Classic address of the currency issuer',
},
{
  displayName: 'Taker Pays Type',
  name: 'takerPaysType',
  type: 'options',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Issued Currency', value: 'issued' },
  ],
  default: 'issued',
  description: 'What the counterparty (taker) pays you, i.e. what you are buying',
},
{
  displayName: 'Taker Pays Amount',
  name: 'takerPaysValue',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'] } },
  default: '',
  placeholder: '25',
  description: 'Amount the taker pays. For XRP, entered in the unit selected below; for issued currencies, a decimal string.',
},
{
  displayName: 'Taker Pays XRP Unit',
  name: 'takerPaysXrpUnit',
  type: 'options',
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], takerPaysType: ['xrp'] } },
  options: [
    { name: 'XRP (Converted to Drops)', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
  ],
  default: 'xrp',
  description: 'Unit of the XRP amount. 1 XRP = 1,000,000 drops.',
},
{
  displayName: 'Taker Pays Currency',
  name: 'takerPaysCurrency',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], takerPaysType: ['issued'] } },
  default: '',
  placeholder: 'USD',
  description: '3-character currency code or 40-character hex code. Longer names (up to 20 bytes) are converted to hex automatically.',
},
{
  displayName: 'Taker Pays Issuer',
  name: 'takerPaysIssuer',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update'], takerPaysType: ['issued'] } },
  default: '',
  placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
  description: 'Classic address of the currency issuer',
},
{
  displayName: 'Offer Sequence',
  name: 'offerSequence',
  type: 'number',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['update', 'delete'] } },
  default: 0,
  description: 'Sequence number (or ticket sequence) of the OfferCreate transaction that created the offer',
},
{
  displayName: 'Options',
  name: 'createOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['offer'], operation: ['create'] } },
  default: {},
  options: [
    {
      displayName: 'Expiration',
      name: 'expiration',
      type: 'dateTime',
      default: '',
      description: 'Time after which the offer is no longer active (converted to Ripple Epoch seconds)',
    },
    {
      displayName: 'Fill or Kill',
      name: 'fillOrKill',
      type: 'boolean',
      default: false,
      description: 'Whether to only execute if the full Taker Pays amount can be obtained immediately (tfFillOrKill)',
    },
    {
      displayName: 'Immediate or Cancel',
      name: 'immediateOrCancel',
      type: 'boolean',
      default: false,
      description: 'Whether to fill what is possible immediately and never place a resting offer (tfImmediateOrCancel)',
    },
    {
      displayName: 'Passive',
      name: 'passive',
      type: 'boolean',
      default: false,
      description: 'Whether the offer should not consume offers that exactly match it (tfPassive)',
    },
    {
      displayName: 'Sell',
      name: 'sell',
      type: 'boolean',
      default: false,
      description: 'Whether to sell the full Taker Gets amount even if it yields more than Taker Pays (tfSell)',
    },
  ],
},
{
  displayName: 'Options',
  name: 'updateOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['offer'], operation: ['update'] } },
  default: {},
  options: [
    {
      displayName: 'Expiration',
      name: 'expiration',
      type: 'dateTime',
      default: '',
      description: 'Time after which the new offer is no longer active (converted to Ripple Epoch seconds)',
    },
    {
      displayName: 'Flags',
      name: 'flags',
      type: 'multiOptions',
      options: [
        { name: 'Fill or Kill (tfFillOrKill)', value: 'fillOrKill' },
        { name: 'Immediate or Cancel (tfImmediateOrCancel)', value: 'immediateOrCancel' },
        { name: 'Passive (tfPassive)', value: 'passive' },
        { name: 'Sell (tfSell)', value: 'sell' },
      ],
      default: [],
      description: 'OfferCreate flags to set on the replacement offer',
    },
  ],
},
{
  displayName: 'Memos',
  name: 'memos',
  type: 'fixedCollection',
  placeholder: 'Add Memo',
  typeOptions: { multipleValues: true },
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update', 'delete'] } },
  default: {},
  options: [
    {
      displayName: 'Memo',
      name: 'memo',
      values: [
        {
          displayName: 'Memo Data',
          name: 'memoData',
          type: 'string',
          default: '',
          description: 'Memo content. Plain text is hex-encoded automatically unless "Data Is Hex" is enabled.',
        },
        {
          displayName: 'Memo Type',
          name: 'memoType',
          type: 'string',
          default: '',
          placeholder: 'text/plain',
          description: 'Memo type (plain text, hex-encoded automatically)',
        },
        {
          displayName: 'Memo Format',
          name: 'memoFormat',
          type: 'string',
          default: '',
          placeholder: 'text/plain',
          description: 'MIME type of the memo (plain text, hex-encoded automatically)',
        },
        {
          displayName: 'Data Is Hex',
          name: 'dataIsHex',
          type: 'boolean',
          default: false,
          description: 'Whether Memo Data is already hex-encoded',
        },
      ],
    },
  ],
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update', 'delete'] } },
  default: true,
  description: 'Whether to poll the ledger until the transaction is validated and return the final result. If disabled, the preliminary engine result from submit is returned.',
},
{
  displayName: 'Transaction Options',
  name: 'transactionOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['offer'], operation: ['create', 'update', 'delete'] } },
  default: {},
  options: [
    {
      displayName: 'Fixed Fee (Drops)',
      name: 'fee',
      type: 'string',
      default: '',
      description: 'Use this exact fee in drops instead of querying the server for the current fee',
    },
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      typeOptions: { minValue: 1, maxValue: 500 },
      default: 20,
      description: 'LastLedgerSequence is set to the latest validated ledger plus this offset',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFeeDrops',
      type: 'number',
      typeOptions: { minValue: 0 },
      default: 2000000,
      description: 'Upper limit for the auto-calculated fee in drops (0 = no limit)',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'validationTimeout',
      type: 'number',
      typeOptions: { minValue: 1, maxValue: 300 },
      default: 30,
      description: 'Maximum time to wait for validation before returning a pending result',
    },
  ],
},
{
  displayName: 'Lookup By',
  name: 'lookupBy',
  type: 'options',
  displayOptions: { show: { resource: ['offer'], operation: ['get'] } },
  options: [
    { name: 'Owner and Sequence', value: 'ownerAndSequence' },
    { name: 'Ledger Object ID', value: 'ledgerObjectId' },
  ],
  default: 'ownerAndSequence',
  description: 'How to identify the offer ledger entry',
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  displayOptions: { show: { resource: ['offer'], operation: ['get'], lookupBy: ['ownerAndSequence'] } },
  default: '',
  placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  description: "Owner of the offer. Leave empty to use the credential's account.",
},
{
  displayName: 'Sequence',
  name: 'seq',
  type: 'number',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['get'], lookupBy: ['ownerAndSequence'] } },
  default: 0,
  description: 'Sequence number of the OfferCreate transaction that created the offer',
},
{
  displayName: 'Ledger Object ID',
  name: 'index',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['get'], lookupBy: ['ledgerObjectId'] } },
  default: '',
  description: '64-character hex ledger object ID (index) of the offer',
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndex',
  type: 'string',
  displayOptions: { show: { resource: ['offer'], operation: ['get', 'getAll', 'getOrderBook'] } },
  default: 'validated',
  description: 'Ledger to read from: "validated" (recommended), "closed", "current", or a ledger sequence number',
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  displayOptions: { show: { resource: ['offer'], operation: ['getAll'] } },
  default: '',
  placeholder: 'rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  description: "Account whose open offers to list. Leave empty to use the credential's account.",
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  displayOptions: { show: { resource: ['offer'], operation: ['getAll'] } },
  default: false,
  description: 'Whether to return all results or only up to a given limit',
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  typeOptions: { minValue: 1, maxValue: 400 },
  displayOptions: { show: { resource: ['offer'], operation: ['getAll'], returnAll: [false] } },
  default: 50,
  description: 'Max number of results to return',
},
{
  displayName: 'Options',
  name: 'getAllOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['offer'], operation: ['getAll'] } },
  default: {},
  options: [
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'string',
      default: '',
      description: 'Pagination marker from a previous response (must be used with the same ledger index). Ignored when Return All is enabled.',
    },
    {
      displayName: 'Split Into Items',
      name: 'splitIntoItems',
      type: 'boolean',
      default: true,
      description: 'Whether to output one item per offer instead of a single item containing the offers array and marker',
    },
  ],
},
{
  displayName: 'Taker Gets Currency',
  name: 'bookGetsCurrency',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
  default: 'XRP',
  description: 'Currency the taker receives. Use "XRP" for XRP; otherwise a 3-character code, 40-character hex code, or longer name (auto-converted to hex).',
},
{
  displayName: 'Taker Gets Issuer',
  name: 'bookGetsIssuer',
  type: 'string',
  displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
  default: '',
  description: 'Issuer of the Taker Gets currency (leave empty for XRP)',
},
{
  displayName: 'Taker Pays Currency',
  name: 'bookPaysCurrency',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
  default: 'USD',
  description: 'Currency the taker pays. Use "XRP" for XRP; otherwise a 3-character code, 40-character hex code, or longer name (auto-converted to hex).',
},
{
  displayName: 'Taker Pays Issuer',
  name: 'bookPaysIssuer',
  type: 'string',
  displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
  default: '',
  description: 'Issuer of the Taker Pays currency (leave empty for XRP)',
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  typeOptions: { minValue: 1, maxValue: 400 },
  displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
  default: 50,
  description: 'Max number of results to return',
},
{
  displayName: 'Options',
  name: 'orderBookOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['offer'], operation: ['getOrderBook'] } },
  default: {},
  options: [
    {
      displayName: 'Split Into Items',
      name: 'splitIntoItems',
      type: 'boolean',
      default: false,
      description: 'Whether to output one item per offer instead of a single item containing the offers array',
    },
    {
      displayName: 'Taker',
      name: 'taker',
      type: 'string',
      default: '',
      description: "Address of the account viewing the book; affects funded amounts (the taker's own offers appear fully funded)",
    },
  ],
},
{
  displayName: 'Ledger Specifier',
  name: 'ledgerSpecifier',
  type: 'options',
  displayOptions: { show: { resource: ['offer'], operation: ['getBookChanges'] } },
  options: [
    { name: 'Ledger Index', value: 'index' },
    { name: 'Ledger Hash', value: 'hash' },
  ],
  default: 'index',
  description: 'How to select the ledger',
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndex',
  type: 'string',
  displayOptions: { show: { resource: ['offer'], operation: ['getBookChanges'], ledgerSpecifier: ['index'] } },
  default: 'validated',
  description: 'Ledger sequence number or "validated"',
},
{
  displayName: 'Ledger Hash',
  name: 'ledgerHash',
  type: 'string',
  required: true,
  displayOptions: { show: { resource: ['offer'], operation: ['getBookChanges'], ledgerSpecifier: ['hash'] } },
  default: '',
  description: '64-character hex hash of the ledger',
},
{
  displayName: 'NFToken ID',
  name: 'nfTokenId',
  type: 'string',
  required: true,
  default: '',
  placeholder: '000800006203F49C21D5D6E022CB16DE3538F248662FC73C29ABA6A90000002B',
  description: 'The 64-character hexadecimal NFTokenID',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['get', 'getHistory', 'getSellOffers', 'getBuyOffers', 'update', 'delete', 'createOffer'],
    },
  },
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
  description: 'Classic address of the account whose NFTs should be listed',
  displayOptions: { show: { resource: ['nFToken'], operation: ['getAll'] } },
},
{
  displayName: 'Issuer',
  name: 'issuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
  description: 'Classic address of the account that issued the NFTs',
  displayOptions: { show: { resource: ['nFToken'], operation: ['getByIssuer'] } },
},
{
  displayName: 'Ledger',
  name: 'ledgerIndex',
  type: 'string',
  default: 'validated',
  description: 'Ledger to read from: "validated" (recommended), "current", "closed", a ledger index number or a 64-character ledger hash',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['get', 'getAll', 'getByIssuer', 'getSellOffers', 'getBuyOffers'],
    },
  },
},
{
  displayName: 'Filters',
  name: 'filters',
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
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Only return NFTs with this taxon',
    },
  ],
},
{
  displayName: 'History Options',
  name: 'historyOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['nFToken'], operation: ['getHistory'] } },
  options: [
    {
      displayName: 'Ledger Index Min',
      name: 'ledgerIndexMin',
      type: 'number',
      default: -1,
      description: 'Earliest ledger to include (-1 = earliest available)',
    },
    {
      displayName: 'Ledger Index Max',
      name: 'ledgerIndexMax',
      type: 'number',
      default: -1,
      description: 'Most recent ledger to include (-1 = most recent validated)',
    },
    {
      displayName: 'Forward',
      name: 'forward',
      type: 'boolean',
      default: false,
      description: 'Whether to return transactions oldest first',
    },
  ],
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  default: false,
  description: 'Whether to return all results (one item per entry) using marker pagination, or only a single page including the next marker',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['getAll', 'getByIssuer', 'getHistory', 'getSellOffers', 'getBuyOffers'],
    },
  },
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  default: 50,
  typeOptions: { minValue: 1, maxValue: 500 },
  description: 'Max number of results to return in the page (the server may clamp this value)',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['getAll', 'getByIssuer', 'getHistory', 'getSellOffers', 'getBuyOffers'],
      returnAll: [false],
    },
  },
},
{
  displayName: 'Marker',
  name: 'marker',
  type: 'string',
  default: '',
  description: 'Pagination marker returned by a previous call. Must be used with the same ledger. JSON objects are accepted.',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['getAll', 'getByIssuer', 'getHistory', 'getSellOffers', 'getBuyOffers'],
      returnAll: [false],
    },
  },
},
{
  displayName: 'NFToken Taxon',
  name: 'nfTokenTaxon',
  type: 'number',
  required: true,
  default: 0,
  typeOptions: { minValue: 0, maxValue: 4294967295 },
  description: 'Issuer-defined taxon used to group related NFTs (e.g. a collection)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
},
{
  displayName: 'URI',
  name: 'uri',
  type: 'string',
  default: '',
  placeholder: 'ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi',
  description: 'URI pointing to the NFT data/metadata (max 256 bytes). For Update URI, leave empty to remove the URI.',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create', 'update'] } },
},
{
  displayName: 'URI Format',
  name: 'uriFormat',
  type: 'options',
  default: 'text',
  options: [
    { name: 'Text (Auto-Convert to Hex)', value: 'text' },
    { name: 'Hex', value: 'hex' },
  ],
  description: 'Whether the URI is plain text (converted to hex automatically) or already hex-encoded',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create', 'update'] } },
},
{
  displayName: 'Transfer Fee',
  name: 'transferFee',
  type: 'number',
  default: 0,
  typeOptions: { minValue: 0, maxValue: 50000 },
  description: 'Secondary-sale royalty in units of 1/100,000 (0–50000 = 0%–50%). Requires the NFT to be Transferable.',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
},
{
  displayName: 'Burnable',
  name: 'burnable',
  type: 'boolean',
  default: false,
  description: 'Whether the issuer (or authorized minter) can burn the NFT even when it is held by someone else (tfBurnable)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
},
{
  displayName: 'Only XRP',
  name: 'onlyXrp',
  type: 'boolean',
  default: false,
  description: 'Whether the NFT can only be bought or sold for XRP (tfOnlyXRP)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
},
{
  displayName: 'Transferable',
  name: 'transferable',
  type: 'boolean',
  default: true,
  description: 'Whether the NFT can be transferred between accounts other than the issuer (tfTransferable)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
},
{
  displayName: 'Mutable',
  name: 'mutable',
  type: 'boolean',
  default: false,
  description: 'Whether the URI can later be changed with NFTokenModify (tfMutable, requires DynamicNFT amendment)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
},
{
  displayName: 'Sell Offer Amount Type',
  name: 'amountType',
  type: 'options',
  default: 'none',
  options: [
    { name: 'None (No Sell Offer)', value: 'none' },
    { name: 'XRP', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
    { name: 'Issued Currency', value: 'issued' },
  ],
  description: 'Optionally create a sell offer for the NFT in the same mint transaction',
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
},
{
  displayName: 'Amount Type',
  name: 'amountType',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
    { name: 'Issued Currency', value: 'issued' },
  ],
  description: 'How the offer amount is expressed (1 XRP = 1,000,000 drops)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'] } },
},
{
  displayName: 'Amount',
  name: 'amountValue',
  type: 'string',
  required: true,
  default: '',
  placeholder: '10.5',
  description: 'Amount value. XRP accepts up to 6 decimals and is converted to drops; drops must be an integer.',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['create', 'createOffer'],
      amountType: ['xrp', 'drops', 'issued'],
    },
  },
},
{
  displayName: 'Currency',
  name: 'amountCurrency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  description: 'Currency code: a 3-character code, a 40-character hex code, or a longer name (automatically converted to hex). "XRP" is not allowed here.',
  displayOptions: {
    show: { resource: ['nFToken'], operation: ['create', 'createOffer'], amountType: ['issued'] },
  },
},
{
  displayName: 'Currency Issuer',
  name: 'amountIssuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq',
  description: 'Classic address of the issued currency issuer',
  displayOptions: {
    show: { resource: ['nFToken'], operation: ['create', 'createOffer'], amountType: ['issued'] },
  },
},
{
  displayName: 'Is Sell Offer',
  name: 'isSellOffer',
  type: 'boolean',
  default: true,
  description: 'Whether this is a sell offer for an NFT you own (tfSellNFToken). Disable to create a buy offer.',
  displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'] } },
},
{
  displayName: 'Owner',
  name: 'owner',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
  description: 'Current owner of the NFT (required for buy offers)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['createOffer'], isSellOffer: [false] } },
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['nFToken'], operation: ['create'] } },
  options: [
    {
      displayName: 'Issuer',
      name: 'issuer',
      type: 'string',
      default: '',
      description: 'Mint on behalf of this issuer (the signing account must be its authorized NFTokenMinter)',
    },
    {
      displayName: 'Destination',
      name: 'destination',
      type: 'string',
      default: '',
      description: 'Only this account may accept the sell offer created with the mint (requires an Amount)',
    },
    {
      displayName: 'Expiration',
      name: 'expiration',
      type: 'dateTime',
      default: '',
      description: 'When the sell offer created with the mint expires (requires an Amount). Converted to Ripple Epoch.',
    },
  ],
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['nFToken'], operation: ['update', 'delete'] } },
  options: [
    {
      displayName: 'Owner',
      name: 'owner',
      type: 'string',
      default: '',
      description: 'Current owner of the NFT, when it is not the signing account (e.g. issuer burning a burnable NFT)',
    },
  ],
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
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
      description: 'Only this account (e.g. a broker) may accept the offer',
    },
    {
      displayName: 'Expiration',
      name: 'expiration',
      type: 'dateTime',
      default: '',
      description: 'When the offer expires. Converted to Ripple Epoch (seconds since 2000-01-01T00:00:00Z).',
    },
  ],
},
{
  displayName: 'Accept Mode',
  name: 'acceptMode',
  type: 'options',
  default: 'sell',
  options: [
    { name: 'Accept Sell Offer (Buy the NFT)', value: 'sell' },
    { name: 'Accept Buy Offer (Sell the NFT)', value: 'buy' },
    { name: 'Broker (Match Sell and Buy Offers)', value: 'broker' },
  ],
  displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'] } },
},
{
  displayName: 'Sell Offer ID',
  name: 'nfTokenSellOffer',
  type: 'string',
  required: true,
  default: '',
  description: 'Ledger object ID (64-character hex) of the NFTokenOffer sell offer',
  displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'], acceptMode: ['sell', 'broker'] } },
},
{
  displayName: 'Buy Offer ID',
  name: 'nfTokenBuyOffer',
  type: 'string',
  required: true,
  default: '',
  description: 'Ledger object ID (64-character hex) of the NFTokenOffer buy offer',
  displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'], acceptMode: ['buy', 'broker'] } },
},
{
  displayName: 'Broker Fee Type',
  name: 'brokerFeeType',
  type: 'options',
  default: 'none',
  options: [
    { name: 'None', value: 'none' },
    { name: 'XRP', value: 'xrp' },
    { name: 'Drops', value: 'drops' },
    { name: 'Issued Currency', value: 'issued' },
  ],
  description: 'Optional fee kept by the broker (must be in the same currency as the offers)',
  displayOptions: { show: { resource: ['nFToken'], operation: ['acceptOffer'], acceptMode: ['broker'] } },
},
{
  displayName: 'Broker Fee',
  name: 'brokerFeeValue',
  type: 'string',
  required: true,
  default: '',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['acceptOffer'],
      acceptMode: ['broker'],
      brokerFeeType: ['xrp', 'drops', 'issued'],
    },
  },
},
{
  displayName: 'Broker Fee Currency',
  name: 'brokerFeeCurrency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  displayOptions: {
    show: { resource: ['nFToken'], operation: ['acceptOffer'], acceptMode: ['broker'], brokerFeeType: ['issued'] },
  },
},
{
  displayName: 'Broker Fee Currency Issuer',
  name: 'brokerFeeIssuer',
  type: 'string',
  required: true,
  default: '',
  displayOptions: {
    show: { resource: ['nFToken'], operation: ['acceptOffer'], acceptMode: ['broker'], brokerFeeType: ['issued'] },
  },
},
{
  displayName: 'Offer IDs',
  name: 'nfTokenOffers',
  type: 'string',
  required: true,
  default: '',
  typeOptions: { rows: 3 },
  description: 'One or more NFTokenOffer ledger object IDs separated by commas, spaces or new lines',
  displayOptions: { show: { resource: ['nFToken'], operation: ['cancelOffer'] } },
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  default: true,
  description: 'Whether to wait until the transaction is included in a validated ledger and return the final result. When disabled, only the preliminary submit result is returned.',
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['create', 'update', 'delete', 'createOffer', 'acceptOffer', 'cancelOffer'],
    },
  },
},
{
  displayName: 'Transaction Options',
  name: 'transactionOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: {
    show: {
      resource: ['nFToken'],
      operation: ['create', 'update', 'delete', 'createOffer', 'acceptOffer', 'cancelOffer'],
    },
  },
  options: [
    {
      displayName: 'Fee (Drops)',
      name: 'fee',
      type: 'number',
      default: 0,
      description: 'Fixed transaction fee in drops. 0 = automatic (from the "fee" method).',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFee',
      type: 'number',
      default: 100000,
      description: 'Upper bound for the automatically computed fee in drops',
    },
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      default: 20,
      typeOptions: { minValue: 1 },
      description: 'LastLedgerSequence = latest validated ledger + this offset',
    },
    {
      displayName: 'Validation Timeout (Seconds)',
      name: 'timeout',
      type: 'number',
      default: 30,
      typeOptions: { minValue: 5 },
      description: 'How long to wait for validation before failing',
    },
    {
      displayName: 'Network ID',
      name: 'networkId',
      type: 'number',
      default: 0,
      description: 'NetworkID field. Only included for networks with an ID above 1024 (sidechains/custom networks).',
    },
    {
      displayName: 'Memos',
      name: 'memos',
      type: 'fixedCollection',
      default: {},
      typeOptions: { multipleValues: true },
      placeholder: 'Add Memo',
      options: [
        {
          displayName: 'Memo',
          name: 'memo',
          values: [
            { displayName: 'Memo Type', name: 'memoType', type: 'string', default: '', description: 'Plain text, converted to hex' },
            { displayName: 'Memo Data', name: 'memoData', type: 'string', default: '', description: 'Plain text, converted to hex' },
            { displayName: 'Memo Format', name: 'memoFormat', type: 'string', default: '', description: 'MIME type, e.g. text/plain (converted to hex)' },
          ],
        },
      ],
    },
  ],
},
{
  displayName: 'Destination',
  name: 'destination',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
  description: 'Classic address that receives the funds when the escrow is finished',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Amount Type',
  name: 'amountType',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp', description: 'Escrow native XRP' },
    { name: 'Token (Issued Currency)', value: 'token', description: 'Escrow an issued token (requires the TokenEscrow amendment on the target network)' },
  ],
  description: 'Whether to escrow XRP or an issued token',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Amount Unit',
  name: 'amountUnit',
  type: 'options',
  default: 'xrp',
  options: [
    { name: 'XRP', value: 'xrp', description: 'Amount is in XRP and is converted to drops automatically (1 XRP = 1,000,000 drops)' },
    { name: 'Drops', value: 'drops', description: 'Amount is already in drops' },
  ],
  description: 'Unit of the amount entered below',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], amountType: ['xrp'] } },
},
{
  displayName: 'Amount',
  name: 'amount',
  type: 'string',
  required: true,
  default: '',
  placeholder: '10',
  description: 'Amount of XRP to escrow, in the unit selected above',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], amountType: ['xrp'] } },
},
{
  displayName: 'Token Currency',
  name: 'tokenCurrency',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'USD',
  description: '3-character currency code or 40-character hex code. Longer names are automatically converted to hex (max 20 bytes).',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], amountType: ['token'] } },
},
{
  displayName: 'Token Issuer',
  name: 'tokenIssuer',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rIssuerAddress...',
  description: 'Classic address of the token issuer',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], amountType: ['token'] } },
},
{
  displayName: 'Token Value',
  name: 'tokenValue',
  type: 'string',
  required: true,
  default: '',
  placeholder: '100.5',
  description: 'Decimal amount of the token to escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'], amountType: ['token'] } },
},
{
  displayName: 'Finish After',
  name: 'finishAfter',
  type: 'dateTime',
  default: '',
  description: 'Funds can be released at or after this time. Converted to Ripple Epoch (seconds since 2000-01-01T00:00:00Z). Also accepts a Unix timestamp. You must set Finish After or Condition.',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Cancel After',
  name: 'cancelAfter',
  type: 'dateTime',
  default: '',
  description: 'The escrow expires at this time and can then be cancelled to refund the owner. Converted to Ripple Epoch. Must be later than Finish After.',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Condition',
  name: 'condition',
  type: 'string',
  default: '',
  placeholder: 'A0258020...810120',
  description: 'Hex-encoded PREIMAGE-SHA-256 crypto-condition. The escrow can only be finished by supplying the matching fulfillment.',
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['escrow'], operation: ['create'] } },
  options: [
    {
      displayName: 'Destination Tag',
      name: 'destinationTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Arbitrary tag identifying the reason for the escrow or the hosted recipient',
    },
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
      description: 'Number of ledgers after the current ledger after which the transaction expires',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFee',
      type: 'string',
      default: '2000000',
      description: 'Safety cap for the automatically calculated fee. The operation fails if the calculated fee exceeds this value.',
    },
    {
      displayName: 'Memos',
      name: 'memos',
      type: 'fixedCollection',
      typeOptions: { multipleValues: true },
      default: {},
      placeholder: 'Add Memo',
      options: [
        {
          displayName: 'Memo',
          name: 'memo',
          values: [
            { displayName: 'Memo Type', name: 'memoType', type: 'string', default: '', description: 'Memo type (e.g. text/plain). Converted to hex unless "Values Are Hex" is enabled.' },
            { displayName: 'Memo Data', name: 'memoData', type: 'string', default: '', description: 'Memo content. Converted to hex unless "Values Are Hex" is enabled.' },
            { displayName: 'Memo Format', name: 'memoFormat', type: 'string', default: '', description: 'MIME type of the memo data. Converted to hex unless "Values Are Hex" is enabled.' },
            { displayName: 'Values Are Hex', name: 'isHex', type: 'boolean', default: false, description: 'Whether the memo values are already hex-encoded' },
          ],
        },
      ],
    },
    {
      displayName: 'Source Tag',
      name: 'sourceTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Arbitrary tag identifying the sender or the hosted sender',
    },
  ],
},
{
  displayName: 'Lookup By',
  name: 'lookupBy',
  type: 'options',
  default: 'ownerSeq',
  options: [
    { name: 'Owner + Sequence', value: 'ownerSeq', description: 'Identify the escrow by owner address and the sequence of the EscrowCreate transaction' },
    { name: 'Object ID', value: 'index', description: 'Identify the escrow by its ledger object ID' },
  ],
  description: 'How to identify the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['get'] } },
},
{
  displayName: 'Owner',
  name: 'owner',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rOwnerAddress...',
  description: 'Address of the account that created the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['get'], lookupBy: ['ownerSeq'] } },
},
{
  displayName: 'Sequence',
  name: 'seq',
  type: 'number',
  required: true,
  default: 0,
  typeOptions: { minValue: 0 },
  description: 'Sequence number of the EscrowCreate transaction that created the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['get'], lookupBy: ['ownerSeq'] } },
},
{
  displayName: 'Object ID',
  name: 'index',
  type: 'string',
  required: true,
  default: '',
  placeholder: '64-character hex ledger object ID',
  description: 'Ledger object ID of the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['get'], lookupBy: ['index'] } },
},
{
  displayName: 'Account',
  name: 'account',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rAccountAddress...',
  description: 'Account whose escrows (as owner or destination) should be listed',
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'] } },
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndex',
  type: 'string',
  default: 'validated',
  description: 'Ledger to read from: "validated" (recommended), "current", "closed", or a ledger sequence number',
  displayOptions: { show: { resource: ['escrow'], operation: ['get', 'getAll'] } },
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  default: false,
  description: 'Whether to return all results or only up to a given limit',
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'] } },
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  default: 50,
  typeOptions: { minValue: 1, maxValue: 400 },
  description: 'Max number of results to return',
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'], returnAll: [false] } },
},
{
  displayName: 'Options',
  name: 'options',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: { show: { resource: ['escrow'], operation: ['getAll'] } },
  options: [
    {
      displayName: 'Marker',
      name: 'marker',
      type: 'string',
      default: '',
      description: 'Pagination marker from a previous response. Must be used with the same ledger index.',
    },
    {
      displayName: 'Split Into Items',
      name: 'splitIntoItems',
      type: 'boolean',
      default: true,
      description: 'Whether to output each escrow as a separate item. If disabled, a single item containing the escrow list and marker is returned.',
    },
  ],
},
{
  displayName: 'Owner',
  name: 'owner',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rOwnerAddress...',
  description: 'Address of the account that created the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['finish', 'delete'] } },
},
{
  displayName: 'Offer Sequence',
  name: 'offerSequence',
  type: 'number',
  required: true,
  default: 0,
  typeOptions: { minValue: 0 },
  description: 'Sequence number of the EscrowCreate transaction that created the escrow',
  displayOptions: { show: { resource: ['escrow'], operation: ['finish', 'delete'] } },
},
{
  displayName: 'Condition',
  name: 'condition',
  type: 'string',
  default: '',
  placeholder: 'A0258020...810120',
  description: 'Hex PREIMAGE-SHA-256 condition of the escrow. Required (together with Fulfillment) if the escrow has a condition.',
  displayOptions: { show: { resource: ['escrow'], operation: ['finish'] } },
},
{
  displayName: 'Fulfillment',
  name: 'fulfillment',
  type: 'string',
  typeOptions: { password: true },
  default: '',
  placeholder: 'A0228020...',
  description: 'Hex PREIMAGE-SHA-256 fulfillment matching the condition. Increases the fee (330 drops + 10 drops per 16 bytes at a 10-drop base fee).',
  displayOptions: { show: { resource: ['escrow'], operation: ['finish'] } },
},
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: { show: { resource: ['escrow'], operation: ['finish', 'delete'] } },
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
      description: 'Number of ledgers after the current ledger after which the transaction expires',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFee',
      type: 'string',
      default: '2000000',
      description: 'Safety cap for the automatically calculated fee',
    },
    {
      displayName: 'Memos',
      name: 'memos',
      type: 'fixedCollection',
      typeOptions: { multipleValues: true },
      default: {},
      placeholder: 'Add Memo',
      options: [
        {
          displayName: 'Memo',
          name: 'memo',
          values: [
            { displayName: 'Memo Type', name: 'memoType', type: 'string', default: '' },
            { displayName: 'Memo Data', name: 'memoData', type: 'string', default: '' },
            { displayName: 'Memo Format', name: 'memoFormat', type: 'string', default: '' },
            { displayName: 'Values Are Hex', name: 'isHex', type: 'boolean', default: false, description: 'Whether the memo values are already hex-encoded' },
          ],
        },
      ],
    },
    {
      displayName: 'Source Tag',
      name: 'sourceTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'Arbitrary tag identifying the sender',
    },
  ],
},
{
  displayName: 'Wait for Validation',
  name: 'waitForValidation',
  type: 'boolean',
  default: true,
  description: 'Whether to wait until the transaction is included in a validated ledger and return its final result. Preliminary submit results are not final.',
  displayOptions: { show: { resource: ['escrow'], operation: ['create', 'finish', 'delete'] } },
},
{
  displayName: 'Validation Timeout (Seconds)',
  name: 'validationTimeout',
  type: 'number',
  default: 30,
  typeOptions: { minValue: 5, maxValue: 300 },
  description: 'Maximum time to wait for the transaction to be validated',
  displayOptions: { show: { resource: ['escrow'], operation: ['create', 'finish', 'delete'], waitForValidation: [true] } },
},
{
	displayName: 'Input Type',
	name: 'submitInputType',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['submit'] } },
	options: [
		{
			name: 'Transaction JSON (Sign With Credential Wallet)',
			value: 'txJson',
			description: 'Provide transaction JSON; the node autofills, signs locally with the credential wallet and submits',
		},
		{
			name: 'Signed Transaction Blob',
			value: 'txBlob',
			description: 'Provide an already signed (single or multisigned) hex transaction blob',
		},
	],
	default: 'txJson',
},
{
	displayName: 'Transaction JSON',
	name: 'txJson',
	type: 'json',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitInputType: ['txJson'] } },
	default: '{\n  "TransactionType": "Payment",\n  "Destination": "",\n  "Amount": "1000000"\n}',
	description: 'Unsigned transaction JSON. "Account" defaults to the credential wallet address. XRP amounts are strings in drops unless "Amounts in XRP" is enabled. Long currency codes are converted to hex automatically.',
},
{
	displayName: 'Signed Transaction Blob',
	name: 'txBlob',
	type: 'string',
	typeOptions: { password: false },
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitInputType: ['txBlob'] } },
	default: '',
	placeholder: '1200002280000000240000000361D4838D7EA4C6800...',
	description: 'Hex-encoded signed transaction blob (tx_blob)',
},
{
	displayName: 'Autofill',
	name: 'autofill',
	type: 'boolean',
	displayOptions: { show: { resource: ['transaction'], operation: ['submit'], submitInputType: ['txJson'] } },
	default: true,
	description: 'Whether to automatically fill missing Sequence (account_info), Fee (fee method), LastLedgerSequence (validated ledger + offset) and NetworkID before signing',
},
{
	displayName: 'Wait for Validation',
	name: 'waitForValidation',
	type: 'boolean',
	displayOptions: { show: { resource: ['transaction'], operation: ['submit', 'submitMultisigned'] } },
	default: true,
	description: 'Whether to poll the "tx" method until the transaction is in a validated ledger and report the final result (meta.TransactionResult). The submit engine_result is only preliminary.',
},
{
	displayName: 'Options',
	name: 'submitOptions',
	type: 'collection',
	placeholder: 'Add Option',
	displayOptions: { show: { resource: ['transaction'], operation: ['submit'] } },
	default: {},
	options: [
		{
			displayName: 'Amounts in XRP',
			name: 'amountsInXrp',
			type: 'boolean',
			default: false,
			description: 'Whether plain (string/number) XRP amount fields in the transaction JSON (Amount, SendMax, DeliverMin, TakerPays, TakerGets, etc.) are given in XRP and should be converted to drops (1 XRP = 1,000,000 drops)',
		},
		{
			displayName: 'Error on Failure',
			name: 'errorOnFailure',
			type: 'boolean',
			default: true,
			description: 'Whether to throw an error when the transaction is rejected (tem/tef/tel), expires, or is validated with a non-tesSUCCESS result (tec results still consume the fee)',
		},
		{
			displayName: 'Fail Hard',
			name: 'failHard',
			type: 'boolean',
			default: false,
			description: 'Whether to prevent the server from retrying or relaying the transaction if it fails to apply to the open ledger',
		},
		{
			displayName: 'Last Ledger Offset',
			name: 'lastLedgerOffset',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 20,
			description: 'Number of ledgers after the latest validated ledger to set as LastLedgerSequence when autofilling',
		},
		{
			displayName: 'Max Fee (Drops)',
			name: 'maxFeeDrops',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 100000,
			description: 'Abort autofill if the network load-based fee per transaction cost unit exceeds this many drops (100000 drops = 0.1 XRP)',
		},
		{
			displayName: 'Poll Interval (Seconds)',
			name: 'pollInterval',
			type: 'number',
			typeOptions: { minValue: 0.25 },
			default: 1,
			description: 'Seconds between "tx" polls while waiting for validation',
		},
		{
			displayName: 'Validation Timeout (Seconds)',
			name: 'validationTimeout',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 30,
			description: 'Maximum seconds to wait for the transaction to be validated',
		},
	],
},
{
	displayName: 'Multisigned Transaction JSON',
	name: 'multisignedTxJson',
	type: 'json',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['submitMultisigned'] } },
	default: '{\n  "TransactionType": "Payment",\n  "Account": "",\n  "Destination": "",\n  "Amount": "1000000",\n  "Fee": "30",\n  "Sequence": 1,\n  "SigningPubKey": "",\n  "Signers": []\n}',
	description: 'Complete transaction JSON including a "Signers" array. All fields (including Fee = base fee × (1 + number of signers)) must be final because signatures cover them.',
},
{
	displayName: 'Add Credential Wallet Signature',
	name: 'addCredentialSignature',
	type: 'boolean',
	displayOptions: { show: { resource: ['transaction'], operation: ['submitMultisigned'] } },
	default: false,
	description: 'Whether to add a multisignature from the credential wallet to the Signers array (merged and sorted) before submitting',
},
{
	displayName: 'Options',
	name: 'multisignedOptions',
	type: 'collection',
	placeholder: 'Add Option',
	displayOptions: { show: { resource: ['transaction'], operation: ['submitMultisigned'] } },
	default: {},
	options: [
		{
			displayName: 'Error on Failure',
			name: 'errorOnFailure',
			type: 'boolean',
			default: true,
			description: 'Whether to throw an error when the transaction is rejected, expires, or is validated with a non-tesSUCCESS result',
		},
		{
			displayName: 'Fail Hard',
			name: 'failHard',
			type: 'boolean',
			default: false,
			description: 'Whether to prevent the server from retrying or relaying the transaction if it fails to apply to the open ledger',
		},
		{
			displayName: 'Poll Interval (Seconds)',
			name: 'pollInterval',
			type: 'number',
			typeOptions: { minValue: 0.25 },
			default: 1,
			description: 'Seconds between "tx" polls while waiting for validation',
		},
		{
			displayName: 'Validation Timeout (Seconds)',
			name: 'validationTimeout',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 30,
			description: 'Maximum seconds to wait for the transaction to be validated',
		},
	],
},
{
	displayName: 'Lookup By',
	name: 'lookupBy',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['get'] } },
	options: [
		{ name: 'Transaction Hash', value: 'hash' },
		{ name: 'CTID (Concise Transaction ID)', value: 'ctid' },
	],
	default: 'hash',
},
{
	displayName: 'Transaction Hash',
	name: 'transactionHash',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['get'], lookupBy: ['hash'] } },
	default: '',
	placeholder: 'E08D6E9754025BA2534A78707605E0601F03ACE063687A0CA1BDDACFCD1698C7',
	description: '64-character hex transaction hash',
},
{
	displayName: 'CTID',
	name: 'ctid',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['get'], lookupBy: ['ctid'] } },
	default: '',
	placeholder: 'C005523E00000000',
	description: 'Concise Transaction Identifier (16 hex characters starting with "C")',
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
			displayName: 'Binary',
			name: 'binary',
			type: 'boolean',
			default: false,
			description: 'Whether to return transaction data and metadata as hex strings instead of JSON',
		},
		{
			displayName: 'Max Ledger',
			name: 'maxLedger',
			type: 'number',
			typeOptions: { minValue: 0 },
			default: 0,
			description: 'Last ledger index to search (use with Min Ledger; range ≤ 1000). 0 = not set.',
		},
		{
			displayName: 'Min Ledger',
			name: 'minLedger',
			type: 'number',
			typeOptions: { minValue: 0 },
			default: 0,
			description: 'First ledger index to search (use with Max Ledger; range ≤ 1000). 0 = not set.',
		},
	],
},
{
	displayName: 'Transaction Hash',
	name: 'txHash',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['getInLedger'] } },
	default: '',
	description: '64-character hex transaction hash',
},
{
	displayName: 'Ledger Selector',
	name: 'ledgerSelector',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['getInLedger'] } },
	options: [
		{ name: 'Ledger Index', value: 'ledgerIndex' },
		{ name: 'Ledger Hash', value: 'ledgerHash' },
	],
	default: 'ledgerIndex',
},
{
	displayName: 'Ledger Index',
	name: 'ledgerIndex',
	type: 'string',
	displayOptions: { show: { resource: ['transaction'], operation: ['getInLedger'], ledgerSelector: ['ledgerIndex'] } },
	default: 'validated',
	description: 'Ledger sequence number or "validated" (transaction_entry does not support "current")',
},
{
	displayName: 'Ledger Hash',
	name: 'ledgerHash',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['getInLedger'], ledgerSelector: ['ledgerHash'] } },
	default: '',
	description: '64-character hex ledger hash',
},
{
	displayName: 'Account',
	name: 'account',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['getAll'] } },
	default: '',
	placeholder: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
	description: 'Classic address (r...) or X-address of the account',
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
	typeOptions: { minValue: 1 },
	displayOptions: { show: { resource: ['transaction'], operation: ['getAll'], returnAll: [false] } },
	default: 50,
	description: 'Max number of results to return',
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
			description: 'Whether to return transactions as hex blobs instead of JSON',
		},
		{
			displayName: 'Forward',
			name: 'forward',
			type: 'boolean',
			default: false,
			description: 'Whether to return results oldest-first (default is newest-first)',
		},
		{
			displayName: 'Ledger Index',
			name: 'ledgerIndex',
			type: 'string',
			default: '',
			description: 'Look in a single ledger only (sequence number, "validated", "closed" or "current"). Overrides the min/max range.',
		},
		{
			displayName: 'Ledger Index Max',
			name: 'ledgerIndexMax',
			type: 'number',
			default: -1,
			description: 'Latest ledger to include (-1 = most recent validated ledger)',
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
			description: 'Pagination marker (JSON object) from a previous response to resume from. Must be used with the same ledger range.',
		},
		{
			displayName: 'Transaction Type Filter',
			name: 'transactionTypeFilter',
			type: 'multiOptions',
			default: [],
			description: 'Only return transactions of these types (filtered client-side)',
			options: [
				'AccountDelete', 'AccountSet', 'AMMBid', 'AMMClawback', 'AMMCreate', 'AMMDelete', 'AMMDeposit', 'AMMVote',
				'AMMWithdraw', 'CheckCancel', 'CheckCash', 'CheckCreate', 'Clawback', 'CredentialAccept', 'CredentialCreate',
				'CredentialDelete', 'DepositPreauth', 'DIDDelete', 'DIDSet', 'EscrowCancel', 'EscrowCreate', 'EscrowFinish',
				'MPTokenAuthorize', 'MPTokenIssuanceCreate', 'MPTokenIssuanceDestroy', 'MPTokenIssuanceSet',
				'NFTokenAcceptOffer', 'NFTokenBurn', 'NFTokenCancelOffer', 'NFTokenCreateOffer', 'NFTokenMint',
				'NFTokenModify', 'OfferCancel', 'OfferCreate', 'OracleDelete', 'OracleSet', 'Payment', 'PaymentChannelClaim',
				'PaymentChannelCreate', 'PaymentChannelFund', 'SetRegularKey', 'SignerListSet', 'TicketCreate', 'TrustSet',
			].map((transactionType: string) => ({ name: transactionType, value: transactionType })),
		},
	],
},
{
	displayName: 'Input Type',
	name: 'simulateInputType',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['simulate'] } },
	options: [
		{ name: 'Transaction JSON', value: 'txJson' },
		{ name: 'Unsigned Transaction Blob', value: 'txBlob' },
	],
	default: 'txJson',
},
{
	displayName: 'Transaction JSON',
	name: 'simulateTxJson',
	type: 'json',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['simulate'], simulateInputType: ['txJson'] } },
	default: '{\n  "TransactionType": "Payment",\n  "Destination": "",\n  "Amount": "1000000"\n}',
	description: 'Unsigned transaction JSON. The server autofills Sequence, Fee and SigningPubKey if omitted. Must not contain a signature.',
},
{
	displayName: 'Unsigned Transaction Blob',
	name: 'simulateTxBlob',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['transaction'], operation: ['simulate'], simulateInputType: ['txBlob'] } },
	default: '',
	description: 'Hex-encoded unsigned transaction blob',
},
{
	displayName: 'Options',
	name: 'simulateOptions',
	type: 'collection',
	placeholder: 'Add Option',
	displayOptions: { show: { resource: ['transaction'], operation: ['simulate'] } },
	default: {},
	options: [
		{
			displayName: 'Amounts in XRP',
			name: 'amountsInXrp',
			type: 'boolean',
			default: false,
			description: 'Whether plain XRP amount fields in the transaction JSON are given in XRP and should be converted to drops',
		},
		{
			displayName: 'Binary',
			name: 'binary',
			type: 'boolean',
			default: false,
			description: 'Whether to return the transaction and metadata as hex blobs',
		},
		{
			displayName: 'Use Credential Account if Missing',
			name: 'useCredentialAccount',
			type: 'boolean',
			default: true,
			description: 'Whether to set "Account" to the credential wallet address when it is not present in the transaction JSON',
		},
	],
},
{
  displayName: 'Ledger',
  name: 'ledgerSelector',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['get', 'getEntry', 'getAll'] } },
  options: [
    {
      name: 'Validated (Recommended)',
      value: 'validated',
      description: 'Most recent ledger validated by consensus. Data is final and will not change.',
    },
    {
      name: 'Closed',
      value: 'closed',
      description: 'Most recently closed ledger. Not yet validated; data may still change.',
    },
    {
      name: 'Current (In Progress)',
      value: 'current',
      description: 'The open, in-progress ledger. Data is provisional and will change.',
    },
    {
      name: 'Specific Ledger Index',
      value: 'index',
      description: 'A specific ledger by sequence number',
    },
    {
      name: 'Specific Ledger Hash',
      value: 'hash',
      description: 'A specific ledger by its 64-character hex hash',
    },
  ],
  default: 'validated',
  description: 'Which ledger version to read from. Use "Validated" for reads unless you explicitly need provisional data.',
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndexNumber',
  type: 'number',
  typeOptions: { minValue: 1, numberPrecision: 0 },
  displayOptions: {
    show: { resource: ['ledger'], operation: ['get', 'getEntry', 'getAll'], ledgerSelector: ['index'] },
  },
  default: 1,
  required: true,
  description: 'Ledger sequence number. Older ledgers may require a full-history server (e.g. s2.ripple.com or xrplcluster.com).',
},
{
  displayName: 'Ledger Hash',
  name: 'ledgerHash',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['get', 'getEntry', 'getAll'], ledgerSelector: ['hash'] },
  },
  default: '',
  required: true,
  placeholder: '4BC50C9B0D8515D3EAAE1E74B29A95804346C491EE1A95BF25E4AAB854A6A652',
  description: '64-character hexadecimal ledger hash',
},
{
  displayName: 'Options',
  name: 'getOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['ledger'], operation: ['get'] } },
  default: {},
  options: [
    {
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return ledger objects and transactions as binary hex blobs instead of JSON',
    },
    {
      displayName: 'Expand',
      name: 'expand',
      type: 'boolean',
      default: false,
      description: 'Whether to return full transaction data instead of only hashes (requires Include Transactions)',
    },
    {
      displayName: 'Include Transactions',
      name: 'transactions',
      type: 'boolean',
      default: false,
      description: 'Whether to include the transactions contained in this ledger',
    },
    {
      displayName: 'Owner Funds',
      name: 'ownerFunds',
      type: 'boolean',
      default: false,
      description: 'Whether to include owner_funds on OfferCreate transactions (requires Include Transactions and Expand)',
    },
    {
      displayName: 'Queue',
      name: 'queue',
      type: 'boolean',
      default: false,
      description: 'Whether to include queued transactions. Only valid when Ledger is "Current (In Progress)".',
    },
  ],
},
{
  displayName: 'Lookup By',
  name: 'lookupBy',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'] } },
  options: [
    {
      name: 'Object Type Selector',
      value: 'selector',
      description: 'Find the object using type-specific fields (account, sequence, currency, etc.)',
    },
    {
      name: 'Object ID (Index)',
      value: 'index',
      description: 'Find the object by its unique 64-character ledger object ID',
    },
  ],
  default: 'selector',
},
{
  displayName: 'Object ID',
  name: 'objectIndex',
  type: 'string',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['index'] } },
  default: '',
  required: true,
  placeholder: '13F1A95D7AAB7108D5CE7EEAF504B2894B8C674E6D68499076441C4837282BF8',
  description: 'The 64-character hex ID (index) of the ledger object',
},
{
  displayName: 'Object Type',
  name: 'entryType',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'] } },
  options: [
    { name: 'Account Root', value: 'account_root', description: 'Account settings and XRP balance' },
    { name: 'AMM', value: 'amm', description: 'Automated Market Maker instance for an asset pair' },
    { name: 'Check', value: 'check', description: 'A Check object by ID' },
    { name: 'Deposit Preauthorization', value: 'deposit_preauth', description: 'Deposit preauthorization between two accounts' },
    { name: 'DID', value: 'did', description: 'Decentralized identifier owned by an account' },
    { name: 'Directory', value: 'directory', description: 'An owner or offer directory page' },
    { name: 'Escrow', value: 'escrow', description: 'An escrow by owner and sequence' },
    { name: 'NFT Page', value: 'nft_page', description: 'An NFToken page by ID' },
    { name: 'Offer', value: 'offer', description: 'A DEX offer by account and sequence' },
    { name: 'Payment Channel', value: 'payment_channel', description: 'A payment channel by ID' },
    { name: 'Ripple State (Trust Line)', value: 'ripple_state', description: 'A trust line between two accounts for a currency' },
    { name: 'Ticket', value: 'ticket', description: 'A ticket by account and ticket sequence' },
  ],
  default: 'account_root',
},
{
  displayName: 'Account',
  name: 'entryAccount',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['ledger'],
      operation: ['getEntry'],
      lookupBy: ['selector'],
      entryType: ['account_root', 'offer', 'ticket', 'did', 'escrow', 'deposit_preauth', 'ripple_state'],
    },
  },
  default: '',
  required: true,
  placeholder: 'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn',
  description: 'Classic XRPL address (starting with "r") of the account/owner',
},
{
  displayName: 'Counterparty Account',
  name: 'entryCounterparty',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['ripple_state'] },
  },
  default: '',
  required: true,
  placeholder: 'rsA2LpzuawewSBQXkiju3YQTMzW13pAAdW',
  description: 'The other account on the trust line (e.g. the token issuer)',
},
{
  displayName: 'Currency',
  name: 'entryCurrency',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['ripple_state'] },
  },
  default: '',
  required: true,
  placeholder: 'USD',
  description: '3-character currency code, 40-character hex code, or a longer name (auto-converted to hex, max 20 bytes)',
},
{
  displayName: 'Sequence',
  name: 'entrySequence',
  type: 'number',
  typeOptions: { minValue: 0, numberPrecision: 0 },
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['offer', 'escrow', 'ticket'] },
  },
  default: 0,
  required: true,
  description: 'Sequence number of the transaction that created the object (for Ticket: the ticket sequence)',
},
{
  displayName: 'Authorized Account',
  name: 'entryAuthorized',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['deposit_preauth'] },
  },
  default: '',
  required: true,
  placeholder: 'ra5nK24KXen9AHvsdFTKHSANinZseWnPcX',
  description: 'The account that is preauthorized to send payments to the owner',
},
{
  displayName: 'Object ID',
  name: 'entryObjectId',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['ledger'],
      operation: ['getEntry'],
      lookupBy: ['selector'],
      entryType: ['check', 'payment_channel', 'nft_page'],
    },
  },
  default: '',
  required: true,
  description: '64-character hex ID of the Check, Payment Channel, or NFT Page',
},
{
  displayName: 'Directory Lookup By',
  name: 'entryDirectoryBy',
  type: 'options',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['directory'] },
  },
  options: [
    { name: 'Owner Account', value: 'owner' },
    { name: 'Directory Root', value: 'dirRoot' },
  ],
  default: 'owner',
},
{
  displayName: 'Owner Account',
  name: 'entryDirectoryOwner',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['ledger'],
      operation: ['getEntry'],
      lookupBy: ['selector'],
      entryType: ['directory'],
      entryDirectoryBy: ['owner'],
    },
  },
  default: '',
  required: true,
  placeholder: 'rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn',
  description: 'Owner of the owner directory',
},
{
  displayName: 'Directory Root',
  name: 'entryDirRoot',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['ledger'],
      operation: ['getEntry'],
      lookupBy: ['selector'],
      entryType: ['directory'],
      entryDirectoryBy: ['dirRoot'],
    },
  },
  default: '',
  required: true,
  description: '64-character hex ID of the directory root',
},
{
  displayName: 'Page (Sub Index)',
  name: 'entrySubIndex',
  type: 'number',
  typeOptions: { minValue: 0, numberPrecision: 0 },
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['directory'] },
  },
  default: 0,
  description: 'Directory page number to retrieve (0 = first page)',
},
{
  displayName: 'Asset 1 Currency',
  name: 'entryAsset1Currency',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['amm'] },
  },
  default: 'XRP',
  required: true,
  description: 'Currency of the first pool asset. Use "XRP" for XRP.',
},
{
  displayName: 'Asset 1 Issuer',
  name: 'entryAsset1Issuer',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['amm'] },
  },
  default: '',
  description: 'Issuer of the first pool asset. Leave empty for XRP.',
},
{
  displayName: 'Asset 2 Currency',
  name: 'entryAsset2Currency',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['amm'] },
  },
  default: '',
  required: true,
  placeholder: 'USD',
  description: 'Currency of the second pool asset. Use "XRP" for XRP.',
},
{
  displayName: 'Asset 2 Issuer',
  name: 'entryAsset2Issuer',
  type: 'string',
  displayOptions: {
    show: { resource: ['ledger'], operation: ['getEntry'], lookupBy: ['selector'], entryType: ['amm'] },
  },
  default: '',
  description: 'Issuer of the second pool asset. Leave empty for XRP.',
},
{
  displayName: 'Options',
  name: 'entryOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['ledger'], operation: ['getEntry'] } },
  default: {},
  options: [
    {
      displayName: 'Additional Selector Fields (JSON)',
      name: 'selectorFields',
      type: 'json',
      default: '{}',
      description: 'Raw selector JSON merged into (or replacing) the generated selector for the chosen object type. Advanced use only.',
    },
    {
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return the object as a binary hex blob instead of JSON',
    },
    {
      displayName: 'Include Deleted (Clio Only)',
      name: 'includeDeleted',
      type: 'boolean',
      default: false,
      description: 'Whether to return deleted objects (supported only by Clio servers)',
    },
  ],
},
{
  displayName: 'Object Type Filter',
  name: 'dataType',
  type: 'options',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'] } },
  options: [
    { name: 'All Types', value: '' },
    { name: 'Account', value: 'account' },
    { name: 'Amendments', value: 'amendments' },
    { name: 'AMM', value: 'amm' },
    { name: 'Check', value: 'check' },
    { name: 'Deposit Preauth', value: 'deposit_preauth' },
    { name: 'DID', value: 'did' },
    { name: 'Directory', value: 'directory' },
    { name: 'Escrow', value: 'escrow' },
    { name: 'Fee', value: 'fee' },
    { name: 'Hashes', value: 'hashes' },
    { name: 'NFT Offer', value: 'nft_offer' },
    { name: 'NFT Page', value: 'nft_page' },
    { name: 'Offer', value: 'offer' },
    { name: 'Payment Channel', value: 'payment_channel' },
    { name: 'Signer List', value: 'signer_list' },
    { name: 'State (Trust Line)', value: 'state' },
    { name: 'Ticket', value: 'ticket' },
  ],
  default: '',
  description: 'Only return ledger objects of this type',
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'] } },
  default: false,
  description: 'Whether to page through all results using the marker. WARNING: the full mainnet state contains millions of objects — use a type filter and/or Max Pages.',
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  typeOptions: { minValue: 1, maxValue: 2048, numberPrecision: 0 },
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'], returnAll: [false] } },
  default: 50,
  description: 'Max number of results to return (servers may cap this; JSON mode is typically capped at 256 per page)',
},
{
  displayName: 'Marker',
  name: 'marker',
  type: 'string',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'], returnAll: [false] } },
  default: '',
  description: 'Pagination marker from a previous response. Must be used with the same ledger index as the call that produced it.',
},
{
  displayName: 'Options',
  name: 'dataOptions',
  type: 'collection',
  placeholder: 'Add Option',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAll'] } },
  default: {},
  options: [
    {
      displayName: 'Binary',
      name: 'binary',
      type: 'boolean',
      default: false,
      description: 'Whether to return objects as binary hex blobs instead of JSON',
    },
    {
      displayName: 'Max Pages',
      name: 'maxPages',
      type: 'number',
      typeOptions: { minValue: 0, numberPrecision: 0 },
      default: 0,
      description: 'Safety cap on the number of pages fetched when Return All is enabled (0 = unlimited)',
    },
    {
      displayName: 'Page Size',
      name: 'pageSize',
      type: 'number',
      typeOptions: { minValue: 1, maxValue: 2048, numberPrecision: 0 },
      default: 256,
      description: 'Objects requested per page when Return All is enabled',
    },
    {
      displayName: 'Split Into Items',
      name: 'splitIntoItems',
      type: 'boolean',
      default: true,
      description: 'Whether to output each ledger object as a separate item. Disable to get the raw page (including the marker for manual pagination).',
    },
  ],
},
{
  displayName: 'Include Counters',
  name: 'counters',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getServerInfo'] } },
  default: false,
  description: 'Whether to include performance counters (may require admin access on some servers)',
},
{
  displayName: 'Simplify',
  name: 'simplify',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getServerInfo'] } },
  default: false,
  description: 'Whether to return a compact summary (version, validated ledger, reserves in XRP and drops, load factor, network ID) instead of the full response',
},
{
  displayName: 'Amendment',
  name: 'feature',
  type: 'string',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAmendments'] } },
  default: '',
  placeholder: 'AMM',
  description: 'Optional amendment name or 64-character hex ID. Leave empty to list all known amendments.',
},
{
  displayName: 'Split Into Items',
  name: 'splitIntoItems',
  type: 'boolean',
  displayOptions: { show: { resource: ['ledger'], operation: ['getAmendments'] } },
  default: false,
  description: 'Whether to output each amendment as a separate item with its ID included',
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

const XRPL_ACCOUNT_NETWORK_URLS: Record<string, string> = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  xrplcluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const XRPL_ACCOUNT_FAUCET_URLS: Record<string, string> = {
  testnet: 'https://faucet.altnet.rippletest.net/accounts',
  devnet: 'https://faucet.devnet.rippletest.net/accounts',
};

const XRPL_ACCOUNT_ADDRESS_REGEX = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;

function accountResolveRpcUrl(credentials: any): string {
  const explicit = credentials.customUrl || credentials.serverUrl || credentials.rpcUrl || credentials.baseUrl || credentials.url;
  if (explicit && String(explicit).trim() !== '') {
    return String(explicit).trim();
  }
  const network = String(credentials.network || credentials.environment || 'mainnet');
  return XRPL_ACCOUNT_NETWORK_URLS[network] || XRPL_ACCOUNT_NETWORK_URLS.mainnet;
}

function accountSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function accountToHex(value: string): string {
  return Buffer.from(value, 'utf8').toString('hex').toUpperCase();
}

function accountDropsToXrp(drops: string | number): string {
  let s = String(drops).trim();
  let negative = false;
  if (s.startsWith('-')) {
    negative = true;
    s = s.slice(1);
  }
  if (!/^\d+$/.test(s)) return String(drops);
  s = s.padStart(7, '0');
  const integerPart = s.slice(0, -6).replace(/^0+(?=\d)/, '');
  const fractionPart = s.slice(-6).replace(/0+$/, '');
  return (negative ? '-' : '') + integerPart + (fractionPart ? '.' + fractionPart : '');
}

function accountLedgerSpec(value: string): Record<string, any> {
  const v = String(value === undefined || value === null || value === '' ? 'validated' : value).trim();
  if (/^\d+$/.test(v)) return { ledger_index: parseInt(v, 10) };
  if (/^[0-9A-Fa-f]{64}$/.test(v)) return { ledger_hash: v.toUpperCase() };
  if (['validated', 'current', 'closed'].includes(v)) return { ledger_index: v };
  throw new Error(`Invalid ledger "${v}". Use "validated", "current", "closed", a ledger index or a ledger hash.`);
}

async function accountRpcRequest(
  this: IExecuteFunctions,
  credentials: any,
  method: string,
  params: Record<string, any>,
  allowError: boolean = false,
): Promise<any> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (credentials.apiKey && credentials.apiKeyHeader) {
    headers[String(credentials.apiKeyHeader)] = String(credentials.apiKey);
  }
  const options: any = {
    method: 'POST',
    url: accountResolveRpcUrl(credentials),
    headers,
    body: { method, params: [params] },
    json: true,
  };
  let response: any;
  try {
    response = await this.helpers.httpRequest(options) as any;
  } catch (error: any) {
    const status = error?.response?.status || error?.httpCode || '';
    throw new NodeOperationError(
      this.getNode(),
      `XRPL request "${method}" failed${status ? ' (HTTP ' + status + ')' : ''}: ${error.message}`,
    );
  }
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(this.getNode(), `XRPL "${method}" returned a non-JSON response`);
    }
  }
  const result = response?.result as any;
  if (!result) {
    throw new NodeOperationError(this.getNode(), `XRPL "${method}" returned an unexpected response without "result"`);
  }
  if (result.status === 'error' || result.error) {
    if (allowError) return result;
    const code = result.error || 'unknownError';
    const message = result.error_message || result.error_exception || code;
    throw new NodeOperationError(this.getNode(), `XRPL ${method} error: ${message} (${code})`, {
      description: `error_code: ${result.error_code !== undefined ? result.error_code : 'n/a'}`,
    });
  }
  return result;
}

function accountGetWallet(this: IExecuteFunctions, credentials: any): any {
  const seed = credentials.seed || credentials.secret || credentials.walletSeed || credentials.familySeed;
  if (!seed || String(seed).trim() === '') {
    throw new NodeOperationError(this.getNode(), 'No wallet seed configured in the XRPL credentials. A seed is required to sign transactions.');
  }
  const walletOptions: any = {};
  if (credentials.algorithm) walletOptions.algorithm = credentials.algorithm;
  if (credentials.masterAddress) walletOptions.masterAddress = credentials.masterAddress;
  try {
    return Wallet.fromSeed(String(seed).trim(), walletOptions) as any;
  } catch (error: any) {
    // Never include the seed in error output
    throw new NodeOperationError(this.getNode(), 'The wallet seed in the XRPL credentials is invalid');
  }
}

function accountResolveAddress(this: IExecuteFunctions, credentials: any, i: number): string {
  const account = String(this.getNodeParameter('account', i, '') || '').trim();
  if (account === '') {
    return (accountGetWallet.call(this, credentials) as any).classicAddress as string;
  }
  if (!XRPL_ACCOUNT_ADDRESS_REGEX.test(account)) {
    throw new NodeOperationError(this.getNode(), `"${account}" is not a valid classic XRPL address (must start with "r")`, { itemIndex: i });
  }
  return account;
}

async function accountSignAndSubmit(
  this: IExecuteFunctions,
  credentials: any,
  wallet: any,
  tx: Record<string, any>,
  i: number,
  opts: { waitForValidation: boolean; feeDrops: number; maxFeeDrops: number; lastLedgerOffset: number; timeoutSec: number; isAccountDelete: boolean },
): Promise<any> {
  const prepared: Record<string, any> = { ...tx };
  prepared.Account = wallet.classicAddress;
  if (prepared.Flags === undefined) prepared.Flags = 0;

  const info = await accountRpcRequest.call(this, credentials, 'account_info', {
    account: wallet.classicAddress,
    ledger_index: 'current',
  }) as any;
  prepared.Sequence = info.account_data.Sequence;

  const feeResult = await accountRpcRequest.call(this, credentials, 'fee', {}) as any;
  const currentLedger = Number(feeResult.ledger_current_index);

  let fee: number;
  if (opts.feeDrops && opts.feeDrops > 0) {
    fee = Math.floor(opts.feeDrops);
  } else if (opts.isAccountDelete) {
    const serverState = await accountRpcRequest.call(this, credentials, 'server_state', {}) as any;
    const reserveInc = Number(serverState?.state?.validated_ledger?.reserve_inc);
    fee = reserveInc > 0 ? reserveInc : 200000;
  } else {
    const baseFee = Number(feeResult?.drops?.base_fee) || 10;
    const openLedgerFee = Number(feeResult?.drops?.open_ledger_fee) || baseFee;
    fee = Math.min(Math.max(baseFee, openLedgerFee), Math.max(opts.maxFeeDrops, baseFee));
  }
  prepared.Fee = String(fee);
  prepared.LastLedgerSequence = currentLedger + opts.lastLedgerOffset;

  let signed: any;
  try {
    signed = wallet.sign(prepared as any) as any;
  } catch (error: any) {
    throw new NodeOperationError(this.getNode(), `Failed to sign ${prepared.TransactionType} transaction: ${error.message}`, { itemIndex: i });
  }

  const submitResult = await accountRpcRequest.call(this, credentials, 'submit', { tx_blob: signed.tx_blob }) as any;
  const engineResult = String(submitResult.engine_result || '');
  const output: Record<string, any> = {
    hash: signed.hash,
    transactionType: prepared.TransactionType,
    account: wallet.classicAddress,
    sequence: prepared.Sequence,
    fee: prepared.Fee,
    feeXrp: accountDropsToXrp(prepared.Fee),
    lastLedgerSequence: prepared.LastLedgerSequence,
    engineResult,
    engineResultCode: submitResult.engine_result_code,
    engineResultMessage: submitResult.engine_result_message,
    accepted: submitResult.accepted,
    applied: submitResult.applied,
    queued: submitResult.queued,
    broadcast: submitResult.broadcast,
    tx_json: submitResult.tx_json,
  };

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(
      this.getNode(),
      `Transaction rejected (not applied): ${engineResult} - ${submitResult.engine_result_message || ''}`,
      { itemIndex: i, description: `hash: ${signed.hash}` },
    );
  }

  if (!opts.waitForValidation) {
    output.validated = false;
    output.status = 'submitted';
    output.note = 'engine_result is preliminary. Check the transaction hash for the final outcome.';
    return output;
  }

  const deadline = Date.now() + opts.timeoutSec * 1000;
  while (true) {
    const txResult = await accountRpcRequest.call(this, credentials, 'tx', { transaction: signed.hash }, true) as any;
    if (txResult.error && txResult.error !== 'txnNotFound') {
      throw new NodeOperationError(this.getNode(), `XRPL tx lookup error: ${txResult.error_message || txResult.error}`, { itemIndex: i });
    }
    if (!txResult.error && txResult.validated === true) {
      const finalResult = txResult.meta?.TransactionResult;
      output.validated = true;
      output.transactionResult = finalResult;
      output.ledgerIndex = txResult.ledger_index;
      output.meta = txResult.meta;
      if (finalResult !== 'tesSUCCESS') {
        throw new NodeOperationError(
          this.getNode(),
          `Transaction failed with ${finalResult} in validated ledger ${txResult.ledger_index}${String(finalResult).startsWith('tec') ? ' (the fee was consumed)' : ''}`,
          { itemIndex: i, description: `hash: ${signed.hash}` },
        );
      }
      output.status = 'success';
      return output;
    }

    const ledgerResult = await accountRpcRequest.call(this, credentials, 'ledger', { ledger_index: 'validated' }, true) as any;
    const validatedIndex = Number(ledgerResult?.ledger_index ?? ledgerResult?.ledger?.ledger_index);
    if (!isNaN(validatedIndex) && validatedIndex > prepared.LastLedgerSequence) {
      throw new NodeOperationError(
        this.getNode(),
        `Transaction expired: not included by LastLedgerSequence ${prepared.LastLedgerSequence} (validated ledger is ${validatedIndex})`,
        { itemIndex: i, description: `hash: ${signed.hash}` },
      );
    }
    if (Date.now() >= deadline) {
      output.validated = false;
      output.status = 'pending';
      output.note = `Not validated within ${opts.timeoutSec}s. The transaction may still be validated up to ledger ${prepared.LastLedgerSequence}.`;
      return output;
    }
    await accountSleep(1000);
  }
}

function accountGetTxOptions(this: IExecuteFunctions, i: number, isAccountDelete: boolean): any {
  const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;
  return {
    waitForValidation: this.getNodeParameter('waitForValidation', i, true) as boolean,
    feeDrops: Number(txOptions.fee || 0),
    maxFeeDrops: Number(txOptions.maxFee || 2000),
    lastLedgerOffset: Number(txOptions.lastLedgerOffset || 20),
    timeoutSec: Number(txOptions.validationTimeout || 30),
    isAccountDelete,
  };
}

export async function executeAccountOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = await this.getCredentials('xrplApi') as any;

  for (let i = 0; i < items.length; i++) {
    try {
      const outputs: any[] = [];

      switch (operation) {
        case 'create': {
          const network = this.getNodeParameter('network', i, 'testnet') as string;
          const keyAlgorithm = this.getNodeParameter('keyAlgorithm', i, 'ed25519') as string;
          const includeSecret = this.getNodeParameter('includeSecret', i, false) as boolean;

          if (network === 'mainnet') {
            const generated = Wallet.generate(keyAlgorithm as any) as any;
            const result: any = {
              network: 'mainnet',
              address: generated.classicAddress,
              publicKey: generated.publicKey,
              algorithm: keyAlgorithm,
              funded: false,
              note: 'Keypair generated locally. The account exists on-ledger only after receiving at least the base reserve (currently 1 XRP) via a Payment.',
            };
            if (includeSecret) result.seed = generated.seed;
            outputs.push(result);
            break;
          }

          const faucetUrl = XRPL_ACCOUNT_FAUCET_URLS[network];
          if (!faucetUrl) {
            throw new NodeOperationError(this.getNode(), `No faucet available for network "${network}"`, { itemIndex: i });
          }
          const fundDestination = String(this.getNodeParameter('fundDestination', i, '') || '').trim();
          const xrpAmount = String(this.getNodeParameter('xrpAmount', i, '') || '').trim();

          let generated: any;
          let destination = fundDestination;
          if (destination === '') {
            generated = Wallet.generate(keyAlgorithm as any) as any;
            destination = generated.classicAddress;
          } else if (!XRPL_ACCOUNT_ADDRESS_REGEX.test(destination)) {
            throw new NodeOperationError(this.getNode(), `"${destination}" is not a valid classic XRPL address`, { itemIndex: i });
          }

          const body: Record<string, any> = { destination, userAgent: 'n8n-nodes-xrpl' };
          if (xrpAmount !== '') {
            if (!/^\d+(\.\d+)?$/.test(xrpAmount)) {
              throw new NodeOperationError(this.getNode(), `Invalid XRP amount "${xrpAmount}"`, { itemIndex: i });
            }
            body.xrpAmount = xrpAmount;
          }

          let faucetResponse: any;
          try {
            faucetResponse = await this.helpers.httpRequest({
              method: 'POST',
              url: faucetUrl,
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body,
              json: true,
            } as any) as any;
          } catch (error: any) {
            throw new NodeOperationError(this.getNode(), `Faucet request failed: ${error.message}`, { itemIndex: i });
          }
          if (typeof faucetResponse === 'string') {
            try {
              faucetResponse = JSON.parse(faucetResponse) as any;
            } catch (error: any) {
              faucetResponse = { raw: faucetResponse };
            }
          }

          const sanitized: any = { ...(faucetResponse || {}) };
          delete sanitized.seed;
          delete sanitized.secret;
          if (sanitized.account && typeof sanitized.account === 'object') {
            sanitized.account = { ...sanitized.account };
            delete sanitized.account.secret;
            delete sanitized.account.seed;
          }

          const result: any = {
            network,
            address: destination,
            funded: true,
            ...sanitized,
          };
          if (generated) {
            result.publicKey = generated.publicKey;
            result.algorithm = keyAlgorithm;
            if (includeSecret) result.seed = generated.seed;
          }
          outputs.push(result);
          break;
        }

        case 'get': {
          const account = accountResolveAddress.call(this, credentials, i);
          const ledgerSpec = accountLedgerSpec(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const signerLists = this.getNodeParameter('signerLists', i, false) as boolean;
          const queue = this.getNodeParameter('queue', i, false) as boolean;
          const strict = this.getNodeParameter('strict', i, true) as boolean;

          const params: Record<string, any> = { account, strict, ...ledgerSpec };
          if (signerLists) params.signer_lists = true;
          if (queue) {
            if (ledgerSpec.ledger_index !== 'current') {
              throw new NodeOperationError(this.getNode(), 'Include Queued Transactions requires Ledger to be "current"', { itemIndex: i });
            }
            params.queue = true;
          }
          const response = await accountRpcRequest.call(this, credentials, 'account_info', params) as any;
          const result: any = { ...response };
          if (response.account_data?.Balance !== undefined) {
            result.balanceXrp = accountDropsToXrp(response.account_data.Balance);
          }
          if (response.account_data?.Domain) {
            try {
              result.domainDecoded = Buffer.from(String(response.account_data.Domain), 'hex').toString('utf8');
            } catch (error: any) {
              // ignore decoding errors
            }
          }
          outputs.push(result);
          break;
        }

        case 'getObjects': {
          const account = accountResolveAddress.call(this, credentials, i);
          const ledgerSpec = accountLedgerSpec(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const objectType = this.getNodeParameter('objectType', i, 'all') as string;
          const deletionBlockersOnly = this.getNodeParameter('deletionBlockersOnly', i, false) as boolean;
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;

          const params: Record<string, any> = { account, ...ledgerSpec };
          if (objectType && objectType !== 'all') params.type = objectType;
          if (deletionBlockersOnly) params.deletion_blockers_only = true;

          if (returnAll) {
            params.limit = 400;
            let pages = 0;
            while (true) {
              const response = await accountRpcRequest.call(this, credentials, 'account_objects', params) as any;
              const objects = (response.account_objects || []) as any[];
              for (const obj of objects) outputs.push(obj);
              if (pages === 0 && params.ledger_hash === undefined) {
                // Pin pagination to the ledger of the first page
                const pinned = response.ledger_index !== undefined ? response.ledger_index : response.ledger_current_index;
                if (pinned !== undefined) params.ledger_index = pinned;
              }
              pages++;
              if (!response.marker || pages >= 10000) break;
              params.marker = response.marker;
            }
          } else {
            params.limit = this.getNodeParameter('limit', i, 50) as number;
            const marker = String(this.getNodeParameter('marker', i, '') || '').trim();
            if (marker !== '') {
              if (marker.startsWith('{') || marker.startsWith('[')) {
                try {
                  params.marker = JSON.parse(marker);
                } catch (error: any) {
                  params.marker = marker;
                }
              } else {
                params.marker = marker;
              }
            }
            const response = await accountRpcRequest.call(this, credentials, 'account_objects', params) as any;
            outputs.push(response);
          }
          break;
        }

        case 'getCurrencies': {
          const account = accountResolveAddress.call(this, credentials, i);
          const ledgerSpec = accountLedgerSpec(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const response = await accountRpcRequest.call(this, credentials, 'account_currencies', { account, ...ledgerSpec }) as any;
          outputs.push(response);
          break;
        }

        case 'getGatewayBalances': {
          const account = accountResolveAddress.call(this, credentials, i);
          const ledgerSpec = accountLedgerSpec(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const strict = this.getNodeParameter('strict', i, true) as boolean;
          const hotwalletRaw = String(this.getNodeParameter('hotwallet', i, '') || '');
          const hotwallets = hotwalletRaw.split(',').map((s: string) => s.trim()).filter((s: string) => s !== '');
          for (const hw of hotwallets) {
            if (!XRPL_ACCOUNT_ADDRESS_REGEX.test(hw)) {
              throw new NodeOperationError(this.getNode(), `Hot wallet "${hw}" is not a valid classic XRPL address`, { itemIndex: i });
            }
          }
          const params: Record<string, any> = { account, strict, ...ledgerSpec };
          if (hotwallets.length === 1) params.hotwallet = hotwallets[0];
          else if (hotwallets.length > 1) params.hotwallet = hotwallets;
          const response = await accountRpcRequest.call(this, credentials, 'gateway_balances', params) as any;
          outputs.push(response);
          break;
        }

        case 'checkRippling': {
          const account = accountResolveAddress.call(this, credentials, i);
          const ledgerSpec = accountLedgerSpec(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const role = this.getNodeParameter('role', i, 'user') as string;
          const includeTransactions = this.getNodeParameter('includeTransactions', i, true) as boolean;
          const problemLimit = this.getNodeParameter('problemLimit', i, 300) as number;
          const response = await accountRpcRequest.call(this, credentials, 'noripple_check', {
            account,
            role,
            transactions: includeTransactions,
            limit: problemLimit,
            ...ledgerSpec,
          }) as any;
          outputs.push(response);
          break;
        }

        case 'update': {
          const wallet = accountGetWallet.call(this, credentials) as any;
          const fields = this.getNodeParameter('updateFields', i, {}) as any;
          const memosParam = this.getNodeParameter('memos', i, {}) as any;
          const tx: Record<string, any> = { TransactionType: 'AccountSet', Account: wallet.classicAddress };
          let changes = 0;

          const setFlag = Number(fields.setFlag || 0);
          const clearFlag = Number(fields.clearFlag || 0);
          if (setFlag > 0 && setFlag === clearFlag) {
            throw new NodeOperationError(this.getNode(), 'Set Flag and Clear Flag cannot be the same flag', { itemIndex: i });
          }
          if (setFlag > 0) { tx.SetFlag = setFlag; changes++; }
          if (clearFlag > 0) { tx.ClearFlag = clearFlag; changes++; }

          if (fields.clearDomain === true) {
            tx.Domain = '';
            changes++;
          } else if (fields.domain && String(fields.domain).trim() !== '') {
            const domain = String(fields.domain).trim().toLowerCase();
            const domainHex = accountToHex(domain);
            if (domainHex.length > 512) {
              throw new NodeOperationError(this.getNode(), 'Domain must be at most 256 bytes', { itemIndex: i });
            }
            tx.Domain = domainHex;
            changes++;
          }

          if (fields.emailHash && String(fields.emailHash).trim() !== '') {
            const email = String(fields.emailHash).trim();
            if (email.includes('@')) {
              tx.EmailHash = createHash('md5').update(email.toLowerCase()).digest('hex').toUpperCase();
            } else if (/^[0-9A-Fa-f]{32}$/.test(email)) {
              tx.EmailHash = email.toUpperCase();
            } else {
              throw new NodeOperationError(this.getNode(), 'Email Hash must be an email address or a 32-character hex MD5 hash', { itemIndex: i });
            }
            changes++;
          }

          if (fields.messageKey !== undefined && String(fields.messageKey).trim() !== '') {
            const key = String(fields.messageKey).trim();
            if (!/^([0-9A-Fa-f]{2})+$/.test(key)) {
              throw new NodeOperationError(this.getNode(), 'Message Key must be hex-encoded', { itemIndex: i });
            }
            tx.MessageKey = key.toUpperCase();
            changes++;
          }

          if (fields.transferRate !== undefined && fields.transferRate !== '') {
            const pct = Number(fields.transferRate);
            if (isNaN(pct) || pct < 0 || pct > 100) {
              throw new NodeOperationError(this.getNode(), 'Transfer Fee must be between 0 and 100 percent', { itemIndex: i });
            }
            tx.TransferRate = pct === 0 ? 0 : Math.round(1000000000 * (1 + pct / 100));
            changes++;
          }

          if (fields.tickSize !== undefined && fields.tickSize !== '') {
            const tickSize = Number(fields.tickSize);
            if (!(tickSize === 0 || (tickSize >= 3 && tickSize <= 15)) || !Number.isInteger(tickSize)) {
              throw new NodeOperationError(this.getNode(), 'Tick Size must be 0 or an integer between 3 and 15', { itemIndex: i });
            }
            tx.TickSize = tickSize;
            changes++;
          }

          if (fields.nfTokenMinter && String(fields.nfTokenMinter).trim() !== '') {
            const minter = String(fields.nfTokenMinter).trim();
            if (!XRPL_ACCOUNT_ADDRESS_REGEX.test(minter)) {
              throw new NodeOperationError(this.getNode(), `NFToken Minter "${minter}" is not a valid classic XRPL address`, { itemIndex: i });
            }
            if (tx.SetFlag === undefined) {
              tx.SetFlag = 10;
            } else if (tx.SetFlag !== 10) {
              throw new NodeOperationError(this.getNode(), 'NFToken Minter requires Set Flag asfAuthorizedNFTokenMinter (10)', { itemIndex: i });
            }
            tx.NFTokenMinter = minter;
            changes++;
          }

          const memoEntries = (memosParam?.memo || []) as any[];
          const memos: any[] = [];
          for (const m of memoEntries) {
            const memo: Record<string, string> = {};
            if (m.memoType) memo.MemoType = accountToHex(String(m.memoType));
            if (m.memoData) memo.MemoData = accountToHex(String(m.memoData));
            if (m.memoFormat) memo.MemoFormat = accountToHex(String(m.memoFormat));
            if (Object.keys(memo).length > 0) memos.push({ Memo: memo });
          }
          if (memos.length > 0) tx.Memos = memos;

          if (changes === 0 && memos.length === 0) {
            throw new NodeOperationError(this.getNode(), 'Please add at least one field to update', { itemIndex: i });
          }

          const txOpts = accountGetTxOptions.call(this, i, false);
          const result = await accountSignAndSubmit.call(this, credentials, wallet, tx, i, txOpts) as any;
          outputs.push(result);
          break;
        }

        case 'delete': {
          const wallet = accountGetWallet.call(this, credentials) as any;
          const destination = String(this.getNodeParameter('destination', i, '') || '').trim();
          if (!XRPL_ACCOUNT_ADDRESS_REGEX.test(destination)) {
            throw new NodeOperationError(this.getNode(), `Destination "${destination}" is not a valid classic XRPL address`, { itemIndex: i });
          }
          if (destination === wallet.classicAddress) {
            throw new NodeOperationError(this.getNode(), 'Destination must be different from the account being deleted', { itemIndex: i });
          }
          const tx: Record<string, any> = {
            TransactionType: 'AccountDelete',
            Account: wallet.classicAddress,
            Destination: destination,
          };
          const destinationTagRaw = String(this.getNodeParameter('destinationTag', i, '') || '').trim();
          if (destinationTagRaw !== '') {
            const tag = Number(destinationTagRaw);
            if (!/^\d+$/.test(destinationTagRaw) || tag > 4294967295) {
              throw new NodeOperationError(this.getNode(), 'Destination Tag must be an integer between 0 and 4294967295', { itemIndex: i });
            }
            tx.DestinationTag = tag;
          }

          const checkBlockers = this.getNodeParameter('checkDeletionBlockers', i, true) as boolean;
          if (checkBlockers) {
            const blockers = await accountRpcRequest.call(this, credentials, 'account_objects', {
              account: wallet.classicAddress,
              ledger_index: 'validated',
              deletion_blockers_only: true,
              limit: 10,
            }) as any;
            const blockerObjects = (blockers.account_objects || []) as any[];
            if (blockerObjects.length > 0) {
              const types = Array.from(new Set(blockerObjects.map((o: any) => o.LedgerEntryType))).join(', ');
              throw new NodeOperationError(
                this.getNode(),
                `Account cannot be deleted: it owns deletion-blocking objects (${types}). Remove them first.`,
                { itemIndex: i },
              );
            }
            const info = await accountRpcRequest.call(this, credentials, 'account_info', {
              account: wallet.classicAddress,
              ledger_index: 'current',
            }) as any;
            const feeInfo = await accountRpcRequest.call(this, credentials, 'fee', {}) as any;
            const sequence = Number(info.account_data.Sequence);
            const currentLedger = Number(feeInfo.ledger_current_index);
            if (sequence + 256 >= currentLedger) {
              throw new NodeOperationError(
                this.getNode(),
                `Account is too new to delete: Sequence (${sequence}) + 256 must be lower than the current ledger index (${currentLedger}). Wait about ${sequence + 256 - currentLedger + 1} more ledgers.`,
                { itemIndex: i },
              );
            }
          }

          const txOpts = accountGetTxOptions.call(this, i, true);
          const result = await accountSignAndSubmit.call(this, credentials, wallet, tx, i, txOpts) as any;
          outputs.push(result);
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation);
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

const PAYMENT_RIPPLE_EPOCH_OFFSET = 946684800;
const PAYMENT_TF_NO_RIPPLE_DIRECT = 0x00010000;
const PAYMENT_TF_PARTIAL_PAYMENT = 0x00020000;
const PAYMENT_TF_LIMIT_QUALITY = 0x00040000;
const PAYMENT_ADDRESS_REGEX = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;

const PAYMENT_NETWORK_URLS: { [key: string]: string } = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  xrplCluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

function paymentGetBaseUrl(credentials: any): string {
  const network = credentials?.network as string | undefined;
  if (network && network !== 'custom' && PAYMENT_NETWORK_URLS[network]) {
    return PAYMENT_NETWORK_URLS[network];
  }
  const url = String(credentials?.customUrl || credentials?.baseUrl || credentials?.url || '').trim();
  return url || PAYMENT_NETWORK_URLS.mainnet;
}

function paymentCompact(obj: any): any {
  const out: any = {};
  for (const key of Object.keys(obj)) {
    if (obj[key] !== undefined) out[key] = obj[key];
  }
  return out;
}

function paymentErrorHint(code: string): string | undefined {
  const hints: { [key: string]: string } = {
    actNotFound: 'The account does not exist on this network. Accounts are created by sending at least the base reserve in XRP.',
    srcActNotFound: 'The source account does not exist on this network.',
    dstActNotFound: 'The destination account does not exist on this network.',
    txnNotFound: 'The transaction was not found. It may not be validated yet, or the server may not have the full history (try a full-history server such as s2.ripple.com).',
    lgrNotFound: 'The requested ledger is not available on this server.',
    tooBusy: 'The server is too busy. Try again later or use a different server.',
    noNetwork: 'The server is not synced with the network.',
    noCurrent: 'The server does not have a current ledger.',
    noClosed: 'The server does not have a closed ledger.',
    invalidParams: 'One or more request parameters are invalid.',
    actMalformed: 'An address is malformed.',
    slowDown: 'Rate limited by the server. Reduce the request rate.',
  };
  return hints[code];
}

function paymentRpcError(ctx: IExecuteFunctions, method: string, result: any, itemIndex: number): any {
  const code = String(result?.error ?? 'unknownError');
  const msg = result?.error_message ?? result?.error_exception ?? '';
  const err: any = new NodeOperationError(
    ctx.getNode(),
    `XRPL ${method} error: ${code}${msg ? ` - ${msg}` : ''}`,
    { itemIndex, description: paymentErrorHint(code) },
  );
  err.xrplErrorCode = code;
  return err;
}

async function paymentXrplRaw(
  ctx: IExecuteFunctions,
  credentials: any,
  method: string,
  params: any,
  itemIndex: number,
): Promise<any> {
  const headers: { [key: string]: string } = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  // Optional provider authentication header (some commercial providers use one; others embed the key in the URL path).
  if (credentials?.authHeaderName && credentials?.authHeaderValue) {
    headers[String(credentials.authHeaderName)] = String(credentials.authHeaderValue);
  }
  const options: any = {
    method: 'POST',
    url: paymentGetBaseUrl(credentials),
    headers,
    body: { method, params: [params ?? {}] },
    json: true,
  };
  let response: any;
  try {
    response = await ctx.helpers.httpRequest(options) as any;
  } catch (error: any) {
    throw new NodeOperationError(
      ctx.getNode(),
      `XRPL "${method}" request failed: ${error?.message ?? 'Unknown error'}`,
      { itemIndex },
    );
  }
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response);
    } catch (error: any) {
      throw new NodeOperationError(ctx.getNode(), `XRPL "${method}" returned a non-JSON response`, { itemIndex });
    }
  }
  const result = response?.result;
  if (!result || typeof result !== 'object') {
    throw new NodeOperationError(ctx.getNode(), `Unexpected XRPL response for "${method}": missing "result"`, { itemIndex });
  }
  return result;
}

async function paymentXrplCall(
  ctx: IExecuteFunctions,
  credentials: any,
  method: string,
  params: any,
  itemIndex: number,
): Promise<any> {
  const result = await paymentXrplRaw(ctx, credentials, method, params, itemIndex);
  // XRPL reports errors with HTTP 200, so the response body must be checked.
  if (result.status === 'error' || (result.error && result.status !== 'success')) {
    throw paymentRpcError(ctx, method, result, itemIndex);
  }
  return result;
}

function paymentSleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function paymentStrToHex(value: string): string {
  return Buffer.from(value, 'utf8').toString('hex').toUpperCase();
}

function paymentHexToUtf8(value: any): any {
  if (typeof value !== 'string' || !/^([0-9A-Fa-f]{2})*$/.test(value)) return value;
  try {
    return Buffer.from(value, 'hex').toString('utf8');
  } catch (error: any) {
    return value;
  }
}

function paymentValidateAddress(ctx: IExecuteFunctions, value: any, field: string, itemIndex: number): string {
  const address = String(value ?? '').trim();
  if (!PAYMENT_ADDRESS_REGEX.test(address)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `${field} must be a classic XRPL address that starts with "r" (got "${address}")`,
      { itemIndex },
    );
  }
  return address;
}

function paymentValidateUInt32(ctx: IExecuteFunctions, value: any, field: string, itemIndex: number): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0 || num > 4294967295) {
    throw new NodeOperationError(ctx.getNode(), `${field} must be an integer between 0 and 4294967295`, { itemIndex });
  }
  return num;
}

function paymentNormalizeCurrency(ctx: IExecuteFunctions, code: any, allowXrp: boolean, itemIndex: number): string {
  const c = String(code ?? '').trim();
  if (!c) throw new NodeOperationError(ctx.getNode(), 'Currency code is required', { itemIndex });
  if (c.toUpperCase() === 'XRP') {
    if (allowXrp) return 'XRP';
    throw new NodeOperationError(
      ctx.getNode(),
      'XRP cannot be used as an issued currency code. Set Amount Type to XRP instead.',
      { itemIndex },
    );
  }
  if (/^[0-9A-Fa-f]{40}$/.test(c)) return c.toUpperCase();
  if (c.length === 3) return c;
  const hex = paymentStrToHex(c);
  if (hex.length > 40) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Currency code "${c}" is too long. Non-standard codes can be at most 20 bytes.`,
      { itemIndex },
    );
  }
  return hex.padEnd(40, '0');
}

function paymentXrpToDrops(ctx: IExecuteFunctions, value: any, itemIndex: number): string {
  const s = String(value ?? '').trim();
  if (!/^\d+(\.\d{1,6})?$/.test(s)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Invalid XRP amount "${s}". Use a positive number with at most 6 decimal places.`,
      { itemIndex },
    );
  }
  const [whole, frac = ''] = s.split('.');
  const drops = (whole + frac.padEnd(6, '0')).replace(/^0+(?=\d)/, '');
  return drops;
}

function paymentDropsToXrp(drops: any): string | undefined {
  if (typeof drops !== 'string' && typeof drops !== 'number') return undefined;
  const s = String(drops);
  if (!/^-?\d+$/.test(s)) return undefined;
  const negative = s.startsWith('-');
  const digits = (negative ? s.slice(1) : s).padStart(7, '0');
  const whole = digits.slice(0, -6).replace(/^0+(?=\d)/, '');
  const frac = digits.slice(-6).replace(/0+$/, '');
  return (negative ? '-' : '') + whole + (frac ? '.' + frac : '');
}

function paymentRippleTimeToIso(value: any): string | undefined {
  const n = Number(value);
  if (value === undefined || value === null || !Number.isFinite(n)) return undefined;
  return new Date((n + PAYMENT_RIPPLE_EPOCH_OFFSET) * 1000).toISOString();
}

function paymentParseJson(ctx: IExecuteFunctions, value: any, field: string, itemIndex: number): any {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `${field} is not valid JSON: ${error.message}`, { itemIndex });
  }
}

function paymentParseLedgerIndex(value: any): string | number {
  const s = String(value ?? '').trim();
  if (!s) return 'validated';
  if (/^\d+$/.test(s)) return Number(s);
  return s;
}

function paymentValidateIssuedValue(ctx: IExecuteFunctions, value: any, allowMax: boolean, itemIndex: number): string {
  const s = String(value ?? '').trim();
  if (allowMax && s === '-1') return s;
  if (!/^\d*\.?\d+([eE][+-]?\d+)?$/.test(s) || !(Number(s) > 0)) {
    throw new NodeOperationError(ctx.getNode(), `Invalid issued currency value "${s}"`, { itemIndex });
  }
  return s;
}

function paymentNormalizeIssuedObject(ctx: IExecuteFunctions, obj: any, field: string, itemIndex: number): any {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new NodeOperationError(ctx.getNode(), `${field} must be an amount object {currency, issuer, value}`, { itemIndex });
  }
  if (!obj.issuer) {
    throw new NodeOperationError(ctx.getNode(), `${field} is missing "issuer"`, { itemIndex });
  }
  return {
    currency: paymentNormalizeCurrency(ctx, obj.currency, false, itemIndex),
    issuer: paymentValidateAddress(ctx, obj.issuer, `${field} issuer`, itemIndex),
    value: paymentValidateIssuedValue(ctx, obj.value, false, itemIndex),
  };
}

// Accepts: "1000000" (drops), "1.5 XRP", "10 USD rIssuer", JSON object, or an object.
function paymentParseAmountInput(ctx: IExecuteFunctions, value: any, field: string, itemIndex: number): any {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'object') return paymentNormalizeIssuedObject(ctx, value, field, itemIndex);
  const s = String(value).trim();
  if (!s) return undefined;
  if (s.startsWith('{')) {
    return paymentNormalizeIssuedObject(ctx, paymentParseJson(ctx, s, field, itemIndex), field, itemIndex);
  }
  const parts = s.split(/\s+/);
  if (parts.length === 1 && /^\d+$/.test(parts[0])) return parts[0];
  if (parts.length === 2 && parts[1].toUpperCase() === 'XRP') return paymentXrpToDrops(ctx, parts[0], itemIndex);
  if (parts.length === 3) {
    return paymentNormalizeIssuedObject(ctx, { value: parts[0], currency: parts[1], issuer: parts[2] }, field, itemIndex);
  }
  throw new NodeOperationError(
    ctx.getNode(),
    `${field} must be drops ("1000000"), "1.5 XRP", "VALUE CURRENCY ISSUER", or a JSON amount object`,
    { itemIndex },
  );
}

function paymentNormalizePaths(ctx: IExecuteFunctions, paths: any, itemIndex: number): any {
  if (!Array.isArray(paths) || !paths.every((p: any) => Array.isArray(p))) {
    throw new NodeOperationError(ctx.getNode(), 'Paths must be a JSON array of path arrays', { itemIndex });
  }
  return paths.map((path: any[]) =>
    path.map((step: any) => {
      const clean: any = {};
      if (step.account) clean.account = step.account;
      if (step.currency) clean.currency = paymentNormalizeCurrency(ctx, step.currency, true, itemIndex);
      if (step.issuer) clean.issuer = step.issuer;
      return clean;
    }),
  );
}

function paymentParseSourceCurrencies(ctx: IExecuteFunctions, value: any, itemIndex: number): any[] {
  let list: any[] = [];
  if (Array.isArray(value)) {
    list = value;
  } else {
    const s = String(value ?? '').trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      list = paymentParseJson(ctx, s, 'Source Currencies', itemIndex);
    } else {
      list = s.split(',').map((x: string) => x.trim()).filter((x: string) => x.length > 0).map((entry: string) => {
        const [currency, issuer] = entry.split(':').map((x: string) => x.trim());
        return issuer ? { currency, issuer } : { currency };
      });
    }
  }
  if (list.length > 18) {
    throw new NodeOperationError(ctx.getNode(), 'Source Currencies can contain at most 18 entries', { itemIndex });
  }
  return list.map((entry: any) => {
    const currency = paymentNormalizeCurrency(ctx, entry.currency, true, itemIndex);
    if (currency === 'XRP') return { currency: 'XRP' };
    const out: any = { currency };
    if (entry.issuer) out.issuer = paymentValidateAddress(ctx, entry.issuer, 'Source currency issuer', itemIndex);
    return out;
  });
}

function paymentBuildPrimaryAmount(ctx: IExecuteFunctions, itemIndex: number, allowMax: boolean): any {
  const amountType = ctx.getNodeParameter('amountType', itemIndex, 'xrp') as string;
  const rawAmount = String(ctx.getNodeParameter('amount', itemIndex) ?? '').trim();
  if (amountType === 'xrp') {
    if (allowMax && rawAmount === '-1') return '-1';
    const unit = ctx.getNodeParameter('xrpAmountUnit', itemIndex, 'xrp') as string;
    let drops: string;
    if (unit === 'drops') {
      if (!/^\d+$/.test(rawAmount)) {
        throw new NodeOperationError(ctx.getNode(), `Drops amount must be a positive integer (got "${rawAmount}")`, { itemIndex });
      }
      drops = rawAmount.replace(/^0+(?=\d)/, '');
    } else {
      drops = paymentXrpToDrops(ctx, rawAmount, itemIndex);
    }
    if (drops === '0') throw new NodeOperationError(ctx.getNode(), 'Amount must be greater than zero', { itemIndex });
    return drops;
  }
  const currency = paymentNormalizeCurrency(ctx, ctx.getNodeParameter('currency', itemIndex), false, itemIndex);
  const issuer = paymentValidateAddress(ctx, ctx.getNodeParameter('issuer', itemIndex), 'Issuer', itemIndex);
  const value = paymentValidateIssuedValue(ctx, rawAmount, allowMax, itemIndex);
  return { currency, issuer, value };
}

function paymentSummarize(entry: any, account?: string): any {
  const tx = entry?.tx_json ?? (entry && typeof entry.tx === 'object' ? entry.tx : entry) ?? {};
  const meta = entry?.meta ?? entry?.metaData ?? (tx && typeof tx.meta === 'object' ? tx.meta : undefined);
  const delivered = meta && typeof meta === 'object' ? (meta.delivered_amount ?? meta.DeliveredAmount) : undefined;
  const flags = Number(tx.Flags ?? 0);
  const out: any = {
    hash: entry?.hash ?? tx.hash,
    ledgerIndex: entry?.ledger_index ?? tx.ledger_index ?? entry?.inLedger,
    validated: entry?.validated === true,
    transactionType: tx.TransactionType,
    account: tx.Account,
    destination: tx.Destination,
    destinationTag: tx.DestinationTag,
    sourceTag: tx.SourceTag,
    invoiceId: tx.InvoiceID,
    // Amount field (DeliverMax in API v2) is NOT necessarily what was delivered; see deliveredAmount.
    amountField: tx.Amount ?? tx.DeliverMax,
    sendMax: tx.SendMax,
    deliverMin: tx.DeliverMin,
    deliveredAmount: delivered,
    transactionResult: meta && typeof meta === 'object' ? meta.TransactionResult : undefined,
    partialPayment: (flags & PAYMENT_TF_PARTIAL_PAYMENT) !== 0,
    fee: tx.Fee,
    feeXrp: paymentDropsToXrp(tx.Fee),
    sequence: tx.Sequence,
    date: paymentRippleTimeToIso(tx.date ?? entry?.date) ?? entry?.close_time_iso,
  };
  if (typeof delivered === 'string' && /^\d+$/.test(delivered)) {
    out.deliveredCurrency = 'XRP';
    out.deliveredValue = paymentDropsToXrp(delivered);
  } else if (delivered && typeof delivered === 'object') {
    out.deliveredCurrency = delivered.currency;
    out.deliveredIssuer = delivered.issuer;
    out.deliveredValue = delivered.value;
  }
  if (Array.isArray(tx.Memos)) {
    out.memos = tx.Memos.map((m: any) => paymentCompact({
      memoType: paymentHexToUtf8(m?.Memo?.MemoType),
      memoData: paymentHexToUtf8(m?.Memo?.MemoData),
      memoFormat: paymentHexToUtf8(m?.Memo?.MemoFormat),
    }));
  }
  if (account) {
    if (tx.Account === account) out.direction = 'sent';
    else if (tx.Destination === account) out.direction = 'received';
    else out.direction = 'other';
  }
  return paymentCompact(out);
}

function paymentGetWallet(ctx: IExecuteFunctions, credentials: any, itemIndex: number): any {
  const seed = String(credentials?.seed || credentials?.secret || credentials?.walletSeed || '').trim();
  if (!seed) {
    throw new NodeOperationError(
      ctx.getNode(),
      'No wallet seed is configured in the XRPL credentials. A seed is required to sign transactions.',
      { itemIndex },
    );
  }
  const opts: any = {};
  if (credentials?.algorithm) opts.algorithm = credentials.algorithm;
  const masterAddress = String(credentials?.address || credentials?.accountAddress || '').trim();
  try {
    const probe: any = (Wallet as any).fromSeed(seed, opts);
    if (masterAddress && masterAddress !== probe.classicAddress) {
      // The seed is a regular key for another account.
      return (Wallet as any).fromSeed(seed, { ...opts, masterAddress });
    }
    return probe;
  } catch (error: any) {
    // Never include the seed in error output.
    throw new NodeOperationError(ctx.getNode(), 'The wallet seed in the XRPL credentials is invalid', { itemIndex });
  }
}

async function paymentWaitForValidation(
  ctx: IExecuteFunctions,
  credentials: any,
  hash: string,
  lastLedgerSequence: number,
  timeoutMs: number,
  itemIndex: number,
): Promise<any> {
  const start = Date.now();
  for (;;) {
    // Read the validated ledger BEFORE the tx lookup to avoid a false "expired" result.
    const ledger = await paymentXrplRaw(ctx, credentials, 'ledger', { ledger_index: 'validated' }, itemIndex);
    const validatedIndex = Number(ledger?.ledger_index ?? ledger?.ledger?.ledger_index ?? 0);
    const txResult = await paymentXrplRaw(ctx, credentials, 'tx', { transaction: hash, binary: false }, itemIndex);
    if (txResult.status !== 'error' && txResult.validated === true) {
      return { state: 'validated', tx: txResult };
    }
    if (txResult.status === 'error' && txResult.error !== 'txnNotFound') {
      throw paymentRpcError(ctx, 'tx', txResult, itemIndex);
    }
    if (lastLedgerSequence && validatedIndex > lastLedgerSequence) {
      return { state: 'expired', validatedLedger: validatedIndex };
    }
    if (Date.now() - start >= timeoutMs) {
      return { state: 'timeout' };
    }
    await paymentSleep(1000);
  }
}

async function paymentSignAndSubmit(
  ctx: IExecuteFunctions,
  credentials: any,
  tx: any,
  settings: { waitForValidation: boolean; timeoutSeconds: number; feeDrops?: string; maxFeeDrops: number; lastLedgerOffset: number },
  itemIndex: number,
): Promise<any> {
  const wallet = paymentGetWallet(ctx, credentials, itemIndex);
  const account = String(wallet.classicAddress);
  const prepared: any = { ...tx, Account: account };

  if (prepared.Destination === account && typeof prepared.Amount === 'string' && prepared.SendMax === undefined) {
    throw new NodeOperationError(ctx.getNode(), 'An account cannot send XRP to itself', { itemIndex });
  }

  // Autofill: Sequence
  const accountInfo = await paymentXrplRaw(ctx, credentials, 'account_info', { account, ledger_index: 'current' }, itemIndex);
  if (accountInfo.status === 'error' || accountInfo.error) {
    if (accountInfo.error === 'actNotFound') {
      throw new NodeOperationError(
        ctx.getNode(),
        `Sending account ${account} is not activated on this network. Fund it with at least the base reserve first.`,
        { itemIndex },
      );
    }
    throw paymentRpcError(ctx, 'account_info', accountInfo, itemIndex);
  }
  prepared.Sequence = Number(accountInfo?.account_data?.Sequence);
  if (!Number.isInteger(prepared.Sequence)) {
    throw new NodeOperationError(ctx.getNode(), 'Could not determine the account Sequence from account_info', { itemIndex });
  }

  // Autofill: Fee
  let fee: number;
  const manualFee = settings.feeDrops !== undefined ? String(settings.feeDrops).trim() : '';
  if (manualFee) {
    if (!/^\d+$/.test(manualFee)) {
      throw new NodeOperationError(ctx.getNode(), 'Fee (Drops) must be a positive integer', { itemIndex });
    }
    fee = Number(manualFee);
  } else {
    const feeResult = await paymentXrplCall(ctx, credentials, 'fee', {}, itemIndex);
    const base = Number(feeResult?.drops?.base_fee ?? 10);
    const open = Number(feeResult?.drops?.open_ledger_fee ?? base);
    fee = Math.max(Number.isFinite(base) ? base : 10, Number.isFinite(open) ? open : 10);
  }
  if (fee > settings.maxFeeDrops) {
    throw new NodeOperationError(
      ctx.getNode(),
      `The calculated fee (${fee} drops) is higher than Max Fee (${settings.maxFeeDrops} drops). The network may be under load.`,
      { itemIndex },
    );
  }
  prepared.Fee = String(fee);

  // Autofill: LastLedgerSequence
  const ledger = await paymentXrplCall(ctx, credentials, 'ledger', { ledger_index: 'validated' }, itemIndex);
  const validatedIndex = Number(ledger?.ledger_index ?? ledger?.ledger?.ledger_index);
  if (!Number.isInteger(validatedIndex)) {
    throw new NodeOperationError(ctx.getNode(), 'Could not determine the latest validated ledger index', { itemIndex });
  }
  prepared.LastLedgerSequence = validatedIndex + settings.lastLedgerOffset;

  // Local signing
  let signed: any;
  try {
    signed = (wallet as any).sign(prepared) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `Failed to sign transaction: ${error.message}`, { itemIndex });
  }

  const submit = await paymentXrplCall(ctx, credentials, 'submit', { tx_blob: signed.tx_blob }, itemIndex);
  const engineResult = String(submit.engine_result ?? '');
  const base: any = paymentCompact({
    hash: signed.hash ?? submit?.tx_json?.hash,
    account,
    sequence: prepared.Sequence,
    fee: prepared.Fee,
    lastLedgerSequence: prepared.LastLedgerSequence,
    engineResult,
    engineResultCode: submit.engine_result_code,
    engineResultMessage: submit.engine_result_message,
    accepted: submit.accepted,
    applied: submit.applied,
    broadcast: submit.broadcast,
    queued: submit.queued,
    kept: submit.kept,
  });

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Transaction rejected (${engineResult}): ${submit.engine_result_message ?? ''}. It was not applied and no fee was charged.`,
      { itemIndex },
    );
  }

  if (!settings.waitForValidation) {
    return {
      ...base,
      status: 'submitted',
      validated: false,
      note: 'engine_result is preliminary. Use the Get operation with this hash to confirm the final result.',
    };
  }

  const outcome = await paymentWaitForValidation(
    ctx,
    credentials,
    base.hash,
    prepared.LastLedgerSequence,
    settings.timeoutSeconds * 1000,
    itemIndex,
  );

  if (outcome.state === 'timeout') {
    return {
      ...base,
      status: 'pending',
      validated: false,
      note: `Not validated within ${settings.timeoutSeconds}s. Use the Get operation with this hash to check later.`,
    };
  }
  if (outcome.state === 'expired') {
    throw new NodeOperationError(
      ctx.getNode(),
      `Transaction ${base.hash} expired: LastLedgerSequence ${prepared.LastLedgerSequence} passed without validation (validated ledger ${outcome.validatedLedger})`,
      { itemIndex },
    );
  }

  const summary = paymentSummarize(outcome.tx);
  const finalResult = summary.transactionResult;
  if (finalResult !== 'tesSUCCESS') {
    throw new NodeOperationError(
      ctx.getNode(),
      `Payment ${base.hash} failed with ${finalResult} in ledger ${summary.ledgerIndex}`,
      {
        itemIndex,
        description: String(finalResult).startsWith('tec')
          ? 'tec* results are final: the transaction was included in a ledger and the fee was charged, but the payment was not made.'
          : undefined,
      },
    );
  }
  return {
    ...base,
    ...summary,
    status: 'success',
    validated: true,
    meta: outcome.tx.meta,
  };
}

async function paymentCreate(ctx: IExecuteFunctions, credentials: any, i: number): Promise<any> {
  const destination = paymentValidateAddress(ctx, ctx.getNodeParameter('destination', i), 'Destination', i);
  const amount = paymentBuildPrimaryAmount(ctx, i, false);
  const waitForValidation = ctx.getNodeParameter('waitForValidation', i, true) as boolean;
  const timeoutSeconds = waitForValidation ? Number(ctx.getNodeParameter('validationTimeout', i, 30)) : 30;
  const additional = (ctx.getNodeParameter('additionalFields', i, {}) ?? {}) as any;
  const memosParam = (ctx.getNodeParameter('memos', i, {}) ?? {}) as any;

  const tx: any = { TransactionType: 'Payment', Destination: destination, Amount: amount };
  let flags = 0;

  if (additional.destinationTag !== undefined && additional.destinationTag !== null && additional.destinationTag !== '') {
    tx.DestinationTag = paymentValidateUInt32(ctx, additional.destinationTag, 'Destination Tag', i);
  }
  if (additional.sourceTag !== undefined && additional.sourceTag !== null && additional.sourceTag !== '') {
    tx.SourceTag = paymentValidateUInt32(ctx, additional.sourceTag, 'Source Tag', i);
  }
  if (additional.invoiceId && String(additional.invoiceId).trim()) {
    const invoiceId = String(additional.invoiceId).trim();
    if (!/^[0-9A-Fa-f]{64}$/.test(invoiceId)) {
      throw new NodeOperationError(ctx.getNode(), 'Invoice ID must be 64 hexadecimal characters (256-bit hash)', { itemIndex: i });
    }
    tx.InvoiceID = invoiceId.toUpperCase();
  }
  if (additional.partialPayment === true) flags |= PAYMENT_TF_PARTIAL_PAYMENT;
  if (additional.noRippleDirect === true) flags |= PAYMENT_TF_NO_RIPPLE_DIRECT;
  if (additional.limitQuality === true) flags |= PAYMENT_TF_LIMIT_QUALITY;

  const sendMax = paymentParseAmountInput(ctx, additional.sendMax, 'Send Max', i);
  if (sendMax !== undefined) tx.SendMax = sendMax;

  const deliverMin = paymentParseAmountInput(ctx, additional.deliverMin, 'Deliver Min', i);
  if (deliverMin !== undefined) {
    if ((flags & PAYMENT_TF_PARTIAL_PAYMENT) === 0) {
      throw new NodeOperationError(ctx.getNode(), 'Deliver Min can only be used when Partial Payment is on', { itemIndex: i });
    }
    tx.DeliverMin = deliverMin;
  }

  const paths = paymentParseJson(ctx, additional.paths, 'Paths', i);
  if (paths !== undefined && !(Array.isArray(paths) && paths.length === 0)) {
    tx.Paths = paymentNormalizePaths(ctx, paths, i);
  }

  // Direct XRP-to-XRP payments do not allow SendMax, partial payments or paths.
  const isXrpAmount = typeof amount === 'string';
  const sendMaxIsXrp = tx.SendMax === undefined || typeof tx.SendMax === 'string';
  if (isXrpAmount && sendMaxIsXrp) {
    if (tx.SendMax !== undefined) {
      throw new NodeOperationError(ctx.getNode(), 'Send Max in XRP cannot be used for a direct XRP-to-XRP payment', { itemIndex: i });
    }
    if ((flags & PAYMENT_TF_PARTIAL_PAYMENT) !== 0) {
      throw new NodeOperationError(ctx.getNode(), 'Partial Payment is not allowed for a direct XRP-to-XRP payment', { itemIndex: i });
    }
    if (tx.Paths) {
      throw new NodeOperationError(ctx.getNode(), 'Paths are not allowed for a direct XRP-to-XRP payment', { itemIndex: i });
    }
  }

  const memoList: any[] = Array.isArray(memosParam.memo) ? memosParam.memo : [];
  if (memoList.length > 0) {
    tx.Memos = memoList.map((m: any) => {
      const memo: any = {};
      if (m.memoType) memo.MemoType = paymentStrToHex(String(m.memoType));
      if (m.memoFormat) memo.MemoFormat = paymentStrToHex(String(m.memoFormat));
      if (m.memoData) {
        if (m.dataIsHex) {
          const hex = String(m.memoData).trim();
          if (!/^([0-9A-Fa-f]{2})+$/.test(hex)) {
            throw new NodeOperationError(ctx.getNode(), 'Memo Data is marked as hex but is not valid hex', { itemIndex: i });
          }
          memo.MemoData = hex.toUpperCase();
        } else {
          memo.MemoData = paymentStrToHex(String(m.memoData));
        }
      }
      return { Memo: memo };
    }).filter((m: any) => Object.keys(m.Memo).length > 0);
    if (tx.Memos.length === 0) delete tx.Memos;
  }

  if (flags !== 0) tx.Flags = flags;

  const result = await paymentSignAndSubmit(
    ctx,
    credentials,
    tx,
    {
      waitForValidation,
      timeoutSeconds: Number.isFinite(timeoutSeconds) && timeoutSeconds > 0 ? timeoutSeconds : 30,
      feeDrops: additional.feeDrops,
      maxFeeDrops: Number(additional.maxFeeDrops ?? 100000) || 100000,
      lastLedgerOffset: Number(additional.lastLedgerOffset ?? 20) || 20,
    },
    i,
  );
  return {
    ...result,
    requestedAmount: amount,
    requestedAmountXrp: typeof amount === 'string' ? paymentDropsToXrp(amount) : undefined,
  };
}

async function paymentFindPaths(ctx: IExecuteFunctions, credentials: any, i: number): Promise<any> {
  const sourceAccount = paymentValidateAddress(ctx, ctx.getNodeParameter('sourceAccount', i), 'Source Account', i);
  const destinationAccount = paymentValidateAddress(ctx, ctx.getNodeParameter('destinationAccount', i), 'Destination Account', i);
  const destinationAmount = paymentBuildPrimaryAmount(ctx, i, true);
  const options = (ctx.getNodeParameter('findPathsOptions', i, {}) ?? {}) as any;

  const params: any = {
    source_account: sourceAccount,
    destination_account: destinationAccount,
    destination_amount: destinationAmount,
    ledger_index: paymentParseLedgerIndex(options.ledgerIndex),
  };
  const sendMax = paymentParseAmountInput(ctx, options.sendMax, 'Send Max', i);
  const sourceCurrencies = paymentParseSourceCurrencies(ctx, options.sourceCurrencies, i);
  if (sendMax !== undefined && sourceCurrencies.length > 0) {
    throw new NodeOperationError(ctx.getNode(), 'Send Max and Source Currencies cannot be used together', { itemIndex: i });
  }
  if (sendMax !== undefined) params.send_max = sendMax;
  if (sourceCurrencies.length > 0) params.source_currencies = sourceCurrencies;

  const result = await paymentXrplCall(ctx, credentials, 'ripple_path_find', params, i);
  const alternatives: any[] = Array.isArray(result.alternatives) ? result.alternatives : [];
  return {
    ...result,
    alternativesCount: alternatives.length,
    alternatives: alternatives.map((a: any) => paymentCompact({
      ...a,
      source_amount_xrp: typeof a.source_amount === 'string' ? paymentDropsToXrp(a.source_amount) : undefined,
    })),
  };
}

async function paymentGet(ctx: IExecuteFunctions, credentials: any, i: number): Promise<any> {
  const hash = String(ctx.getNodeParameter('transactionHash', i) ?? '').trim();
  if (!/^[0-9A-Fa-f]{64}$/.test(hash)) {
    throw new NodeOperationError(ctx.getNode(), 'Transaction Hash must be 64 hexadecimal characters', { itemIndex: i });
  }
  const options = (ctx.getNodeParameter('getOptions', i, {}) ?? {}) as any;
  const binary = options.binary === true;
  const params: any = { transaction: hash.toUpperCase(), binary };
  const hasMin = options.minLedger !== undefined && options.minLedger !== null && options.minLedger !== '';
  const hasMax = options.maxLedger !== undefined && options.maxLedger !== null && options.maxLedger !== '';
  if (hasMin !== hasMax) {
    throw new NodeOperationError(ctx.getNode(), 'Min Ledger and Max Ledger must be used together', { itemIndex: i });
  }
  if (hasMin && hasMax) {
    params.min_ledger = Number(options.minLedger);
    params.max_ledger = Number(options.maxLedger);
    if (params.min_ledger > params.max_ledger) {
      throw new NodeOperationError(ctx.getNode(), 'Min Ledger cannot be greater than Max Ledger', { itemIndex: i });
    }
  }
  const result = await paymentXrplRaw(ctx, credentials, 'tx', params, i);
  if (result.status === 'error' || (result.error && result.status !== 'success')) {
    if (result.error === 'txnNotFound') {
      throw new NodeOperationError(
        ctx.getNode(),
        `Transaction ${hash} was not found${result.searched_all === false ? ' (the server did not search all ledgers in range)' : ''}`,
        { itemIndex: i, description: paymentErrorHint('txnNotFound') },
      );
    }
    throw paymentRpcError(ctx, 'tx', result, i);
  }
  if (binary) {
    return { hash: hash.toUpperCase(), binary: true, ...result };
  }
  const summary = paymentSummarize(result);
  return {
    ...summary,
    isPayment: summary.transactionType === 'Payment',
    transaction: result,
  };
}

async function paymentGetAll(ctx: IExecuteFunctions, credentials: any, i: number): Promise<any[]> {
  const account = paymentValidateAddress(ctx, ctx.getNodeParameter('account', i), 'Account', i);
  const direction = ctx.getNodeParameter('direction', i, 'all') as string;
  const returnAll = ctx.getNodeParameter('returnAll', i, false) as boolean;
  const limit = returnAll ? 0 : Number(ctx.getNodeParameter('limit', i, 50));
  const options = (ctx.getNodeParameter('getAllOptions', i, {}) ?? {}) as any;

  const baseParams: any = {
    account,
    ledger_index_min: options.ledgerIndexMin !== undefined ? Number(options.ledgerIndexMin) : -1,
    ledger_index_max: options.ledgerIndexMax !== undefined ? Number(options.ledgerIndexMax) : -1,
    forward: options.forward === true,
    limit: 200,
  };

  let marker: any = undefined;
  if (options.marker !== undefined && options.marker !== null && options.marker !== '') {
    marker = typeof options.marker === 'string' && options.marker.trim().startsWith('{')
      ? paymentParseJson(ctx, options.marker, 'Marker', i)
      : options.marker;
  }

  const collected: any[] = [];
  let previousMarker = '';
  for (;;) {
    const params: any = { ...baseParams };
    if (marker !== undefined) params.marker = marker;
    const result = await paymentXrplCall(ctx, credentials, 'account_tx', params, i);
    const transactions: any[] = Array.isArray(result.transactions) ? result.transactions : [];
    for (const entry of transactions) {
      const tx = entry?.tx_json ?? entry?.tx;
      if (!tx || typeof tx !== 'object' || tx.TransactionType !== 'Payment') continue;
      const summary = paymentSummarize(entry, account);
      if (direction === 'sent' && summary.direction !== 'sent') continue;
      if (direction === 'received' && summary.direction !== 'received') continue;
      if (options.includeRaw === true) summary.raw = entry;
      collected.push(summary);
    }
    marker = result.marker;
    if (marker === undefined || marker === null) break;
    const markerKey = JSON.stringify(marker);
    if (markerKey === previousMarker) break;
    previousMarker = markerKey;
    if (!returnAll && collected.length >= limit) break;
  }

  if (returnAll) return collected;
  const sliced = collected.slice(0, limit);
  if (marker !== undefined && marker !== null) {
    // nextMarker resumes after the last fetched page (use the same ledger range when resuming).
    return sliced.map((item: any) => ({ ...item, nextMarker: marker }));
  }
  return sliced;
}

async function paymentCheckDepositAuthorized(ctx: IExecuteFunctions, credentials: any, i: number): Promise<any> {
  const sourceAccount = paymentValidateAddress(ctx, ctx.getNodeParameter('sourceAccount', i), 'Source Account', i);
  const destinationAccount = paymentValidateAddress(ctx, ctx.getNodeParameter('destinationAccount', i), 'Destination Account', i);
  const ledgerIndex = paymentParseLedgerIndex(ctx.getNodeParameter('ledgerIndex', i, 'validated'));
  const result = await paymentXrplCall(
    ctx,
    credentials,
    'deposit_authorized',
    { source_account: sourceAccount, destination_account: destinationAccount, ledger_index: ledgerIndex },
    i,
  );
  return {
    depositAuthorized: result.deposit_authorized === true,
    sourceAccount: result.source_account ?? sourceAccount,
    destinationAccount: result.destination_account ?? destinationAccount,
    ...result,
  };
}

export async function executePaymentOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = await this.getCredentials('xrplApi') as any;

  for (let i = 0; i < items.length; i++) {
    try {
      let results: any[] = [];
      switch (operation) {
        case 'create': {
          results = [await paymentCreate(this, credentials, i)];
          break;
        }
        case 'findPaths': {
          results = [await paymentFindPaths(this, credentials, i)];
          break;
        }
        case 'get': {
          results = [await paymentGet(this, credentials, i)];
          break;
        }
        case 'getAll': {
          results = await paymentGetAll(this, credentials, i);
          break;
        }
        case 'checkDepositAuthorized': {
          results = [await paymentCheckDepositAuthorized(this, credentials, i)];
          break;
        }
        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
      }
      for (const result of results) {
        returnData.push({ json: result as any, pairedItem: { item: i } });
      }
    } catch (error: any) {
      if (this.continueOnFail()) {
        returnData.push({
          json: { error: error.message, xrplErrorCode: error.xrplErrorCode },
          pairedItem: { item: i },
        });
      } else {
        throw error;
      }
    }
  }
  return returnData;
}

const TRUSTLINE_TF_SET_AUTH = 0x00010000;
const TRUSTLINE_TF_SET_NO_RIPPLE = 0x00020000;
const TRUSTLINE_TF_CLEAR_NO_RIPPLE = 0x00040000;
const TRUSTLINE_TF_SET_FREEZE = 0x00100000;
const TRUSTLINE_TF_CLEAR_FREEZE = 0x00200000;
const TRUSTLINE_TF_SET_DEEP_FREEZE = 0x00400000;
const TRUSTLINE_TF_CLEAR_DEEP_FREEZE = 0x00800000;
const TRUSTLINE_LSF_DEFAULT_RIPPLE = 0x00800000;
const TRUSTLINE_MAX_FEE_DROPS = 2000000;
const TRUSTLINE_ADDRESS_REGEX = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;

const TRUSTLINE_NETWORK_URLS: Record<string, string> = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  xrplCluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

function trustLineResolveUrl(credentials: any): string {
  let url: string = '';
  if (credentials.baseUrl) {
    url = String(credentials.baseUrl);
  } else if (credentials.network === 'custom' && credentials.customUrl) {
    url = String(credentials.customUrl);
  } else if (credentials.network && TRUSTLINE_NETWORK_URLS[credentials.network as string]) {
    url = TRUSTLINE_NETWORK_URLS[credentials.network as string];
  } else {
    url = TRUSTLINE_NETWORK_URLS.mainnet;
  }
  return url.trim();
}

function trustLineGetWallet(ctx: IExecuteFunctions, credentials: any): any {
  const seed: string = (credentials.seed || credentials.secret || credentials.walletSeed || '') as string;
  if (!seed) {
    throw new NodeOperationError(
      ctx.getNode(),
      'A wallet seed is required in the XRPL credentials to sign transactions',
    );
  }
  const opts: Record<string, any> = {};
  if (credentials.algorithm === 'ed25519') opts.algorithm = 'ed25519';
  if (credentials.algorithm === 'secp256k1' || credentials.algorithm === 'ecdsa-secp256k1') {
    opts.algorithm = 'ecdsa-secp256k1';
  }
  if (credentials.accountAddress) opts.masterAddress = String(credentials.accountAddress).trim();
  try {
    return (Wallet as any).fromSeed(seed.trim(), opts) as any;
  } catch (error: any) {
    // Never include the seed in error messages
    throw new NodeOperationError(ctx.getNode(), 'Invalid wallet seed in XRPL credentials');
  }
}

function trustLineWalletAddress(wallet: any): string {
  return (wallet.classicAddress || wallet.address) as string;
}

async function trustLineSleep(ms: number): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function trustLineRpc(
  ctx: IExecuteFunctions,
  url: string,
  method: string,
  params: Record<string, any>,
  itemIndex: number,
  allowError: boolean = false,
): Promise<any> {
  const options: any = {
    method: 'POST',
    url,
    headers: { 'Content-Type': 'application/json' },
    body: { method, params: [params] },
    json: true,
  };
  let response: any;
  try {
    response = await ctx.helpers.httpRequest(options) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" failed: ${error.message}`, { itemIndex });
  }
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(ctx.getNode(), `XRPL "${method}" returned a non-JSON response`, { itemIndex });
    }
  }
  const result: any = response?.result;
  if (!result) {
    throw new NodeOperationError(ctx.getNode(), `XRPL "${method}" returned an unexpected response without "result"`, { itemIndex });
  }
  if (result.status === 'error' || result.error) {
    if (allowError) return result;
    const message = `XRPL ${method} error: ${result.error || 'unknown'}${result.error_message ? ' - ' + result.error_message : ''}`;
    throw new NodeOperationError(ctx.getNode(), message, {
      itemIndex,
      description: result.error_exception ? String(result.error_exception) : undefined,
    });
  }
  return result;
}

function trustLineToHex(value: string): string {
  return Buffer.from(value, 'utf8').toString('hex').toUpperCase();
}

function trustLineNormalizeCurrency(ctx: IExecuteFunctions, input: string, itemIndex: number): string {
  const code = (input || '').trim();
  if (!code) {
    throw new NodeOperationError(ctx.getNode(), 'Currency is required', { itemIndex });
  }
  if (code.toUpperCase() === 'XRP') {
    throw new NodeOperationError(ctx.getNode(), 'XRP cannot be used for trust lines. Trust lines are only for issued tokens.', { itemIndex });
  }
  if (/^[0-9A-Fa-f]{40}$/.test(code)) return code.toUpperCase();
  if (code.length === 3 && /^[A-Za-z0-9?!@#$%^&*<>(){}[\]|]{3}$/.test(code)) return code;
  const hex = trustLineToHex(code);
  if (hex.length > 40) {
    throw new NodeOperationError(ctx.getNode(), `Currency "${code}" is too long (max 20 bytes when encoded)`, { itemIndex });
  }
  return hex.padEnd(40, '0');
}

function trustLineDecodeCurrency(code: string): string {
  if (typeof code !== 'string' || !/^[0-9A-Fa-f]{40}$/.test(code) || code.startsWith('00')) return code;
  try {
    const decoded = Buffer.from(code, 'hex').toString('utf8').replace(/\0+$/g, '');
    if (decoded && /^[\x20-\x7E]+$/.test(decoded)) return decoded;
  } catch (error: any) {
    return code;
  }
  return code;
}

function trustLineCurrencyMatches(a: string, b: string): boolean {
  if (a === b) return true;
  return a.length === 40 && b.length === 40 && a.toUpperCase() === b.toUpperCase();
}

function trustLineValidateAddress(ctx: IExecuteFunctions, address: string, label: string, itemIndex: number): string {
  const value = (address || '').trim();
  if (!TRUSTLINE_ADDRESS_REGEX.test(value)) {
    throw new NodeOperationError(ctx.getNode(), `${label} "${value}" is not a valid XRPL classic address`, { itemIndex });
  }
  return value;
}

function trustLineValidateLimit(ctx: IExecuteFunctions, value: string, itemIndex: number): string {
  const v = String(value ?? '').trim();
  if (!/^\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v)) {
    throw new NodeOperationError(ctx.getNode(), `Limit "${v}" must be a non-negative decimal number`, { itemIndex });
  }
  return v;
}

function trustLineParseLedger(value: string): Record<string, any> {
  const v = String(value ?? '').trim();
  if (!v) return { ledger_index: 'validated' };
  if (/^\d+$/.test(v)) return { ledger_index: parseInt(v, 10) };
  if (/^[0-9A-Fa-f]{64}$/.test(v)) return { ledger_hash: v.toUpperCase() };
  return { ledger_index: v };
}

function trustLineQuality(ctx: IExecuteFunctions, ratio: number, itemIndex: number): number {
  if (ratio === undefined || ratio === null || isNaN(Number(ratio))) {
    throw new NodeOperationError(ctx.getNode(), 'Quality must be a number', { itemIndex });
  }
  if (Number(ratio) <= 0) return 0;
  const q = Math.round(Number(ratio) * 1e9);
  if (q > 4294967295) {
    throw new NodeOperationError(ctx.getNode(), 'Quality ratio is too large (max ~4.29)', { itemIndex });
  }
  return q;
}

function trustLineBuildMemos(memosParam: any): any[] {
  const list: any[] = Array.isArray(memosParam?.memo) ? memosParam.memo : [];
  const memos: any[] = [];
  for (const m of list) {
    const memo: Record<string, string> = {};
    if (m.memoType) memo.MemoType = trustLineToHex(String(m.memoType));
    if (m.memoData) memo.MemoData = trustLineToHex(String(m.memoData));
    if (m.memoFormat) memo.MemoFormat = trustLineToHex(String(m.memoFormat));
    if (Object.keys(memo).length > 0) memos.push({ Memo: memo });
  }
  return memos;
}

async function trustLineFindLine(
  ctx: IExecuteFunctions,
  url: string,
  account: string,
  peer: string,
  currency: string,
  itemIndex: number,
): Promise<any> {
  const params: Record<string, any> = { account, peer, ledger_index: 'validated', limit: 400 };
  for (let page = 0; page < 100; page++) {
    const res = await trustLineRpc(ctx, url, 'account_lines', params, itemIndex);
    const lines: any[] = Array.isArray(res.lines) ? res.lines : [];
    const found = lines.find((l: any) => trustLineCurrencyMatches(String(l.currency), currency));
    if (found) return found;
    if (!res.marker) break;
    params.marker = res.marker;
    if (res.ledger_index !== undefined) params.ledger_index = res.ledger_index;
  }
  return undefined;
}

async function trustLineAutofill(
  ctx: IExecuteFunctions,
  url: string,
  tx: Record<string, any>,
  feeOverride: string,
  itemIndex: number,
): Promise<{ accountData: any; currentLedger: number }> {
  const info = await trustLineRpc(
    ctx,
    url,
    'account_info',
    { account: tx.Account, ledger_index: 'current', queue: true },
    itemIndex,
  );
  const accountData: any = info.account_data || {};
  let sequence: number = Number(accountData.Sequence);
  const queued: any[] = Array.isArray(info.queue_data?.transactions) ? info.queue_data.transactions : [];
  for (const q of queued) {
    if (typeof q.seq === 'number' && q.seq + 1 > sequence) sequence = q.seq + 1;
  }
  tx.Sequence = sequence;

  const override = String(feeOverride ?? '').trim();
  if (override) {
    if (!/^\d+$/.test(override)) {
      throw new NodeOperationError(ctx.getNode(), 'Fee (Drops) must be a whole number of drops', { itemIndex });
    }
    tx.Fee = override;
  } else {
    const feeRes = await trustLineRpc(ctx, url, 'fee', {}, itemIndex);
    const base = Number(feeRes?.drops?.base_fee ?? 10);
    const open = Number(feeRes?.drops?.open_ledger_fee ?? base);
    const fee = Math.min(Math.ceil(Math.max(base, open) * 1.2), TRUSTLINE_MAX_FEE_DROPS);
    tx.Fee = String(fee);
  }

  const currentLedger = Number(info.ledger_current_index ?? 0);
  tx.LastLedgerSequence = currentLedger + 20;
  return { accountData, currentLedger };
}

async function trustLineSignAndSubmit(
  ctx: IExecuteFunctions,
  url: string,
  wallet: any,
  tx: Record<string, any>,
  minLedger: number,
  waitForValidation: boolean,
  timeoutSeconds: number,
  itemIndex: number,
): Promise<any> {
  let signed: any;
  try {
    signed = wallet.sign(tx as any) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), `Failed to sign transaction: ${error.message}`, { itemIndex });
  }
  const submit = await trustLineRpc(ctx, url, 'submit', { tx_blob: signed.tx_blob }, itemIndex);
  const engineResult: string = String(submit.engine_result || '');
  const output: Record<string, any> = {
    hash: signed.hash,
    account: tx.Account,
    transactionType: tx.TransactionType,
    engineResult,
    engineResultCode: submit.engine_result_code,
    engineResultMessage: submit.engine_result_message,
    accepted: submit.accepted,
    queued: submit.queued,
    tx_json: submit.tx_json,
  };

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Transaction was not applied: ${engineResult}${submit.engine_result_message ? ' - ' + submit.engine_result_message : ''}`,
      { itemIndex, description: `Hash: ${signed.hash}` },
    );
  }

  if (!waitForValidation) {
    return { ...output, validated: false, status: 'submitted' };
  }

  const lastLedger = Number(tx.LastLedgerSequence);
  const deadline = Date.now() + Math.max(5, timeoutSeconds || 30) * 1000;
  while (Date.now() < deadline) {
    const txParams: Record<string, any> = { transaction: signed.hash, binary: false };
    if (minLedger > 0 && lastLedger > minLedger) {
      txParams.min_ledger = minLedger;
      txParams.max_ledger = lastLedger;
    }
    const txRes = await trustLineRpc(ctx, url, 'tx', txParams, itemIndex, true);
    if (!txRes.error && txRes.validated === true) {
      const transactionResult: string = String(txRes.meta?.TransactionResult || '');
      if (transactionResult !== 'tesSUCCESS') {
        throw new NodeOperationError(
          ctx.getNode(),
          `Transaction failed with ${transactionResult}`,
          {
            itemIndex,
            description: transactionResult.startsWith('tec')
              ? `The transaction was included in ledger ${txRes.ledger_index} and the fee was consumed. Hash: ${signed.hash}`
              : `Hash: ${signed.hash}`,
          },
        );
      }
      return {
        ...output,
        validated: true,
        status: 'validated',
        transactionResult,
        ledgerIndex: txRes.ledger_index,
        fee: txRes.Fee,
        meta: txRes.meta,
      };
    }
    if (txRes.error === 'txnNotFound' && txRes.searched_all === true) {
      throw new NodeOperationError(
        ctx.getNode(),
        'Transaction expired: it was not included in any ledger before LastLedgerSequence',
        { itemIndex, description: `Hash: ${signed.hash}, preliminary result: ${engineResult}` },
      );
    }
    await trustLineSleep(1000);
  }
  throw new NodeOperationError(
    ctx.getNode(),
    'Timed out waiting for transaction validation',
    { itemIndex, description: `Hash: ${signed.hash}, preliminary result: ${engineResult}. Check the transaction later with the "tx" method.` },
  );
}

function trustLineDecorateLine(line: any, account: string, ledger: any): any {
  return {
    account_owner: account,
    ...line,
    currency_readable: trustLineDecodeCurrency(String(line.currency)),
    ledger_index: ledger,
  };
}

export async function executeTrustLineOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = await this.getCredentials('xrplApi') as any;
  const url = trustLineResolveUrl(credentials);
  let walletCache: any = null;
  const getWallet = (): any => {
    if (!walletCache) walletCache = trustLineGetWallet(this, credentials);
    return walletCache;
  };

  for (let i = 0; i < items.length; i++) {
    try {
      switch (operation) {
        case 'create': {
          const wallet = getWallet();
          const account = trustLineWalletAddress(wallet);
          const currency = trustLineNormalizeCurrency(this, this.getNodeParameter('currency', i) as string, i);
          const issuer = trustLineValidateAddress(this, this.getNodeParameter('issuer', i) as string, 'Issuer', i);
          if (issuer === account) {
            throw new NodeOperationError(this.getNode(), 'Issuer must be different from the wallet account', { itemIndex: i });
          }
          const limit = trustLineValidateLimit(this, this.getNodeParameter('limitValue', i) as string, i);
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const fields = this.getNodeParameter('additionalFields', i, {}) as any;

          if (fields.setNoRipple && fields.clearNoRipple) {
            throw new NodeOperationError(this.getNode(), 'Set No Ripple and Clear No Ripple cannot both be enabled', { itemIndex: i });
          }
          if (fields.setFreeze && fields.clearFreeze) {
            throw new NodeOperationError(this.getNode(), 'Set Freeze and Clear Freeze cannot both be enabled', { itemIndex: i });
          }
          let flags = 0;
          if (fields.setAuth) flags |= TRUSTLINE_TF_SET_AUTH;
          if (fields.setNoRipple) flags |= TRUSTLINE_TF_SET_NO_RIPPLE;
          if (fields.clearNoRipple) flags |= TRUSTLINE_TF_CLEAR_NO_RIPPLE;
          if (fields.setFreeze) flags |= TRUSTLINE_TF_SET_FREEZE;
          if (fields.clearFreeze) flags |= TRUSTLINE_TF_CLEAR_FREEZE;

          const tx: Record<string, any> = {
            TransactionType: 'TrustSet',
            Account: account,
            LimitAmount: { currency, issuer, value: limit },
            Flags: flags,
          };
          if (fields.qualityIn !== undefined) tx.QualityIn = trustLineQuality(this, fields.qualityIn, i);
          if (fields.qualityOut !== undefined) tx.QualityOut = trustLineQuality(this, fields.qualityOut, i);
          const memos = trustLineBuildMemos(this.getNodeParameter('memos', i, {}));
          if (memos.length) tx.Memos = memos;

          const { currentLedger } = await trustLineAutofill(this, url, tx, fields.feeDrops as string, i);
          const result = await trustLineSignAndSubmit(
            this, url, wallet, tx, currentLedger, waitForValidation, Number(fields.validationTimeout ?? 30), i,
          );
          returnData.push({ json: { ...result, currency, currency_readable: trustLineDecodeCurrency(currency), issuer, limit }, pairedItem: { item: i } });
          break;
        }

        case 'update': {
          const wallet = getWallet();
          const account = trustLineWalletAddress(wallet);
          const currency = trustLineNormalizeCurrency(this, this.getNodeParameter('currency', i) as string, i);
          const issuer = trustLineValidateAddress(this, this.getNodeParameter('issuer', i) as string, 'Issuer', i);
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const flagList = this.getNodeParameter('flags', i, []) as string[];
          const fields = this.getNodeParameter('additionalFields', i, {}) as any;

          const has = (f: string): boolean => flagList.includes(f);
          if (has('setNoRipple') && has('clearNoRipple')) {
            throw new NodeOperationError(this.getNode(), 'Set No Ripple and Clear No Ripple cannot both be selected', { itemIndex: i });
          }
          if (has('setFreeze') && has('clearFreeze')) {
            throw new NodeOperationError(this.getNode(), 'Set Freeze and Clear Freeze cannot both be selected', { itemIndex: i });
          }
          if (has('setDeepFreeze') && has('clearDeepFreeze')) {
            throw new NodeOperationError(this.getNode(), 'Set Deep Freeze and Clear Deep Freeze cannot both be selected', { itemIndex: i });
          }

          let limitInput = String(this.getNodeParameter('limitValue', i, '') ?? '').trim();
          if (!limitInput) {
            const existing = await trustLineFindLine(this, url, account, issuer, currency, i);
            if (!existing) {
              throw new NodeOperationError(this.getNode(), `No existing trust line for ${trustLineDecodeCurrency(currency)} with ${issuer}. Provide a limit or use Create.`, { itemIndex: i });
            }
            limitInput = String(existing.limit);
          }
          const limit = trustLineValidateLimit(this, limitInput, i);

          let flags = 0;
          if (has('setAuth')) flags |= TRUSTLINE_TF_SET_AUTH;
          if (has('setNoRipple')) flags |= TRUSTLINE_TF_SET_NO_RIPPLE;
          if (has('clearNoRipple')) flags |= TRUSTLINE_TF_CLEAR_NO_RIPPLE;
          if (has('setFreeze')) flags |= TRUSTLINE_TF_SET_FREEZE;
          if (has('clearFreeze')) flags |= TRUSTLINE_TF_CLEAR_FREEZE;
          if (has('setDeepFreeze')) flags |= TRUSTLINE_TF_SET_DEEP_FREEZE;
          if (has('clearDeepFreeze')) flags |= TRUSTLINE_TF_CLEAR_DEEP_FREEZE;

          const tx: Record<string, any> = {
            TransactionType: 'TrustSet',
            Account: account,
            LimitAmount: { currency, issuer, value: limit },
            Flags: flags,
          };
          if (fields.qualityIn !== undefined) tx.QualityIn = trustLineQuality(this, fields.qualityIn, i);
          if (fields.qualityOut !== undefined) tx.QualityOut = trustLineQuality(this, fields.qualityOut, i);
          const memos = trustLineBuildMemos(this.getNodeParameter('memos', i, {}));
          if (memos.length) tx.Memos = memos;

          const { currentLedger } = await trustLineAutofill(this, url, tx, fields.feeDrops as string, i);
          const result = await trustLineSignAndSubmit(
            this, url, wallet, tx, currentLedger, waitForValidation, Number(fields.validationTimeout ?? 30), i,
          );
          returnData.push({ json: { ...result, currency, currency_readable: trustLineDecodeCurrency(currency), issuer, limit }, pairedItem: { item: i } });
          break;
        }

        case 'delete': {
          const wallet = getWallet();
          const account = trustLineWalletAddress(wallet);
          const currency = trustLineNormalizeCurrency(this, this.getNodeParameter('currency', i) as string, i);
          const issuer = trustLineValidateAddress(this, this.getNodeParameter('issuer', i) as string, 'Issuer', i);
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const opts = this.getNodeParameter('deleteOptions', i, {}) as any;
          const checkBalance = opts.checkBalance !== false;
          const resetToDefault = opts.resetToDefault !== false;

          let line: any;
          if (checkBalance || resetToDefault) {
            line = await trustLineFindLine(this, url, account, issuer, currency, i);
            if (checkBalance) {
              if (!line) {
                throw new NodeOperationError(this.getNode(), `Trust line for ${trustLineDecodeCurrency(currency)} with ${issuer} was not found`, { itemIndex: i });
              }
              if (Number(line.balance) !== 0) {
                throw new NodeOperationError(
                  this.getNode(),
                  `Cannot delete trust line: balance is ${line.balance}. The balance must be 0.`,
                  { itemIndex: i, description: 'Send or redeem the remaining tokens to the issuer first.' },
                );
              }
            }
          }

          const tx: Record<string, any> = {
            TransactionType: 'TrustSet',
            Account: account,
            LimitAmount: { currency, issuer, value: '0' },
            Flags: 0,
          };
          const memos = trustLineBuildMemos(this.getNodeParameter('memos', i, {}));
          if (memos.length) tx.Memos = memos;

          const { accountData, currentLedger } = await trustLineAutofill(this, url, tx, opts.feeDrops as string, i);

          if (resetToDefault) {
            const defaultRipple = (Number(accountData.Flags || 0) & TRUSTLINE_LSF_DEFAULT_RIPPLE) !== 0;
            const wantNoRipple = !defaultRipple;
            const currentNoRipple = line ? !!line.no_ripple : !wantNoRipple;
            let flags = 0;
            if (!line || currentNoRipple !== wantNoRipple) {
              flags |= wantNoRipple ? TRUSTLINE_TF_SET_NO_RIPPLE : TRUSTLINE_TF_CLEAR_NO_RIPPLE;
            }
            if (line && line.freeze) flags |= TRUSTLINE_TF_CLEAR_FREEZE;
            tx.Flags = flags;
            if (!line || Number(line.quality_in || 0) !== 0) tx.QualityIn = 0;
            if (!line || Number(line.quality_out || 0) !== 0) tx.QualityOut = 0;
          }

          const result = await trustLineSignAndSubmit(
            this, url, wallet, tx, currentLedger, waitForValidation, Number(opts.validationTimeout ?? 30), i,
          );
          returnData.push({
            json: { ...result, deleted: result.validated === true, currency, currency_readable: trustLineDecodeCurrency(currency), issuer },
            pairedItem: { item: i },
          });
          break;
        }

        case 'getAll': {
          const accountParam = String(this.getNodeParameter('account', i, '') ?? '').trim();
          const account = accountParam
            ? trustLineValidateAddress(this, accountParam, 'Account', i)
            : trustLineWalletAddress(getWallet());
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : (this.getNodeParameter('limit', i, 50) as number);
          const fields = this.getNodeParameter('additionalFields', i, {}) as any;
          const splitIntoItems = fields.splitIntoItems !== false;

          const params: Record<string, any> = {
            account,
            ...trustLineParseLedger(fields.ledgerIndex as string),
            limit: returnAll ? 400 : Math.min(Math.max(limit, 10), 400),
          };
          if (fields.peer) params.peer = trustLineValidateAddress(this, fields.peer as string, 'Peer', i);
          if (fields.marker !== undefined && fields.marker !== '' && fields.marker !== null) {
            let marker: any = fields.marker;
            if (typeof marker === 'string') {
              try { marker = JSON.parse(marker); } catch (error: any) { /* plain string marker */ }
            }
            params.marker = marker;
          }

          const lines: any[] = [];
          let lastMarker: any;
          let ledger: any;
          for (let page = 0; page < 1000; page++) {
            const res = await trustLineRpc(this, url, 'account_lines', params, i);
            ledger = res.ledger_index ?? res.ledger_current_index ?? ledger;
            if (Array.isArray(res.lines)) lines.push(...res.lines);
            lastMarker = res.marker;
            if (!res.marker) break;
            if (!returnAll && lines.length >= limit) break;
            params.marker = res.marker;
            if (res.ledger_index !== undefined) {
              delete params.ledger_hash;
              params.ledger_index = res.ledger_index;
            }
          }

          const finalLines = returnAll ? lines : lines.slice(0, limit);
          const decorated = finalLines.map((l: any) => trustLineDecorateLine(l, account, ledger));
          if (splitIntoItems) {
            for (const l of decorated) returnData.push({ json: l, pairedItem: { item: i } });
          } else {
            returnData.push({
              json: { account, ledger_index: ledger, count: decorated.length, lines: decorated, marker: lastMarker ?? null },
              pairedItem: { item: i },
            });
          }
          break;
        }

        case 'get': {
          const account1 = trustLineValidateAddress(this, this.getNodeParameter('account1', i) as string, 'Account 1', i);
          const account2 = trustLineValidateAddress(this, this.getNodeParameter('account2', i) as string, 'Account 2', i);
          if (account1 === account2) {
            throw new NodeOperationError(this.getNode(), 'Account 1 and Account 2 must be different', { itemIndex: i });
          }
          const currency = trustLineNormalizeCurrency(this, this.getNodeParameter('currency', i) as string, i);
          const ledgerParam = this.getNodeParameter('ledgerIndex', i, 'validated') as string;
          const res = await trustLineRpc(this, url, 'ledger_entry', {
            ripple_state: { accounts: [account1, account2], currency },
            ...trustLineParseLedger(ledgerParam),
          }, i);
          const node: any = res.node || {};
          const lowAccount: string = node.LowLimit?.issuer;
          const highAccount: string = node.HighLimit?.issuer;
          const rawBalance = Number(node.Balance?.value ?? 0);
          const account1Balance = account1 === lowAccount ? rawBalance : -rawBalance;
          returnData.push({
            json: {
              index: res.index,
              ledger_index: res.ledger_index ?? res.ledger_current_index,
              validated: res.validated,
              currency,
              currency_readable: trustLineDecodeCurrency(currency),
              lowAccount,
              highAccount,
              account1,
              account2,
              account1Balance: String(account1Balance),
              account1Limit: account1 === lowAccount ? node.LowLimit?.value : node.HighLimit?.value,
              account2Limit: account2 === lowAccount ? node.LowLimit?.value : node.HighLimit?.value,
              node,
            },
            pairedItem: { item: i },
          });
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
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

const XRPL_OFFER_RIPPLE_EPOCH_OFFSET = 946684800;

const XRPL_OFFER_FLAGS: Record<string, number> = {
  passive: 0x00010000,
  immediateOrCancel: 0x00020000,
  fillOrKill: 0x00040000,
  sell: 0x00080000,
};

const XRPL_OFFER_NETWORK_URLS: Record<string, string> = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  xrplCluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

interface XrplOfferContext {
  baseUrl: string;
  headers: Record<string, string>;
  credentials: any;
}

function xrplOfferResolveBaseUrl(credentials: any): string {
  const network = String(credentials?.network ?? credentials?.environment ?? '').trim();
  let url = '';
  if (network === 'custom') {
    url = String(credentials?.customUrl ?? credentials?.baseUrl ?? credentials?.url ?? '');
  } else if (credentials?.baseUrl) {
    url = String(credentials.baseUrl);
  } else if (network && XRPL_OFFER_NETWORK_URLS[network]) {
    url = XRPL_OFFER_NETWORK_URLS[network];
  } else if (credentials?.customUrl || credentials?.url) {
    url = String(credentials.customUrl ?? credentials.url);
  }
  url = url.trim();
  return url || XRPL_OFFER_NETWORK_URLS.mainnet;
}

function xrplOfferBuildHeaders(credentials: any): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (credentials?.apiKey) {
    const headerName = String(credentials.apiKeyHeader || 'Authorization');
    headers[headerName] =
      headerName.toLowerCase() === 'authorization' ? `Bearer ${credentials.apiKey}` : String(credentials.apiKey);
  }
  return headers;
}

async function xrplOfferSleep(ms: number): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function xrplOfferRippleTimeToIso(rippleTime: any): string | undefined {
  const n = Number(rippleTime);
  if (!Number.isFinite(n)) return undefined;
  return new Date((n + XRPL_OFFER_RIPPLE_EPOCH_OFFSET) * 1000).toISOString();
}

function xrplOfferTextToHex(text: string): string {
  return Buffer.from(text, 'utf8').toString('hex').toUpperCase();
}

function xrplOfferParseLedgerIndex(value: any): string | number {
  const v = String(value ?? '').trim();
  if (!v) return 'validated';
  if (/^\d+$/.test(v)) return Number(v);
  return v.toLowerCase();
}

async function xrplOfferRpc(
  this: IExecuteFunctions,
  ctx: XrplOfferContext,
  method: string,
  params: Record<string, any>,
  itemIndex: number,
  toleratedErrors: string[] = [],
): Promise<any> {
  const options: any = {
    method: 'POST',
    url: ctx.baseUrl,
    headers: ctx.headers,
    body: { method, params: [params] },
    json: true,
  };
  let response: any;
  try {
    response = (await this.helpers.httpRequest(options)) as any;
  } catch (error: any) {
    const body = error?.response?.body ?? error?.cause?.response?.body;
    const extra = body ? ` (${typeof body === 'string' ? body : JSON.stringify(body)})` : '';
    throw new NodeOperationError(this.getNode(), `XRPL request "${method}" failed: ${error.message}${extra}`, {
      itemIndex,
    });
  }
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(this.getNode(), `XRPL "${method}" returned a non-JSON response`, {
        itemIndex,
        description: error.message,
      });
    }
  }
  const result: any = response?.result ?? response;
  if (!result || typeof result !== 'object') {
    throw new NodeOperationError(this.getNode(), `XRPL "${method}" returned an empty response`, { itemIndex });
  }
  const topLevelError: any = response?.error;
  const isError =
    result.status === 'error' ||
    (result.error !== undefined && result.status !== 'success') ||
    (topLevelError !== undefined && topLevelError !== null && result === response);
  if (isError) {
    const code: string = String(
      result.error ?? (typeof topLevelError === 'object' ? topLevelError?.code : topLevelError) ?? 'unknownError',
    );
    if (toleratedErrors.includes(code)) {
      return { ...result, _toleratedError: code };
    }
    const message: string = String(
      result.error_message ??
        result.error_exception ??
        (typeof topLevelError === 'object' ? topLevelError?.message : undefined) ??
        code,
    );
    const err: any = new NodeOperationError(this.getNode(), `XRPL ${method} error: ${code} - ${message}`, {
      itemIndex,
      description: message,
    });
    err.xrplDetails = { method, error: code, error_code: result.error_code, error_message: message };
    throw err;
  }
  return result;
}

function xrplOfferGetWallet(this: IExecuteFunctions, credentials: any, itemIndex: number): Wallet {
  const seed = String(credentials?.seed ?? credentials?.secret ?? credentials?.familySeed ?? '').trim();
  if (!seed) {
    throw new NodeOperationError(
      this.getNode(),
      'A wallet seed is required in the XRPL credentials to sign transactions',
      { itemIndex },
    );
  }
  const opts: any = {};
  const algo = String(credentials?.algorithm ?? credentials?.keyType ?? '').toLowerCase();
  if (algo === 'ed25519') opts.algorithm = 'ed25519';
  if (algo === 'secp256k1' || algo === 'ecdsa-secp256k1') opts.algorithm = 'ecdsa-secp256k1';
  let wallet: Wallet;
  try {
    wallet = Wallet.fromSeed(seed, opts);
  } catch (error: any) {
    // Never include the seed in error output
    throw new NodeOperationError(this.getNode(), 'The wallet seed in the XRPL credentials is invalid', {
      itemIndex,
    });
  }
  const masterAddress = String(credentials?.address ?? credentials?.accountAddress ?? '').trim();
  if (masterAddress && masterAddress !== wallet.classicAddress) {
    if (!isValidClassicAddress(masterAddress)) {
      throw new NodeOperationError(this.getNode(), 'The account address in the XRPL credentials is invalid', {
        itemIndex,
      });
    }
    // Seed is a regular key for a different master account
    wallet = Wallet.fromSeed(seed, { ...opts, masterAddress });
  }
  return wallet;
}

function xrplOfferResolveAccount(
  this: IExecuteFunctions,
  credentials: any,
  value: any,
  itemIndex: number,
): string {
  let account = String(value ?? '').trim();
  if (!account) {
    account = String(credentials?.address ?? credentials?.accountAddress ?? '').trim();
  }
  if (!account && (credentials?.seed || credentials?.secret || credentials?.familySeed)) {
    account = xrplOfferGetWallet.call(this, credentials, itemIndex).classicAddress;
  }
  if (!account) {
    throw new NodeOperationError(
      this.getNode(),
      'No account specified and none could be derived from the credentials',
      { itemIndex },
    );
  }
  if (!isValidClassicAddress(account)) {
    throw new NodeOperationError(this.getNode(), `Invalid XRPL classic address: ${account}`, { itemIndex });
  }
  return account;
}

function xrplOfferNormalizeCurrency(
  this: IExecuteFunctions,
  currency: string,
  itemIndex: number,
  allowXrp: boolean,
): string {
  const c = String(currency ?? '').trim();
  if (!c) {
    throw new NodeOperationError(this.getNode(), 'Currency code is required', { itemIndex });
  }
  if (c.toUpperCase() === 'XRP') {
    if (allowXrp) return 'XRP';
    throw new NodeOperationError(
      this.getNode(),
      '"XRP" cannot be used as an issued currency code; select XRP as the amount type instead',
      { itemIndex },
    );
  }
  if (/^[0-9A-Fa-f]{40}$/.test(c)) return c.toUpperCase();
  if (c.length === 3) return c;
  const bytes = Buffer.from(c, 'utf8');
  if (bytes.length > 20) {
    throw new NodeOperationError(
      this.getNode(),
      `Currency "${c}" is too long: non-standard currency codes are limited to 20 bytes`,
      { itemIndex },
    );
  }
  return bytes.toString('hex').toUpperCase().padEnd(40, '0');
}

function xrplOfferBuildAmount(
  this: IExecuteFunctions,
  side: 'takerGets' | 'takerPays',
  itemIndex: number,
): any {
  const label = side === 'takerGets' ? 'Taker Gets' : 'Taker Pays';
  const type = this.getNodeParameter(`${side}Type`, itemIndex) as string;
  const rawValue = String(this.getNodeParameter(`${side}Value`, itemIndex, '') ?? '').trim();
  if (!rawValue) {
    throw new NodeOperationError(this.getNode(), `${label} amount is required`, { itemIndex });
  }
  if (type === 'xrp') {
    const unit = this.getNodeParameter(`${side}XrpUnit`, itemIndex, 'xrp') as string;
    let drops: string;
    if (unit === 'drops') {
      if (!/^\d+$/.test(rawValue)) {
        throw new NodeOperationError(this.getNode(), `${label} drops must be a positive integer`, { itemIndex });
      }
      drops = rawValue.replace(/^0+(?=\d)/, '');
    } else {
      try {
        drops = String(xrpToDrops(rawValue));
      } catch (error: any) {
        throw new NodeOperationError(this.getNode(), `Invalid ${label} XRP amount: ${error.message}`, {
          itemIndex,
        });
      }
    }
    if (/^0+$/.test(drops) || drops.startsWith('-')) {
      throw new NodeOperationError(this.getNode(), `${label} amount must be greater than zero`, { itemIndex });
    }
    return drops;
  }
  const currency = xrplOfferNormalizeCurrency.call(
    this,
    this.getNodeParameter(`${side}Currency`, itemIndex, '') as string,
    itemIndex,
    false,
  );
  const issuer = String(this.getNodeParameter(`${side}Issuer`, itemIndex, '') ?? '').trim();
  if (!isValidClassicAddress(issuer)) {
    throw new NodeOperationError(this.getNode(), `${label} issuer is not a valid classic address`, { itemIndex });
  }
  if (!/^\d*\.?\d+([eE][-+]?\d+)?$/.test(rawValue) || !(Number(rawValue) > 0)) {
    throw new NodeOperationError(this.getNode(), `${label} amount must be a positive decimal number`, {
      itemIndex,
    });
  }
  return { currency, issuer, value: rawValue };
}

function xrplOfferBuildMemos(this: IExecuteFunctions, itemIndex: number): any[] | undefined {
  const memosParam = this.getNodeParameter('memos', itemIndex, {}) as any;
  const list: any[] = Array.isArray(memosParam?.memo) ? memosParam.memo : [];
  const memos: any[] = [];
  for (const m of list) {
    const memo: any = {};
    if (m.memoData) {
      if (m.dataIsHex) {
        const hex = String(m.memoData).trim();
        if (!/^[0-9A-Fa-f]*$/.test(hex) || hex.length % 2 !== 0) {
          throw new NodeOperationError(this.getNode(), 'Memo Data is marked as hex but is not valid hex', {
            itemIndex,
          });
        }
        memo.MemoData = hex.toUpperCase();
      } else {
        memo.MemoData = xrplOfferTextToHex(String(m.memoData));
      }
    }
    if (m.memoType) memo.MemoType = xrplOfferTextToHex(String(m.memoType));
    if (m.memoFormat) memo.MemoFormat = xrplOfferTextToHex(String(m.memoFormat));
    if (Object.keys(memo).length > 0) memos.push({ Memo: memo });
  }
  return memos.length > 0 ? memos : undefined;
}

function xrplOfferToRippleTime(this: IExecuteFunctions, value: any, itemIndex: number): number {
  const ms = Date.parse(String(value));
  if (Number.isNaN(ms)) {
    throw new NodeOperationError(this.getNode(), `Invalid expiration date: ${value}`, { itemIndex });
  }
  const rippleTime = Math.floor(ms / 1000) - XRPL_OFFER_RIPPLE_EPOCH_OFFSET;
  if (rippleTime <= 0) {
    throw new NodeOperationError(this.getNode(), 'Expiration must be after 2000-01-01T00:00:00Z', { itemIndex });
  }
  return rippleTime;
}

function xrplOfferSummarizeMeta(meta: any, account: string, sequence: number, cancelledSequence?: number): any {
  const nodes: any[] = Array.isArray(meta?.AffectedNodes) ? meta.AffectedNodes : [];
  let createdOffer: any = null;
  let cancelledOffer: any = null;
  let counterpartyOffersTouched = 0;
  for (const node of nodes) {
    const created = node?.CreatedNode;
    const deleted = node?.DeletedNode;
    const modified = node?.ModifiedNode;
    if (created?.LedgerEntryType === 'Offer' && created?.NewFields?.Account === account) {
      createdOffer = { index: created.LedgerIndex, ...created.NewFields };
      if (createdOffer.Expiration !== undefined) {
        createdOffer.expiration_iso = xrplOfferRippleTimeToIso(createdOffer.Expiration);
      }
    }
    if (deleted?.LedgerEntryType === 'Offer') {
      const f = deleted.FinalFields ?? {};
      if (f.Account === account) {
        if (cancelledSequence !== undefined && Number(f.Sequence) === Number(cancelledSequence)) {
          cancelledOffer = { index: deleted.LedgerIndex, ...f };
        }
      } else {
        counterpartyOffersTouched++;
      }
    }
    if (modified?.LedgerEntryType === 'Offer' && modified?.FinalFields?.Account !== account) {
      counterpartyOffersTouched++;
    }
  }
  const summary: any = {
    offerCreated: createdOffer !== null,
    offerSequence: createdOffer !== null ? sequence : null,
    offer: createdOffer,
    counterpartyOffersTouched,
  };
  if (cancelledSequence !== undefined) {
    summary.offerCancelled = cancelledOffer !== null;
    summary.cancelledOffer = cancelledOffer;
  }
  return summary;
}

async function xrplOfferSubmitTransaction(
  this: IExecuteFunctions,
  ctx: XrplOfferContext,
  wallet: Wallet,
  tx: Record<string, any>,
  itemIndex: number,
  waitForValidation: boolean,
): Promise<any> {
  const txOptions = (this.getNodeParameter('transactionOptions', itemIndex, {}) || {}) as any;
  const maxFeeDrops =
    txOptions.maxFeeDrops !== undefined && txOptions.maxFeeDrops !== '' ? Number(txOptions.maxFeeDrops) : 2000000;
  const timeoutSeconds =
    txOptions.validationTimeout !== undefined && txOptions.validationTimeout !== ''
      ? Number(txOptions.validationTimeout)
      : 30;
  const ledgerOffset =
    txOptions.lastLedgerOffset !== undefined && txOptions.lastLedgerOffset !== ''
      ? Number(txOptions.lastLedgerOffset)
      : 20;

  const account = wallet.classicAddress;
  const prepared: Record<string, any> = { ...tx, Account: account };
  if (prepared.Flags === undefined) prepared.Flags = 0;

  // Network info (validated ledger + network ID)
  const serverInfo = (await xrplOfferRpc.call(this, ctx, 'server_info', {}, itemIndex)) as any;
  const info: any = serverInfo?.info ?? {};
  let validatedSeq = Number(info?.validated_ledger?.seq);
  if (info?.network_id !== undefined && Number(info.network_id) > 1024) {
    prepared.NetworkID = Number(info.network_id);
  }
  if (!Number.isFinite(validatedSeq)) {
    const ledger = (await xrplOfferRpc.call(this, ctx, 'ledger', { ledger_index: 'validated' }, itemIndex)) as any;
    validatedSeq = Number(ledger?.ledger_index ?? ledger?.ledger?.ledger_index);
  }
  if (!Number.isFinite(validatedSeq)) {
    throw new NodeOperationError(this.getNode(), 'Could not determine the latest validated ledger', { itemIndex });
  }

  // Sequence
  const accountInfo = (await xrplOfferRpc.call(
    this,
    ctx,
    'account_info',
    { account, ledger_index: 'current' },
    itemIndex,
    ['actNotFound'],
  )) as any;
  if (accountInfo._toleratedError) {
    throw new NodeOperationError(
      this.getNode(),
      `Account ${account} was not found on the ledger. Fund it with at least the base reserve before transacting.`,
      { itemIndex },
    );
  }
  prepared.Sequence = Number(accountInfo?.account_data?.Sequence);

  // Fee
  if (txOptions.fee !== undefined && String(txOptions.fee).trim() !== '') {
    const fixedFee = String(txOptions.fee).trim();
    if (!/^\d+$/.test(fixedFee)) {
      throw new NodeOperationError(this.getNode(), 'Fixed Fee must be an integer number of drops', { itemIndex });
    }
    prepared.Fee = fixedFee;
  } else {
    const feeResult = (await xrplOfferRpc.call(this, ctx, 'fee', {}, itemIndex)) as any;
    const drops: any = feeResult?.drops ?? {};
    let fee = Math.max(
      Number(drops.base_fee ?? 10) || 10,
      Number(drops.open_ledger_fee ?? 0) || 0,
      Number(drops.minimum_fee ?? 0) || 0,
    );
    if (!Number.isFinite(fee) || fee <= 0) fee = 12;
    if (maxFeeDrops > 0 && fee > maxFeeDrops) fee = maxFeeDrops;
    prepared.Fee = String(Math.ceil(fee));
  }

  prepared.LastLedgerSequence = validatedSeq + ledgerOffset;

  // Local signing — the seed never leaves this process
  let signed: { tx_blob: string; hash: string };
  try {
    signed = wallet.sign(prepared as any) as any;
  } catch (error: any) {
    throw new NodeOperationError(this.getNode(), `Failed to sign transaction: ${error.message}`, { itemIndex });
  }

  const submitResult = (await xrplOfferRpc.call(this, ctx, 'submit', { tx_blob: signed.tx_blob }, itemIndex)) as any;
  const engineResult = String(submitResult?.engine_result ?? '');
  const hash = String(submitResult?.tx_json?.hash ?? signed.hash);

  const base: any = {
    hash,
    account,
    transactionType: prepared.TransactionType,
    sequence: prepared.Sequence,
    fee: prepared.Fee,
    lastLedgerSequence: prepared.LastLedgerSequence,
    engine_result: engineResult,
    engine_result_code: submitResult?.engine_result_code,
    engine_result_message: submitResult?.engine_result_message,
    accepted: submitResult?.accepted,
    applied: submitResult?.applied,
    broadcast: submitResult?.broadcast,
    queued: submitResult?.queued,
    kept: submitResult?.kept,
  };

  if (/^(tem|tef|tel)/.test(engineResult)) {
    const err: any = new NodeOperationError(
      this.getNode(),
      `Transaction was rejected: ${engineResult} - ${submitResult?.engine_result_message ?? ''}`,
      {
        itemIndex,
        description: 'tem*/tef*/tel* results are not applied to the ledger and no fee was charged.',
      },
    );
    err.xrplDetails = { ...base, status: 'rejected', validated: false };
    throw err;
  }

  if (!waitForValidation) {
    return {
      ...base,
      status: 'submitted',
      validated: false,
      note: 'engine_result is preliminary; the final result is only known once the transaction is validated',
      tx_json: submitResult?.tx_json,
    };
  }

  const deadline = Date.now() + Math.max(1, timeoutSeconds) * 1000;
  for (;;) {
    const txResult = (await xrplOfferRpc.call(
      this,
      ctx,
      'tx',
      {
        transaction: hash,
        binary: false,
        min_ledger: validatedSeq,
        max_ledger: prepared.LastLedgerSequence,
      },
      itemIndex,
      ['txnNotFound'],
    )) as any;

    if (txResult._toleratedError) {
      if (txResult.searched_all === true) {
        const err: any = new NodeOperationError(
          this.getNode(),
          `Transaction ${hash} expired: not included in any ledger up to LastLedgerSequence ${prepared.LastLedgerSequence}`,
          { itemIndex, description: 'The transaction was not applied and no fee was charged.' },
        );
        err.xrplDetails = { ...base, status: 'expired', validated: false };
        throw err;
      }
    } else if (txResult.validated === true) {
      const meta: any = txResult.meta && typeof txResult.meta === 'object' ? txResult.meta : {};
      const transactionResult = meta.TransactionResult;
      const output: any = {
        ...base,
        status: transactionResult === 'tesSUCCESS' ? 'success' : 'failed',
        validated: true,
        transactionResult,
        ledger_index: txResult.ledger_index,
        date: txResult.date,
        close_time_iso: txResult.close_time_iso ?? xrplOfferRippleTimeToIso(txResult.date),
        tx_json: txResult.tx_json ?? undefined,
        meta,
      };
      if (transactionResult !== 'tesSUCCESS') {
        const isTec = String(transactionResult ?? '').startsWith('tec');
        const err: any = new NodeOperationError(
          this.getNode(),
          `Transaction ${hash} failed with ${transactionResult}`,
          {
            itemIndex,
            description: isTec
              ? 'The transaction was included in a validated ledger and the fee was consumed, but it did not succeed.'
              : 'The transaction did not succeed.',
          },
        );
        err.xrplDetails = output;
        throw err;
      }
      return output;
    }

    if (Date.now() >= deadline) {
      return {
        ...base,
        status: 'pending',
        validated: false,
        timedOut: true,
        note: `Not validated within ${timeoutSeconds}s; check the hash later with the transaction lookup`,
      };
    }
    await xrplOfferSleep(1000);
  }
}

export async function executeOfferOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = (await this.getCredentials('xrplApi')) as any;
  const ctx: XrplOfferContext = {
    baseUrl: xrplOfferResolveBaseUrl(credentials),
    headers: xrplOfferBuildHeaders(credentials),
    credentials,
  };

  let cachedWallet: Wallet | undefined;
  const getWallet = (itemIndex: number): Wallet => {
    if (!cachedWallet) {
      cachedWallet = xrplOfferGetWallet.call(this, credentials, itemIndex);
    }
    return cachedWallet;
  };

  for (let i = 0; i < items.length; i++) {
    try {
      const results: any[] = [];

      switch (operation) {
        case 'create': {
          const wallet = getWallet(i);
          const takerGets = xrplOfferBuildAmount.call(this, 'takerGets', i);
          const takerPays = xrplOfferBuildAmount.call(this, 'takerPays', i);
          if (typeof takerGets === 'string' && typeof takerPays === 'string') {
            throw new NodeOperationError(this.getNode(), 'An offer cannot trade XRP for XRP', { itemIndex: i });
          }
          const opts = (this.getNodeParameter('createOptions', i, {}) || {}) as any;
          if (opts.immediateOrCancel && opts.fillOrKill) {
            throw new NodeOperationError(
              this.getNode(),
              'Immediate or Cancel and Fill or Kill cannot be used together',
              { itemIndex: i },
            );
          }
          let flags = 0;
          for (const key of ['passive', 'immediateOrCancel', 'fillOrKill', 'sell']) {
            if (opts[key]) flags |= XRPL_OFFER_FLAGS[key];
          }
          const tx: any = {
            TransactionType: 'OfferCreate',
            TakerGets: takerGets,
            TakerPays: takerPays,
            Flags: flags,
          };
          if (opts.expiration) tx.Expiration = xrplOfferToRippleTime.call(this, opts.expiration, i);
          const memos = xrplOfferBuildMemos.call(this, i);
          if (memos) tx.Memos = memos;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const submitted = (await xrplOfferSubmitTransaction.call(
            this,
            ctx,
            wallet,
            tx,
            i,
            waitForValidation,
          )) as any;
          if (submitted.validated && submitted.meta) {
            Object.assign(submitted, xrplOfferSummarizeMeta(submitted.meta, submitted.account, submitted.sequence));
          }
          results.push(submitted);
          break;
        }

        case 'update': {
          const wallet = getWallet(i);
          const offerSequence = Number(this.getNodeParameter('offerSequence', i));
          if (!Number.isInteger(offerSequence) || offerSequence <= 0) {
            throw new NodeOperationError(this.getNode(), 'Offer Sequence must be a positive integer', {
              itemIndex: i,
            });
          }
          const takerGets = xrplOfferBuildAmount.call(this, 'takerGets', i);
          const takerPays = xrplOfferBuildAmount.call(this, 'takerPays', i);
          if (typeof takerGets === 'string' && typeof takerPays === 'string') {
            throw new NodeOperationError(this.getNode(), 'An offer cannot trade XRP for XRP', { itemIndex: i });
          }
          const opts = (this.getNodeParameter('updateOptions', i, {}) || {}) as any;
          const flagList: string[] = Array.isArray(opts.flags) ? opts.flags : [];
          if (flagList.includes('immediateOrCancel') && flagList.includes('fillOrKill')) {
            throw new NodeOperationError(
              this.getNode(),
              'Immediate or Cancel and Fill or Kill cannot be used together',
              { itemIndex: i },
            );
          }
          let flags = 0;
          for (const f of flagList) {
            if (XRPL_OFFER_FLAGS[f] !== undefined) flags |= XRPL_OFFER_FLAGS[f];
          }
          const tx: any = {
            TransactionType: 'OfferCreate',
            TakerGets: takerGets,
            TakerPays: takerPays,
            OfferSequence: offerSequence,
            Flags: flags,
          };
          if (opts.expiration) tx.Expiration = xrplOfferToRippleTime.call(this, opts.expiration, i);
          const memos = xrplOfferBuildMemos.call(this, i);
          if (memos) tx.Memos = memos;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const submitted = (await xrplOfferSubmitTransaction.call(
            this,
            ctx,
            wallet,
            tx,
            i,
            waitForValidation,
          )) as any;
          submitted.replacedOfferSequence = offerSequence;
          if (submitted.validated && submitted.meta) {
            Object.assign(
              submitted,
              xrplOfferSummarizeMeta(submitted.meta, submitted.account, submitted.sequence, offerSequence),
            );
          }
          results.push(submitted);
          break;
        }

        case 'delete': {
          const wallet = getWallet(i);
          const offerSequence = Number(this.getNodeParameter('offerSequence', i));
          if (!Number.isInteger(offerSequence) || offerSequence <= 0) {
            throw new NodeOperationError(this.getNode(), 'Offer Sequence must be a positive integer', {
              itemIndex: i,
            });
          }
          const tx: any = { TransactionType: 'OfferCancel', OfferSequence: offerSequence, Flags: 0 };
          const memos = xrplOfferBuildMemos.call(this, i);
          if (memos) tx.Memos = memos;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const submitted = (await xrplOfferSubmitTransaction.call(
            this,
            ctx,
            wallet,
            tx,
            i,
            waitForValidation,
          )) as any;
          submitted.offerSequence = offerSequence;
          if (submitted.validated && submitted.meta) {
            const summary = xrplOfferSummarizeMeta(
              submitted.meta,
              submitted.account,
              submitted.sequence,
              offerSequence,
            );
            submitted.offerCancelled = summary.offerCancelled;
            submitted.cancelledOffer = summary.cancelledOffer;
            if (!summary.offerCancelled) {
              submitted.note =
                'OfferCancel succeeded but no matching offer was removed (it may have already been filled, expired or cancelled)';
            }
          }
          results.push(submitted);
          break;
        }

        case 'get': {
          const lookupBy = this.getNodeParameter('lookupBy', i, 'ownerAndSequence') as string;
          const ledgerIndex = xrplOfferParseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated'));
          const params: any = { ledger_index: ledgerIndex, binary: false };
          if (lookupBy === 'ledgerObjectId') {
            const index = String(this.getNodeParameter('index', i, '') ?? '').trim();
            if (!/^[0-9A-Fa-f]{64}$/.test(index)) {
              throw new NodeOperationError(this.getNode(), 'Ledger Object ID must be a 64-character hex string', {
                itemIndex: i,
              });
            }
            params.offer = index.toUpperCase();
          } else {
            const account = xrplOfferResolveAccount.call(
              this,
              credentials,
              this.getNodeParameter('account', i, ''),
              i,
            );
            const seq = Number(this.getNodeParameter('seq', i));
            if (!Number.isInteger(seq) || seq <= 0) {
              throw new NodeOperationError(this.getNode(), 'Sequence must be a positive integer', { itemIndex: i });
            }
            params.offer = { account, seq };
          }
          const res = (await xrplOfferRpc.call(this, ctx, 'ledger_entry', params, i)) as any;
          const node: any = res?.node ?? {};
          const out: any = {
            ...node,
            index: res?.index ?? node.index,
            ledger_index: res?.ledger_index ?? res?.ledger_current_index,
            validated: res?.validated,
          };
          if (node.Expiration !== undefined) out.expiration_iso = xrplOfferRippleTimeToIso(node.Expiration);
          results.push(out);
          break;
        }

        case 'getAll': {
          const account = xrplOfferResolveAccount.call(
            this,
            credentials,
            this.getNodeParameter('account', i, ''),
            i,
          );
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = Number(this.getNodeParameter('limit', i, 50));
          const opts = (this.getNodeParameter('getAllOptions', i, {}) || {}) as any;
          const splitIntoItems = opts.splitIntoItems !== undefined ? Boolean(opts.splitIntoItems) : true;
          const params: any = {
            account,
            ledger_index: xrplOfferParseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated')),
          };
          if (!returnAll && opts.marker) {
            const m = String(opts.marker).trim();
            if (m.startsWith('{') || m.startsWith('[')) {
              try {
                params.marker = JSON.parse(m);
              } catch (error: any) {
                params.marker = m;
              }
            } else {
              params.marker = m;
            }
          }

          let offers: any[] = [];
          let marker: any;
          let lastRes: any = {};
          let previousMarker = '';
          let pages = 0;
          do {
            params.limit = returnAll ? 400 : limit;
            const res = (await xrplOfferRpc.call(this, ctx, 'account_offers', params, i)) as any;
            lastRes = res;
            offers = offers.concat(Array.isArray(res?.offers) ? res.offers : []);
            marker = res?.marker;
            pages++;
            if (returnAll && marker !== undefined) {
              const markerKey = JSON.stringify(marker);
              if (markerKey === previousMarker || pages > 10000) break;
              previousMarker = markerKey;
              // Markers must be reused with the same ledger — pin the ledger from the first page
              const pinned = res?.ledger_index ?? res?.ledger_current_index;
              if (pinned !== undefined) params.ledger_index = pinned;
              params.marker = marker;
            }
          } while (returnAll && marker !== undefined);

          if (!returnAll) offers = offers.slice(0, limit);
          const ledgerIdx = lastRes?.ledger_index ?? lastRes?.ledger_current_index;
          const enriched = offers.map((o: any) => {
            const item: any = { account, ...o, ledger_index: ledgerIdx };
            if (o?.expiration !== undefined) item.expiration_iso = xrplOfferRippleTimeToIso(o.expiration);
            return item;
          });

          if (splitIntoItems) {
            results.push(...enriched);
          } else {
            results.push({
              account,
              ledger_index: ledgerIdx,
              validated: lastRes?.validated,
              count: enriched.length,
              offers: enriched,
              marker: returnAll ? undefined : marker,
            });
          }
          break;
        }

        case 'getOrderBook': {
          const buildSide = (currencyParam: string, issuerParam: string): any => {
            const currency = xrplOfferNormalizeCurrency.call(
              this,
              this.getNodeParameter(currencyParam, i, '') as string,
              i,
              true,
            );
            const issuer = String(this.getNodeParameter(issuerParam, i, '') ?? '').trim();
            if (currency === 'XRP') {
              if (issuer) {
                throw new NodeOperationError(this.getNode(), 'XRP must not have an issuer', { itemIndex: i });
              }
              return { currency: 'XRP' };
            }
            if (!isValidClassicAddress(issuer)) {
              throw new NodeOperationError(
                this.getNode(),
                `A valid issuer address is required for currency ${currency}`,
                { itemIndex: i },
              );
            }
            return { currency, issuer };
          };
          const takerGets = buildSide('bookGetsCurrency', 'bookGetsIssuer');
          const takerPays = buildSide('bookPaysCurrency', 'bookPaysIssuer');
          const opts = (this.getNodeParameter('orderBookOptions', i, {}) || {}) as any;
          const params: any = {
            taker_gets: takerGets,
            taker_pays: takerPays,
            ledger_index: xrplOfferParseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated')),
            limit: Number(this.getNodeParameter('limit', i, 50)),
          };
          if (opts.taker) {
            const taker = String(opts.taker).trim();
            if (!isValidClassicAddress(taker)) {
              throw new NodeOperationError(this.getNode(), 'Taker must be a valid classic address', {
                itemIndex: i,
              });
            }
            params.taker = taker;
          }
          const res = (await xrplOfferRpc.call(this, ctx, 'book_offers', params, i)) as any;
          const offers: any[] = Array.isArray(res?.offers) ? res.offers : [];
          const ledgerIdx = res?.ledger_index ?? res?.ledger_current_index;
          if (opts.splitIntoItems) {
            for (const o of offers) {
              const item: any = { ...o, ledger_index: ledgerIdx };
              if (o?.Expiration !== undefined) item.expiration_iso = xrplOfferRippleTimeToIso(o.Expiration);
              results.push(item);
            }
          } else {
            results.push({
              taker_gets: takerGets,
              taker_pays: takerPays,
              ledger_index: ledgerIdx,
              validated: res?.validated,
              count: offers.length,
              offers,
            });
          }
          break;
        }

        case 'getBookChanges': {
          const specifier = this.getNodeParameter('ledgerSpecifier', i, 'index') as string;
          const params: any = {};
          if (specifier === 'hash') {
            const ledgerHash = String(this.getNodeParameter('ledgerHash', i, '') ?? '').trim();
            if (!/^[0-9A-Fa-f]{64}$/.test(ledgerHash)) {
              throw new NodeOperationError(this.getNode(), 'Ledger Hash must be a 64-character hex string', {
                itemIndex: i,
              });
            }
            params.ledger_hash = ledgerHash.toUpperCase();
          } else {
            params.ledger_index = xrplOfferParseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated'));
          }
          const res = (await xrplOfferRpc.call(this, ctx, 'book_changes', params, i)) as any;
          const out: any = { ...res };
          delete out.status;
          if (res?.ledger_time !== undefined) out.ledger_time_iso = xrplOfferRippleTimeToIso(res.ledger_time);
          results.push(out);
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
      }

      for (const r of results) {
        returnData.push({ json: r, pairedItem: { item: i } });
      }
    } catch (error: any) {
      if (this.continueOnFail()) {
        const json: any = { error: error.message };
        if (error.description) json.description = error.description;
        if (error.xrplDetails) json.details = error.xrplDetails;
        returnData.push({ json, pairedItem: { item: i } });
      } else {
        throw error;
      }
    }
  }

  return returnData;
}

const NFTOKEN_RIPPLE_EPOCH_OFFSET = 946684800;

const NFTOKEN_CLIO_ONLY_METHODS: string[] = ['nft_info', 'nft_history', 'nfts_by_issuer'];

const NFTOKEN_NETWORK_URLS: Record<string, string> = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  xrplCluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const NFTOKEN_FLAGS = {
  tfBurnable: 0x00000001,
  tfOnlyXRP: 0x00000002,
  tfTransferable: 0x00000008,
  tfMutable: 0x00000010,
  tfSellNFToken: 0x00000001,
};

function nftResolveBaseUrl(credentials: any): string {
  const custom: string | undefined = credentials?.customUrl || credentials?.customBaseUrl;
  const network: string | undefined = credentials?.network || credentials?.environment;
  let url: string | undefined;
  if (network === 'custom' && custom) {
    url = custom;
  } else if (credentials?.baseUrl) {
    url = credentials.baseUrl;
  } else if (network && NFTOKEN_NETWORK_URLS[network]) {
    url = NFTOKEN_NETWORK_URLS[network];
  } else if (custom) {
    url = custom;
  }
  return String(url || 'https://s1.ripple.com:51234/').trim();
}

function nftGetWallet(ctx: IExecuteFunctions, credentials: any): any {
  const seed: string | undefined =
    credentials?.seed || credentials?.secret || credentials?.walletSeed || credentials?.familySeed;
  if (!seed) {
    throw new NodeOperationError(
      ctx.getNode(),
      'No wallet seed configured in the XRPL credentials. A seed is required to sign transactions.',
    );
  }
  try {
    const opts: any = {};
    if (credentials?.masterAddress) opts.masterAddress = String(credentials.masterAddress).trim();
    if (credentials?.algorithm) {
      const algo = String(credentials.algorithm);
      opts.algorithm = algo === 'secp256k1' ? 'ecdsa-secp256k1' : algo;
    }
    return XrplNFTokenWallet.fromSeed(String(seed).trim(), opts) as any;
  } catch (error: any) {
    // Never include the seed in the error message
    throw new NodeOperationError(
      ctx.getNode(),
      'Invalid wallet seed or key settings in the XRPL credentials (seed value hidden for security).',
    );
  }
}

async function nftXrplRpc(
  ctx: IExecuteFunctions,
  baseUrl: string,
  method: string,
  params: Record<string, any>,
  allowedErrors: string[] = [],
): Promise<any> {
  const options: any = {
    method: 'POST',
    url: baseUrl,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: { method, params: [params] },
    json: true,
  };
  let response: any;
  try {
    response = (await ctx.helpers.httpRequest(options)) as any;
  } catch (error: any) {
    const bodyResult = error?.response?.body?.result ?? error?.cause?.response?.body?.result;
    if (bodyResult && bodyResult.error) {
      response = { result: bodyResult };
    } else {
      throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" failed: ${error.message}`);
    }
  }
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" returned a non-JSON response`);
    }
  }
  const result: any = response?.result ?? response;
  if (!result || typeof result !== 'object') {
    throw new NodeOperationError(ctx.getNode(), `XRPL request "${method}" returned an empty response`);
  }
  if (result.status === 'error' || result.error) {
    if (result.error && allowedErrors.includes(result.error)) {
      return result;
    }
    let message = `XRPL error in "${method}": ${result.error || 'unknown'}${
      result.error_message ? ' - ' + result.error_message : ''
    }`;
    let description: string | undefined;
    if (result.error === 'unknownCmd' && NFTOKEN_CLIO_ONLY_METHODS.includes(method)) {
      description = `"${method}" is only available on Clio servers (e.g. s1/s2.ripple.com or xrplcluster.com). Point the credentials at a Clio-backed endpoint.`;
    } else if (result.error === 'actNotFound') {
      description = 'The account does not exist on this network. New accounts must be funded with at least the base reserve in XRP.';
    } else if (result.error === 'objectNotFound') {
      description = 'The requested ledger object (NFT or offer) was not found in the selected ledger.';
    } else if (result.error === 'lgrNotFound') {
      description = 'The requested ledger is not available on this server. Try "validated" or a full-history server.';
    }
    if (result.error) message = message.trim();
    throw new NodeOperationError(ctx.getNode(), message, description ? { description } : undefined);
  }
  return result;
}

function nftToHex(value: string): string {
  return Buffer.from(String(value), 'utf8').toString('hex').toUpperCase();
}

function nftEncodeUri(uri: string, format: string): string {
  const raw = String(uri ?? '').trim();
  let hex: string;
  if (format === 'hex') {
    const clean = raw.replace(/^0x/i, '');
    if (!/^[0-9A-Fa-f]*$/.test(clean) || clean.length % 2 !== 0) {
      throw new Error('URI is marked as hex but is not a valid even-length hexadecimal string');
    }
    hex = clean.toUpperCase();
  } else {
    hex = nftToHex(raw);
  }
  if (hex.length > 512) {
    throw new Error('URI exceeds the maximum length of 256 bytes');
  }
  return hex;
}

function nftNormalizeCurrency(code: string): string {
  const c = String(code ?? '').trim();
  if (!c) throw new Error('Currency code is required for issued-currency amounts');
  if (/^[0-9A-Fa-f]{40}$/.test(c)) return c.toUpperCase();
  if (c.toUpperCase() === 'XRP') {
    throw new Error('"XRP" is not a valid issued-currency code. Use the XRP or Drops amount type instead.');
  }
  if (c.length === 3) return c;
  const hex = nftToHex(c);
  if (hex.length > 40) {
    throw new Error(`Currency code "${c}" is too long (max 20 bytes when converted to hex)`);
  }
  return hex.padEnd(40, '0');
}

function nftXrpToDrops(xrp: string): string {
  const s = String(xrp ?? '').trim();
  if (!/^\d+(\.\d{1,6})?$/.test(s)) {
    throw new Error(`Invalid XRP amount "${s}". Use a positive number with at most 6 decimal places.`);
  }
  const [whole, frac = ''] = s.split('.');
  const drops = (whole + frac.padEnd(6, '0')).replace(/^0+(?=\d)/, '');
  return drops;
}

function nftDropsToXrp(drops: string): string {
  const s = String(drops ?? '0').trim();
  if (!/^\d+$/.test(s)) return s;
  const padded = s.padStart(7, '0');
  const whole = padded.slice(0, -6).replace(/^0+(?=\d)/, '');
  const frac = padded.slice(-6).replace(/0+$/, '');
  return frac ? `${whole}.${frac}` : whole;
}

function nftBuildAmount(type: string, value: string, currency: string, issuer: string): any {
  const v = String(value ?? '').trim();
  switch (type) {
    case 'xrp':
      return nftXrpToDrops(v);
    case 'drops':
      if (!/^\d+$/.test(v)) throw new Error(`Invalid drops amount "${v}". Drops must be a whole number.`);
      return v.replace(/^0+(?=\d)/, '');
    case 'issued': {
      if (!/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(v)) throw new Error(`Invalid issued-currency amount "${v}"`);
      const iss = String(issuer ?? '').trim();
      if (!iss) throw new Error('Issuer is required for issued-currency amounts');
      return { currency: nftNormalizeCurrency(currency), issuer: iss, value: v };
    }
    default:
      throw new Error(`Unsupported amount type "${type}"`);
  }
}

function nftToRippleTime(value: string): number {
  const ms = new Date(value).getTime();
  if (isNaN(ms)) throw new Error(`Invalid date "${value}"`);
  const rippleTime = Math.floor(ms / 1000) - NFTOKEN_RIPPLE_EPOCH_OFFSET;
  if (rippleTime <= 0) throw new Error('Expiration must be after 2000-01-01T00:00:00Z');
  return rippleTime;
}

function nftLedgerSelector(value: string): Record<string, any> {
  const v = String(value ?? '').trim() || 'validated';
  if (/^\d+$/.test(v)) return { ledger_index: Number(v) };
  if (/^[0-9A-Fa-f]{64}$/.test(v)) return { ledger_hash: v.toUpperCase() };
  if (['validated', 'current', 'closed'].includes(v)) return { ledger_index: v };
  throw new Error(`Invalid ledger "${v}". Use validated, current, closed, a ledger index or a ledger hash.`);
}

function nftParseMarker(marker: string): any {
  const m = String(marker ?? '').trim();
  if (m.startsWith('{') || m.startsWith('[')) {
    try {
      return JSON.parse(m);
    } catch (error: any) {
      return m;
    }
  }
  return m;
}

function nftValidateId(id: string, label: string): string {
  const v = String(id ?? '').trim();
  if (!/^[0-9A-Fa-f]{64}$/.test(v)) {
    throw new Error(`${label} must be a 64-character hexadecimal string`);
  }
  return v.toUpperCase();
}

function nftBuildMemos(memosParam: any): any[] {
  const list: any[] = Array.isArray(memosParam?.memo) ? memosParam.memo : [];
  const memos: any[] = [];
  for (const m of list) {
    const memo: Record<string, string> = {};
    if (m?.memoType) memo.MemoType = nftToHex(m.memoType);
    if (m?.memoData) memo.MemoData = nftToHex(m.memoData);
    if (m?.memoFormat) memo.MemoFormat = nftToHex(m.memoFormat);
    if (Object.keys(memo).length) memos.push({ Memo: memo });
  }
  return memos;
}

async function nftSleep(ms: number): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function nftGetValidatedLedgerIndex(ctx: IExecuteFunctions, baseUrl: string): Promise<number> {
  const res = await nftXrplRpc(ctx, baseUrl, 'ledger', { ledger_index: 'validated' });
  const idx = Number(res?.ledger_index ?? res?.ledger?.ledger_index);
  if (!Number.isFinite(idx) || idx <= 0) {
    throw new NodeOperationError(ctx.getNode(), 'Could not determine the latest validated ledger index');
  }
  return idx;
}

async function nftSubmitTransaction(
  ctx: IExecuteFunctions,
  baseUrl: string,
  wallet: any,
  tx: Record<string, any>,
  waitForValidation: boolean,
  txOptions: Record<string, any>,
): Promise<any> {
  const account: string = wallet.classicAddress || wallet.address;
  const prepared: Record<string, any> = { ...tx, Account: account };

  const memos = nftBuildMemos(txOptions.memos);
  if (memos.length) prepared.Memos = memos;

  const networkId = Number(txOptions.networkId ?? 0);
  if (Number.isFinite(networkId) && networkId > 1024) prepared.NetworkID = networkId;

  // Autofill: Sequence
  const accountInfo = await nftXrplRpc(ctx, baseUrl, 'account_info', { account, ledger_index: 'current' });
  const sequence = accountInfo?.account_data?.Sequence;
  if (typeof sequence !== 'number') {
    throw new NodeOperationError(ctx.getNode(), `Could not determine the Sequence for account ${account}`);
  }
  prepared.Sequence = sequence;

  // Autofill: Fee
  const fixedFee = Number(txOptions.fee ?? 0);
  if (Number.isFinite(fixedFee) && fixedFee > 0) {
    prepared.Fee = String(Math.ceil(fixedFee));
  } else {
    const feeRes = await nftXrplRpc(ctx, baseUrl, 'fee', {});
    const d: any = feeRes?.drops ?? {};
    const baseFee = Number(d.base_fee) || 10;
    const openFee = Number(d.open_ledger_fee) || 0;
    const minFee = Number(d.minimum_fee) || 0;
    const maxFee = Number(txOptions.maxFee ?? 100000) || 100000;
    let fee = Math.max(baseFee, openFee, minFee);
    fee = Math.max(Math.min(fee, maxFee), baseFee);
    prepared.Fee = String(Math.ceil(fee));
  }

  // Autofill: LastLedgerSequence
  const offset = Number(txOptions.lastLedgerOffset ?? 20) || 20;
  const validatedIndex = await nftGetValidatedLedgerIndex(ctx, baseUrl);
  prepared.LastLedgerSequence = validatedIndex + offset;

  // Sign locally
  let signed: any;
  try {
    signed = wallet.sign(prepared as any) as any;
  } catch (error: any) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Failed to sign ${String(tx.TransactionType)} transaction: ${error.message}`,
    );
  }
  const hash: string = signed.hash;

  // Submit
  const submitRes = await nftXrplRpc(ctx, baseUrl, 'submit', { tx_blob: signed.tx_blob, fail_hard: false });
  const engineResult: string = submitRes.engine_result ?? '';
  const engineResultMessage: string = submitRes.engine_result_message ?? '';

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `${String(tx.TransactionType)} was not applied: ${engineResult}${engineResultMessage ? ' - ' + engineResultMessage : ''}`,
      { description: `Transaction hash: ${hash}. tem/tef/tel results mean the transaction was rejected and no fee was charged.` },
    );
  }

  const baseSummary: Record<string, any> = {
    hash,
    account,
    transactionType: tx.TransactionType,
    sequence: prepared.Sequence,
    fee: prepared.Fee,
    feeXrp: nftDropsToXrp(prepared.Fee),
    lastLedgerSequence: prepared.LastLedgerSequence,
    engineResult,
    engineResultMessage,
  };

  if (!waitForValidation) {
    return {
      ...baseSummary,
      validated: false,
      preliminary: true,
      note: 'engine_result is preliminary. Poll the "tx" method until validated to get the final result.',
    };
  }

  const timeoutSec = Number(txOptions.timeout ?? 30) || 30;
  const deadline = Date.now() + timeoutSec * 1000;
  let txRes: any;
  for (;;) {
    txRes = await nftXrplRpc(ctx, baseUrl, 'tx', { transaction: hash, binary: false }, ['txnNotFound']);
    if (!txRes.error && txRes.validated === true) break;

    if (Date.now() > deadline) {
      throw new NodeOperationError(
        ctx.getNode(),
        `Timed out after ${timeoutSec}s waiting for transaction ${hash} to be validated`,
        { description: `Preliminary result: ${engineResult}. The transaction may still be validated before ledger ${prepared.LastLedgerSequence}.` },
      );
    }

    const currentValidated = await nftGetValidatedLedgerIndex(ctx, baseUrl);
    if (currentValidated > prepared.LastLedgerSequence) {
      throw new NodeOperationError(
        ctx.getNode(),
        `Transaction ${hash} expired: not included in a validated ledger before LastLedgerSequence ${prepared.LastLedgerSequence}`,
        { description: `Preliminary result: ${engineResult}` },
      );
    }
    await nftSleep(1000);
  }

  const meta: any = txRes.meta ?? txRes.metaData ?? {};
  const transactionResult: string = meta.TransactionResult ?? '';
  if (transactionResult !== 'tesSUCCESS') {
    const consumed = transactionResult.startsWith('tec') ? ' The transaction fee was still consumed.' : '';
    throw new NodeOperationError(
      ctx.getNode(),
      `${String(tx.TransactionType)} failed with ${transactionResult || 'unknown result'} (hash ${hash}).${consumed}`,
    );
  }

  const { meta: _meta, metaData: _metaData, status: _status, ...txFields } = txRes;
  const result: Record<string, any> = {
    ...baseSummary,
    validated: true,
    transactionResult,
    ledgerIndex: txRes.ledger_index,
    closeTimeIso: txRes.close_time_iso,
    transaction: txRes.tx_json ?? txFields,
    meta,
  };
  if (meta.nftoken_id) result.nftokenId = meta.nftoken_id;
  if (meta.nftoken_ids) result.nftokenIds = meta.nftoken_ids;
  if (meta.offer_id) result.offerId = meta.offer_id;
  return result;
}

async function nftFetchList(
  ctx: IExecuteFunctions,
  baseUrl: string,
  method: string,
  baseParams: Record<string, any>,
  listKey: string,
  returnAll: boolean,
  limit: number,
  marker: string,
  allowedEmptyErrors: string[],
): Promise<any> {
  if (!returnAll) {
    const params: Record<string, any> = { ...baseParams };
    if (limit) params.limit = limit;
    if (marker) params.marker = nftParseMarker(marker);
    const res = await nftXrplRpc(ctx, baseUrl, method, params, allowedEmptyErrors);
    if (res.error) {
      return { ...baseParams, [listKey]: [], status: 'success', note: res.error_message || res.error };
    }
    return res;
  }

  const all: any[] = [];
  const params: Record<string, any> = { ...baseParams };
  let nextMarker: any;
  let previousMarker = '';
  let pages = 0;
  do {
    if (nextMarker !== undefined) params.marker = nextMarker;
    const res = await nftXrplRpc(ctx, baseUrl, method, params, allowedEmptyErrors);
    if (res.error) break;
    const list = res[listKey];
    if (Array.isArray(list)) all.push(...list);
    // Pin the ledger so that the marker is reused with the same ledger_index
    if (typeof params.ledger_index === 'string') {
      const pinned = res.ledger_index ?? res.ledger_current_index;
      if (typeof pinned === 'number') params.ledger_index = pinned;
    }
    nextMarker = res.marker;
    const serialized = nextMarker === undefined ? '' : JSON.stringify(nextMarker);
    if (serialized && serialized === previousMarker) break;
    previousMarker = serialized;
    pages++;
  } while (nextMarker !== undefined && nextMarker !== null && pages < 10000);
  return all;
}

export async function executeNFTokenOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = (await this.getCredentials('xrplApi')) as any;
  const baseUrl = nftResolveBaseUrl(credentials);

  let wallet: any;
  const getWallet = (): any => {
    if (!wallet) wallet = nftGetWallet(this, credentials);
    return wallet;
  };

  for (let i = 0; i < items.length; i++) {
    try {
      let result: any;

      switch (operation) {
        case 'create': {
          const taxon = Number(this.getNodeParameter('nfTokenTaxon', i));
          if (!Number.isInteger(taxon) || taxon < 0 || taxon > 4294967295) {
            throw new NodeOperationError(this.getNode(), 'NFToken Taxon must be an integer between 0 and 4294967295', { itemIndex: i });
          }
          const uri = this.getNodeParameter('uri', i, '') as string;
          const uriFormat = this.getNodeParameter('uriFormat', i, 'text') as string;
          const transferFee = Number(this.getNodeParameter('transferFee', i, 0));
          const burnable = this.getNodeParameter('burnable', i, false) as boolean;
          const onlyXrp = this.getNodeParameter('onlyXrp', i, false) as boolean;
          const transferable = this.getNodeParameter('transferable', i, true) as boolean;
          const mutable = this.getNodeParameter('mutable', i, false) as boolean;
          const amountType = this.getNodeParameter('amountType', i, 'none') as string;
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          let flags = 0;
          if (burnable) flags |= NFTOKEN_FLAGS.tfBurnable;
          if (onlyXrp) flags |= NFTOKEN_FLAGS.tfOnlyXRP;
          if (transferable) flags |= NFTOKEN_FLAGS.tfTransferable;
          if (mutable) flags |= NFTOKEN_FLAGS.tfMutable;

          const tx: Record<string, any> = { TransactionType: 'NFTokenMint', NFTokenTaxon: taxon, Flags: flags };
          if (uri) tx.URI = nftEncodeUri(uri, uriFormat);

          if (transferFee) {
            if (!Number.isInteger(transferFee) || transferFee < 0 || transferFee > 50000) {
              throw new NodeOperationError(this.getNode(), 'Transfer Fee must be an integer between 0 and 50000', { itemIndex: i });
            }
            if (!transferable) {
              throw new NodeOperationError(this.getNode(), 'A Transfer Fee requires the NFT to be Transferable', { itemIndex: i });
            }
            tx.TransferFee = transferFee;
          }
          if (additionalFields.issuer) tx.Issuer = String(additionalFields.issuer).trim();

          if (amountType && amountType !== 'none') {
            tx.Amount = nftBuildAmount(
              amountType,
              this.getNodeParameter('amountValue', i, '') as string,
              this.getNodeParameter('amountCurrency', i, '') as string,
              this.getNodeParameter('amountIssuer', i, '') as string,
            );
          }
          if (additionalFields.destination || additionalFields.expiration) {
            if (tx.Amount === undefined) {
              throw new NodeOperationError(this.getNode(), 'Destination and Expiration can only be set when an Amount (sell offer) is provided', { itemIndex: i });
            }
            if (additionalFields.destination) tx.Destination = String(additionalFields.destination).trim();
            if (additionalFields.expiration) tx.Expiration = nftToRippleTime(additionalFields.expiration);
          }

          result = await nftSubmitTransaction(this, baseUrl, getWallet(), tx, waitForValidation, txOptions);
          break;
        }

        case 'update': {
          const nfTokenId = nftValidateId(this.getNodeParameter('nfTokenId', i) as string, 'NFToken ID');
          const uri = this.getNodeParameter('uri', i, '') as string;
          const uriFormat = this.getNodeParameter('uriFormat', i, 'text') as string;
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          const tx: Record<string, any> = { TransactionType: 'NFTokenModify', NFTokenID: nfTokenId };
          if (uri) tx.URI = nftEncodeUri(uri, uriFormat);
          if (additionalFields.owner) tx.Owner = String(additionalFields.owner).trim();

          result = await nftSubmitTransaction(this, baseUrl, getWallet(), tx, waitForValidation, txOptions);
          break;
        }

        case 'delete': {
          const nfTokenId = nftValidateId(this.getNodeParameter('nfTokenId', i) as string, 'NFToken ID');
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          const tx: Record<string, any> = { TransactionType: 'NFTokenBurn', NFTokenID: nfTokenId };
          if (additionalFields.owner) tx.Owner = String(additionalFields.owner).trim();

          result = await nftSubmitTransaction(this, baseUrl, getWallet(), tx, waitForValidation, txOptions);
          break;
        }

        case 'createOffer': {
          const nfTokenId = nftValidateId(this.getNodeParameter('nfTokenId', i) as string, 'NFToken ID');
          const isSellOffer = this.getNodeParameter('isSellOffer', i, true) as boolean;
          const amountType = this.getNodeParameter('amountType', i, 'xrp') as string;
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          const tx: Record<string, any> = {
            TransactionType: 'NFTokenCreateOffer',
            NFTokenID: nfTokenId,
            Amount: nftBuildAmount(
              amountType,
              this.getNodeParameter('amountValue', i, '') as string,
              this.getNodeParameter('amountCurrency', i, '') as string,
              this.getNodeParameter('amountIssuer', i, '') as string,
            ),
            Flags: isSellOffer ? NFTOKEN_FLAGS.tfSellNFToken : 0,
          };
          if (!isSellOffer) {
            const owner = String(this.getNodeParameter('owner', i, '') as string).trim();
            if (!owner) {
              throw new NodeOperationError(this.getNode(), 'Owner is required for buy offers', { itemIndex: i });
            }
            tx.Owner = owner;
          }
          if (additionalFields.destination) tx.Destination = String(additionalFields.destination).trim();
          if (additionalFields.expiration) tx.Expiration = nftToRippleTime(additionalFields.expiration);

          result = await nftSubmitTransaction(this, baseUrl, getWallet(), tx, waitForValidation, txOptions);
          break;
        }

        case 'acceptOffer': {
          const acceptMode = this.getNodeParameter('acceptMode', i, 'sell') as string;
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;
          const tx: Record<string, any> = { TransactionType: 'NFTokenAcceptOffer' };

          if (acceptMode === 'sell' || acceptMode === 'broker') {
            tx.NFTokenSellOffer = nftValidateId(this.getNodeParameter('nfTokenSellOffer', i) as string, 'Sell Offer ID');
          }
          if (acceptMode === 'buy' || acceptMode === 'broker') {
            tx.NFTokenBuyOffer = nftValidateId(this.getNodeParameter('nfTokenBuyOffer', i) as string, 'Buy Offer ID');
          }
          if (acceptMode === 'broker') {
            const brokerFeeType = this.getNodeParameter('brokerFeeType', i, 'none') as string;
            if (brokerFeeType !== 'none') {
              tx.NFTokenBrokerFee = nftBuildAmount(
                brokerFeeType,
                this.getNodeParameter('brokerFeeValue', i, '') as string,
                this.getNodeParameter('brokerFeeCurrency', i, '') as string,
                this.getNodeParameter('brokerFeeIssuer', i, '') as string,
              );
            }
          }

          result = await nftSubmitTransaction(this, baseUrl, getWallet(), tx, waitForValidation, txOptions);
          break;
        }

        case 'cancelOffer': {
          const raw = this.getNodeParameter('nfTokenOffers', i) as string | string[];
          const list: string[] = (Array.isArray(raw) ? raw : String(raw ?? '').split(/[\s,;]+/))
            .map((s: string) => String(s).trim())
            .filter((s: string) => s.length > 0);
          if (!list.length) {
            throw new NodeOperationError(this.getNode(), 'At least one offer ID is required', { itemIndex: i });
          }
          const offers = list.map((id: string) => nftValidateId(id, `Offer ID "${id}"`));
          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;

          const tx: Record<string, any> = { TransactionType: 'NFTokenCancelOffer', NFTokenOffers: offers };
          result = await nftSubmitTransaction(this, baseUrl, getWallet(), tx, waitForValidation, txOptions);
          break;
        }

        case 'get': {
          const nftId = nftValidateId(this.getNodeParameter('nfTokenId', i) as string, 'NFToken ID');
          const ledger = nftLedgerSelector(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          result = await nftXrplRpc(this, baseUrl, 'nft_info', { nft_id: nftId, ...ledger });
          break;
        }

        case 'getAll': {
          const account = String(this.getNodeParameter('account', i) as string).trim();
          const ledger = nftLedgerSelector(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : Number(this.getNodeParameter('limit', i, 50));
          const marker = returnAll ? '' : (this.getNodeParameter('marker', i, '') as string);
          result = await nftFetchList(this, baseUrl, 'account_nfts', { account, ...ledger }, 'account_nfts', returnAll, limit, marker, []);
          break;
        }

        case 'getByIssuer': {
          const issuer = String(this.getNodeParameter('issuer', i) as string).trim();
          const ledger = nftLedgerSelector(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const filters = this.getNodeParameter('filters', i, {}) as any;
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : Number(this.getNodeParameter('limit', i, 50));
          const marker = returnAll ? '' : (this.getNodeParameter('marker', i, '') as string);
          const params: Record<string, any> = { issuer, ...ledger };
          if (filters.nftTaxon !== undefined && filters.nftTaxon !== null && filters.nftTaxon !== '') {
            params.nft_taxon = Number(filters.nftTaxon);
          }
          result = await nftFetchList(this, baseUrl, 'nfts_by_issuer', params, 'nfts', returnAll, limit, marker, []);
          break;
        }

        case 'getHistory': {
          const nftId = nftValidateId(this.getNodeParameter('nfTokenId', i) as string, 'NFToken ID');
          const historyOptions = this.getNodeParameter('historyOptions', i, {}) as any;
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : Number(this.getNodeParameter('limit', i, 50));
          const marker = returnAll ? '' : (this.getNodeParameter('marker', i, '') as string);
          const params: Record<string, any> = {
            nft_id: nftId,
            ledger_index_min: historyOptions.ledgerIndexMin !== undefined ? Number(historyOptions.ledgerIndexMin) : -1,
            ledger_index_max: historyOptions.ledgerIndexMax !== undefined ? Number(historyOptions.ledgerIndexMax) : -1,
          };
          if (historyOptions.forward !== undefined) params.forward = Boolean(historyOptions.forward);
          result = await nftFetchList(this, baseUrl, 'nft_history', params, 'transactions', returnAll, limit, marker, []);
          break;
        }

        case 'getSellOffers':
        case 'getBuyOffers': {
          const method = operation === 'getSellOffers' ? 'nft_sell_offers' : 'nft_buy_offers';
          const nftId = nftValidateId(this.getNodeParameter('nfTokenId', i) as string, 'NFToken ID');
          const ledger = nftLedgerSelector(this.getNodeParameter('ledgerIndex', i, 'validated') as string);
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : Number(this.getNodeParameter('limit', i, 50));
          const marker = returnAll ? '' : (this.getNodeParameter('marker', i, '') as string);
          // rippled returns objectNotFound when an NFT has no offers: treat as an empty list
          result = await nftFetchList(this, baseUrl, method, { nft_id: nftId, ...ledger }, 'offers', returnAll, limit, marker, ['objectNotFound']);
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
      }

      if (Array.isArray(result)) {
        for (const entry of result) {
          returnData.push({ json: entry as any, pairedItem: { item: i } });
        }
      } else {
        returnData.push({ json: result as any, pairedItem: { item: i } });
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

export async function executeEscrowOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = (await this.getCredentials('xrplApi')) as any;

  const RIPPLE_EPOCH_OFFSET = 946684800;
  const DEFAULT_MAX_FEE_DROPS = 2000000;

  // ---------- Endpoint resolution ----------
  const resolveBaseUrl = (): string => {
    const networks: { [key: string]: string } = {
      mainnet: 'https://s1.ripple.com:51234/',
      mainnetFullHistory: 'https://s2.ripple.com:51234/',
      xrplCluster: 'https://xrplcluster.com/',
      testnet: 'https://s.altnet.rippletest.net:51234/',
      devnet: 'https://s.devnet.rippletest.net:51234/',
    };
    const network = credentials?.network as string | undefined;
    let url: string | undefined;
    if (network === 'custom') {
      url = credentials.customUrl || credentials.baseUrl;
    } else if (network && networks[network]) {
      url = networks[network];
    } else {
      url = credentials?.baseUrl || credentials?.customUrl;
    }
    if (!url || typeof url !== 'string') {
      url = networks.mainnet;
    }
    return url.trim();
  };
  const baseUrl = resolveBaseUrl();

  // ---------- JSON-RPC helpers ----------
  const isRpcError = (result: any): boolean =>
    !!result && (result.status === 'error' || typeof result.error === 'string');

  const rpcRaw = async (method: string, params: any): Promise<any> => {
    const options: any = {
      method: 'POST',
      url: baseUrl,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: { method, params: [params] },
      json: true,
    };
    let response: any;
    try {
      response = (await this.helpers.httpRequest(options)) as any;
    } catch (error: any) {
      const body = error?.response?.body ?? error?.cause?.response?.data ?? error?.response?.data;
      let parsedBody: any = body;
      if (typeof body === 'string') {
        try {
          parsedBody = JSON.parse(body);
        } catch (parseError: any) {
          parsedBody = undefined;
        }
      }
      if (parsedBody && parsedBody.result) {
        response = parsedBody;
      } else {
        throw new NodeOperationError(
          this.getNode(),
          'XRPL request "' + method + '" failed: ' + (error?.message || 'Unknown error'),
        );
      }
    }
    if (typeof response === 'string') {
      try {
        response = JSON.parse(response);
      } catch (error: any) {
        throw new NodeOperationError(this.getNode(), 'XRPL server returned a non-JSON response for "' + method + '"');
      }
    }
    if (!response || typeof response !== 'object') {
      throw new NodeOperationError(this.getNode(), 'XRPL server returned an empty response for "' + method + '"');
    }
    if (response.error && !response.result) {
      const err = response.error;
      const message = typeof err === 'object' ? err.message || JSON.stringify(err) : String(err);
      throw new NodeOperationError(this.getNode(), 'XRPL ' + method + ' error: ' + message);
    }
    return response.result !== undefined ? response.result : response;
  };

  const rpc = async (method: string, params: any): Promise<any> => {
    const result = await rpcRaw(method, params);
    if (isRpcError(result)) {
      const code = result.error || 'unknown';
      const message = result.error_message || result.error_exception || code;
      throw new NodeOperationError(this.getNode(), 'XRPL ' + method + ' error [' + code + ']: ' + message, {
        description: 'The XRPL server returned an error status in the response body.',
      });
    }
    return result;
  };

  // ---------- Utility helpers ----------
  const sleep = async (ms: number): Promise<void> =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });

  const assertAddress = (address: string, field: string): string => {
    const value = (address || '').trim();
    if (!value || !isValidClassicAddress(value)) {
      throw new NodeOperationError(this.getNode(), field + ' must be a valid XRPL classic address (r...). Received: "' + value + '"');
    }
    return value;
  };

  const toRippleTime = (value: any, field: string): number | undefined => {
    if (value === undefined || value === null || value === '') return undefined;
    let unixSeconds: number;
    if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value.trim()))) {
      const n = Number(value);
      unixSeconds = n > 1e12 ? Math.floor(n / 1000) : Math.floor(n);
    } else {
      const ms = Date.parse(String(value));
      if (isNaN(ms)) {
        throw new NodeOperationError(this.getNode(), field + ' is not a valid date: "' + String(value) + '"');
      }
      unixSeconds = Math.floor(ms / 1000);
    }
    const rippleTime = unixSeconds - RIPPLE_EPOCH_OFFSET;
    if (rippleTime <= 0) {
      throw new NodeOperationError(this.getNode(), field + ' must be after 2000-01-01T00:00:00Z (Ripple Epoch)');
    }
    return rippleTime;
  };

  const fromRippleTime = (rippleTime: any): string | undefined => {
    const n = Number(rippleTime);
    if (!isFinite(n) || rippleTime === undefined || rippleTime === null) return undefined;
    return new Date((n + RIPPLE_EPOCH_OFFSET) * 1000).toISOString();
  };

  const parseLedgerIndex = (value: any): string | number => {
    const v = value === undefined || value === null ? '' : String(value).trim();
    if (!v) return 'validated';
    if (/^\d+$/.test(v)) return Number(v);
    if (!['validated', 'current', 'closed'].includes(v)) {
      throw new NodeOperationError(this.getNode(), 'Ledger Index must be "validated", "current", "closed" or a ledger sequence number');
    }
    return v;
  };

  const isHex = (value: string): boolean => /^[0-9A-Fa-f]*$/.test(value) && value.length % 2 === 0;

  const normalizeHex = (value: string, field: string): string => {
    const v = (value || '').trim().replace(/^0x/i, '');
    if (!v || !isHex(v)) {
      throw new NodeOperationError(this.getNode(), field + ' must be a non-empty, even-length hex string');
    }
    return v.toUpperCase();
  };

  const toCurrencyCode = (currency: string): string => {
    const c = (currency || '').trim();
    if (!c) throw new NodeOperationError(this.getNode(), 'Token Currency is required');
    if (c.toUpperCase() === 'XRP') {
      throw new NodeOperationError(this.getNode(), '"XRP" cannot be used as a token currency code. Use Amount Type "XRP" instead.');
    }
    if (c.length === 3) return c;
    if (c.length === 40 && isHex(c)) return c.toUpperCase();
    const hex = Buffer.from(c, 'utf8').toString('hex').toUpperCase();
    if (hex.length > 40) {
      throw new NodeOperationError(this.getNode(), 'Token Currency "' + c + '" is longer than 20 bytes and cannot be encoded');
    }
    return hex.padEnd(40, '0');
  };

  const buildMemos = (memosParam: any): any[] | undefined => {
    const list: any[] = memosParam && Array.isArray(memosParam.memo) ? memosParam.memo : [];
    const memos: any[] = [];
    for (const m of list) {
      const memo: any = {};
      const encode = (val: string, field: string): string =>
        m.isHex ? normalizeHex(val, field) : convertStringToHex(val).toUpperCase();
      if (m.memoType) memo.MemoType = encode(m.memoType, 'Memo Type');
      if (m.memoData) memo.MemoData = encode(m.memoData, 'Memo Data');
      if (m.memoFormat) memo.MemoFormat = encode(m.memoFormat, 'Memo Format');
      if (Object.keys(memo).length > 0) memos.push({ Memo: memo });
    }
    return memos.length > 0 ? memos : undefined;
  };

  const decorateEscrow = (obj: any): any => {
    if (!obj || typeof obj !== 'object') return obj;
    const out: any = { ...obj };
    if (typeof obj.Amount === 'string' && /^\d+$/.test(obj.Amount)) {
      out.AmountXRP = String(dropsToXrp(obj.Amount));
    }
    if (obj.FinishAfter !== undefined) out.FinishAfterISO = fromRippleTime(obj.FinishAfter);
    if (obj.CancelAfter !== undefined) out.CancelAfterISO = fromRippleTime(obj.CancelAfter);
    return out;
  };

  const getWallet = (): any => {
    const seed = credentials?.seed || credentials?.secret || credentials?.walletSeed;
    if (!seed || typeof seed !== 'string') {
      throw new NodeOperationError(
        this.getNode(),
        'A wallet seed is required in the XRPL credentials to sign transactions',
      );
    }
    try {
      const algorithm = credentials?.algorithm;
      return algorithm ? Wallet.fromSeed(seed.trim(), { algorithm: algorithm as any }) : Wallet.fromSeed(seed.trim());
    } catch (error: any) {
      // Never include the seed in error output
      throw new NodeOperationError(this.getNode(), 'Unable to derive wallet from the credential seed. Check that the seed is valid.');
    }
  };

  // ---------- Autofill, sign, submit, wait ----------
  const signAndSubmit = async (
    tx: any,
    wallet: any,
    opts: { additionalFields: any; feeUnits: number; waitForValidation: boolean; timeoutSec: number },
  ): Promise<any> => {
    const additional = opts.additionalFields || {};

    // Sequence
    const accountInfo = await rpc('account_info', { account: tx.Account, ledger_index: 'current' });
    const sequence = accountInfo?.account_data?.Sequence;
    if (sequence === undefined) {
      throw new NodeOperationError(this.getNode(), 'Could not determine account Sequence for ' + tx.Account);
    }
    tx.Sequence = Number(sequence);

    // Fee + current ledger
    const feeResult = await rpc('fee', {});
    if (additional.fee !== undefined && String(additional.fee).trim() !== '') {
      const feeOverride = String(additional.fee).trim();
      if (!/^\d+$/.test(feeOverride)) {
        throw new NodeOperationError(this.getNode(), 'Fee (Drops) must be a whole number of drops');
      }
      tx.Fee = feeOverride;
    } else {
      const baseFee = Number(feeResult?.drops?.base_fee ?? 10);
      const openFee = Number(feeResult?.drops?.open_ledger_fee ?? baseFee);
      const unitFee = Math.max(isFinite(baseFee) ? baseFee : 10, isFinite(openFee) ? openFee : 10);
      const computed = Math.ceil(unitFee * opts.feeUnits);
      const maxFeeRaw = additional.maxFee !== undefined && String(additional.maxFee).trim() !== '' ? Number(additional.maxFee) : DEFAULT_MAX_FEE_DROPS;
      if (isFinite(maxFeeRaw) && computed > maxFeeRaw) {
        throw new NodeOperationError(
          this.getNode(),
          'Calculated fee of ' + computed + ' drops exceeds the maximum fee of ' + maxFeeRaw + ' drops. The network may be congested; raise Max Fee or set Fee explicitly.',
        );
      }
      tx.Fee = String(computed);
    }

    // LastLedgerSequence
    let currentLedger = Number(feeResult?.ledger_current_index);
    if (!isFinite(currentLedger) || currentLedger <= 0) {
      const lc = await rpc('ledger_current', {});
      currentLedger = Number(lc?.ledger_current_index);
    }
    const offset = additional.lastLedgerOffset ? Number(additional.lastLedgerOffset) : 20;
    tx.LastLedgerSequence = currentLedger + (isFinite(offset) && offset > 0 ? offset : 20);

    // Sign locally
    let signed: any;
    try {
      signed = wallet.sign(tx as any) as any;
    } catch (error: any) {
      throw new NodeOperationError(this.getNode(), 'Failed to sign ' + tx.TransactionType + ': ' + error.message);
    }
    const hash: string = signed.hash;

    // Submit
    const submitResult = await rpc('submit', { tx_blob: signed.tx_blob });
    const engineResult: string = submitResult?.engine_result || '';
    const output: any = {
      hash,
      transactionType: tx.TransactionType,
      account: tx.Account,
      sequence: tx.Sequence,
      fee: tx.Fee,
      lastLedgerSequence: tx.LastLedgerSequence,
      engineResult,
      engineResultMessage: submitResult?.engine_result_message,
      validated: false,
      tx_json: { ...tx },
    };

    if (/^(tem|tef|tel)/.test(engineResult)) {
      throw new NodeOperationError(
        this.getNode(),
        tx.TransactionType + ' was rejected: ' + engineResult + ' - ' + (submitResult?.engine_result_message || ''),
        { description: 'tem/tef/tel results are not applied to the ledger and no fee is charged.' },
      );
    }

    if (!opts.waitForValidation) {
      output.status = 'submitted';
      output.note = 'Preliminary result only. Enable "Wait for Validation" to obtain the final result.';
      return output;
    }

    const deadline = Date.now() + opts.timeoutSec * 1000;
    let finalTx: any;
    while (true) {
      const txResult = await rpcRaw('tx', { transaction: hash, binary: false });
      if (!isRpcError(txResult) && txResult?.validated === true) {
        finalTx = txResult;
        break;
      }
      if (isRpcError(txResult) && txResult.error === 'txnNotFound') {
        const ledger = await rpcRaw('ledger', { ledger_index: 'validated' });
        const validatedIndex = Number(ledger?.ledger_index ?? ledger?.ledger?.ledger_index);
        if (isFinite(validatedIndex) && validatedIndex > tx.LastLedgerSequence) {
          throw new NodeOperationError(
            this.getNode(),
            tx.TransactionType + ' ' + hash + ' expired: not included before LastLedgerSequence ' + tx.LastLedgerSequence,
          );
        }
      }
      if (Date.now() >= deadline) break;
      await sleep(1000);
    }

    if (!finalTx) {
      output.status = 'pending';
      output.note = 'Transaction was not validated within ' + opts.timeoutSec + ' seconds. Check its status later using the hash.';
      return output;
    }

    const meta = finalTx.meta || finalTx.metaData || {};
    const transactionResult: string = meta.TransactionResult || '';
    output.validated = true;
    output.transactionResult = transactionResult;
    output.ledgerIndex = finalTx.ledger_index ?? finalTx.inLedger;
    output.closeTimeISO = finalTx.close_time_iso ?? fromRippleTime(finalTx.date ?? finalTx.tx_json?.date);
    output.meta = meta;

    if (transactionResult.startsWith('tes')) {
      output.status = 'success';
      return output;
    }
    if (transactionResult.startsWith('tec')) {
      throw new NodeOperationError(
        this.getNode(),
        tx.TransactionType + ' failed with ' + transactionResult + ' (hash ' + hash + '). The transaction fee was still charged.',
      );
    }
    throw new NodeOperationError(
      this.getNode(),
      tx.TransactionType + ' finished with unexpected result ' + (transactionResult || 'unknown') + ' (hash ' + hash + ')',
    );
  };

  // ---------- Item loop ----------
  for (let i = 0; i < items.length; i++) {
    try {
      let result: any;
      switch (operation) {
        case 'create': {
          const wallet = getWallet();
          const destination = assertAddress(this.getNodeParameter('destination', i) as string, 'Destination');
          const amountType = this.getNodeParameter('amountType', i, 'xrp') as string;

          let amount: any;
          if (amountType === 'token') {
            const currency = toCurrencyCode(this.getNodeParameter('tokenCurrency', i) as string);
            const issuer = assertAddress(this.getNodeParameter('tokenIssuer', i) as string, 'Token Issuer');
            const value = String(this.getNodeParameter('tokenValue', i) as string).trim();
            if (!/^\d*\.?\d+(e[-+]?\d+)?$/i.test(value) || Number(value) <= 0) {
              throw new NodeOperationError(this.getNode(), 'Token Value must be a positive decimal number', { itemIndex: i });
            }
            amount = { currency, issuer, value };
          } else {
            const unit = this.getNodeParameter('amountUnit', i, 'xrp') as string;
            const raw = String(this.getNodeParameter('amount', i) as string).trim();
            let drops: string;
            if (unit === 'drops') {
              drops = raw;
            } else {
              try {
                drops = String(xrpToDrops(raw));
              } catch (error: any) {
                throw new NodeOperationError(this.getNode(), 'Invalid XRP amount "' + raw + '": ' + error.message, { itemIndex: i });
              }
            }
            if (!/^\d+$/.test(drops) || BigInt(drops) <= BigInt(0)) {
              throw new NodeOperationError(this.getNode(), 'Amount must be a positive whole number of drops', { itemIndex: i });
            }
            amount = drops;
          }

          const finishAfter = toRippleTime(this.getNodeParameter('finishAfter', i, '') as string, 'Finish After');
          const cancelAfter = toRippleTime(this.getNodeParameter('cancelAfter', i, '') as string, 'Cancel After');
          const conditionRaw = String(this.getNodeParameter('condition', i, '') as string).trim();
          const condition = conditionRaw ? normalizeHex(conditionRaw, 'Condition') : undefined;

          if (finishAfter === undefined && !condition) {
            throw new NodeOperationError(this.getNode(), 'An escrow requires Finish After and/or Condition', { itemIndex: i });
          }
          if (finishAfter === undefined && cancelAfter === undefined) {
            throw new NodeOperationError(this.getNode(), 'An escrow requires Finish After and/or Cancel After', { itemIndex: i });
          }
          if (finishAfter !== undefined && cancelAfter !== undefined && cancelAfter <= finishAfter) {
            throw new NodeOperationError(this.getNode(), 'Cancel After must be later than Finish After', { itemIndex: i });
          }
          const nowRipple = Math.floor(Date.now() / 1000) - RIPPLE_EPOCH_OFFSET;
          if (cancelAfter !== undefined && cancelAfter <= nowRipple) {
            throw new NodeOperationError(this.getNode(), 'Cancel After must be in the future', { itemIndex: i });
          }
          if (finishAfter !== undefined && finishAfter <= nowRipple) {
            throw new NodeOperationError(this.getNode(), 'Finish After must be in the future', { itemIndex: i });
          }

          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const tx: any = {
            TransactionType: 'EscrowCreate',
            Account: wallet.classicAddress,
            Destination: destination,
            Amount: amount,
          };
          if (finishAfter !== undefined) tx.FinishAfter = finishAfter;
          if (cancelAfter !== undefined) tx.CancelAfter = cancelAfter;
          if (condition) tx.Condition = condition;
          if (additionalFields.destinationTag !== undefined && additionalFields.destinationTag !== '') {
            tx.DestinationTag = Number(additionalFields.destinationTag);
          }
          if (additionalFields.sourceTag !== undefined && additionalFields.sourceTag !== '') {
            tx.SourceTag = Number(additionalFields.sourceTag);
          }
          const memos = buildMemos(additionalFields.memos);
          if (memos) tx.Memos = memos;

          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const timeoutSec = waitForValidation ? (this.getNodeParameter('validationTimeout', i, 30) as number) : 30;

          result = await signAndSubmit(tx, wallet, { additionalFields, feeUnits: 1, waitForValidation, timeoutSec });
          result.owner = tx.Account;
          result.escrowSequence = tx.Sequence;
          if (tx.FinishAfter !== undefined) result.finishAfterISO = fromRippleTime(tx.FinishAfter);
          if (tx.CancelAfter !== undefined) result.cancelAfterISO = fromRippleTime(tx.CancelAfter);
          break;
        }

        case 'get': {
          const lookupBy = this.getNodeParameter('lookupBy', i, 'ownerSeq') as string;
          const ledgerIndex = parseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated'));
          const params: any = { ledger_index: ledgerIndex };
          if (lookupBy === 'index') {
            const index = String(this.getNodeParameter('index', i) as string).trim();
            if (!/^[0-9A-Fa-f]{64}$/.test(index)) {
              throw new NodeOperationError(this.getNode(), 'Object ID must be a 64-character hex string', { itemIndex: i });
            }
            params.index = index.toUpperCase();
          } else {
            const owner = assertAddress(this.getNodeParameter('owner', i) as string, 'Owner');
            const seq = Number(this.getNodeParameter('seq', i));
            if (!Number.isInteger(seq) || seq < 0) {
              throw new NodeOperationError(this.getNode(), 'Sequence must be a non-negative integer', { itemIndex: i });
            }
            params.escrow = { owner, seq };
          }
          const response = (await rpc('ledger_entry', params)) as any;
          const node = response?.node;
          if (node && node.LedgerEntryType && node.LedgerEntryType !== 'Escrow') {
            throw new NodeOperationError(this.getNode(), 'Ledger object is a ' + node.LedgerEntryType + ', not an Escrow', { itemIndex: i });
          }
          result = {
            ...decorateEscrow(node),
            index: response?.index ?? node?.index,
            ledger_index: response?.ledger_index ?? response?.ledger_current_index,
            validated: response?.validated,
          };
          break;
        }

        case 'getAll': {
          const account = assertAddress(this.getNodeParameter('account', i) as string, 'Account');
          let ledgerIndex: string | number = parseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated'));
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : (this.getNodeParameter('limit', i, 50) as number);
          const options = this.getNodeParameter('options', i, {}) as any;
          const splitIntoItems = options.splitIntoItems !== false;
          let marker: any = options.marker ? options.marker : undefined;

          const escrows: any[] = [];
          let pages = 0;
          do {
            const params: any = {
              account,
              type: 'escrow',
              ledger_index: ledgerIndex,
              limit: returnAll ? 400 : Math.min(Math.max(limit - escrows.length, 1), 400),
            };
            if (marker !== undefined) params.marker = marker;
            const response = (await rpc('account_objects', params)) as any;
            const objects: any[] = Array.isArray(response?.account_objects) ? response.account_objects : [];
            for (const obj of objects) {
              if (!obj.LedgerEntryType || obj.LedgerEntryType === 'Escrow') escrows.push(decorateEscrow(obj));
            }
            // Pin pagination to the resolved ledger so the marker remains valid
            if (response?.ledger_index !== undefined) ledgerIndex = Number(response.ledger_index);
            marker = response?.marker;
            pages++;
            if (!returnAll && escrows.length >= limit) break;
          } while (marker !== undefined && marker !== null && marker !== '' && pages < 10000);

          const finalEscrows = returnAll ? escrows : escrows.slice(0, limit);
          if (splitIntoItems) {
            for (const escrow of finalEscrows) {
              returnData.push({ json: escrow, pairedItem: { item: i } });
            }
            continue;
          }
          result = {
            account,
            ledger_index: ledgerIndex,
            count: finalEscrows.length,
            escrows: finalEscrows,
            marker: returnAll ? undefined : marker,
          };
          break;
        }

        case 'finish': {
          const wallet = getWallet();
          const owner = assertAddress(this.getNodeParameter('owner', i) as string, 'Owner');
          const offerSequence = Number(this.getNodeParameter('offerSequence', i));
          if (!Number.isInteger(offerSequence) || offerSequence < 0) {
            throw new NodeOperationError(this.getNode(), 'Offer Sequence must be a non-negative integer', { itemIndex: i });
          }
          const conditionRaw = String(this.getNodeParameter('condition', i, '') as string).trim();
          const fulfillmentRaw = String(this.getNodeParameter('fulfillment', i, '') as string).trim();
          if ((conditionRaw && !fulfillmentRaw) || (!conditionRaw && fulfillmentRaw)) {
            throw new NodeOperationError(this.getNode(), 'Condition and Fulfillment must be provided together', { itemIndex: i });
          }
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const tx: any = {
            TransactionType: 'EscrowFinish',
            Account: wallet.classicAddress,
            Owner: owner,
            OfferSequence: offerSequence,
          };
          let feeUnits = 1;
          if (conditionRaw && fulfillmentRaw) {
            tx.Condition = normalizeHex(conditionRaw, 'Condition');
            tx.Fulfillment = normalizeHex(fulfillmentRaw, 'Fulfillment');
            const fulfillmentBytes = tx.Fulfillment.length / 2;
            feeUnits = 33 + Math.ceil(fulfillmentBytes / 16);
          }
          if (additionalFields.sourceTag !== undefined && additionalFields.sourceTag !== '') {
            tx.SourceTag = Number(additionalFields.sourceTag);
          }
          const memos = buildMemos(additionalFields.memos);
          if (memos) tx.Memos = memos;

          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const timeoutSec = waitForValidation ? (this.getNodeParameter('validationTimeout', i, 30) as number) : 30;

          result = await signAndSubmit(tx, wallet, { additionalFields, feeUnits, waitForValidation, timeoutSec });
          if (result.tx_json && result.tx_json.Fulfillment) {
            result.tx_json = { ...result.tx_json, Fulfillment: '[redacted]' };
          }
          result.owner = owner;
          result.offerSequence = offerSequence;
          break;
        }

        case 'delete': {
          const wallet = getWallet();
          const owner = assertAddress(this.getNodeParameter('owner', i) as string, 'Owner');
          const offerSequence = Number(this.getNodeParameter('offerSequence', i));
          if (!Number.isInteger(offerSequence) || offerSequence < 0) {
            throw new NodeOperationError(this.getNode(), 'Offer Sequence must be a non-negative integer', { itemIndex: i });
          }
          const additionalFields = this.getNodeParameter('additionalFields', i, {}) as any;
          const tx: any = {
            TransactionType: 'EscrowCancel',
            Account: wallet.classicAddress,
            Owner: owner,
            OfferSequence: offerSequence,
          };
          if (additionalFields.sourceTag !== undefined && additionalFields.sourceTag !== '') {
            tx.SourceTag = Number(additionalFields.sourceTag);
          }
          const memos = buildMemos(additionalFields.memos);
          if (memos) tx.Memos = memos;

          const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
          const timeoutSec = waitForValidation ? (this.getNodeParameter('validationTimeout', i, 30) as number) : 30;

          result = await signAndSubmit(tx, wallet, { additionalFields, feeUnits: 1, waitForValidation, timeoutSec });
          result.owner = owner;
          result.offerSequence = offerSequence;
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

const XRPL_TX_RIPPLE_EPOCH_OFFSET = 946684800;

const XRPL_TX_NETWORK_URLS: Record<string, string> = {
	mainnet: 'https://s1.ripple.com:51234/',
	mainnetFullHistory: 'https://s2.ripple.com:51234/',
	mainnetCluster: 'https://xrplcluster.com/',
	testnet: 'https://s.altnet.rippletest.net:51234/',
	devnet: 'https://s.devnet.rippletest.net:51234/',
};

const XRPL_TX_AMOUNT_FIELDS: string[] = [
	'Amount', 'Amount2', 'Balance', 'BidMax', 'BidMin', 'DeliverMax', 'DeliverMin', 'EPrice', 'LimitAmount',
	'LPTokenIn', 'LPTokenOut', 'MinAccountCreateAmount', 'SendMax', 'SignatureReward', 'TakerGets', 'TakerPays',
];

const XRPL_TX_ISSUE_FIELDS: string[] = ['Asset', 'Asset2'];

const XRPL_TX_SECRET_FIELDS: string[] = ['secret', 'seed', 'seed_hex', 'passphrase', 'key_type', 'offline'];

const XRPL_TX_ERROR_HINTS: Record<string, string> = {
	actNotFound: 'The account does not exist on this network. New accounts must be funded with at least the base reserve in XRP.',
	txnNotFound: 'The transaction was not found. It may not exist, may not be validated yet, or the server may not have the full history (try a full-history server such as s2.ripple.com).',
	unknownCmd: 'The server does not support this method. "simulate" requires rippled 2.4.0+; some helper methods are Clio-only.',
	notImpl: 'The method is not implemented on this server. "simulate" requires rippled 2.4.0+.',
	lgrNotFound: 'The requested ledger is not available on this server.',
	invalidParams: 'One or more request parameters are invalid.',
	noNetwork: 'The server is not synced to the network.',
	noCurrent: 'The server does not know the current ledger (not synced).',
	tooBusy: 'The server is too busy. Retry later or use a different server.',
	amendmentBlocked: 'The server is amendment-blocked and must be upgraded.',
	slowDown: 'Rate limited by the server. Slow down requests.',
	excessiveLgrRange: 'The ledger range is too large (max 1000 ledgers).',
	invalidLgrRange: 'The ledger range is invalid.',
};

type XrplTransactionSubmitSettings = {
	waitForValidation: boolean;
	timeoutMs: number;
	intervalMs: number;
	errorOnFailure: boolean;
};

function resolveXrplTransactionBaseUrl(credentials: any): string {
	const network: string = String(credentials?.network ?? '');
	let url = '';
	if (network === 'custom') {
		url = String(credentials.customUrl || credentials.baseUrl || '');
	} else if (credentials?.baseUrl) {
		url = String(credentials.baseUrl);
	} else if (network && XRPL_TX_NETWORK_URLS[network]) {
		url = XRPL_TX_NETWORK_URLS[network];
	} else if (credentials?.url) {
		url = String(credentials.url);
	} else {
		url = XRPL_TX_NETWORK_URLS.mainnet;
	}
	return url.trim();
}

function xrplTransactionSleep(ms: number): Promise<void> {
	return new Promise<void>((resolve: () => void) => setTimeout(resolve, ms));
}

function xrplTransactionDropsToXrp(drops: string | number): string {
	const str = String(drops).trim();
	if (!/^-?\d+$/.test(str)) return str;
	const negative = str.startsWith('-');
	const digits = (negative ? str.slice(1) : str).padStart(7, '0');
	const whole = digits.slice(0, -6).replace(/^0+(?=\d)/, '');
	const fraction = digits.slice(-6).replace(/0+$/, '');
	return (negative ? '-' : '') + whole + (fraction ? '.' + fraction : '');
}

function xrplTransactionXrpToDrops(xrp: string | number): string {
	const str = String(xrp).trim();
	if (!/^\d+(\.\d{1,6})?$/.test(str)) {
		throw new Error(`Invalid XRP amount "${str}" (must be a positive number with at most 6 decimal places)`);
	}
	const parts = str.split('.');
	const whole = parts[0];
	const fraction = (parts[1] ?? '').padEnd(6, '0');
	return (whole + fraction).replace(/^0+(?=\d)/, '');
}

function xrplTransactionCurrencyToHex(code: string): string {
	const trimmed = String(code).trim();
	if (/^[0-9A-Fa-f]{40}$/.test(trimmed)) return trimmed.toUpperCase();
	if (trimmed.length === 3) return trimmed;
	const hex = Buffer.from(trimmed, 'utf8').toString('hex').toUpperCase();
	if (hex.length > 40) {
		throw new Error(`Currency code "${trimmed}" is too long (max 20 bytes for non-standard codes)`);
	}
	return hex.padEnd(40, '0');
}

function xrplTransactionNormalizeTx(tx: Record<string, any>, amountsInXrp: boolean): Record<string, any> {
	const out: Record<string, any> = { ...tx };
	for (const secretField of XRPL_TX_SECRET_FIELDS) {
		delete out[secretField];
	}
	for (const field of XRPL_TX_AMOUNT_FIELDS) {
		const value = out[field];
		if (value === undefined || value === null) continue;
		if (typeof value === 'string' || typeof value === 'number') {
			out[field] = amountsInXrp ? xrplTransactionXrpToDrops(value) : String(value);
		} else if (typeof value === 'object' && typeof value.currency === 'string') {
			out[field] = { ...value, currency: xrplTransactionCurrencyToHex(value.currency) };
		}
	}
	for (const field of XRPL_TX_ISSUE_FIELDS) {
		const value = out[field];
		if (value && typeof value === 'object' && typeof value.currency === 'string' && value.currency !== 'XRP') {
			out[field] = { ...value, currency: xrplTransactionCurrencyToHex(value.currency) };
		}
	}
	return out;
}

function xrplTransactionParseJson(
	this: IExecuteFunctions,
	value: any,
	fieldName: string,
	itemIndex: number,
): Record<string, any> {
	let parsed: any = value;
	if (typeof parsed === 'string') {
		try {
			parsed = JSON.parse(parsed);
		} catch (error: any) {
			throw new NodeOperationError(this.getNode(), `${fieldName} is not valid JSON: ${error.message}`, { itemIndex });
		}
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
		throw new NodeOperationError(this.getNode(), `${fieldName} must be a JSON object`, { itemIndex });
	}
	if (parsed.tx_json && typeof parsed.tx_json === 'object' && !parsed.TransactionType) {
		parsed = parsed.tx_json;
	}
	return { ...parsed } as Record<string, any>;
}

function xrplTransactionResolveAccount(this: IExecuteFunctions, account: string, itemIndex: number): string {
	const trimmed = String(account ?? '').trim();
	if (isValidXAddress(trimmed)) {
		return (xAddressToClassicAddress(trimmed) as any).classicAddress as string;
	}
	if (!isValidClassicAddress(trimmed)) {
		throw new NodeOperationError(this.getNode(), `Invalid XRPL account address: "${trimmed}"`, { itemIndex });
	}
	return trimmed;
}

function xrplTransactionParseLedgerIndex(value: any): string | number {
	const str = String(value ?? '').trim();
	if (/^\d+$/.test(str)) return Number(str);
	return str || 'validated';
}

function xrplTransactionGetWallet(this: IExecuteFunctions, credentials: any, itemIndex: number): Wallet {
	const seed = credentials?.seed || credentials?.walletSeed || credentials?.secret || credentials?.familySeed;
	if (!seed) {
		throw new NodeOperationError(
			this.getNode(),
			'No wallet seed configured in the XRPL credentials. A seed is required to sign transactions.',
			{ itemIndex },
		);
	}
	const cleanSeed = String(seed).trim();
	const walletOptions: Record<string, any> = {};
	const rawAlgorithm = String(credentials?.algorithm || credentials?.keyType || '').toLowerCase();
	if (rawAlgorithm && !cleanSeed.startsWith('sEd')) {
		if (rawAlgorithm.includes('secp')) walletOptions.algorithm = 'ecdsa-secp256k1';
		else if (rawAlgorithm.includes('ed25519')) walletOptions.algorithm = 'ed25519';
	}
	if (credentials?.masterAddress && isValidClassicAddress(String(credentials.masterAddress))) {
		walletOptions.masterAddress = String(credentials.masterAddress);
	}
	try {
		return Wallet.fromSeed(cleanSeed, walletOptions as any);
	} catch (error: any) {
		// Never include the seed or the raw error (which may echo input) in the message
		throw new NodeOperationError(this.getNode(), 'The wallet seed in the XRPL credentials is invalid.', { itemIndex });
	}
}

function xrplTransactionRpcError(
	this: IExecuteFunctions,
	method: string,
	result: any,
	itemIndex?: number,
): NodeOperationError {
	const code: string = String(result?.error ?? 'unknownError');
	const message: string = String(result?.error_message ?? result?.error_exception ?? code);
	const hint = XRPL_TX_ERROR_HINTS[code];
	return new NodeOperationError(this.getNode(), `XRPL "${method}" failed: ${code} - ${message}`, {
		itemIndex,
		description: hint ?? `Error code: ${code}`,
	});
}

async function xrplTransactionRpc(
	this: IExecuteFunctions,
	credentials: any,
	method: string,
	params: Record<string, any>,
	throwOnError: boolean = true,
	itemIndex?: number,
): Promise<any> {
	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
		Accept: 'application/json',
	};
	if (credentials?.apiKey && credentials?.apiKeyHeader) {
		headers[String(credentials.apiKeyHeader)] = String(credentials.apiKey);
	}
	const options: any = {
		method: 'POST',
		url: resolveXrplTransactionBaseUrl(credentials),
		headers,
		body: { method, params: [params] },
		json: true,
	};
	let response: any;
	try {
		response = (await this.helpers.httpRequest(options)) as any;
	} catch (error: any) {
		const body: any = error?.response?.body ?? error?.cause?.response?.data ?? error?.response?.data;
		const bodyResult: any = body?.result ?? body;
		if (bodyResult && typeof bodyResult === 'object' && bodyResult.error) {
			if (!throwOnError) return bodyResult;
			throw xrplTransactionRpcError.call(this, method, bodyResult, itemIndex);
		}
		throw new NodeOperationError(this.getNode(), `XRPL request "${method}" failed: ${error?.message ?? 'Unknown error'}`, {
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
	let result: any = response?.result ?? response;
	if (!response?.result && response?.error) {
		result = typeof response.error === 'object'
			? { status: 'error', error: response.error.code ?? response.error.message, error_message: response.error.message }
			: { status: 'error', error: response.error, error_message: response.error_message };
	}
	if (result && typeof result === 'object' && (result.status === 'error' || result.error)) {
		if (!throwOnError) return result;
		throw xrplTransactionRpcError.call(this, method, result, itemIndex);
	}
	return result;
}

function xrplTransactionEnrich(entry: any): any {
	if (!entry || typeof entry !== 'object') return entry;
	const out: Record<string, any> = { ...entry };
	const meta: any = entry.meta ?? entry.metaData ?? entry.metadata;
	if (meta && typeof meta === 'object') {
		out.transactionResult = meta.TransactionResult;
		out.successful = meta.TransactionResult === 'tesSUCCESS';
		const delivered = meta.delivered_amount ?? meta.DeliveredAmount;
		if (delivered !== undefined) {
			// Always report delivered_amount (never Amount) to be safe with partial payments
			out.deliveredAmount = delivered;
			if (typeof delivered === 'string' && /^\d+$/.test(delivered)) {
				out.deliveredAmountXrp = xrplTransactionDropsToXrp(delivered);
			}
		}
	}
	const txObj: any = entry.tx_json ?? entry.tx ?? entry;
	if (txObj && typeof txObj === 'object') {
		if (typeof txObj.Fee === 'string' && /^\d+$/.test(txObj.Fee)) {
			out.feeXrp = xrplTransactionDropsToXrp(txObj.Fee);
		}
		const date = typeof txObj.date === 'number' ? txObj.date : typeof entry.date === 'number' ? entry.date : undefined;
		if (date !== undefined && !entry.close_time_iso) {
			out.dateIso = new Date((date + XRPL_TX_RIPPLE_EPOCH_OFFSET) * 1000).toISOString();
		}
	}
	return out;
}

function xrplTransactionSubmitSettings(options: Record<string, any>, waitForValidation: boolean): XrplTransactionSubmitSettings {
	const timeoutSeconds = Number(options.validationTimeout ?? 30);
	const intervalSeconds = Number(options.pollInterval ?? 1);
	return {
		waitForValidation,
		timeoutMs: Math.max(1, timeoutSeconds) * 1000,
		intervalMs: Math.max(0.25, intervalSeconds) * 1000,
		errorOnFailure: options.errorOnFailure !== false,
	};
}

async function xrplTransactionAutofill(
	this: IExecuteFunctions,
	credentials: any,
	tx: Record<string, any>,
	lastLedgerOffset: number,
	maxFeeDrops: number,
	itemIndex: number,
): Promise<Record<string, any>> {
	const filled: Record<string, any> = { ...tx };
	const serverInfo = (await xrplTransactionRpc.call(this, credentials, 'server_info', {}, true, itemIndex)) as any;
	const info: any = serverInfo?.info ?? {};

	const networkId = Number(info.network_id);
	if (filled.NetworkID === undefined && Number.isFinite(networkId) && networkId > 1024) {
		filled.NetworkID = networkId;
	}

	if (filled.Sequence === undefined) {
		if (filled.TicketSequence !== undefined) {
			filled.Sequence = 0;
		} else {
			const accountInfo = (await xrplTransactionRpc.call(
				this,
				credentials,
				'account_info',
				{ account: filled.Account, ledger_index: 'current' },
				true,
				itemIndex,
			)) as any;
			const sequence = accountInfo?.account_data?.Sequence;
			if (sequence === undefined) {
				throw new NodeOperationError(this.getNode(), 'Could not determine account Sequence from account_info', { itemIndex });
			}
			filled.Sequence = Number(sequence);
		}
	}

	if (filled.Fee === undefined) {
		const feeResult = (await xrplTransactionRpc.call(this, credentials, 'fee', {}, true, itemIndex)) as any;
		const drops: any = feeResult?.drops ?? {};
		const baseFee = Number(drops.base_fee ?? 10) || 10;
		const openLedgerFee = Number(drops.open_ledger_fee ?? baseFee) || baseFee;
		const unitFee = Math.max(baseFee, openLedgerFee);
		if (unitFee > maxFeeDrops) {
			throw new NodeOperationError(
				this.getNode(),
				`Current network fee (${unitFee} drops) exceeds the configured maximum (${maxFeeDrops} drops)`,
				{ itemIndex, description: 'The network is under load. Increase "Max Fee (Drops)" or retry later.' },
			);
		}
		let fee = unitFee;
		const transactionType = String(filled.TransactionType ?? '');
		if (transactionType === 'EscrowFinish' && filled.Fulfillment) {
			const fulfillmentBytes = Math.ceil(String(filled.Fulfillment).length / 2);
			fee = Math.max(fee, unitFee * (33 + Math.ceil(fulfillmentBytes / 16)));
		}
		if (transactionType === 'AccountDelete' || transactionType === 'AMMCreate') {
			const reserveIncXrp = Number(info?.validated_ledger?.reserve_inc_xrp ?? 0.2);
			const reserveIncDrops = Math.round(reserveIncXrp * 1000000);
			fee = Math.max(fee, reserveIncDrops);
		}
		filled.Fee = String(fee);
	}

	if (filled.LastLedgerSequence === undefined) {
		let validatedSeq = Number(info?.validated_ledger?.seq);
		if (!validatedSeq) {
			const ledger = (await xrplTransactionRpc.call(
				this,
				credentials,
				'ledger',
				{ ledger_index: 'validated' },
				true,
				itemIndex,
			)) as any;
			validatedSeq = Number(ledger?.ledger_index ?? ledger?.ledger?.ledger_index);
		}
		if (!validatedSeq) {
			throw new NodeOperationError(this.getNode(), 'Could not determine the latest validated ledger index', { itemIndex });
		}
		filled.LastLedgerSequence = validatedSeq + Math.max(1, Math.floor(lastLedgerOffset));
	}

	return filled;
}

async function xrplTransactionWaitForValidation(
	this: IExecuteFunctions,
	credentials: any,
	hash: string,
	minLedger: number | undefined,
	maxLedger: number | undefined,
	timeoutMs: number,
	intervalMs: number,
	itemIndex: number,
): Promise<{ validated: boolean; expired: boolean; timedOut: boolean; result: any }> {
	const deadline = Date.now() + timeoutMs;
	let last: any;
	for (;;) {
		const params: Record<string, any> = { transaction: hash, binary: false };
		if (minLedger && maxLedger && maxLedger >= minLedger && maxLedger - minLedger <= 1000) {
			params.min_ledger = minLedger;
			params.max_ledger = maxLedger;
		}
		let res: any;
		try {
			res = (await xrplTransactionRpc.call(this, credentials, 'tx', params, false, itemIndex)) as any;
		} catch (error: any) {
			res = { error: 'requestFailed', error_message: error?.message };
		}
		last = res;
		if (res && !res.error && res.validated === true) {
			return { validated: true, expired: false, timedOut: false, result: res };
		}
		if (res?.error === 'txnNotFound' && res?.searched_all === true) {
			return { validated: false, expired: true, timedOut: false, result: res };
		}
		if (Date.now() + intervalMs > deadline) {
			return { validated: false, expired: false, timedOut: true, result: last };
		}
		await xrplTransactionSleep(intervalMs);
	}
}

async function xrplTransactionFinalizeSubmission(
	this: IExecuteFunctions,
	credentials: any,
	submitResult: any,
	hash: string | undefined,
	txJson: Record<string, any>,
	txBlob: string | undefined,
	settings: XrplTransactionSubmitSettings,
	itemIndex: number,
): Promise<Record<string, any>> {
	const engineResult = String(submitResult?.engine_result ?? '');
	const prefix = engineResult.slice(0, 3);
	const notApplied = ['tem', 'tef', 'tel'].includes(prefix) && !['tefPAST_SEQ', 'tefALREADY'].includes(engineResult);

	const output: Record<string, any> = {
		hash: hash ?? null,
		status: 'submitted',
		successful: null,
		validated: false,
		engineResult,
		engineResultCode: submitResult?.engine_result_code,
		engineResultMessage: submitResult?.engine_result_message,
		finalResult: null,
		submission: {
			accepted: submitResult?.accepted,
			applied: submitResult?.applied,
			broadcast: submitResult?.broadcast,
			queued: submitResult?.queued,
			kept: submitResult?.kept,
			openLedgerCost: submitResult?.open_ledger_cost,
			validatedLedgerIndex: submitResult?.validated_ledger_index,
		},
		transaction: submitResult?.tx_json ?? txJson,
	};
	if (txBlob) output.txBlob = txBlob;
	const fee = output.transaction?.Fee;
	if (typeof fee === 'string' && /^\d+$/.test(fee)) output.feeXrp = xrplTransactionDropsToXrp(fee);

	if (notApplied) {
		output.status = 'rejected';
		output.successful = false;
		output.finalResult = engineResult;
		if (settings.errorOnFailure) {
			throw new NodeOperationError(
				this.getNode(),
				`Transaction rejected: ${engineResult} - ${submitResult?.engine_result_message ?? ''}`,
				{ itemIndex, description: 'tem/tef/tel results are not applied to the ledger and no fee is charged.' },
			);
		}
		return output;
	}

	if (!settings.waitForValidation) {
		output.status = engineResult === 'terQUEUED' ? 'queued' : 'submitted';
		output.note = 'engine_result is preliminary. Use "Get" with the hash to check the final validated result.';
		return output;
	}

	if (!hash) {
		output.note = 'Could not determine the transaction hash; unable to wait for validation.';
		return output;
	}

	const minLedger = Number(submitResult?.validated_ledger_index) || undefined;
	const maxLedger = Number(txJson?.LastLedgerSequence ?? submitResult?.tx_json?.LastLedgerSequence) || undefined;
	const wait = await xrplTransactionWaitForValidation.call(
		this,
		credentials,
		hash,
		minLedger,
		maxLedger,
		settings.timeoutMs,
		settings.intervalMs,
		itemIndex,
	);

	if (wait.validated) {
		const enriched = xrplTransactionEnrich(wait.result);
		const finalResult = String(wait.result?.meta?.TransactionResult ?? '');
		output.validated = true;
		output.finalResult = finalResult;
		output.successful = finalResult === 'tesSUCCESS';
		output.status = output.successful ? 'success' : 'failed';
		output.ledgerIndex = wait.result?.ledger_index;
		output.meta = wait.result?.meta;
		if (enriched.deliveredAmount !== undefined) output.deliveredAmount = enriched.deliveredAmount;
		if (enriched.deliveredAmountXrp !== undefined) output.deliveredAmountXrp = enriched.deliveredAmountXrp;
		if (enriched.dateIso) output.dateIso = enriched.dateIso;
		if (!output.successful && settings.errorOnFailure) {
			throw new NodeOperationError(
				this.getNode(),
				`Transaction ${hash} was validated with result ${finalResult}`,
				{
					itemIndex,
					description: finalResult.startsWith('tec')
						? 'tec results are final failures: the transaction was included in the ledger and the fee was consumed.'
						: 'The transaction did not succeed.',
				},
			);
		}
		return output;
	}

	if (wait.expired) {
		output.status = 'expired';
		output.successful = false;
		output.finalResult = 'tefMAX_LEDGER';
		if (settings.errorOnFailure) {
			throw new NodeOperationError(
				this.getNode(),
				`Transaction ${hash} was not included before LastLedgerSequence ${maxLedger} and has expired`,
				{ itemIndex, description: 'The transaction will never be applied. It is safe to resubmit a new transaction.' },
			);
		}
		return output;
	}

	output.status = 'pending';
	output.timedOut = true;
	output.note = `Not validated within ${settings.timeoutMs / 1000}s. Use "Get" with the hash to check later.`;
	return output;
}

export async function executeTransactionOperations(
	this: IExecuteFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const returnData: INodeExecutionData[] = [];
	const operation = this.getNodeParameter('operation', 0) as string;
	const credentials = (await this.getCredentials('xrplApi')) as any;

	for (let i = 0; i < items.length; i++) {
		try {
			let results: any[] = [];

			switch (operation) {
				case 'submit': {
					const inputType = this.getNodeParameter('submitInputType', i, 'txJson') as string;
					const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
					const options = this.getNodeParameter('submitOptions', i, {}) as Record<string, any>;
					const settings = xrplTransactionSubmitSettings(options, waitForValidation);

					let txBlob: string;
					let txJson: Record<string, any> = {};
					let hash: string | undefined;

					if (inputType === 'txBlob') {
						txBlob = String(this.getNodeParameter('txBlob', i, '') as string).trim();
						if (!txBlob || !/^[0-9A-Fa-f]+$/.test(txBlob) || txBlob.length % 2 !== 0) {
							throw new NodeOperationError(this.getNode(), 'Signed Transaction Blob must be a non-empty hex string', { itemIndex: i });
						}
						try {
							txJson = decode(txBlob) as any;
						} catch (error: any) {
							throw new NodeOperationError(this.getNode(), `Transaction blob could not be decoded: ${error.message}`, { itemIndex: i });
						}
						const hasSigners = Array.isArray(txJson.Signers) && txJson.Signers.length > 0;
						if (!txJson.TxnSignature && !hasSigners) {
							throw new NodeOperationError(this.getNode(), 'Transaction blob is not signed (no TxnSignature or Signers)', {
								itemIndex: i,
								description: 'Use the "Transaction JSON" input type to sign with the credential wallet.',
							});
						}
						try {
							hash = hashes.hashSignedTx(txBlob);
						} catch (error: any) {
							hash = undefined;
						}
					} else {
						const raw = xrplTransactionParseJson.call(this, this.getNodeParameter('txJson', i), 'Transaction JSON', i);
						let tx = xrplTransactionNormalizeTx(raw, options.amountsInXrp === true);
						if (tx.TxnSignature || tx.Signers) {
							throw new NodeOperationError(
								this.getNode(),
								'Transaction JSON is already signed. Use the "Signed Transaction Blob" input or the "Submit Multisigned" operation.',
								{ itemIndex: i },
							);
						}
						if (!tx.TransactionType) {
							throw new NodeOperationError(this.getNode(), 'Transaction JSON must include "TransactionType"', { itemIndex: i });
						}
						const wallet = xrplTransactionGetWallet.call(this, credentials, i);
						if (!tx.Account) tx.Account = wallet.classicAddress;
						const autofill = this.getNodeParameter('autofill', i, true) as boolean;
						if (autofill) {
							tx = await xrplTransactionAutofill.call(
								this,
								credentials,
								tx,
								Number(options.lastLedgerOffset ?? 20),
								Number(options.maxFeeDrops ?? 100000),
								i,
							);
						} else if (tx.Sequence === undefined || tx.Fee === undefined) {
							throw new NodeOperationError(this.getNode(), 'Sequence and Fee are required when Autofill is disabled', { itemIndex: i });
						}
						let signed: any;
						try {
							signed = wallet.sign(tx as any) as any;
						} catch (error: any) {
							throw new NodeOperationError(this.getNode(), `Failed to sign transaction: ${error.message}`, { itemIndex: i });
						}
						txBlob = signed.tx_blob as string;
						hash = signed.hash as string;
						txJson = tx;
					}

					const submitResult = (await xrplTransactionRpc.call(
						this,
						credentials,
						'submit',
						{ tx_blob: txBlob, fail_hard: options.failHard === true },
						true,
						i,
					)) as any;
					hash = submitResult?.tx_json?.hash ?? hash;

					const output = await xrplTransactionFinalizeSubmission.call(
						this,
						credentials,
						submitResult,
						hash,
						txJson,
						txBlob,
						settings,
						i,
					);
					results = [output];
					break;
				}

				case 'submitMultisigned': {
					const waitForValidation = this.getNodeParameter('waitForValidation', i, true) as boolean;
					const options = this.getNodeParameter('multisignedOptions', i, {}) as Record<string, any>;
					const addSignature = this.getNodeParameter('addCredentialSignature', i, false) as boolean;
					const settings = xrplTransactionSubmitSettings(options, waitForValidation);

					let tx = xrplTransactionNormalizeTx(
						xrplTransactionParseJson.call(this, this.getNodeParameter('multisignedTxJson', i), 'Multisigned Transaction JSON', i),
						false,
					);
					if (!tx.TransactionType || !tx.Account) {
						throw new NodeOperationError(this.getNode(), 'Multisigned transaction must include "TransactionType" and "Account"', { itemIndex: i });
					}
					if (tx.SigningPubKey === undefined) tx.SigningPubKey = '';

					if (addSignature) {
						const wallet = xrplTransactionGetWallet.call(this, credentials, i);
						const existingSigners: any[] = Array.isArray(tx.Signers) ? tx.Signers : [];
						const alreadySigned = existingSigners.some((s: any) => s?.Signer?.Account === wallet.classicAddress);
						if (!alreadySigned) {
							const unsigned: Record<string, any> = { ...tx };
							delete unsigned.Signers;
							delete unsigned.TxnSignature;
							unsigned.SigningPubKey = '';
							let ownSigned: any;
							try {
								ownSigned = wallet.sign(unsigned as any, true) as any;
							} catch (error: any) {
								throw new NodeOperationError(this.getNode(), `Failed to multisign transaction: ${error.message}`, { itemIndex: i });
							}
							if (existingSigners.length > 0) {
								let combined: string;
								try {
									combined = multisign([{ ...unsigned, Signers: existingSigners } as any, ownSigned.tx_blob as string]);
								} catch (error: any) {
									throw new NodeOperationError(this.getNode(), `Failed to combine signatures: ${error.message}`, { itemIndex: i });
								}
								tx = decode(combined) as any;
							} else {
								tx = decode(ownSigned.tx_blob as string) as any;
							}
						}
					}

					if (!Array.isArray(tx.Signers) || tx.Signers.length === 0) {
						throw new NodeOperationError(this.getNode(), 'Multisigned transaction must contain a non-empty "Signers" array', { itemIndex: i });
					}

					const submitResult = (await xrplTransactionRpc.call(
						this,
						credentials,
						'submit_multisigned',
						{ tx_json: tx, fail_hard: options.failHard === true },
						true,
						i,
					)) as any;

					let hash: string | undefined = submitResult?.tx_json?.hash;
					if (!hash && submitResult?.tx_blob) {
						try {
							hash = hashes.hashSignedTx(String(submitResult.tx_blob));
						} catch (error: any) {
							hash = undefined;
						}
					}

					const output = await xrplTransactionFinalizeSubmission.call(
						this,
						credentials,
						submitResult,
						hash,
						tx,
						submitResult?.tx_blob,
						settings,
						i,
					);
					results = [output];
					break;
				}

				case 'get': {
					const lookupBy = this.getNodeParameter('lookupBy', i, 'hash') as string;
					const options = this.getNodeParameter('getOptions', i, {}) as Record<string, any>;
					const params: Record<string, any> = { binary: options.binary === true };
					if (lookupBy === 'ctid') {
						const ctid = String(this.getNodeParameter('ctid', i, '') as string).trim().toUpperCase();
						if (!/^C[0-9A-F]{15}$/.test(ctid)) {
							throw new NodeOperationError(this.getNode(), `Invalid CTID "${ctid}" (expected 16 hex characters starting with "C")`, { itemIndex: i });
						}
						params.ctid = ctid;
					} else {
						const hash = String(this.getNodeParameter('transactionHash', i, '') as string).trim();
						if (!/^[0-9A-Fa-f]{64}$/.test(hash)) {
							throw new NodeOperationError(this.getNode(), `Invalid transaction hash "${hash}" (expected 64 hex characters)`, { itemIndex: i });
						}
						params.transaction = hash.toUpperCase();
					}
					const minLedger = Number(options.minLedger ?? 0);
					const maxLedger = Number(options.maxLedger ?? 0);
					if (minLedger > 0 && maxLedger > 0) {
						if (maxLedger < minLedger) {
							throw new NodeOperationError(this.getNode(), 'Max Ledger must be greater than or equal to Min Ledger', { itemIndex: i });
						}
						params.min_ledger = minLedger;
						params.max_ledger = maxLedger;
					}
					const res = (await xrplTransactionRpc.call(this, credentials, 'tx', params, true, i)) as any;
					const enriched = xrplTransactionEnrich(res);
					enriched.validated = res?.validated === true;
					if (!enriched.validated) {
						enriched.note = 'Transaction is not yet in a validated ledger; its result may still change.';
					}
					results = [enriched];
					break;
				}

				case 'getInLedger': {
					const txHash = String(this.getNodeParameter('txHash', i, '') as string).trim();
					if (!/^[0-9A-Fa-f]{64}$/.test(txHash)) {
						throw new NodeOperationError(this.getNode(), `Invalid transaction hash "${txHash}" (expected 64 hex characters)`, { itemIndex: i });
					}
					const selector = this.getNodeParameter('ledgerSelector', i, 'ledgerIndex') as string;
					const params: Record<string, any> = { tx_hash: txHash.toUpperCase() };
					if (selector === 'ledgerHash') {
						const ledgerHash = String(this.getNodeParameter('ledgerHash', i, '') as string).trim();
						if (!/^[0-9A-Fa-f]{64}$/.test(ledgerHash)) {
							throw new NodeOperationError(this.getNode(), `Invalid ledger hash "${ledgerHash}"`, { itemIndex: i });
						}
						params.ledger_hash = ledgerHash.toUpperCase();
					} else {
						const ledgerIndex = xrplTransactionParseLedgerIndex(this.getNodeParameter('ledgerIndex', i, 'validated'));
						if (ledgerIndex === 'current') {
							throw new NodeOperationError(this.getNode(), 'transaction_entry does not support the "current" ledger', { itemIndex: i });
						}
						params.ledger_index = ledgerIndex;
					}
					const res = (await xrplTransactionRpc.call(this, credentials, 'transaction_entry', params, true, i)) as any;
					results = [xrplTransactionEnrich(res)];
					break;
				}

				case 'getAll': {
					const account = xrplTransactionResolveAccount.call(this, this.getNodeParameter('account', i, '') as string, i);
					const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
					const limit = returnAll ? 0 : Number(this.getNodeParameter('limit', i, 50));
					const options = this.getNodeParameter('getAllOptions', i, {}) as Record<string, any>;
					const binary = options.binary === true;
					const typeFilter: string[] = Array.isArray(options.transactionTypeFilter) ? options.transactionTypeFilter : [];

					const baseParams: Record<string, any> = { account, binary, forward: options.forward === true };
					if (options.ledgerIndex !== undefined && String(options.ledgerIndex).trim() !== '') {
						baseParams.ledger_index = xrplTransactionParseLedgerIndex(options.ledgerIndex);
					} else {
						baseParams.ledger_index_min = Number(options.ledgerIndexMin ?? -1);
						baseParams.ledger_index_max = Number(options.ledgerIndexMax ?? -1);
					}

					let marker: any;
					if (options.marker !== undefined && String(options.marker).trim() !== '') {
						const rawMarker = String(options.marker).trim();
						try {
							marker = JSON.parse(rawMarker);
						} catch (error: any) {
							marker = rawMarker;
						}
					}

					const pageSize = returnAll || typeFilter.length > 0 ? 200 : Math.min(Math.max(limit, 10), 400);
					const collected: any[] = [];

					do {
						const pageParams: Record<string, any> = { ...baseParams, limit: pageSize };
						if (marker !== undefined) pageParams.marker = marker;
						const res = (await xrplTransactionRpc.call(this, credentials, 'account_tx', pageParams, true, i)) as any;
						let transactions: any[] = Array.isArray(res?.transactions) ? res.transactions : [];
						if (typeFilter.length > 0) {
							transactions = transactions.filter((entry: any) => {
								let transactionType: string | undefined = entry?.tx?.TransactionType ?? entry?.tx_json?.TransactionType;
								if (!transactionType && typeof entry?.tx_blob === 'string') {
									try {
										transactionType = (decode(entry.tx_blob) as any).TransactionType;
									} catch (error: any) {
										transactionType = undefined;
									}
								}
								return transactionType !== undefined && typeFilter.includes(transactionType);
							});
						}
						collected.push(...transactions);
						marker = res?.marker;
						if (!returnAll && collected.length >= limit) break;
					} while (marker !== undefined && marker !== null);

					const finalList = returnAll ? collected : collected.slice(0, limit);
					results = finalList.map((entry: any) => ({ account, ...xrplTransactionEnrich(entry) }));
					break;
				}

				case 'getFee': {
					const res = (await xrplTransactionRpc.call(this, credentials, 'fee', {}, true, i)) as any;
					const drops: any = res?.drops ?? {};
					const feesXrp: Record<string, string> = {};
					for (const key of Object.keys(drops)) {
						const value = drops[key];
						if ((typeof value === 'string' || typeof value === 'number') && /^\d+$/.test(String(value))) {
							feesXrp[key] = xrplTransactionDropsToXrp(value);
						}
					}
					const baseFee = Number(drops.base_fee ?? 10) || 10;
					const openLedgerFee = Number(drops.open_ledger_fee ?? baseFee) || baseFee;
					const recommended = Math.max(baseFee, openLedgerFee);
					results = [
						{
							...res,
							feesXrp,
							recommendedFeeDrops: String(recommended),
							recommendedFeeXrp: xrplTransactionDropsToXrp(recommended),
						},
					];
					break;
				}

				case 'simulate': {
					const inputType = this.getNodeParameter('simulateInputType', i, 'txJson') as string;
					const options = this.getNodeParameter('simulateOptions', i, {}) as Record<string, any>;
					const params: Record<string, any> = { binary: options.binary === true };
					if (inputType === 'txBlob') {
						const blob = String(this.getNodeParameter('simulateTxBlob', i, '') as string).trim();
						if (!blob || !/^[0-9A-Fa-f]+$/.test(blob) || blob.length % 2 !== 0) {
							throw new NodeOperationError(this.getNode(), 'Unsigned Transaction Blob must be a non-empty hex string', { itemIndex: i });
						}
						params.tx_blob = blob;
					} else {
						const tx = xrplTransactionNormalizeTx(
							xrplTransactionParseJson.call(this, this.getNodeParameter('simulateTxJson', i), 'Transaction JSON', i),
							options.amountsInXrp === true,
						);
						if (tx.TxnSignature || (Array.isArray(tx.Signers) && tx.Signers.some((s: any) => s?.Signer?.TxnSignature))) {
							throw new NodeOperationError(this.getNode(), 'Simulate requires an unsigned transaction (remove TxnSignature / signatures)', { itemIndex: i });
						}
						if (!tx.TransactionType) {
							throw new NodeOperationError(this.getNode(), 'Transaction JSON must include "TransactionType"', { itemIndex: i });
						}
						if (!tx.Account) {
							if (options.useCredentialAccount === false) {
								throw new NodeOperationError(this.getNode(), 'Transaction JSON must include "Account"', { itemIndex: i });
							}
							const wallet = xrplTransactionGetWallet.call(this, credentials, i);
							tx.Account = wallet.classicAddress;
						}
						params.tx_json = tx;
					}
					const res = (await xrplTransactionRpc.call(this, credentials, 'simulate', params, true, i)) as any;
					const enriched = xrplTransactionEnrich(res);
					enriched.simulated = true;
					if (enriched.engine_result !== undefined) {
						enriched.successful = enriched.engine_result === 'tesSUCCESS';
					}
					results = [enriched];
					break;
				}

				default:
					throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
			}

			for (const result of results) {
				returnData.push({ json: result, pairedItem: { item: i } });
			}
		} catch (error: any) {
			if (this.continueOnFail()) {
				returnData.push({
					json: { error: error?.message ?? 'Unknown error', description: error?.description },
					pairedItem: { item: i },
				});
			} else {
				throw error;
			}
		}
	}

	return returnData;
}

const LEDGER_DEFAULT_BASE_URL = 'https://s1.ripple.com:51234/';

const LEDGER_NETWORK_URLS: Record<string, string> = {
  mainnet: 'https://s1.ripple.com:51234/',
  mainnetS1: 'https://s1.ripple.com:51234/',
  s1: 'https://s1.ripple.com:51234/',
  mainnetS2: 'https://s2.ripple.com:51234/',
  mainnetFullHistory: 'https://s2.ripple.com:51234/',
  s2: 'https://s2.ripple.com:51234/',
  xrplCluster: 'https://xrplcluster.com/',
  mainnetCluster: 'https://xrplcluster.com/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const LEDGER_RPC_ERROR_HINTS: Record<string, string> = {
  lgrNotFound:
    'The requested ledger is not available on this server. Use "Validated", or a full-history server (s2.ripple.com / xrplcluster.com) for older ledgers.',
  entryNotFound: 'No ledger object matches the given ID or selector in the selected ledger.',
  actNotFound: 'The account does not exist in the selected ledger (it may not be funded yet).',
  actMalformed: 'An account address is malformed. Use a classic address starting with "r".',
  invalidParams: 'One or more parameters are invalid. Check addresses, hashes, and selector fields.',
  malformedRequest: 'The request is malformed. Check the selector fields and ledger specifier.',
  unknownCmd: 'This server does not support this method. Some methods are unavailable on Clio or require newer rippled versions.',
  noPermission: 'This method or option requires admin access on this server.',
  noNetwork: 'The server is not connected to the XRP Ledger network. Try a different server.',
  notSynced: 'The server is not synced with the network yet. Try again later or use a different server.',
  noCurrent: 'The server does not know the current ledger. Try again later or use a different server.',
  noClosed: 'The server does not have a closed ledger. Try again later or use a different server.',
  tooBusy: 'The server is overloaded. Reduce request frequency or use another endpoint.',
  slowDown: 'The server is rate-limiting this client. Reduce request frequency or use a dedicated/paid endpoint.',
  invalid_API_version: 'The server does not support the requested API version.',
  lgrIdxMalformed: 'The ledger index is malformed.',
  lgrIdxInvalid: 'The ledger index is invalid (it may be in the future).',
  markerInvalid: 'The marker is invalid. Markers must be reused with the same ledger index that produced them.',
};

function ledgerResolveBaseUrl(credentials: any): string {
  const network: string | undefined = credentials?.network ? String(credentials.network) : undefined;
  let url: string | undefined;
  if (network === 'custom') {
    url = credentials?.customUrl || credentials?.baseUrl || credentials?.url;
  }
  if (!url && credentials?.baseUrl) url = credentials.baseUrl;
  if (!url && network && LEDGER_NETWORK_URLS[network]) url = LEDGER_NETWORK_URLS[network];
  if (!url && credentials?.customUrl) url = credentials.customUrl;
  if (!url && credentials?.url) url = credentials.url;
  if (!url) url = LEDGER_DEFAULT_BASE_URL;
  return String(url).trim();
}

function ledgerExtractErrorBody(error: any): any {
  let body: any =
    error?.response?.body ??
    error?.response?.data ??
    error?.cause?.response?.body ??
    error?.cause?.response?.data ??
    error?.description;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (parseError: any) {
      // keep string body as-is
    }
  }
  return body;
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
  if (credentials?.apiKey) {
    headers.Authorization = 'Bearer ' + String(credentials.apiKey);
  }

  const options: any = {
    method: 'POST',
    url: ledgerResolveBaseUrl(credentials),
    headers,
    body: { method, params: [params] },
    json: true,
  };

  let response: any;
  try {
    response = (await this.helpers.httpRequest(options)) as any;
  } catch (error: any) {
    const body = ledgerExtractErrorBody(error);
    const rpc = body?.result ?? body;
    const code: string | undefined = rpc && typeof rpc === 'object' ? rpc.error : undefined;
    const rpcMessage: string | undefined = rpc && typeof rpc === 'object' ? rpc.error_message : undefined;
    const statusCode = error?.httpCode ?? error?.response?.status ?? error?.statusCode;
    let message = 'XRPL "' + method + '" request failed';
    if (statusCode) message += ' (HTTP ' + statusCode + ')';
    if (code) message += ': ' + code + (rpcMessage ? ' - ' + rpcMessage : '');
    else message += ': ' + (error?.message ?? 'Unknown error');
    const hint =
      (code && LEDGER_RPC_ERROR_HINTS[code]) ||
      (String(statusCode) === '503' ? LEDGER_RPC_ERROR_HINTS.slowDown : undefined);
    throw new NodeOperationError(this.getNode(), message, { itemIndex, description: hint });
  }

  if (typeof response === 'string') {
    try {
      response = JSON.parse(response);
    } catch (parseError: any) {
      throw new NodeOperationError(
        this.getNode(),
        'XRPL "' + method + '" returned a non-JSON response',
        { itemIndex },
      );
    }
  }

  if (response && typeof response === 'object' && response.error && !response.result) {
    const code = String(response.error);
    throw new NodeOperationError(
      this.getNode(),
      'XRPL "' + method + '" error: ' + code + (response.error_message ? ' - ' + response.error_message : ''),
      { itemIndex, description: LEDGER_RPC_ERROR_HINTS[code] },
    );
  }

  const result: any = response?.result ?? response;
  if (!result || typeof result !== 'object') {
    throw new NodeOperationError(this.getNode(), 'XRPL "' + method + '" returned an empty response', {
      itemIndex,
    });
  }

  if (result.status === 'error' || result.error) {
    const code = String(result.error ?? 'unknownError');
    throw new NodeOperationError(
      this.getNode(),
      'XRPL "' + method + '" error: ' + code + (result.error_message ? ' - ' + result.error_message : ''),
      { itemIndex, description: LEDGER_RPC_ERROR_HINTS[code] },
    );
  }

  return result;
}

function ledgerIsHash256(value: string): boolean {
  return /^[0-9A-Fa-f]{64}$/.test(value);
}

function ledgerValidateAddress(node: any, value: string, label: string, itemIndex: number): string {
  const address = String(value ?? '').trim();
  if (!/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(address)) {
    throw new NodeOperationError(
      node,
      label + ' "' + address + '" is not a valid classic XRPL address (must start with "r")',
      { itemIndex },
    );
  }
  return address;
}

function ledgerValidateHash(node: any, value: string, label: string, itemIndex: number): string {
  const hash = String(value ?? '').trim();
  if (!ledgerIsHash256(hash)) {
    throw new NodeOperationError(node, label + ' must be a 64-character hexadecimal string', { itemIndex });
  }
  return hash.toUpperCase();
}

function ledgerNormalizeCurrency(node: any, value: string, label: string, itemIndex: number, allowXrp: boolean): string {
  const code = String(value ?? '').trim();
  if (!code) {
    throw new NodeOperationError(node, label + ' is required', { itemIndex });
  }
  if (code.toUpperCase() === 'XRP') {
    if (!allowXrp) {
      throw new NodeOperationError(node, label + ' cannot be "XRP" for this object type', { itemIndex });
    }
    return 'XRP';
  }
  if (/^[0-9A-Fa-f]{40}$/.test(code)) return code.toUpperCase();
  if (code.length === 3) return code;
  const hex = Buffer.from(code, 'utf8').toString('hex').toUpperCase();
  if (hex.length > 40) {
    throw new NodeOperationError(node, label + ' "' + code + '" is too long (max 20 bytes)', { itemIndex });
  }
  return hex.padEnd(40, '0');
}

function ledgerBuildAsset(node: any, currency: string, issuer: string, label: string, itemIndex: number): Record<string, any> {
  const normalized = ledgerNormalizeCurrency(node, currency, label + ' Currency', itemIndex, true);
  if (normalized === 'XRP') return { currency: 'XRP' };
  if (!issuer || !String(issuer).trim()) {
    throw new NodeOperationError(node, label + ' Issuer is required for non-XRP assets', { itemIndex });
  }
  return { currency: normalized, issuer: ledgerValidateAddress(node, issuer, label + ' Issuer', itemIndex) };
}

function ledgerGetLedgerSpecifier(this: IExecuteFunctions, itemIndex: number): Record<string, any> {
  const selector = this.getNodeParameter('ledgerSelector', itemIndex, 'validated') as string;
  switch (selector) {
    case 'index': {
      const index = Number(this.getNodeParameter('ledgerIndexNumber', itemIndex, 0));
      if (!Number.isInteger(index) || index < 1) {
        throw new NodeOperationError(this.getNode(), 'Ledger Index must be a positive integer', { itemIndex });
      }
      return { ledger_index: index };
    }
    case 'hash': {
      const hash = this.getNodeParameter('ledgerHash', itemIndex, '') as string;
      return { ledger_hash: ledgerValidateHash(this.getNode(), hash, 'Ledger Hash', itemIndex) };
    }
    case 'closed':
    case 'current':
    case 'validated':
      return { ledger_index: selector };
    default:
      return { ledger_index: 'validated' };
  }
}

function ledgerParseJson(node: any, value: any, label: string, itemIndex: number): any {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(String(value));
  } catch (error: any) {
    throw new NodeOperationError(node, label + ' is not valid JSON: ' + error.message, { itemIndex });
  }
}

function ledgerXrpToDrops(xrp: any): string | undefined {
  if (xrp === undefined || xrp === null || xrp === '') return undefined;
  const n = Number(xrp);
  if (!Number.isFinite(n)) return undefined;
  return String(Math.round(n * 1000000));
}

function ledgerBuildEntrySelector(this: IExecuteFunctions, itemIndex: number): Record<string, any> {
  const node = this.getNode();
  const entryType = this.getNodeParameter('entryType', itemIndex, 'account_root') as string;
  const getAccount = (): string =>
    ledgerValidateAddress(node, this.getNodeParameter('entryAccount', itemIndex, '') as string, 'Account', itemIndex);
  const getSequence = (): number => {
    const seq = Number(this.getNodeParameter('entrySequence', itemIndex, 0));
    if (!Number.isInteger(seq) || seq < 0) {
      throw new NodeOperationError(node, 'Sequence must be a non-negative integer', { itemIndex });
    }
    return seq;
  };
  const getObjectId = (): string =>
    ledgerValidateHash(node, this.getNodeParameter('entryObjectId', itemIndex, '') as string, 'Object ID', itemIndex);

  switch (entryType) {
    case 'account_root':
      return { account_root: getAccount() };
    case 'did':
      return { did: getAccount() };
    case 'check':
      return { check: getObjectId() };
    case 'payment_channel':
      return { payment_channel: getObjectId() };
    case 'nft_page':
      return { nft_page: getObjectId() };
    case 'offer':
      return { offer: { account: getAccount(), seq: getSequence() } };
    case 'escrow':
      return { escrow: { owner: getAccount(), seq: getSequence() } };
    case 'ticket':
      return { ticket: { account: getAccount(), ticket_seq: getSequence() } };
    case 'deposit_preauth': {
      const authorized = ledgerValidateAddress(
        node,
        this.getNodeParameter('entryAuthorized', itemIndex, '') as string,
        'Authorized Account',
        itemIndex,
      );
      return { deposit_preauth: { owner: getAccount(), authorized } };
    }
    case 'ripple_state': {
      const counterparty = ledgerValidateAddress(
        node,
        this.getNodeParameter('entryCounterparty', itemIndex, '') as string,
        'Counterparty Account',
        itemIndex,
      );
      const currency = ledgerNormalizeCurrency(
        node,
        this.getNodeParameter('entryCurrency', itemIndex, '') as string,
        'Currency',
        itemIndex,
        false,
      );
      return { ripple_state: { accounts: [getAccount(), counterparty], currency } };
    }
    case 'directory': {
      const by = this.getNodeParameter('entryDirectoryBy', itemIndex, 'owner') as string;
      const subIndex = Number(this.getNodeParameter('entrySubIndex', itemIndex, 0));
      const directory: Record<string, any> = {};
      if (by === 'dirRoot') {
        directory.dir_root = ledgerValidateHash(
          node,
          this.getNodeParameter('entryDirRoot', itemIndex, '') as string,
          'Directory Root',
          itemIndex,
        );
      } else {
        directory.owner = ledgerValidateAddress(
          node,
          this.getNodeParameter('entryDirectoryOwner', itemIndex, '') as string,
          'Owner Account',
          itemIndex,
        );
      }
      if (Number.isInteger(subIndex) && subIndex > 0) directory.sub_index = subIndex;
      return { directory };
    }
    case 'amm': {
      const asset = ledgerBuildAsset(
        node,
        this.getNodeParameter('entryAsset1Currency', itemIndex, 'XRP') as string,
        this.getNodeParameter('entryAsset1Issuer', itemIndex, '') as string,
        'Asset 1',
        itemIndex,
      );
      const asset2 = ledgerBuildAsset(
        node,
        this.getNodeParameter('entryAsset2Currency', itemIndex, '') as string,
        this.getNodeParameter('entryAsset2Issuer', itemIndex, '') as string,
        'Asset 2',
        itemIndex,
      );
      return { amm: { asset, asset2 } };
    }
    default:
      throw new NodeOperationError(node, 'Unsupported object type: ' + entryType, { itemIndex });
  }
}

export async function executeLedgerOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = (await this.getCredentials('xrplApi')) as any;

  for (let i = 0; i < items.length; i++) {
    try {
      let output: any[] = [];

      switch (operation) {
        case 'get': {
          const spec = ledgerGetLedgerSpecifier.call(this, i);
          const opts = this.getNodeParameter('getOptions', i, {}) as Record<string, any>;
          const params: Record<string, any> = { ...spec };
          if (opts.transactions !== undefined) params.transactions = Boolean(opts.transactions);
          if (opts.expand !== undefined) params.expand = Boolean(opts.expand);
          if (opts.ownerFunds !== undefined) params.owner_funds = Boolean(opts.ownerFunds);
          if (opts.binary !== undefined) params.binary = Boolean(opts.binary);
          if (opts.queue) {
            if (spec.ledger_index !== 'current') {
              throw new NodeOperationError(
                this.getNode(),
                'The "Queue" option is only valid when Ledger is "Current (In Progress)"',
                { itemIndex: i },
              );
            }
            params.queue = true;
          }
          const result = await ledgerRpcRequest.call(this, credentials, 'ledger', params, i);
          output = [result];
          break;
        }

        case 'getClosed': {
          const result = await ledgerRpcRequest.call(this, credentials, 'ledger_closed', {}, i);
          output = [result];
          break;
        }

        case 'getCurrent': {
          const result = await ledgerRpcRequest.call(this, credentials, 'ledger_current', {}, i);
          output = [result];
          break;
        }

        case 'getEntry': {
          const lookupBy = this.getNodeParameter('lookupBy', i, 'selector') as string;
          const opts = this.getNodeParameter('entryOptions', i, {}) as Record<string, any>;
          const spec = ledgerGetLedgerSpecifier.call(this, i);
          let params: Record<string, any> = { ...spec };

          if (lookupBy === 'index') {
            params.index = ledgerValidateHash(
              this.getNode(),
              this.getNodeParameter('objectIndex', i, '') as string,
              'Object ID',
              i,
            );
          } else {
            const selector = ledgerBuildEntrySelector.call(this, i);
            const extra = ledgerParseJson(this.getNode(), opts.selectorFields, 'Additional Selector Fields', i);
            if (extra && typeof extra === 'object' && Object.keys(extra).length > 0) {
              const key = Object.keys(selector)[0];
              const current = selector[key];
              if (current && typeof current === 'object' && !Array.isArray(current) && !Array.isArray(extra)) {
                selector[key] = { ...current, ...extra };
              } else {
                selector[key] = extra;
              }
            }
            params = { ...params, ...selector };
          }

          if (opts.binary !== undefined) params.binary = Boolean(opts.binary);
          if (opts.includeDeleted) params.include_deleted = true;

          const result = await ledgerRpcRequest.call(this, credentials, 'ledger_entry', params, i);
          output = [result];
          break;
        }

        case 'getAll': {
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const dataType = this.getNodeParameter('dataType', i, '') as string;
          const opts = this.getNodeParameter('dataOptions', i, {}) as Record<string, any>;
          const splitIntoItems = opts.splitIntoItems !== undefined ? Boolean(opts.splitIntoItems) : true;
          const spec = ledgerGetLedgerSpecifier.call(this, i);

          const baseParams: Record<string, any> = { ...spec };
          if (dataType) baseParams.type = dataType;
          if (opts.binary !== undefined) baseParams.binary = Boolean(opts.binary);

          if (!returnAll) {
            const limit = Number(this.getNodeParameter('limit', i, 50));
            const markerRaw = String(this.getNodeParameter('marker', i, '') ?? '').trim();
            const params: Record<string, any> = { ...baseParams, limit };
            if (markerRaw) {
              let marker: any = markerRaw;
              if (markerRaw.startsWith('{') || markerRaw.startsWith('[')) {
                marker = ledgerParseJson(this.getNode(), markerRaw, 'Marker', i);
              }
              params.marker = marker;
            }
            const result = await ledgerRpcRequest.call(this, credentials, 'ledger_data', params, i);
            if (splitIntoItems) {
              output = Array.isArray(result.state) ? result.state : [];
            } else {
              output = [result];
            }
            break;
          }

          const pageSize = Number(opts.pageSize ?? 256) || 256;
          const maxPages = Number(opts.maxPages ?? 0) || 0;
          const allStates: any[] = [];
          let marker: any = undefined;
          let pages = 0;
          let pinned = false;
          let ledgerInfo: Record<string, any> = {};

          do {
            const params: Record<string, any> = { ...baseParams, limit: pageSize };
            if (marker !== undefined && marker !== null) params.marker = marker;
            const result = await ledgerRpcRequest.call(this, credentials, 'ledger_data', params, i);

            if (!pinned) {
              // Markers must be reused with the same ledger: pin the resolved index after the first page.
              if (result.ledger_index !== undefined && baseParams.ledger_hash === undefined) {
                baseParams.ledger_index = result.ledger_index;
              }
              ledgerInfo = { ledger_index: result.ledger_index, ledger_hash: result.ledger_hash };
              pinned = true;
            }

            if (Array.isArray(result.state)) {
              for (const state of result.state) allStates.push(state);
            }
            marker = result.marker;
            pages++;
            if (maxPages > 0 && pages >= maxPages) break;
          } while (marker !== undefined && marker !== null && marker !== '');

          if (splitIntoItems) {
            output = allStates;
          } else {
            output = [
              {
                ...ledgerInfo,
                pages,
                count: allStates.length,
                complete: marker === undefined || marker === null || marker === '',
                ...(marker !== undefined && marker !== null && marker !== '' ? { marker } : {}),
                state: allStates,
              },
            ];
          }
          break;
        }

        case 'getServerInfo': {
          const counters = this.getNodeParameter('counters', i, false) as boolean;
          const simplify = this.getNodeParameter('simplify', i, false) as boolean;
          const params: Record<string, any> = {};
          if (counters) params.counters = true;
          const result = await ledgerRpcRequest.call(this, credentials, 'server_info', params, i);
          if (simplify) {
            const info = result.info ?? {};
            const vl = info.validated_ledger ?? {};
            output = [
              {
                build_version: info.build_version,
                server_state: info.server_state,
                network_id: info.network_id,
                complete_ledgers: info.complete_ledgers,
                validated_ledger_index: vl.seq,
                validated_ledger_hash: vl.hash,
                validated_ledger_age: vl.age,
                reserve_base_xrp: vl.reserve_base_xrp,
                reserve_base_drops: ledgerXrpToDrops(vl.reserve_base_xrp),
                reserve_inc_xrp: vl.reserve_inc_xrp,
                reserve_inc_drops: ledgerXrpToDrops(vl.reserve_inc_xrp),
                base_fee_xrp: vl.base_fee_xrp,
                base_fee_drops: ledgerXrpToDrops(vl.base_fee_xrp),
                load_factor: info.load_factor,
                peers: info.peers,
                uptime: info.uptime,
              },
            ];
          } else {
            output = [result];
          }
          break;
        }

        case 'getServerState': {
          const result = await ledgerRpcRequest.call(this, credentials, 'server_state', {}, i);
          output = [result];
          break;
        }

        case 'getAmendments': {
          const feature = String(this.getNodeParameter('feature', i, '') ?? '').trim();
          const splitIntoItems = this.getNodeParameter('splitIntoItems', i, false) as boolean;
          const params: Record<string, any> = {};
          if (feature) params.feature = feature;
          const result = await ledgerRpcRequest.call(this, credentials, 'feature', params, i);

          if (splitIntoItems) {
            let source: Record<string, any> = {};
            if (result.features && typeof result.features === 'object') {
              source = result.features;
            } else {
              const reserved = ['status', 'ledger_hash', 'ledger_index', 'ledger_current_index', 'validated', 'warnings'];
              for (const key of Object.keys(result)) {
                if (!reserved.includes(key) && result[key] && typeof result[key] === 'object') {
                  source[key] = result[key];
                }
              }
            }
            output = Object.keys(source).map((id: string) => ({ id, ...source[id] }));
          } else {
            output = [result];
          }
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
      }

      for (const entry of output) {
        const json = entry !== null && typeof entry === 'object' ? entry : { value: entry };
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
