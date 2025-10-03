const Pusher = require('pusher-js');
import { storeToRefs } from 'pinia';
import { useEnvStore } from '../stores/env';
import { useUserStore } from '../stores/user';
import { sanitize } from '../lib/utils';
Pusher.logToConsole = import.meta.env.NODE_ENV == 'development' && true;

export default {
    install(app) {
        let envStore, userStore, apiToken, pusher;
        let isInitialized = false;

        const $pusher = {
            init() {
                if (isInitialized && pusher)
                    return pusher;

                envStore = useEnvStore();
                userStore = useUserStore();
                apiToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');

                pusher = envStore.soketiKey ?
                    new Pusher(envStore.soketiKey, {
                        wsHost: envStore.soketiHost,
                        wsPort: envStore.soketiPort || 80,
                        wssPort: envStore.soketiWssPort || 443,
                        forceTLS: envStore.soketiForceTLS,
                        enabledTransports: ['ws', 'wss'],
                        userAuthentication: {
                            headersProvider: () => {
                                const token = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                                return token ? { 'Authorization': `Bearer ${token}` } : {}
                            }
                        },
                        channelAuthorization: {
                            endpoint: `${envStore.apiRoot}/api/pusher/authorization`,
                            headersProvider: () => {
                                const token = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                                return token ? { 'Authorization': `Bearer ${token}` } : {}
                            },
                            params: sanitize({
                                firebaseUserId: storeToRefs(userStore).firebaseUserId.value
                            })
                        }
                    }) : {
                        subscribe: () => ({ bind: () => {}, unbind: () => {} }),
                        unsubscribe: () => {}
                    };

                isInitialized = true;
                return pusher;
            },

            onNewContractLog(handler, address, context) {
                const channelString = `private-contractLog;contract=${address}`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onUpdatedAccount(handler, context) {
                const channelString = `private-accounts`;
                const channel = pusher.subscribe(channelString);
                channel.bind('updated', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewFailedTransactions(handler, context) {
                const channelString = `private-failedTransactions`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewProcessableTransactions(handler, context) {
                const channelString = `private-processableTransactions`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewBlock(handler, context) {
                const channelString = `private-blocks`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewContract(handler, context) {
                const channelString = `private-contracts`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onDestroyedContract(handler, context) {
                const channelString = `private-contracts`;
                const channel = pusher.subscribe(channelString);
                channel.bind('destroyed', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewTransaction(handler, context, address) {
                const params = [];
                if (address) params.push(`address=${address}`);
                const channelString = params.length ? `private-transactions;${params.join(';')}` : `private-transactions`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewToken(handler, context) {
                const channelString = `private-tokens`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewNft(handler, context) {
                const channelString = `private-nft`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onUserUpdated(handler, context) {
                const userId = useUserStore().id;
                if (!userId) return { unbind: () => {} };
                const channelString = `private-cache-users;id=${userId}`;
                const channel = pusher.subscribe(channelString);
                channel.bind('updated', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewBlockEvent(handler, context) {
                const channelString = `private-cache-block-events`;
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            }
        }

        app.config.globalProperties.$pusher = $pusher;
        app.provide('$pusher', $pusher);
        $pusher.init();
    }
};
