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
      name: 'Delete',
      value: 'deleteAccount',
      description: 'Delete the credential account with an AccountDelete transaction and send its remaining XRP to a destination. This cannot be undone.',
      action: 'Delete an account',
    },
    {
      name: 'Fund Testnet Account',
      value: 'fundTestnet',
      description: 'Create and fund a new account, or fund an existing one, using the XRPL Testnet or Devnet faucet. This does not work on Mainnet.',
      action: 'Fund a testnet account',
    },
    {
      name: 'Get Balances',
      value: 'getBalances',
      description: 'Get the XRP balance, reserve, and spendable XRP, plus all issued-token balances',
      action: 'Get account balances',
    },
    {
      name: 'Get Currencies',
      value: 'getCurrencies',
      description: 'Get the currencies an account can send or receive, based on its trust lines',
      action: 'Get account currencies',
    },
    {
      name: 'Get Flags',
      value: 'getFlags',
      description: 'Get the account flags, decoded into readable settings',
      action: 'Get account flags',
    },
    {
      name: 'Get Info',
      value: 'getInfo',
      description: 'Get the account root data: balance, sequence, owner count, and flags',
      action: 'Get account info',
    },
    {
      name: 'Get Objects',
      value: 'getObjects',
      description: 'Get the ledger objects owned by an account, such as offers, escrows, checks, and NFT pages',
      action: 'Get account objects',
    },
    {
      name: 'Get Trust Lines',
      value: 'getTrustLines',
      description: 'Get the trust lines (issued-currency balances) of an account',
      action: 'Get account trust lines',
    },
    {
      name: 'Update Settings',
      value: 'updateSettings',
      description: 'Change account settings and flags with an AccountSet transaction',
      action: 'Update account settings',
    },
  ],
  default: 'getInfo',
},
{
  displayName: 'Account Address',
  name: 'account',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
  description: 'The classic XRPL address of the account. It starts with "r".',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getInfo', 'getBalances', 'getTrustLines', 'getObjects', 'getCurrencies', 'getFlags'],
    },
  },
},
{
  displayName: 'Ledger Index',
  name: 'ledgerIndex',
  type: 'string',
  default: 'validated',
  placeholder: 'validated',
  description: 'The ledger to read from. Use "validated", "current", "closed", or a ledger sequence number. Use "validated" for final, reliable data.',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getInfo', 'getBalances', 'getTrustLines', 'getObjects', 'getCurrencies', 'getFlags'],
    },
  },
},
{
  displayName: 'Options',
  name: 'infoOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getInfo'],
    },
  },
  options: [
    {
      displayName: 'Include Signer Lists',
      name: 'signerLists',
      type: 'boolean',
      default: false,
      description: 'Whether to include the multi-signing SignerList attached to the account',
    },
    {
      displayName: 'Include Queued Transactions',
      name: 'queue',
      type: 'boolean',
      default: false,
      description: 'Whether to include transactions queued for this account. This forces the ledger index to "current".',
    },
  ],
},
{
  displayName: 'Return All',
  name: 'returnAll',
  type: 'boolean',
  default: false,
  description: 'Whether to return all results or only up to a given limit',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getTrustLines', 'getObjects'],
    },
  },
},
{
  displayName: 'Limit',
  name: 'limit',
  type: 'number',
  typeOptions: { minValue: 1 },
  default: 50,
  description: 'Max number of results to return',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getTrustLines', 'getObjects'],
      returnAll: [false],
    },
  },
},
{
  displayName: 'Filters',
  name: 'trustLineFilters',
  type: 'collection',
  placeholder: 'Add Filter',
  default: {},
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getTrustLines'],
    },
  },
  options: [
    {
      displayName: 'Peer (Counterparty)',
      name: 'peer',
      type: 'string',
      default: '',
      placeholder: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
      description: 'Only return trust lines with this counterparty or issuer',
    },
  ],
},
{
  displayName: 'Object Type',
  name: 'objectType',
  type: 'options',
  default: '',
  description: 'Only return ledger objects of this type',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getObjects'],
    },
  },
  options: [
    { name: 'All Types', value: '' },
    { name: 'Check', value: 'check' },
    { name: 'Deposit Preauthorization', value: 'deposit_preauth' },
    { name: 'DID', value: 'did' },
    { name: 'Escrow', value: 'escrow' },
    { name: 'NFT Offer', value: 'nft_offer' },
    { name: 'NFT Page', value: 'nft_page' },
    { name: 'Offer (DEX Order)', value: 'offer' },
    { name: 'Oracle', value: 'oracle' },
    { name: 'Payment Channel', value: 'payment_channel' },
    { name: 'Signer List', value: 'signer_list' },
    { name: 'Ticket', value: 'ticket' },
    { name: 'Trust Line (RippleState)', value: 'state' },
  ],
},
{
  displayName: 'Options',
  name: 'objectOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['getObjects'],
    },
  },
  options: [
    {
      displayName: 'Deletion Blockers Only',
      name: 'deletionBlockersOnly',
      type: 'boolean',
      default: false,
      description: 'Whether to return only the objects that prevent this account from being deleted',
    },
  ],
},
{
  displayName: 'This operation signs a transaction locally with the seed in your XRPL credentials. The seed is never sent to the server.',
  name: 'signingNotice',
  type: 'notice',
  default: '',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['updateSettings', 'deleteAccount'],
    },
  },
},
{
  displayName: 'Settings',
  name: 'settings',
  type: 'collection',
  placeholder: 'Add Setting',
  default: {},
  description: 'The account settings to change. Only the fields you add are included in the AccountSet transaction.',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['updateSettings'],
    },
  },
  options: [
    {
      displayName: 'Clear Flag',
      name: 'clearFlag',
      type: 'options',
      default: 0,
      description: 'An account flag to turn off',
      options: [
        { name: 'None', value: 0 },
        { name: 'Account Txn ID', value: 5 },
        { name: 'Authorized NFToken Minter', value: 10 },
        { name: 'Default Ripple', value: 8 },
        { name: 'Deposit Auth', value: 9 },
        { name: 'Disable Master Key', value: 4 },
        { name: 'Disallow Incoming Check', value: 13 },
        { name: 'Disallow Incoming NFToken Offer', value: 12 },
        { name: 'Disallow Incoming Payment Channel', value: 14 },
        { name: 'Disallow Incoming Trust Line', value: 15 },
        { name: 'Disallow XRP', value: 3 },
        { name: 'Global Freeze', value: 7 },
        { name: 'Require Authorization', value: 2 },
        { name: 'Require Destination Tag', value: 1 },
      ],
    },
    {
      displayName: 'Domain',
      name: 'domain',
      type: 'string',
      default: '',
      placeholder: 'example.com',
      description: 'The domain that owns this account, as plain text. It is hex-encoded automatically.',
    },
    {
      displayName: 'Email Hash',
      name: 'emailHash',
      type: 'string',
      default: '',
      placeholder: '98B4375E1D753E5B91627516F6D70977',
      description: 'An MD5 hash (32 hex characters) of an email address, used for avatars. Use 32 zeros to remove it.',
    },
    {
      displayName: 'Message Key',
      name: 'messageKey',
      type: 'string',
      default: '',
      description: 'A public key (hex) for sending encrypted messages to this account',
    },
    {
      displayName: 'NFToken Minter',
      name: 'nftokenMinter',
      type: 'string',
      default: '',
      placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
      description: 'Another account allowed to mint NFTs for this account. Sets the Authorized NFToken Minter flag automatically.',
    },
    {
      displayName: 'Remove Domain',
      name: 'removeDomain',
      type: 'boolean',
      default: false,
      description: 'Whether to remove the Domain field from the account',
    },
    {
      displayName: 'Set Flag',
      name: 'setFlag',
      type: 'options',
      default: 0,
      description: 'An account flag to turn on. Warning: "Disable Master Key" can lock you out unless a Regular Key or Signer List is set. "No Freeze" and "Allow Trust Line Clawback" are permanent.',
      options: [
        { name: 'None', value: 0 },
        { name: 'Account Txn ID', value: 5 },
        { name: 'Allow Trust Line Clawback (Permanent)', value: 16 },
        { name: 'Authorized NFToken Minter', value: 10 },
        { name: 'Default Ripple', value: 8 },
        { name: 'Deposit Auth', value: 9 },
        { name: 'Disable Master Key', value: 4 },
        { name: 'Disallow Incoming Check', value: 13 },
        { name: 'Disallow Incoming NFToken Offer', value: 12 },
        { name: 'Disallow Incoming Payment Channel', value: 14 },
        { name: 'Disallow Incoming Trust Line', value: 15 },
        { name: 'Disallow XRP', value: 3 },
        { name: 'Global Freeze', value: 7 },
        { name: 'No Freeze (Permanent)', value: 6 },
        { name: 'Require Authorization', value: 2 },
        { name: 'Require Destination Tag', value: 1 },
      ],
    },
    {
      displayName: 'Tick Size',
      name: 'tickSize',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 15 },
      description: 'The number of significant digits for exchange rates of offers involving this issuer\'s currencies. Use a value from 3 to 15, or 0 to remove it.',
    },
    {
      displayName: 'Transfer Fee (%)',
      name: 'transferRate',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 100, numberPrecision: 7 },
      description: 'The fee charged when users transfer this account\'s issued currencies, as a percentage from 0 to 100. Use 0 to remove the fee.',
    },
  ],
},
{
  displayName: 'Destination Account',
  name: 'destinationAccount',
  type: 'string',
  required: true,
  default: '',
  placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
  description: 'The account that receives the remaining XRP. It must already exist and be different from the account being deleted.',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['deleteAccount'],
    },
  },
},
{
  displayName: 'Confirm Deletion',
  name: 'confirmDeletion',
  type: 'boolean',
  required: true,
  default: false,
  description: 'Whether you confirm that the credential account will be permanently deleted. You must turn this on before the transaction is sent.',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['deleteAccount'],
    },
  },
},
{
  displayName: 'Additional Fields',
  name: 'deleteOptions',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['deleteAccount'],
    },
  },
  options: [
    {
      displayName: 'Destination Tag',
      name: 'destinationTag',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0, maxValue: 4294967295 },
      description: 'The destination tag, if the destination (such as an exchange) needs one to identify the recipient',
    },
  ],
},
{
  displayName: 'Transaction Options',
  name: 'transactionOptions',
  type: 'collection',
  placeholder: 'Add Option',
  default: {},
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['updateSettings', 'deleteAccount'],
    },
  },
  options: [
    {
      displayName: 'Last Ledger Offset',
      name: 'lastLedgerOffset',
      type: 'number',
      default: 20,
      typeOptions: { minValue: 1, maxValue: 1000 },
      description: 'How many ledgers after the latest validated ledger the transaction stays valid (LastLedgerSequence = validated ledger + offset)',
    },
    {
      displayName: 'Max Fee (Drops)',
      name: 'maxFeeDrops',
      type: 'number',
      default: 0,
      typeOptions: { minValue: 0 },
      description: 'The highest transaction fee to pay, in drops (1 XRP = 1,000,000 drops). Use 0 for no limit. This does not apply to Delete, which always costs the owner reserve.',
    },
    {
      displayName: 'Memo Data',
      name: 'memoData',
      type: 'string',
      default: '',
      description: 'A plain-text memo to attach. It is hex-encoded automatically.',
    },
    {
      displayName: 'Memo Type',
      name: 'memoType',
      type: 'string',
      default: '',
      placeholder: 'text/plain',
      description: 'The memo type, as plain text. It is hex-encoded automatically.',
    },
    {
      displayName: 'Wait for Validation',
      name: 'waitForValidation',
      type: 'boolean',
      default: true,
      description: 'Whether to wait until the transaction is in a validated ledger and return the final result. If off, only the preliminary submit result is returned.',
    },
  ],
},
{
  displayName: 'Faucet Network',
  name: 'faucetNetwork',
  type: 'options',
  default: 'testnet',
  description: 'The test network faucet to use. XRP from faucets has no real value.',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['fundTestnet'],
    },
  },
  options: [
    { name: 'Testnet', value: 'testnet' },
    { name: 'Devnet', value: 'devnet' },
  ],
},
{
  displayName: 'Destination',
  name: 'destination',
  type: 'string',
  default: '',
  placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
  description: 'An existing address to fund. Leave empty to create a new account; the faucet then returns its address and seed. Store that seed securely.',
  displayOptions: {
    show: {
      resource: ['account'],
      operation: ['fundTestnet'],
    },
  },
},,
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const resource = this.getNodeParameter('resource', 0) as string;

    switch (resource) {
      case 'account':
        return [await executeAccountOperations.call(this, items)];
      default:
        throw new NodeOperationError(this.getNode(), `The resource "${resource}" is not supported`);
    }
  }
}

