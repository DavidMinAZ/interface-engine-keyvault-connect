/**********************
Set your key-vault name, secret name, and the Azure Key Vault API version
/***********************/
const vaultName = '<your-vault-name>';
const secretName = '<your-secret-name>';
const akv_apiVersion = '7.0';  // or the specific version you need
const akvSecretMapKey = 'akvSecretValue'; // The key under which the secret value will be stored in globalMap and channelMap

/**********************
Azure endpoints
/***********************/
const vaultUrl = `https://${vaultName}.vault.azure.net`;
const akvSecretPath = `/secrets/${secretName}?api-version=${akv_apiVersion}`;
const imdsApiVersion = '2018-02-01';
const imdsUrlBase = `http://169.254.169.254/metadata/identity/oauth2/token?api-version=${imdsApiVersion}&resource=https://vault.azure.net`;

// Optional user-assigned managed identity selection.
// Set only one of clientId, objectId, or resourceId if you want to use a user-assigned identity.
const userAssignedIdentity = {
    clientId: '',
    objectId: '',
    resourceId: ''
};

/**********************
Execute the Key Vault retrieval flow
/***********************/
let secretValue = getAkvSecret(secretName);
logger.info("Successfully retrieved secret '" + secretName + "' from Key Vault.");
storeSecretValue(akvSecretMapKey, secretValue);

// Example retrieval later:
// let secretFromGlobal = globalMap.get(akvSecretMapKey);
// let secretFromChannel = channelMap.get(akvSecretMapKey);

/**
 * Retrieve an access token from Azure IMDS for Key Vault.
 * @returns {string}
 */
function getAkvToken() {
    const imdsUrl = buildImdsUrl();
    const tokenResponse = httpGET(imdsUrl, { 'Metadata': 'true' }, false);
    if (!tokenResponse || tokenResponse.getStatusCode() !== 200) {
        throw new Error('Failed to acquire IMDS access token: ' + (tokenResponse ? tokenResponse.getStatusCode() : 'no response'));
    }

    return JSON.parse(tokenResponse.getBody()).access_token;
}

/**
 * Build the IMDS token endpoint URL, optionally including a user-assigned identity selector.
 * @returns {string}
 */
function buildImdsUrl() {
    let identityParam = '';

    if (userAssignedIdentity.clientId) {
        identityParam = `&client_id=${userAssignedIdentity.clientId}`;
    } else if (userAssignedIdentity.objectId) {
        identityParam = `&object_id=${userAssignedIdentity.objectId}`;
    } else if (userAssignedIdentity.resourceId) {
        identityParam = `&msi_res_id=${userAssignedIdentity.resourceId}`;
    }

    return imdsUrlBase + identityParam;
}

/**
 * Retrieve a secret value from Azure Key Vault.
 * @param {string} secretName - The name of the secret in Key Vault.
 * @returns {string}
 */
function getAkvSecret(secretName) {
    const token = getAkvToken();
    let headers = new java.util.HashMap();
    headers.put('Authorization', 'Bearer ' + token);

    const vaultRequest = vaultUrl + akvSecretPath;
    const vaultResponse = httpGET(vaultRequest, headers, false);
    if (!vaultResponse || vaultResponse.getStatusCode() !== 200) {
        throw new Error('Failed to retrieve secret from Azure Key Vault: ' + (vaultResponse ? vaultResponse.getStatusCode() : 'no response'));
    }

    return JSON.parse(vaultResponse.getBody()).value;
}

/**
 * Store the secret value in globalMap and/or channelMap.
 * @param {string} key - The storage key.
 * @param {string} value - The secret value.
 */
function storeSecretValue(key, value) {
    globalMap.put(key, value);
    channelMap.put(key, value);
}

/**
 * Function to make an HTTP GET request.
 * @param {string} url - The URL for the GET request.
 * @param {java.util.HashMap} [headers] - Optional headers to include in the request.
 * @param {boolean} [logBody=true] - Whether to log the response body.
 * @returns {Response} - The response object.
 */
function httpGET(url, headers, logBody = true) {
    let response;
    if (!headers) {
        headers = new java.util.HashMap();
    }

    try {
        response = httpClient.get(url, headers, 30000);
        logger.info("HTTP GET Response: " + response.getMessage());
        logger.info("Response Code: " + response.getStatusCode());
        if (logBody) {
            logger.info("Response Body: " + response.getBody());
        }
        return response;
    } catch (e) {
        logger.error("Error making HTTP GET request: " + e.message);
    }
}
