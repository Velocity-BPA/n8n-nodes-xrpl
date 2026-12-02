import { ICredentialType, INodeProperties } from 'n8n-workflow';

/**
 * XRPL credentials.
 *
 * Public XRPL JSON-RPC servers require no authentication. Read operations are anonymous.
 * Write operations are signed locally with the wallet seed using xrpl.js.
 * The seed is never sent to the remote server. Only the signed tx_blob is submitted
 * through the "submit" method.
 */
export class XRPLApi implements ICredentialType {
	name = 'xrplApi';

	displayName = 'XRPL API';

	documentationUrl = 'https://xrpl.org/docs/references/http-websocket-apis';

	properties: INodeProperties[] = [
		{
			displayName: 'Network',
			name: 'network',
			type: 'options',
			options: [
				{
					name: 'Mainnet',
					value: 'mainnet',
					description: 'XRP Ledger production network',
				},
				{
					name: 'Testnet',
					value: 'testnet',
					description: 'XRP Ledger test network (funded by faucet)',
				},
				{
					name: 'Devnet',
					value: 'devnet',
					description: 'XRP Ledger development network (pre-release amendments)',
				},
				{
					name: 'Custom',
					value: 'custom',
					description: 'Self-hosted rippled/Clio or a commercial provider endpoint',
				},
			],
			default: 'mainnet',
			description: 'The XRP Ledger network to connect to',
		},
		{
			displayName: 'RPC URL',
			name: 'rpcUrl',
			type: 'string',
			default: 'https://s1.ripple.com:51234/',
			placeholder: 'https://s1.ripple.com:51234/',
			description:
				'JSON-RPC endpoint for Mainnet. Alternatives: https://s2.ripple.com:51234/ or https://xrplcluster.com/.',
			displayOptions: {
				show: {
					network: ['mainnet'],
				},
			},
		},
		{
			displayName: 'RPC URL',
			name: 'rpcUrl',
			type: 'string',
			default: 'https://s.altnet.rippletest.net:51234/',
			placeholder: 'https://s.altnet.rippletest.net:51234/',
			description: 'JSON-RPC endpoint for Testnet',
			displayOptions: {
				show: {
					network: ['testnet'],
				},
			},
		},
		{
			displayName: 'RPC URL',
			name: 'rpcUrl',
			type: 'string',
			default: 'https://s.devnet.rippletest.net:51234/',
			placeholder: 'https://s.devnet.rippletest.net:51234/',
			description: 'JSON-RPC endpoint for Devnet',
			displayOptions: {
				show: {
					network: ['devnet'],
				},
			},
		},
		{
			displayName: 'RPC URL',
			name: 'rpcUrl',
			type: 'string',
			default: '',
			required: true,
			placeholder: 'https://your-endpoint.quiknode.pro/your-api-key/',
			description:
				'Full JSON-RPC endpoint URL. For providers that put the API key in the URL path, include it here.',
			displayOptions: {
				show: {
					network: ['custom'],
				},
			},
		},
		{
			displayName: 'Faucet URL',
			name: 'faucetUrl',
			type: 'string',
			default: 'https://faucet.altnet.rippletest.net/accounts',
			description: 'Testnet faucet endpoint used to fund accounts. No authentication is required.',
			displayOptions: {
				show: {
					network: ['testnet'],
				},
			},
		},
		{
			displayName: 'Faucet URL',
			name: 'faucetUrl',
			type: 'string',
			default: 'https://faucet.devnet.rippletest.net/accounts',
			description: 'Devnet faucet endpoint used to fund accounts. No authentication is required.',
			displayOptions: {
				show: {
					network: ['devnet'],
				},
			},
		},
		{
			displayName: 'Wallet Seed',
			name: 'walletSeed',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			placeholder: 'sEdT...',
			description:
				'Optional. Family seed ("s..."), mnemonic, or private key, used to sign transactions locally. Required only for write operations such as Payment, TrustSet, OfferCreate, and AccountDelete. The seed never leaves n8n.',
		},
		{
			displayName: 'Account Address',
			name: 'accountAddress',
			type: 'string',
			default: '',
			placeholder: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
			description:
				'Optional classic address ("r..."). Set it when the seed is a regular key or a multi-sign signer for a different account. If left empty, the address is derived from the wallet seed.',
		},
		{
			displayName: 'Custom Headers',
			name: 'customHeaders',
			type: 'json',
			default: '{}',
			placeholder: '{ "x-api-key": "your-key" }',
			description:
				'Optional JSON object of extra HTTP headers to send with every RPC request. Use this for commercial providers that authenticate through headers.',
		},
	];
}