// ============================================================
// Resource Handler Functions
// ============================================================

/* ---------------------------------------------------------------------------
 * XRPL helpers (Account resource)
 *
 * Expected xrplApi credential fields (custom auth):
 *   - network: 'mainnet' | 'testnet' | 'devnet' | 'custom'
 *   - serverUrl / baseUrl: JSON-RPC URL (used when network = 'custom' or not set)
 *   - seed: family seed (s...) used for local signing (write operations only)
 *   - apiKey (optional): sent as a Bearer token for private/provider endpoints
 * ------------------------------------------------------------------------- */

const XRPL_NETWORK_URLS: { [key: string]: string } = {
  mainnet: 'https://s1.ripple.com:51234/',
  testnet: 'https://s.altnet.rippletest.net:51234/',
  devnet: 'https://s.devnet.rippletest.net:51234/',
};

const XRPL_FAUCET_URLS: { [key: string]: string } = {
  testnet: 'https://faucet.altnet.rippletest.net/accounts',
  devnet: 'https://faucet.devnet.rippletest.net/accounts',
};

const XRPL_ACCOUNT_ROOT_FLAGS: Array<[string, number]> = [
  ['passwordSpent', 0x00010000],
  ['requireDestinationTag', 0x00020000],
  ['requireAuthorization', 0x00040000],
  ['disallowXRP', 0x00080000],
  ['disableMasterKey', 0x00100000],
  ['noFreeze', 0x00200000],
  ['globalFreeze', 0x00400000],
  ['defaultRipple', 0x00800000],
  ['depositAuth', 0x01000000],
  ['ammAccount', 0x02000000],
  ['disallowIncomingNFTokenOffer', 0x04000000],
  ['disallowIncomingCheck', 0x08000000],
  ['disallowIncomingPayChan', 0x10000000],
  ['disallowIncomingTrustline', 0x20000000],
  ['allowTrustLineClawback', 0x80000000],
];

