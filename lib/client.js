
'use strict';

const axios = require('axios');
const crypto = require('crypto');
const LRU = require('lru-cache');
const cache = new LRU(100);

const constants = require('./constants');

const getAppToken = async (config) => {
    try {
        const clientId =
            config.clientId || process.env.EBAY_CLIENT_ID;

        const clientSecret =
            config.clientSecret || process.env.EBAY_CLIENT_SECRET;

        if (!clientId || !clientSecret) {
            throw new Error('Credenziali eBay mancanti');
        }

        const credentials = Buffer.from(
            `${clientId}:${clientSecret}`
        ).toString('base64');

        const body = new URLSearchParams({
            grant_type: 'client_credentials',
            scope: 'https://api.ebay.com/oauth/api_scope'
        }).toString();

        console.log('eBay OAuth: avvio richiesta Production');
        console.log('Client ID presente:', Boolean(clientId));
        console.log('Client Secret presente:', Boolean(clientSecret));
        console.log('Lunghezza Client ID:', clientId.length);
        console.log('Lunghezza Client Secret:', clientSecret.length);
        console.log('Spazi esterni:', clientId !== clientId.trim() || clientSecret !== clientSecret.trim());
        console.log('Impronta credenziali:',
        crypto
            .createHash('sha256')
            .update(`${clientId}:$
        {clientSecret}`)
            .digest('hex'));
        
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

        console.log('eBay OAuth: token ricevuto');

        return response.data;

    } catch (error) {
        console.error('ERRORE OAUTH EBAY');

        if (error.response) {
            console.error('HTTP:', error.response.status);
            console.error('Dettaglio:', JSON.stringify(error.response.data));
        } else {
            console.error('Dettaglio:', error.message);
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
