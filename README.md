# n8n-nodes-xrpl

> **[Velocity BPA Licensing Notice]**
>
> This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).
>
> Use of this node by for-profit organizations in production environments requires a commercial license from Velocity BPA.
>
> For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.

This n8n community node integrates with the XRP Ledger (XRPL) and provides 8 resources (Account, Payment, Trust Line, Offer, NFToken, Escrow, Transaction, and Ledger). It lets you query ledger state, send XRP and issued-currency payments, manage trust lines and DEX offers, mint and trade NFTs, create time-based escrows, and inspect transactions and ledgers directly from your n8n workflows.

![n8n Community Node](https://img.shields.io/badge/n8n-Community%20Node-blue)
![License](https://img.shields.io/badge/license-BSL--1.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![XRPL](https://img.shields.io/badge/XRP%20Ledger-Supported-blue)
![Resources](https://img.shields.io/badge/resources-8-blue)
![Networks](https://img.shields.io/badge/networks-Mainnet%20%7C%20Testnet%20%7C%20Devnet-blue)

## Features

- **Account Management** - Retrieve account info, XRP and token balances, ledger objects, and transaction history, and update account settings
- **Payments** - Send XRP and issued-currency payments, including cross-currency payments with path finding
- **Trust Lines** - Create, modify, remove, and list trust lines for issued currencies
- **DEX Offers** - Place and cancel offers on the XRPL decentralized exchange and inspect order books
- **NFToken Support** - Mint, burn, and trade NFTs with full buy/sell offer management (XLS-20)
- **Escrow** - Create, finish, and cancel escrows, and list pending escrows for an account
- **Transaction Tools** - Look up transactions by hash, submit signed blobs, and review account transaction history
- **Ledger Inspection** - Query ledgers, ledger entries, current fees, and server status across Mainnet, Testnet, and Devnet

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

This node authenticates with an API key issued by your XRPL node provider.

| Field | Description | Required |
|-------|-------------|----------|
| API Key | API key issued by your XRPL node/RPC provider | Yes |
| Network | XRPL network to connect to: Mainnet, Testnet, or Devnet | Yes |
| Server URL | Custom JSON-RPC or WebSocket endpoint; overrides the default for the selected network | No |
| Account Secret | Family seed or secret used to sign transactions that modify ledger state (Payment, Offer, Escrow, etc.) | No (required for write operations) |

> **Security tip:** Use Testnet or Devnet credentials while developing workflows. Never share or commit account secrets.

## Resources & Operations

### 1. Account

| Operation | Description |
|-----------|-------------|
| Get Info | Retrieve account root data such as sequence, flags, and owner count |
| Get Balances | Get the XRP balance and issued-currency balances for an account |
| Get Objects | List ledger objects owned by an account |
| Get Transactions | Retrieve transaction history for an account |
| Get Offers | List open DEX offers placed by an account |
| Get Channels | List payment channels associated with an account |
| Set Account Settings | Update account flags, domain, and other account settings |
| Delete Account | Delete an account and send its remaining XRP to a destination |

### 2. Payment

| Operation | Description |
|-----------|-------------|
| Send XRP | Send XRP from one account to another |
| Send Issued Currency | Send an issued token (IOU) to a destination account |
| Send Cross-Currency | Send a payment that converts between currencies using paths |
| Find Paths | Discover available payment paths between two accounts |
| Get Payment Status | Check the validation status and delivered amount of a payment |

### 3. Trust Line

| Operation | Description |
|-----------|-------------|
| Create | Create a trust line to an issuer for a currency with a limit |
| Update Limit | Modify the limit of an existing trust line |
| Remove | Remove a trust line by setting its limit to zero |
| Get All | List all trust lines for an account |
| Get By Currency | Retrieve trust lines filtered by currency or issuer |

### 4. Offer

| Operation | Description |
|-----------|-------------|
| Create | Place an offer on the decentralized exchange |
| Cancel | Cancel an existing offer by sequence number |
| Get Account Offers | List open offers for an account |
| Get Order Book | Retrieve bids and asks for a currency pair |

### 5. NFToken

| Operation | Description |
|-----------|-------------|
| Mint | Mint a new NFToken with URI, taxon, flags, and transfer fee |
| Burn | Burn an NFToken |
| Get Account NFTs | List NFTokens owned by an account |
| Create Offer | Create a buy or sell offer for an NFToken |
| Accept Offer | Accept a buy or sell offer for an NFToken |
| Cancel Offer | Cancel one or more NFToken offers |
| Get Buy Offers | List buy offers for a specific NFToken |
| Get Sell Offers | List sell offers for a specific NFToken |

### 6. Escrow

| Operation | Description |
|-----------|-------------|
| Create | Create an escrow with a release time and/or condition |
| Finish | Release escrowed XRP to the destination |
| Cancel | Cancel an expired escrow and return funds to the owner |
| Get Escrows | List pending escrows for an account |

### 7. Transaction

| Operation | Description |
|-----------|-------------|
| Get | Retrieve a transaction by its hash |
| Submit | Submit a signed transaction blob to the network |
| Get Account Transactions | Retrieve transactions affecting a given account |
| Wait For Validation | Poll until a transaction is included in a validated ledger |

### 8. Ledger

| Operation | Description |
|-----------|-------------|
| Get Current | Retrieve the current open ledger index |
| Get Closed | Retrieve the most recently closed ledger |
| Get Ledger | Retrieve a ledger by index or hash |
| Get Ledger Entry | Retrieve a specific ledger entry by ID or type |
| Get Fee | Retrieve current transaction cost and fee levels |
| Get Server Info | Retrieve server status and network information |

## Usage Examples

### Check an Account's Balances

```javascript
// Account → Get Balances
{
  "resource": "account",
  "operation": "getBalances",
  "account": "rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn",
  "ledgerIndex": "validated"
}
```

### Send XRP

```javascript
// Payment → Send XRP
{
  "resource": "payment",
  "operation": "sendXrp",
  "destination": "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",
  "amount": "25",            // in XRP
  "destinationTag": 12345,
  "memo": "Invoice #1042"
}
```

### Create a Trust Line and Place a DEX Offer

```javascript
// Trust Line → Create
{
  "resource": "trustLine",
  "operation": "create",
  "currency": "USD",
  "issuer": "rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq",
  "limit": "1000"
}

// Offer → Create
{
  "resource": "offer",
  "operation": "create",
  "takerGets": { "currency": "XRP", "value": "100" },
  "takerPays": {
    "currency": "USD",
    "issuer": "rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq",
    "value": "52"
  }
}
```

### Mint an NFToken

```javascript
// NFToken → Mint
{
  "resource": "nftoken",
  "operation": "mint",
  "uri": "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
  "nftokenTaxon": 0,
  "transferFee": 500,        // 5.00%
  "flags": { "transferable": true, "burnable": true }
}
```

## Error Handling

| Error | Description | Solution |
|-------|-------------|----------|
| `actNotFound` | The specified account does not exist on the ledger | Verify the address and network; fund the account with the 1 XRP minimum reserve (or current reserve) |
| `tecUNFUNDED_PAYMENT` | Sender lacks sufficient XRP or token balance | Check balances and account reserves before sending |
| `tecNO_LINE` / `tecPATH_DRY` | Required trust line is missing or no payment path has liquidity | Create the trust line or use Find Paths to verify a route |
| `tefPAST_SEQ` / `tefMAX_LEDGER` | Transaction sequence or ledger window has expired | Retry the operation so a fresh sequence and last-ledger value are used |
| `Unauthorized` / `401` | Invalid or missing API key | Confirm the API key in your credentials and that it is active with your provider |
| `Connection error` | Unable to reach the XRPL server | Check the Server URL, network selection, and connectivity |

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
- **XRPL Developer Community**: [xrpl.org/community](https://xrpl.org/resources/community)