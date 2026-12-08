/*
 * *
 *  * Copyright 2021 eBay Inc.
 *  *
 *  * Licensed under the Apache License, Version 2.0 (the "License");
 *  * you may not use this file except in compliance with the License.
 *  * You may obtain a copy of the License at
 *  *
 *  *  http://www.apache.org/licenses/LICENSE-2.0
 *  *
 *  * Unless required by applicable law or agreed to in writing, software
 *  * distributed under the License is distributed on an "AS IS" BASIS,
 *  * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  * See the License for the specific language governing permissions and
 *  * limitations under the License.
 *  *
 */

/* eslint-disable no-console */
/* eslint-disable max-len */

'use strict';

const express = require('express');
const app = express();

const config = {
    PRODUCTION: {
    clientId: process.env.EBAY_CLIENT_ID,
    clientSecret: process.env.EBAY_CLIENT_SECRET,
    devId: process.env.EBAY_DEV_ID,
    redirectUri: '',
    environment: 'PRODUCTION'
},
    endpoint: process.env.EBAY_ENDPOINT_URL,
    verificationToken: process.env.EBAY_VERIFICATION_TOKEN
};
const constants = require('../lib/constants');
const EventNotificationSDK = require('../lib/index');

const environment = 'PRODUCTION';
const PORT = process.env.PORT || 8080;

app.use(express.json());

app.post('/webhook', (req, res) => {
    const message = req.body;
    const signature = req.headers[constants.X_EBAY_SIGNATURE];

    // Conferma subito la ricezione a eBay
    res.status(204).send();

    // Verifica la firma dopo aver confermato la ricezione
    EventNotificationSDK.process(
        message,
        signature,
        config,
        environment
    ).then((responseCode) => {
        console.log('Risultato verifica eBay:', responseCode);
    }).catch((error) => {
        console.error('Errore verifica notifica:', error.message);
    });
});

app.get('/webhook', (req, res) => {
    if (req.query.challenge_code) {
        try {
            const challengeResponse = EventNotificationSDK.validateEndpoint(
                req.query.challenge_code,
                config);
            res.status(200).send({
                challengeResponse: challengeResponse
            });
        } catch (e) {
            // eslint-disable-next-line no-console
            console.error(`Endpoint validation failure: ${e}`);
            res.status(constants.HTTP_STATUS_CODE.INTERNAL_SERVER_ERROR).send();
        }
    } else {
        res.status(constants.HTTP_STATUS_CODE.INTERNAL_SERVER_ERROR).send();
    }
});

app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Listening at http://localhost:${PORT}`);
});
