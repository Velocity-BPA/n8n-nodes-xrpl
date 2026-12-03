/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * See LICENSE.md for details.
 */

import type { ICredentialType, INodeProperties } from 'n8n-workflow';

/**
 * XRPL Network & Wallet credential.
 *
 * XRPL public servers do not use API keys or OAuth. Read methods are anonymous.
 * Write operations are authorized by local cryptographic signatures. The wallet
 * seed is ONLY used locally to sign transactions (xrpl.js Wallet.fromSeed +
 * wallet.sign) and is never transmitted to any server.
 */
export class XRPLApi implements ICredentialType {
	name = 'xrplApi';

	displayName = 'XRPL Network & Wallet';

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
					description: 'XRPL Mainnet (https://s1.ripple.com:51234/)',
				},
				{
					name: 'Testnet',
					value: 'testnet',
					description: 'XRPL Testnet (https://s.altnet.rippletest.net:51234/)',
				},
				{
					name: 'Devnet',
					value: 'devnet',
					description: 'XRPL Devnet (https://s.devnet.rippletest.net:51234/)',
				},
				{
					name: 'Custom',
					value: 'custom',
					description: 'Self-hosted rippled/Clio or a commercial provider URL',
				},
			],
			default: 'mainnet',
			description: 'The XRPL network to connect to',
		},
		{
			displayName: 'Server URL',
			name: 'customServerUrl',
			type: 'string',
			default: 'https://s1.ripple.com:51234/',
			placeholder: 'https://xrplcluster.com/',
			required: true,
			displayOptions: {
				show: {
					network: ['custom'],
				},
			},
			description:
				'JSON-RPC endpoint of a rippled/Clio server. Alternatives: https://s2.ripple.com:51234/ (full history), https://xrplcluster.com/ (community cluster). Provider URLs with an embedded token (e.g. QuickNode) are supported.',
		},
		{
			displayName: 'Custom Headers',
			name: 'customHeaders',
			type: 'json',
			default: '{}',
			placeholder: '{"x-api-key": "your-key"}',
			displayOptions: {
				show: {
					network: ['custom'],
				},
			},
			description:
				'Optional JSON object of extra HTTP headers, for commercial providers that require an auth header',
		},
		{
			displayName: 'Wallet Seed',
			name: 'walletSeed',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			placeholder: 'sXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
			description:
				'Optional. Family seed (starting with "s"), mnemonic or private key. Required only for operations that submit transactions. Used to sign locally and never sent to the server.',
		},
		{
			displayName: 'Key Algorithm',
			name: 'algorithm',
			type: 'options',
			options: [
				{
					name: 'Auto-Detect From Seed',
					value: '',
				},
				{
					name: 'Ed25519',
					value: 'ed25519',
				},
				{
					name: 'Secp256k1',
					value: 'secp256k1',
				},
			],
			default: '',
			description:
				"Optional. Key type used to derive the wallet. Must match the seed's key type.",
		},
	];
}