const XRPL_CLASSIC_ADDRESS_REGEX = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;

function xrplResolveServerUrl(credentials: any): string {
  const customUrl: string | undefined = credentials?.serverUrl || credentials?.baseUrl || credentials?.customUrl;
  const network: string | undefined = credentials?.network;
  if ((!network || network === 'custom') && customUrl) {
    return customUrl;
  }
  if (network && XRPL_NETWORK_URLS[network]) {
    return XRPL_NETWORK_URLS[network];
  }
  return customUrl || XRPL_NETWORK_URLS.mainnet;
}

function xrplBuildHeaders(credentials: any): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (credentials?.apiKey) {
    headers.Authorization = 'Bearer ' + credentials.apiKey;
  }
  return headers;
}

async function xrplRpc(
  ctx: IExecuteFunctions,
  credentials: any,
  method: string,
  params: Record<string, any>,
  throwOnError: boolean = true,
  itemIndex: number = 0,
): Promise<any> {
  const options: any = {
    method: 'POST',
    url: xrplResolveServerUrl(credentials),
    headers: xrplBuildHeaders(credentials),
    body: { method, params: [params] },
    json: true,
  };
  let response = (await ctx.helpers.httpRequest(options)) as any;
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response) as any;
    } catch (error: any) {
      throw new NodeOperationError(ctx.getNode(), `XRPL ${method}: the server returned a response that is not JSON`, { itemIndex });
    }
  }
  const result: any = response && typeof response === 'object' && response.result !== undefined ? response.result : response;
  if (!result || typeof result !== 'object') {
    throw new NodeOperationError(ctx.getNode(), `XRPL ${method}: the server returned an empty response`, { itemIndex });
  }
  if (throwOnError && (result.status === 'error' || (result.error && result.status !== 'success'))) {
    const message = `XRPL ${method} failed: ${result.error || 'unknown error'}${result.error_message ? ' - ' + result.error_message : ''}`;
    throw new NodeOperationError(ctx.getNode(), message, {
      itemIndex,
      description: result.error_exception || (result.request ? 'Request: ' + JSON.stringify(result.request) : undefined),
    });
  }
  return result;
}

