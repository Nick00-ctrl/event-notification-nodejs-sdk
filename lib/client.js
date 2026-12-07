
'use strict';

const axios = require('axios');
const LRU = require('lru-cache');
const cache = new LRU(100);

const constants = require('./constants');

const getAppToken = async (config) => {
    try {
        if (!config.clientId || !config.clientSecret) {
            throw new Error('Client ID o Client Secret mancanti');
        }

        const credentials = Buffer.from(
            `${config.clientId}:${config.clientSecret}`
        ).toString('base64');

        const body = new URLSearchParams({
            grant_type: 'client_credentials',
            scope: 'https://api.ebay.com/oauth/api_scope'
        }).toString();

        const response = await axios.post(
            'https://api.ebay.com/identity/v1/oauth2/token',
            body,
            {
                headers: {
                    Authorization: `Basic ${credentials}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                timeout: 20000
            }
        );

        if (!response.data || !response.data.access_token) {
            throw new Error('eBay non ha restituito un access token valido');
        }

        console.log('eBay OAuth: token ricevuto correttamente');

        return response.data;

    } catch (error) {
        console.error('ERRORE AUTENTICAZIONE EBAY');

        if (error.response) {
            console.error('HTTP:', error.response.status);
            console.error(
                'Risposta:',
                JSON.stringify(error.response.data)
            );
        } else {
            console.error('Messaggio:', error.message);
        }

        throw error;
    }
};

const getPublicKey = async (keyId, config) => {
    const cachedKey = cache.get(keyId);

    if (cachedKey) {
        return cachedKey;
    }

    try {
        const endpoint =
            config.environment === constants.ENVIRONMENT.SANDBOX
                ? constants.NOTIFICATION_API_ENDPOINT_SANDBOX
                : constants.NOTIFICATION_API_ENDPOINT_PRODUCTION;

        const tokenResponse = await getAppToken(config);

        const response = await axios.get(
            `${endpoint}${keyId}`,
            {
                headers: {
                    Authorization: `Bearer ${tokenResponse.access_token}`,
                    'Content-Type': 'application/json'
                },
                timeout: 20000
            }
        );

        if (!response.data) {
            throw new Error('Chiave pubblica eBay non ricevuta');
        }

        cache.set(keyId, response.data);

        console.log('eBay: chiave pubblica recuperata correttamente');

        return response.data;

    } catch (error) {
        console.error('ERRORE RECUPERO CHIAVE PUBBLICA EBAY');

        if (error.response) {
            console.error('HTTP:', error.response.status);
            console.error(
                'Risposta:',
                JSON.stringify(error.response.data)
            );
        } else {
            console.error('Messaggio:', error.message);
        }

        throw error;
    }
};

module.exports = {
    getPublicKey
};
