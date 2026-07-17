// import crypto from 'crypto';

// const method = 'GET';
// const path = '/apps/app/channels';
// const params = {
//   auth_key: 'app-key',
//   auth_timestamp: Math.floor(Date.now() / 1000),
//   auth_version: '1.0'
// };

// // Build the string to sign
// const queryString = Object.entries(params)
//   .sort()
//   .map(([k, v]) => `${k}=${v}`)
//   .join('&');

// const stringToSign = `${method}\n${path}\n${queryString}`;
// const signature = crypto
//   .createHmac('sha256', 'app-secret')
//   .update(stringToSign)
//   .digest('hex');

// const url = `http://localhost:6001${path}?${queryString}&auth_signature=${signature}`;

// console.log(url);

import Pusher from 'pusher-js';

const pusher = new Pusher('app-key', {
  wsHost: 'localhost',
  wsPort: 6001,
  forceTLS: false,
  enabledTransports: ['ws'],
});

const channels = [
  'public-blocks',
  'public-transactions',
  'public-contracts',
  'public-processableTransactions',
  'public-failedTransactions'
];

channels.forEach(ch => {
  const channel = pusher.subscribe(ch);
  channel.bind_global((event, data) => {
    console.log(`[${ch}] ${event}`, data);
  });
});