function xrplValidateAddress(ctx: IExecuteFunctions, value: string, label: string, itemIndex: number): string {
  const address = String(value ?? '').trim();
  if (!XRPL_CLASSIC_ADDRESS_REGEX.test(address)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `${label} "${address}" is not a valid XRPL classic address. Classic addresses start with "r".`,
      { itemIndex },
    );
  }
  return address;
}

function xrplParseLedgerIndex(ctx: IExecuteFunctions, value: string, itemIndex: number): string | number {
  const v = String(value ?? '').trim();
  if (!v) return 'validated';
  if (/^\d+$/.test(v)) return Number(v);
  if (['validated', 'current', 'closed'].includes(v)) return v;
  throw new NodeOperationError(
    ctx.getNode(),
    `Ledger Index "${v}" is not valid. Use "validated", "current", "closed", or a ledger sequence number.`,
    { itemIndex },
  );
}

function xrplDropsToXrp(drops: any): string | null {
  if (drops === undefined || drops === null || drops === '') return null;
  const s = String(drops).trim();
  if (!/^-?\d+$/.test(s)) return s;
  const negative = s.startsWith('-');
  const digits = negative ? s.slice(1) : s;
  const padded = digits.padStart(7, '0');
  const intPart = padded.slice(0, -6).replace(/^0+(?=\d)/, '');
  const fracPart = padded.slice(-6).replace(/0+$/, '');
  return (negative ? '-' : '') + intPart + (fracPart ? '.' + fracPart : '');
}

function xrplDecodeCurrency(code: any): any {
  if (typeof code !== 'string' || !/^[0-9A-Fa-f]{40}$/.test(code)) return code;
  try {
    const text = Buffer.from(code, 'hex').toString('utf8').replace(/^\0+/, '').replace(/\0+$/, '');
    if (text && /^[\x20-\x7E]+$/.test(text)) return text;
  } catch (error: any) {
    return code;
  }
  return code;
}

function xrplToHex(value: string): string {
  return Buffer.from(String(value), 'utf8').toString('hex').toUpperCase();
}

function xrplDecodeAccountFlags(flagsValue: any): Record<string, boolean> {
  const flags = Number(flagsValue ?? 0);
  const decoded: Record<string, boolean> = {};
  for (const [name, mask] of XRPL_ACCOUNT_ROOT_FLAGS) {
    decoded[name] = (flags & mask) !== 0;
  }
  return decoded;
}

function xrplApplyMemo(tx: any, txOptions: any): void {
  if (txOptions?.memoData || txOptions?.memoType) {
    const memo: any = {};
    if (txOptions.memoType) memo.MemoType = xrplToHex(txOptions.memoType);
    if (txOptions.memoData) memo.MemoData = xrplToHex(txOptions.memoData);
    tx.Memos = [{ Memo: memo }];
  }
}

function xrplGetWallet(ctx: IExecuteFunctions, credentials: any, itemIndex: number): any {
  const seed: string = String(credentials?.seed || credentials?.secret || '').trim();
  if (!seed) {
    throw new NodeOperationError(
      ctx.getNode(),
      'No seed found in the XRPL credentials. Add the account seed to sign transactions.',
      { itemIndex },
    );
  }
  try {
    return Wallet.fromSeed(seed) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), 'The seed in the XRPL credentials is not valid: ' + error.message, { itemIndex });
  }
}

function xrplSleep(ms: number): Promise<void> {
  return new Promise((resolve: (value: void) => void) => setTimeout(resolve, ms));
}

async function xrplPaginate(
  ctx: IExecuteFunctions,
  credentials: any,
  method: string,
  params: Record<string, any>,
  key: string,
  returnAll: boolean,
  limit: number,
  itemIndex: number,
): Promise<any[]> {
  const out: any[] = [];
  let baseParams: Record<string, any> = { ...params };
  let marker: any = undefined;
  let pages = 0;
  do {
    const body: Record<string, any> = { ...baseParams };
    if (marker !== undefined && marker !== null) body.marker = marker;
    const remaining = returnAll ? 400 : limit - out.length;
    body.limit = Math.min(Math.max(remaining, 10), 400);
    const res = await xrplRpc(ctx, credentials, method, body, true, itemIndex);
    const arr: any[] = Array.isArray(res[key]) ? res[key] : [];
    out.push(...arr);
    marker = res.marker;
    // Pin later pages to the same ledger so the opaque marker stays valid
    if (marker !== undefined && marker !== null && typeof res.ledger_index === 'number') {
      baseParams = { ...baseParams, ledger_index: res.ledger_index };
    }
    pages++;
  } while (marker !== undefined && marker !== null && (returnAll || out.length < limit) && pages < 1000);
  return returnAll ? out : out.slice(0, limit);
}

