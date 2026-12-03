# n8n-nodes-xrpl

> **[Velocity BPA Licensing Notice]**
>
> This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).
>
> Use of this node by for-profit organizations in production environments requires a commercial license from Velocity BPA.
>
> For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.

This n8n community node integrates with the XRP Ledger (XRPL) and provides 8 resources: Account, Payment, TrustLine, Offer, NFToken, Escrow, Transaction, and Ledger. It lets you automate XRPL workflows such as managing accounts, sending payments, working with issued currencies and NFTs, and inspecting transactions and ledger data, all from within n8n.

![n8n Community Node](https://img.shields.io/badge/n8n-Community%20Node-blue)
![License](https://img.shields.io/badge/license-BSL--1.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![XRPL](https://img.shields.io/badge/XRPL-XRP%20Ledger-black)
![Resources](https://img.shields.io/badge/resources-8-green)
![Auth](https://img.shields.io/badge/auth-API%20Key-orange)

## Features

- **Eight XRPL Resources** - Covers Account, Payment, TrustLine, Offer, NFToken, Escrow, Transaction, and Ledger in a single node
- **Payments** - Automate XRP and issued-currency payment workflows on the XRP Ledger
- **Trust Lines & Issued Currencies** - Manage trust relationships used for tokens issued on XRPL
- **Decentralized Exchange Offers** - Work with offers on the XRPL built-in decentralized exchange
- **NFToken Support** - Handle non-fungible tokens natively supported by the ledger
- **Escrow** - Integrate time-based and conditional XRP escrow into your automations
- **Transaction & Ledger Inspection** - Look up transaction details and ledger information for monitoring and reconciliation
- **API Key Authentication** - Simple credential setup using an API key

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

| Field | Description | Required |
|-------|-------------|----------|
| API Key | API key used to authenticate requests made by the node | Yes |

To configure the credentials:

1. In n8n, go to **Credentials** → **New**
2. Search for **XRPL API**
3. Paste your API key into the **API Key** field
4. Save the credential and select it in the XRPL node

## Resources & Operations

### 1. Account

| Operation | Description |
|-----------|-------------|
| Get | Get account root data (Balance in drops, Sequence, Flags, OwnerCount), with optional queue data and signer lists |
| Get Objects | List ledger objects owned by the account, with an optional type filter (check, deposit_preauth, escrow, nft_offer, nft_page, offer, payment_channel, signer_list, state, ticket, did, amm, mptoken) |
| Get Currencies | List currencies the account can send and receive based on its trust lines |
| Get Issuer Balances | Get total obligations issued by an issuing account, excluding hot wallets |
| Check Rippling | Compare the account's rippling settings against recommended gateway/user settings, with suggested fix transactions |
| Check Deposit Authorized | Check whether a source account may deliver funds to a destination with DepositAuth |
| Update | Change account settings (set/clear flags such as asfRequireDest, asfDefaultRipple, asfDisallowXRP; Domain; EmailHash; TransferRate; TickSize). Signed locally |
| Delete | Delete the account and send the remaining XRP to a destination. Requires Sequence + 256 ≤ current ledger, and costs an owner-reserve fee |

### 2. Payment

| Operation | Description |
|-----------|-------------|
| Create | Send XRP (drops) or an issued token / MPT. Autofilled, signed locally, submitted, and optionally waits for validation |
| Get | Get a payment by hash, including meta.delivered_amount and final result |
| Get Many | List payments sent and received by an account, filtered client-side to TransactionType = Payment |
| Find Path | Find paths and source amounts for a cross-currency payment (one-shot, JSON-RPC compatible) |
| Create Check | Create a deferred payment (Check) that the destination can cash later |
| Cash Check | Cash a Check for an exact Amount or a DeliverMin |
| Cancel Check | Cancel an uncashed Check |

### 3. TrustLine

| Operation | Description |
|-----------|-------------|
| Create | Create a trust line to an issuer for a currency with a limit |
| Update | Change the limit, rippling, freeze or authorization flags of an existing trust line |
| Delete | Remove the trust line. Balance must be 0 and the line must be in its default state; NoRipple should match the default |
| Get Many | List an account's trust lines (balance, limit, limit_peer, no_ripple, freeze, authorized) |
| Get | Get a single trust line object between two accounts for a currency |

### 4. Offer

| Operation | Description |
|-----------|-------------|
| Create | Place an offer to trade TakerGets for TakerPays. Supports tfPassive, tfImmediateOrCancel, tfFillOrKill and tfSell. Check meta for whether it was filled or placed |
| Update | Replace an existing offer atomically (cancel the old one and create the new one) |
| Delete | Cancel an open offer by its sequence number |
| Get Many | List an account's open offers (seq, taker_gets, taker_pays, quality, expiration) |
| Get | Get a single Offer object by owner + sequence or by ledger object ID |
| Get Order Book | Get the order book for a currency pair (taker_gets/taker_pays), including funded amounts |
| Get Book Changes | Get OHLC-style order book changes in a given ledger |

### 5. NFToken

| Operation | Description |
|-----------|-------------|
| Create | Mint an NFT. The NFTokenID is read from meta.nftoken_id after validation |
| Update | Update the URI of a mutable NFT (requires the DynamicNFT amendment) |
| Delete | Burn an NFT. Allowed for the owner, or the issuer if tfBurnable |
| Get Many | List NFTs owned by an account |
| Get | Get NFT details (owner, issuer, URI, flags, is_burned). Clio-only |
| Get History | Get the transaction history of an NFT. Clio-only |
| Get By Issuer | List NFTs minted by an issuer, optionally by taxon. Clio-only |
| Create Offer | Create a sell offer (tfSellNFToken) or a buy offer (Owner required). The offer index is read from meta.offer_id |
| Accept Offer | Accept a buy or sell offer, or broker both with a fee |
| Cancel Offer | Cancel one or more NFT offers |
| Get Sell Offers | List sell offers for an NFT |
| Get Buy Offers | List buy offers for an NFT |

### 6. Escrow

| Operation | Description |
|-----------|-------------|
| Create | Lock funds for a destination. Requires FinishAfter and/or Condition. CancelAfter is optional. Times are in the Ripple Epoch |
| Finish | Release escrowed funds to the destination. Conditional escrows need a higher fee |
| Delete | Return funds to the owner after CancelAfter has passed |
| Get Many | List escrows where the account is sender or destination |
| Get | Get a single Escrow object by owner + sequence or by ledger object ID |

### 7. Transaction

| Operation | Description |
|-----------|-------------|
| Submit | Submit a pre-signed tx_blob, or sign arbitrary transaction JSON locally with the credential seed and submit it |
| Submit Multisigned | Submit a multi-signed transaction with a Signers array |
| Get | Get a transaction by hash or CTID (validated flag, meta, TransactionResult, ledger_index) |
| Get Many | List an account's transaction history with pagination, filtered client-side by TransactionType |
| Get From Ledger | Get a transaction from a specific validated ledger |
| Get Fee | Get current transaction cost (base_fee, median_fee, open_ledger_fee in drops) and queue state |
| Wait For Validation | Poll until validated is true or LastLedgerSequence has passed, then return the final meta.TransactionResult |

### 8. Ledger

| Operation | Description |
|-----------|-------------|
| Get | Get a ledger header, optionally with transactions or expanded data |
| Get Latest Closed | Get the most recently closed ledger index and hash |
| Get Current Index | Get the in-progress (open) ledger index |
| Get Many | Page through all ledger state objects, with an optional type filter. Expensive |
| Get Entry | Get any single ledger object by index, or by typed selector (account_root, check, deposit_preauth, directory, offer, ripple_state, escrow, payment_channel, ticket, nft_page, amm, did, mpt_issuance, mptoken, credential, oracle) |
| Get Server Info | Get server and network status, validated_ledger (reserve_base_xrp, reserve_inc_xrp, base_fee_xrp, seq), load_factor, network_id, build_version |
| Get Server State | Get the machine-readable server state, with reserves and fees in drops |
| Get Amendments | List known amendments and whether they are enabled. On public servers, use without admin params |

## Usage Examples

The examples below show typical node parameter values. Choose the desired operation in the node's **Operation** dropdown.

```javascript
// Example 1: Account resource - inspect an XRPL account
{
  "resource": "account",
  "account": "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH"
}
```

```javascript
// Example 2: Payment resource - XRP payment parameters
{
  "resource": "payment",
  "destination": "rLHzPsX6oXkzU2qL12kHCH8G8cnZv1rBJh",
  "amount": "25",
  "currency": "XRP"
}
```

```javascript
// Example 3: TrustLine resource - issued currency parameters
{
  "resource": "trustLine",
  "currency": "USD",
  "issuer": "rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq",
  "limit": "1000"
}
```

```javascript
// Example 4: Transaction resource - look up a transaction by hash
{
  "resource": "transaction",
  "transactionHash": "E08D6E9754025BA2534A78707605E0601F03ACE063687A0CA1BDDACFCD1698C7"
}
```

## Error Handling

| Error | Description | Solution |
|-------|-------------|----------|
| Authentication failed | The API key is missing, invalid, or expired | Verify the API key in your XRPL credentials and re-save them |
| Invalid address | An XRPL account address is malformed | Check that the address is a valid classic address (starts with `r`) |
| Account not found | The account does not exist or is not funded on the ledger | Confirm the address and that the account holds the reserve |
| tecUNFUNDED_PAYMENT | The sender lacks sufficient funds for the transaction | Fund the account or lower the amount, accounting for reserves and fees |
| Rate limit exceeded | Too many requests in a short period | Add delays between requests or reduce workflow concurrency |
| Request timeout | The XRPL service did not respond in time | Retry the request and check network connectivity |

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

See [LICENSE.md](LICENSE.md), [COMMERCIAL_LICENSE.md](COMMERCIAL_LICENSE.md), and [LICENSING_FAQ.md](LICENSING_FAQ.md) for details.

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
- **n8n Community Nodes**: [docs.n8n.io/integrations/community-nodes](https://docs.n8n.io/integrations/community-nodes/)