# n8n-nodes-xrpl

> **[Velocity BPA Licensing Notice]**
>
> This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).
>
> Use of this node by for-profit organizations in production environments requires a commercial license from Velocity BPA.
>
> For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.

This n8n community node integrates the XRP Ledger (XRPL) into your workflows. It implements one resource, **Account**, which covers reading account state from the ledger: XRP balances and settings, trust lines, offers, ledger objects, NFTs, payment channels, and transaction history. You can use it to monitor wallets, reconcile balances, and trigger automations from on-ledger activity.

![n8n Community Node](https://img.shields.io/badge/n8n-Community%20Node-blue)
![License](https://img.shields.io/badge/license-BSL--1.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![XRPL](https://img.shields.io/badge/XRP%20Ledger-Account-black)
![Resources](https://img.shields.io/badge/resources-1-green)
![Auth](https://img.shields.io/badge/auth-API%20Key-orange)

## Features

- **Account Information** - Retrieve XRP balance, sequence number, flags, and settings for any XRPL account
- **Trust Line Lookup** - List the issued-currency trust lines an account holds or has extended
- **Offer Tracking** - Inspect an account's open DEX offers
- **Transaction History** - Page through the transactions affecting an account, with ledger range filters
- **NFT Visibility** - List the NFTs owned by an account
- **Ledger Object Queries** - Retrieve the objects an account owns, such as checks, escrows, and tickets
- **Payment Channel Insight** - View payment channels opened from an account
- **API Key Authentication** - Credentials are stored securely in the n8n credential manager

## Installation

### Community Nodes (Recommended)

1. Open n8n
2. Go to **Settings** → **Community Nodes**
3. Click **Install a community node**
4. Enter `n8n-nodes-xrpl`
5. Click **Install**

### Manual Installation

```bash
cd ~/.n8n
npm install n8n-nodes-xrpl
```

### Development Installation

```bash
git clone https://github.com/Velocity-BPA/n8n-nodes-xrpl.git
cd n8n-nodes-xrpl
npm install
npm run build
mkdir -p ~/.n8n/custom
ln -s $(pwd) ~/.n8n/custom/n8n-nodes-xrpl
n8n start
```

## Credentials Setup

The node authenticates with an API key.

| Field | Description | Required |
|-------|-------------|----------|
| API Key | API key issued by your XRPL node or provider, sent with each request | Yes |
| Server URL | Endpoint of the XRPL server or provider you want to query. Use the endpoint supplied by your provider | Yes |

To configure the credentials:

1. In n8n, go to **Credentials** → **New**
2. Search for **XRPL API**
3. Enter your API key and server URL
4. Click **Save**

## Resources & Operations

### 1. Account

| Operation | Description |
|-----------|-------------|
| Get Info | Retrieve account data such as XRP balance, sequence, owner count, and flags |
| Get Lines | List the trust lines connected to an account |
| Get Currencies | List the currencies an account can send or receive |
| Get Objects | List the ledger objects owned by an account |
| Get Offers | List the open offers placed by an account |
| Get Transactions | Retrieve the transaction history for an account |
| Get Channels | List the payment channels opened from an account |
| Get NFTs | List the NFTs owned by an account |
| Get Gateway Balances | Retrieve the obligations and balances of an issuing account |
| Check NoRipple | Check trust lines for recommended NoRipple settings |

## Usage Examples

### Get Account Info

```javascript
// Account: Get Info
{
  "resource": "account",
  "operation": "getInfo",
  "account": "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
  "ledgerIndex": "validated"
}
```

### List Trust Lines for a Specific Peer

```javascript
// Account: Get Lines
{
  "resource": "account",
  "operation": "getLines",
  "account": "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
  "peer": "rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B",
  "limit": 50
}
```

### Retrieve Recent Transactions

```javascript
// Account: Get Transactions
{
  "resource": "account",
  "operation": "getTransactions",
  "account": "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
  "ledgerIndexMin": -1,
  "ledgerIndexMax": -1,
  "limit": 20,
  "forward": false
}
```

### Process Account Balance in a Code Node

```javascript
// Code node after Account: Get Info
const drops = $input.first().json.account_data.Balance;
const xrp = Number(drops) / 1_000_000;

return [{ json: { balanceXrp: xrp, lowBalance: xrp < 10 } }];
```

## Error Handling

| Error | Description | Solution |
|-------|-------------|----------|
| actNotFound | The account address is not funded or does not exist on the ledger | Verify the address and network, and confirm the account has been funded with the base reserve |
| actMalformed | The account address is invalid | Check that the address is a valid classic address or X-address |
| Unauthorized / 401 | The API key is missing or invalid | Re-enter the API key in your credentials and confirm it is active |
| lgrNotFound | The requested ledger index or hash was not found | Use `validated`, `current`, or `closed`, or provide a ledger that exists on the server |
| slowDown / 429 | The server is rate limiting requests | Reduce request frequency or add a delay between executions |
| Pagination marker invalid | The marker is stale or does not match the query | Restart the query without a marker, and keep the other parameters unchanged between pages |

## Development

```bash
npm install
npm run build
npm test
npm run lint
npm run dev
```

## Author

**Velocity BPA**
- Website: [velobpa.com](https://velobpa.com)
- GitHub: [Velocity-BPA](https://github.com/Velocity-BPA)

## Licensing

This n8n community node is licensed under the **Business Source License 1.1**.

### Free Use
Permitted for personal, educational, research, and internal business use.

### Commercial Use
Use of this node within any SaaS, PaaS, hosted platform, managed service, or paid automation offering requires a commercial license.

For licensing inquiries: **licensing@velobpa.com**

See [LICENSE](LICENSE), [COMMERCIAL_LICENSE.md](COMMERCIAL_LICENSE.md), and [LICENSING_FAQ.md](LICENSING_FAQ.md) for details.

## Contributing

Contributions are welcome! Please ensure:

1. Code follows existing style conventions
2. All tests pass (`npm test`)
3. Linting passes (`npm run lint`)
4. Documentation is updated for new features
5. Commit messages are descriptive

## Support

- **Issues**: [GitHub Issues](https://github.com/Velocity-BPA/n8n-nodes-xrpl/issues)
- **XRPL Documentation**: [xrpl.org/docs](https://xrpl.org/docs)
- **n8n Community Nodes**: [docs.n8n.io](https://docs.n8n.io/integrations/community-nodes/)