function xrplEvaluateTxResult(ctx: IExecuteFunctions, txRes: any, hash: string, itemIndex: number): any | null {
  if (!txRes || txRes.status === 'error' || txRes.validated !== true) return null;
  const meta: any = txRes.meta || {};
  const transactionResult: string = meta.TransactionResult;
  if (transactionResult !== 'tesSUCCESS') {
    throw new NodeOperationError(
      ctx.getNode(),
      `Transaction ${hash} was validated but failed with ${transactionResult}. The fee was still charged.`,
      { itemIndex, description: JSON.stringify(meta) },
    );
  }
  return {
    hash,
    validated: true,
    success: true,
    result: transactionResult,
    ledger_index: txRes.ledger_index,
    fee_drops: txRes.Fee ?? txRes.tx_json?.Fee,
    transaction: txRes,
  };
}

async function xrplWaitForValidation(
  ctx: IExecuteFunctions,
  credentials: any,
  hash: string,
  lastLedgerSequence: number,
  itemIndex: number,
): Promise<any> {
  const pollIntervalMs = 1000;
  const maxAttempts = 150;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const txRes = await xrplRpc(ctx, credentials, 'tx', { transaction: hash, binary: false }, false, itemIndex);
    if (txRes.status === 'error' && txRes.error !== 'txnNotFound') {
      throw new NodeOperationError(
        ctx.getNode(),
        `Could not check transaction ${hash}: ${txRes.error}${txRes.error_message ? ' - ' + txRes.error_message : ''}`,
        { itemIndex },
      );
    }
    const final = xrplEvaluateTxResult(ctx, txRes, hash, itemIndex);
    if (final) return final;

    const ledgerRes = await xrplRpc(ctx, credentials, 'ledger', { ledger_index: 'validated' }, false, itemIndex);
    const validatedIndex = Number(ledgerRes.ledger_index ?? ledgerRes.ledger?.ledger_index);
    if (!Number.isNaN(validatedIndex) && validatedIndex > lastLedgerSequence) {
      // Check once more: the transaction may have been validated in the last allowed ledger
      const finalRes = await xrplRpc(ctx, credentials, 'tx', { transaction: hash, binary: false }, false, itemIndex);
      const lastChance = xrplEvaluateTxResult(ctx, finalRes, hash, itemIndex);
      if (lastChance) return lastChance;
      throw new NodeOperationError(
        ctx.getNode(),
        `Transaction ${hash} expired. It was not included in a validated ledger before LastLedgerSequence ${lastLedgerSequence}.`,
        { itemIndex, description: 'The transaction will not be applied. You can safely submit it again.' },
      );
    }
    await xrplSleep(pollIntervalMs);
  }
  throw new NodeOperationError(
    ctx.getNode(),
    `Timed out waiting for transaction ${hash} to be validated`,
    { itemIndex, description: 'Use the hash to check the final status later.' },
  );
}

async function xrplAutofillSignSubmit(
  ctx: IExecuteFunctions,
  credentials: any,
  tx: any,
  txOptions: any,
  itemIndex: number,
): Promise<any> {
  const wallet = xrplGetWallet(ctx, credentials, itemIndex);
  const prepared: any = { ...tx, Account: wallet.classicAddress };

  // Sequence
  const info = await xrplRpc(
    ctx,
    credentials,
    'account_info',
    { account: wallet.classicAddress, ledger_index: 'current' },
    true,
    itemIndex,
  );
  prepared.Sequence = Number(info.account_data?.Sequence);
  if (Number.isNaN(prepared.Sequence)) {
    throw new NodeOperationError(ctx.getNode(), 'Could not get the account Sequence for autofill', { itemIndex });
  }

  // Fee (drops)
  if (txOptions?.feeOverrideDrops) {
    prepared.Fee = String(txOptions.feeOverrideDrops);
  } else {
    const feeRes = await xrplRpc(ctx, credentials, 'fee', {}, true, itemIndex);
    const drops: any = feeRes.drops || {};
    const baseFee = Number(drops.base_fee || 10);
    let fee = Math.max(baseFee, Number(drops.minimum_fee || 0), Number(drops.open_ledger_fee || 0));
    const maxFee = Number(txOptions?.maxFeeDrops || 0);
    if (maxFee > 0 && fee > maxFee) {
      fee = Math.max(maxFee, baseFee);
    }
    prepared.Fee = String(fee);
  }

  // LastLedgerSequence
  const ledgerRes = await xrplRpc(ctx, credentials, 'ledger', { ledger_index: 'validated' }, true, itemIndex);
  const validatedIndex = Number(ledgerRes.ledger_index ?? ledgerRes.ledger?.ledger_index);
  if (Number.isNaN(validatedIndex)) {
    throw new NodeOperationError(ctx.getNode(), 'Could not get the latest validated ledger index', { itemIndex });
  }
  const offset = Number(txOptions?.lastLedgerOffset || 20);
  prepared.LastLedgerSequence = validatedIndex + offset;

  // Sign locally
  let signed: any;
  try {
    signed = wallet.sign(prepared) as any;
  } catch (error: any) {
    throw new NodeOperationError(ctx.getNode(), 'Failed to sign the transaction: ' + error.message, { itemIndex });
  }

  // Submit
  const submitRes = await xrplRpc(ctx, credentials, 'submit', { tx_blob: signed.tx_blob }, true, itemIndex);
  const engineResult: string = submitRes.engine_result || '';
  const hash: string = signed.hash || submitRes.tx_json?.hash;

  if (/^(tem|tef|tel)/.test(engineResult)) {
    throw new NodeOperationError(
      ctx.getNode(),
      `Transaction rejected: ${engineResult}${submitRes.engine_result_message ? ' - ' + submitRes.engine_result_message : ''}`,
      { itemIndex, description: 'The transaction was not applied and no fee was charged.' },
    );
  }

  const waitForValidation = txOptions?.waitForValidation !== false;
  if (!waitForValidation) {
    return {
      hash,
      preliminary: true,
      validated: false,
      engine_result: engineResult,
      engine_result_message: submitRes.engine_result_message,
      accepted: submitRes.accepted,
      applied: submitRes.applied,
      queued: submitRes.queued,
      last_ledger_sequence: prepared.LastLedgerSequence,
      tx_json: submitRes.tx_json ?? prepared,
    };
  }

  const finalResult = await xrplWaitForValidation(ctx, credentials, hash, prepared.LastLedgerSequence, itemIndex);
  return { ...finalResult, preliminary_engine_result: engineResult };
}

