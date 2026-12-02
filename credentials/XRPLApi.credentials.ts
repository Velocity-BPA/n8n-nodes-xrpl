/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import type { ICredentialType, INodeProperties } from 'n8n-workflow';

/**
 * XRPL credentials.
 *
 * The XRP Ledger public JSON-RPC servers are anonymous. There are no API keys,
 * OAuth, or bearer tokens. Write operations are authorized cryptographically:
 * transactions are autofilled, signed locally with xrpl.js (Wallet.fromSeed),
 * and submitted as a hex tx_blob through the "submit" method.
 *
 * The wallet seed is NEVER sent to the server. Admin-only and insecure methods
 * ("sign", "submit" with secret, wallet_propose, ledger_accept) are not used.
 *
 * The credential test (server_info -> result.status === "success") is performed
 * by the node's credentialTest method "xrplApiTest". It resolves the network URL
 * and optional provider header the same way the node does at runtime.
 */
export class XRPLApi implements ICredentialType {
	name = 'xrplApi';

	displayName = 'XRPL API';

	documentationUrl = 'https://xrpl.org/docs/references/http-websocket-apis/public-api-methods';

	properties: INodeProperties[] = [
		{
			displayName: 'Network',
			name: 'network',
			type: 'options',
			options: [
				{
					name: 'Mainnet',
					value: 'mainnet',
					description: 'XRP Ledger production network (real value)',
				},
				{
					name: 'Testnet',
					value: 'testnet',
					description: 'https://s.altnet.rippletest.net:51234/ (faucet available)',
				},
				{
					name: 'Devnet',
					value: 'devnet',
					description: 'https://s.devnet.rippletest.net:51234/ (faucet available, pre-release amendments)',
				},
				{
					name: 'Custom',
					value: 'custom',
					description: 'Self-hosted rippled or Clio node, or a commercial provider URL',
				},
			],
			default: 'mainnet',
			description: 'The XRP Ledger network to connect to',
		},
		{
			displayName: 'Mainnet Server',
			name: 'mainnetServer',
			type: 'options',
			displayOptions: {
				show: {
					network: ['mainnet'],
				},
			},
			options: [
				{
					name: 'Ripple S1 (General Purpose)',
					value: 'https://s1.ripple.com:51234/',
				},
				{
					name: 'Ripple S2 (Full History)',
					value: 'https://s2.ripple.com:51234/',
				},
				{
					name: 'XRPL Cluster (Community)',
					value: 'https://xrplcluster.com/',
				},
			],
			default: 'https://s1.ripple.com:51234/',
			description: 'Public mainnet JSON-RPC server. Use S2 for deep historical queries.',
		},
		{
			displayName: 'Server URL',
			name: 'serverUrl',
			type: 'string',
			displayOptions: {
				show: {
					network: ['custom'],
				},
			},
			default: 'https://s1.ripple.com:51234/',
			placeholder: 'https://my-rippled.example.com:51234/',
			description:
				'JSON-RPC endpoint (HTTP POST to the root path). May embed a commercial provider key in the path. Admin methods are never used.',
		},
		{
			displayName: 'Network ID',
			name: 'networkId',
			type: 'number',
			displayOptions: {
				show: {
					network: ['custom'],
				},
			},
			default: 0,
			description:
				'Network ID of the custom network. NetworkID is only added to transactions when the ID is greater than 1024. Leave 0 for mainnet-compatible nodes.',
		},
		{
			displayName: 'Wallet Seed',
			name: 'walletSeed',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			placeholder: 's...',
			description:
				'Optional family seed ("s...") used to derive the keypair for local signing. Required only for write operations. The seed is never sent to the server.',
		},
		{
			displayName: 'Key Algorithm',
			name: 'algorithm',
			type: 'options',
			options: [
				{
					name: 'Ed25519',
					value: 'ed25519',
					description: 'Default for new wallets',
				},
				{
					name: 'Secp256k1',
					value: 'secp256k1',
					description: 'Typical for seeds created by older tools',
				},
			],
			default: 'ed25519',
			description:
				'Signing algorithm used to derive the keypair from the seed. Choosing the wrong algorithm derives a different address.',
		},
		{
			displayName: 'Provider Header Name',
			name: 'providerHeaderName',
			type: 'string',
			default: '',
			placeholder: 'x-api-key',
			description: 'Optional header name for commercial endpoints that require a header-based key',
		},
		{
			displayName: 'Provider Header Value',
			name: 'providerHeaderValue',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			description: 'Optional header value (key) for commercial endpoints',
		},
	];
}