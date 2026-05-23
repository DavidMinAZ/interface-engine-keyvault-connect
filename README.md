# Using Mirth Connect* and Azure Key Vault

_*and likely its forks like [Open Interface Engine](https://github.com/OpenIntegrationEngine) and [BridgeLink](https://github.com/Innovar-Healthcare/BridgeLink) since Mirth Connect itself has moved to closed-source beyond v4.5.2_

A small Mirth script to retrieve a secret from Azure Key Vault using Azure Managed Identity.

**NOTE:** This approach was created to leverage the available JavaScript APIs within Mirth to address a minimal set of  resources using simple HTTP(S) calls. This was in lieu of creating or managing JAR file(s) in Mirth or managing Java dependencies without a through Java background.

_Far more robust solutions are almost certainly possible using the [Azure SDK for Java](https://github.com/Azure/azure-sdk-for-java) and leveraging the actual [`azure-identity`](https://github.com/Azure/azure-sdk-for-java/tree/main/sdk/identity/azure-identity) libraries provided therein, for instance, which enabled other secret types (certificates/keys, etc.)_ 


## What this does

- requests an access token from Azure Instance Metadata Service (IMDS)
- uses that token to fetch a secret from Azure Key Vault
- stores the returned secret value in both `globalMap` and `channelMap`

## Supported identity modes

This script supports:

- **System-assigned managed identity** (default)
- **User-assigned managed identity** (optional)

### System-assigned managed identity

Pros:
- easiest setup for a single VM
- no extra identity to manage
- works well for quick proofs-of-concept

Cons:
- tied to the VM lifecycle
- only one system identity per VM
- less flexible for fine-grained separation

### User-assigned managed identity

Pros:
- stronger security control
- identity persists across VM changes
- can be shared by multiple resources
- easier to audit and manage separately from the VM

Cons:
- slightly more setup
- you must assign the identity to the VM and grant Key Vault access to that identity

## Setup

1. Copy or rename `mirth-akv-secrets.js` as needed.
2. Update the constants at the top of the file:
   - `vaultName`
   - `secretName`
   - `akvSecretMapKey`
3. If you want to use a **user-assigned managed identity**, set exactly one of:
   - `userAssignedIdentity.clientId`
   - `userAssignedIdentity.objectId`
   - `userAssignedIdentity.resourceId`

If none of those are filled in, the script will request an access token using the default VM identity.

## Requirements

This script is intended for use in a Mirth Connect JavaScript context and expects the following runtime objects to exist:

- `httpClient`
- `logger`
- `globalMap`
- `channelMap`

It also expects outbound HTTPS access to the Azure IMDS endpoint (`169.254.169.254`) and your Key Vault URL.

## Quick start

Copy `mirth-akv-secrets.js` into your Mirth channel script source and update the top section with your Key Vault settings.

Example configuration:

```javascript
const vaultName = 'my-vault-name';
const secretName = 'my-secret-name';
const akvSecretMapKey = 'akvSecretValue';

const userAssignedIdentity = {
  clientId: '',        // optional user-assigned managed identity client ID
  objectId: '',        // optional user-assigned identity object ID
  resourceId: ''       // optional user-assigned identity resource ID
};
```

If you leave all identity fields blank, the script will use the VM's system-assigned managed identity.

Then run the script in your Mirth source transformer or preprocessor where `globalMap` and `channelMap` are available.

## Azure permissions

Make sure the chosen identity has permission to access the Key Vault secret. Use either:

- Key Vault access policy, or
- Azure RBAC role assignment for `Key Vault Secrets User` or equivalent

## Security and naming

This repository makes nominal use of Azure, Mirth Connect, Open Integration Engine, and BridgeLink to identify the technologies the author intended. This repository and the code contained herein has **no direct affiliation with** and is **not officially endorsed by** any entity referred to herein.

## License

This project is released under the MIT License. See `LICENSE` for details.

## Example

```javascript
const vaultName = '<your-vault-name>';
const secretName = '<your-secret-name>';
const akvSecretMapKey = 'akvSecretValue';

const userAssignedIdentity = {
  clientId: '',
  objectId: '',
  resourceId: ''
};
```

Then use the script in a channel or JavaScript transformer as needed.