export async function executeAccountOperations(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
  const returnData: INodeExecutionData[] = [];
  const operation = this.getNodeParameter('operation', 0) as string;
  const credentials = (await this.getCredentials('xrplApi')) as any;

  for (let i = 0; i < items.length; i++) {
    try {
      let result: any;

      switch (operation) {
        case 'getInfo': {
          const account = xrplValidateAddress(this, this.getNodeParameter('account', i) as string, 'Account Address', i);
          const ledgerIndex = xrplParseLedgerIndex(this, this.getNodeParameter('ledgerIndex', i, 'validated') as string, i);
          const infoOptions = this.getNodeParameter('infoOptions', i, {}) as any;
          const params: Record<string, any> = { account, ledger_index: ledgerIndex };
          if (infoOptions.signerLists) params.signer_lists = true;
          if (infoOptions.queue) {
            params.queue = true;
            params.ledger_index = 'current';
          }
          const response = await xrplRpc(this, credentials, 'account_info', params, true, i);
          const data: any = response.account_data || {};
          result = {
            ...response,
            balance_xrp: xrplDropsToXrp(data.Balance),
            flags_decoded: xrplDecodeAccountFlags(data.Flags),
            domain_decoded: data.Domain ? Buffer.from(String(data.Domain), 'hex').toString('utf8') : undefined,
          };
          break;
        }

        case 'getBalances': {
          const account = xrplValidateAddress(this, this.getNodeParameter('account', i) as string, 'Account Address', i);
          const ledgerIndex = xrplParseLedgerIndex(this, this.getNodeParameter('ledgerIndex', i, 'validated') as string, i);

          const accountInfo = await xrplRpc(this, credentials, 'account_info', { account, ledger_index: ledgerIndex }, true, i);
          const serverState = await xrplRpc(this, credentials, 'server_state', {}, true, i);
          const validatedLedger: any = serverState.state?.validated_ledger || {};
          const reserveBase = Number(validatedLedger.reserve_base ?? 1000000);
          const reserveInc = Number(validatedLedger.reserve_inc ?? 200000);

          const data: any = accountInfo.account_data || {};
          const ownerCount = Number(data.OwnerCount ?? 0);
          const balanceDrops = Number(data.Balance ?? 0);
          const reserveDrops = reserveBase + ownerCount * reserveInc;
          const availableDrops = Math.max(balanceDrops - reserveDrops, 0);

          const pinnedLedger = typeof accountInfo.ledger_index === 'number' ? accountInfo.ledger_index : ledgerIndex;
          const lines = await xrplPaginate(
            this,
            credentials,
            'account_lines',
            { account, ledger_index: pinnedLedger },
            'lines',
            true,
            0,
            i,
          );

          result = {
            account,
            ledger_index: accountInfo.ledger_index ?? accountInfo.ledger_current_index,
            validated: accountInfo.validated === true,
            xrp: {
              balance_drops: String(data.Balance ?? '0'),
              balance: xrplDropsToXrp(data.Balance ?? '0'),
              reserve_drops: String(reserveDrops),
              reserve: xrplDropsToXrp(reserveDrops),
              available_drops: String(availableDrops),
              available: xrplDropsToXrp(availableDrops),
              owner_count: ownerCount,
              reserve_base_drops: String(reserveBase),
              reserve_increment_drops: String(reserveInc),
            },
            tokens: lines.map((line: any) => ({
              currency: line.currency,
              currency_readable: xrplDecodeCurrency(line.currency),
              counterparty: line.account,
              balance: line.balance,
              limit: line.limit,
              limit_peer: line.limit_peer,
              no_ripple: line.no_ripple,
              freeze: line.freeze,
              authorized: line.authorized,
            })),
          };
          break;
        }

        case 'getTrustLines': {
          const account = xrplValidateAddress(this, this.getNodeParameter('account', i) as string, 'Account Address', i);
          const ledgerIndex = xrplParseLedgerIndex(this, this.getNodeParameter('ledgerIndex', i, 'validated') as string, i);
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : (this.getNodeParameter('limit', i, 50) as number);
          const filters = this.getNodeParameter('trustLineFilters', i, {}) as any;
          const params: Record<string, any> = { account, ledger_index: ledgerIndex };
          if (filters.peer) params.peer = xrplValidateAddress(this, filters.peer, 'Peer', i);

          const lines = await xrplPaginate(this, credentials, 'account_lines', params, 'lines', returnAll, limit, i);
          result = lines.map((line: any) => ({
            ...line,
            currency_readable: xrplDecodeCurrency(line.currency),
            owner: account,
          }));
          break;
        }

        case 'getObjects': {
          const account = xrplValidateAddress(this, this.getNodeParameter('account', i) as string, 'Account Address', i);
          const ledgerIndex = xrplParseLedgerIndex(this, this.getNodeParameter('ledgerIndex', i, 'validated') as string, i);
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 0 : (this.getNodeParameter('limit', i, 50) as number);
          const objectType = this.getNodeParameter('objectType', i, '') as string;
          const objectOptions = this.getNodeParameter('objectOptions', i, {}) as any;
          const params: Record<string, any> = { account, ledger_index: ledgerIndex };
          if (objectType) params.type = objectType;
          if (objectOptions.deletionBlockersOnly) params.deletion_blockers_only = true;

          result = await xrplPaginate(this, credentials, 'account_objects', params, 'account_objects', returnAll, limit, i);
          break;
        }

        case 'getCurrencies': {
          const account = xrplValidateAddress(this, this.getNodeParameter('account', i) as string, 'Account Address', i);
          const ledgerIndex = xrplParseLedgerIndex(this, this.getNodeParameter('ledgerIndex', i, 'validated') as string, i);
          const response = await xrplRpc(this, credentials, 'account_currencies', { account, ledger_index: ledgerIndex }, true, i);
          const receive: any[] = Array.isArray(response.receive_currencies) ? response.receive_currencies : [];
          const send: any[] = Array.isArray(response.send_currencies) ? response.send_currencies : [];
          result = {
            account,
            ledger_index: response.ledger_index ?? response.ledger_current_index,
            validated: response.validated === true,
            receive_currencies: receive,
            send_currencies: send,
            receive_currencies_readable: receive.map((c: any) => xrplDecodeCurrency(c)),
            send_currencies_readable: send.map((c: any) => xrplDecodeCurrency(c)),
          };
          break;
        }

        case 'getFlags': {
          const account = xrplValidateAddress(this, this.getNodeParameter('account', i) as string, 'Account Address', i);
          const ledgerIndex = xrplParseLedgerIndex(this, this.getNodeParameter('ledgerIndex', i, 'validated') as string, i);
          const response = await xrplRpc(this, credentials, 'account_info', { account, ledger_index: ledgerIndex }, true, i);
          const flags = Number(response.account_data?.Flags ?? 0);
          result = {
            account,
            ledger_index: response.ledger_index ?? response.ledger_current_index,
            validated: response.validated === true,
            flags,
            flags_hex: '0x' + (flags >>> 0).toString(16).toUpperCase().padStart(8, '0'),
            decoded: xrplDecodeAccountFlags(flags),
            account_flags: response.account_flags,
          };
          break;
        }

        case 'updateSettings': {
          const settings = this.getNodeParameter('settings', i, {}) as any;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;
          const tx: any = { TransactionType: 'AccountSet' };

          if (settings.removeDomain) {
            tx.Domain = '';
          } else if (settings.domain && String(settings.domain).trim()) {
            tx.Domain = xrplToHex(String(settings.domain).trim());
          }

          if (settings.emailHash && String(settings.emailHash).trim()) {
            const emailHash = String(settings.emailHash).trim();
            if (!/^[0-9A-Fa-f]{32}$/.test(emailHash)) {
              throw new NodeOperationError(this.getNode(), 'Email Hash must be exactly 32 hex characters (an MD5 hash)', { itemIndex: i });
            }
            tx.EmailHash = emailHash.toUpperCase();
          }

          if (settings.messageKey && String(settings.messageKey).trim()) {
            const messageKey = String(settings.messageKey).trim();
            if (!/^[0-9A-Fa-f]+$/.test(messageKey)) {
              throw new NodeOperationError(this.getNode(), 'Message Key must be a hex-encoded public key', { itemIndex: i });
            }
            tx.MessageKey = messageKey.toUpperCase();
          }

          if (settings.transferRate !== undefined && settings.transferRate !== null && settings.transferRate !== '') {
            const pct = Number(settings.transferRate);
            if (Number.isNaN(pct) || pct < 0 || pct > 100) {
              throw new NodeOperationError(this.getNode(), 'Transfer Fee must be between 0 and 100 percent', { itemIndex: i });
            }
            tx.TransferRate = pct === 0 ? 0 : Math.round(1000000000 * (1 + pct / 100));
          }

          if (settings.tickSize !== undefined && settings.tickSize !== null && settings.tickSize !== '') {
            const tickSize = Number(settings.tickSize);
            if (!(tickSize === 0 || (tickSize >= 3 && tickSize <= 15)) || !Number.isInteger(tickSize)) {
              throw new NodeOperationError(this.getNode(), 'Tick Size must be 0 (to remove it) or a whole number from 3 to 15', { itemIndex: i });
            }
            tx.TickSize = tickSize;
          }

          const setFlag = Number(settings.setFlag || 0);
          const clearFlag = Number(settings.clearFlag || 0);
          if (setFlag > 0 && setFlag === clearFlag) {
            throw new NodeOperationError(this.getNode(), 'Set Flag and Clear Flag cannot be the same flag', { itemIndex: i });
          }
          if (setFlag > 0) tx.SetFlag = setFlag;
          if (clearFlag > 0) tx.ClearFlag = clearFlag;

          if (settings.nftokenMinter && String(settings.nftokenMinter).trim()) {
            const minter = xrplValidateAddress(this, settings.nftokenMinter, 'NFToken Minter', i);
            if (tx.SetFlag !== undefined && tx.SetFlag !== 10) {
              throw new NodeOperationError(
                this.getNode(),
                'NFToken Minter requires the "Authorized NFToken Minter" Set Flag. Remove the other Set Flag or send it in a separate transaction.',
                { itemIndex: i },
              );
            }
            tx.SetFlag = 10;
            tx.NFTokenMinter = minter;
          }

          if (Object.keys(tx).length === 1) {
            throw new NodeOperationError(this.getNode(), 'No settings provided. Add at least one setting to update.', { itemIndex: i });
          }

          xrplApplyMemo(tx, txOptions);
          result = await xrplAutofillSignSubmit(this, credentials, tx, txOptions, i);
          break;
        }

        case 'deleteAccount': {
          const confirmDeletion = this.getNodeParameter('confirmDeletion', i, false) as boolean;
          if (!confirmDeletion) {
            throw new NodeOperationError(
              this.getNode(),
              'Turn on "Confirm Deletion" to delete the account. Deletion is permanent.',
              { itemIndex: i },
            );
          }
          const destination = xrplValidateAddress(this, this.getNodeParameter('destinationAccount', i) as string, 'Destination Account', i);
          const deleteOptions = this.getNodeParameter('deleteOptions', i, {}) as any;
          const txOptions = this.getNodeParameter('transactionOptions', i, {}) as any;
          const wallet = xrplGetWallet(this, credentials, i);

          if (destination === wallet.classicAddress) {
            throw new NodeOperationError(this.getNode(), 'Destination Account must be different from the account being deleted', { itemIndex: i });
          }

          const info = await xrplRpc(
            this,
            credentials,
            'account_info',
            { account: wallet.classicAddress, ledger_index: 'current' },
            true,
            i,
          );
          const sequence = Number(info.account_data?.Sequence ?? 0);
          const currentLedger = Number(info.ledger_current_index ?? 0);
          if (currentLedger > 0 && sequence + 256 > currentLedger) {
            const ledgersToWait = sequence + 256 - currentLedger;
            throw new NodeOperationError(
              this.getNode(),
              `This account cannot be deleted yet. Its Sequence (${sequence}) plus 256 must be less than or equal to the current ledger index (${currentLedger}).`,
              { itemIndex: i, description: `Wait about ${ledgersToWait} more ledgers (about ${Math.ceil((ledgersToWait * 4) / 60)} minutes) and try again.` },
            );
          }

          const serverState = await xrplRpc(this, credentials, 'server_state', {}, true, i);
          const reserveInc = String(serverState.state?.validated_ledger?.reserve_inc ?? 200000);

          const tx: any = { TransactionType: 'AccountDelete', Destination: destination };
          if (deleteOptions.destinationTag !== undefined && deleteOptions.destinationTag !== null && deleteOptions.destinationTag !== '') {
            tx.DestinationTag = Number(deleteOptions.destinationTag);
          }
          xrplApplyMemo(tx, txOptions);

          // AccountDelete costs at least one owner reserve increment, not the normal fee
          result = await xrplAutofillSignSubmit(this, credentials, tx, { ...txOptions, feeOverrideDrops: reserveInc }, i);
          result = { ...result, deleted_account: wallet.classicAddress, destination, fee_drops_burned: reserveInc };
          break;
        }

        case 'fundTestnet': {
          const faucetNetwork = this.getNodeParameter('faucetNetwork', i, 'testnet') as string;
          const faucetUrl = XRPL_FAUCET_URLS[faucetNetwork];
          if (!faucetUrl) {
            throw new NodeOperationError(this.getNode(), `There is no faucet for network "${faucetNetwork}"`, { itemIndex: i });
          }
          const destinationRaw = String(this.getNodeParameter('destination', i, '') ?? '').trim();
          const body: Record<string, any> = {};
          if (destinationRaw) {
            body.destination = xrplValidateAddress(this, destinationRaw, 'Destination', i);
          }
          const options: any = {
            method: 'POST',
            url: faucetUrl,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body,
            json: true,
          };
          const response = (await this.helpers.httpRequest(options)) as any;
          result = { ...(typeof response === 'object' && response !== null ? response : { response }), network: faucetNetwork };
          break;
        }

        default:
          throw new NodeOperationError(this.getNode(), 'Unknown operation: ' + operation, { itemIndex: i });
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
