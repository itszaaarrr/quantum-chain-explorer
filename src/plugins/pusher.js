import Pusher from 'pusher-js';
import { storeToRefs } from 'pinia';
import { useEnvStore } from '../stores/env';
import { useUserStore } from '../stores/user';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';
import { sanitize } from '../lib/utils';
Pusher.logToConsole = import.meta.env.NODE_ENV == 'development' && true;

// Enhanced debugging for WebSocket issues
const debugPusher = (message, data = null) => {
    console.log(`[PUSHER DEBUG] ${message}`, data || '');
};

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

                debugPusher('Initializing Pusher with config:', {
                    soketiKey: envStore.soketiKey,
                    soketiHost: envStore.soketiHost,
                    soketiPort: envStore.soketiPort,
                    soketiWssPort: envStore.soketiWssPort,
                    soketiForceTLS: envStore.soketiForceTLS,
                    apiRoot: envStore.apiRoot,
                    apiToken: apiToken ? 'present' : 'missing'
                });

                pusher = envStore.soketiKey ?
                    new Pusher(envStore.soketiKey, {
                        wsHost: envStore.soketiHost,
                        wsPort: envStore.soketiPort || 80,
                        wssPort: envStore.soketiWssPort || 443,
                        forceTLS: envStore.soketiForceTLS,
                        enabledTransports: ['ws'],
                        userAuthentication: {
                            headersProvider: () => {
                                const token = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                                debugPusher('User auth headers:', token ? 'Bearer token present' : 'No token');
                                return token ? { 'Authorization': `Bearer ${token}` } : {}
                            }
                        },
                        channelAuthorization: {
                            endpoint: `${envStore.apiRoot}/api/pusher/authorization`,
                            headersProvider: () => {
                                const token = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                                debugPusher('Channel auth headers:', token ? 'Bearer token present' : 'No token');
                                return token ? { 'Authorization': `Bearer ${token}` } : {}
                            },
                            params: sanitize({
                                firebaseUserId: storeToRefs(userStore).firebaseUserId.value,
                                workspace: useCurrentWorkspaceStore().name
                            })
                        }
                    }) : {
                        subscribe: () => ({ bind: () => {}, unbind: () => {} }),
                        unsubscribe: () => {}
                    };

                // Add connection event listeners for debugging
                if (pusher && pusher.connection) {
                    pusher.connection.bind('connecting', () => {
                        debugPusher('Pusher connecting...');
                    });
                    
                    pusher.connection.bind('connected', () => {
                        debugPusher('Pusher connected successfully');
                    });
                    
                    pusher.connection.bind('disconnected', () => {
                        debugPusher('Pusher disconnected');
                    });
                    
                    pusher.connection.bind('error', (error) => {
                        debugPusher('Pusher connection error:', error);
                    });
                    
                    pusher.connection.bind('state_change', (states) => {
                        debugPusher('Pusher state changed:', states);
                    });
                }

                isInitialized = true;
                return pusher;
            },

            onNewContractLog(handler, address, context) {
                // Use public channel if no auth token, private channel if authenticated
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-contractLog;contract=${address}` : `public-contractLog;contract=${address}`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                
                channel.bind('subscription_succeeded', () => {
                    debugPusher('Successfully subscribed to:', channelString);
                });
                
                channel.bind('subscription_error', (error) => {
                    debugPusher('Subscription error for:', channelString, error);
                });
                
                channel.bind('new', (data) => {
                    debugPusher('Received new event on:', channelString, data);
                    handler(data);
                }, context);
                
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onUpdatedAccount(handler, context) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-accounts` : `public-accounts`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('updated', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewFailedTransactions(handler, context) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-failedTransactions` : `public-failedTransactions`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewProcessableTransactions(handler, context) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-processableTransactions` : `public-processableTransactions`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewBlock(handler, context) {
                console.log("onNewBlock");
                
                // Use public channel if no auth token, private channel if authenticated
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-blocks` : `public-blocks`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                
                channel.bind('subscription_succeeded', () => {
                    debugPusher('Successfully subscribed to:', channelString);
                });
                
                channel.bind('subscription_error', (error) => {
                    debugPusher('Subscription error for:', channelString, error);
                });
                
                channel.bind('new', (data) => {
                    debugPusher('Received new event on:', channelString, data);
                    handler(data);
                }, context);
                
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewContract(handler, context) {
                // Use public channel if no auth token, private channel if authenticated
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-contracts` : `public-contracts`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                
                channel.bind('subscription_succeeded', () => {
                    debugPusher('Successfully subscribed to:', channelString);
                });
                
                channel.bind('subscription_error', (error) => {
                    debugPusher('Subscription error for:', channelString, error);
                });
                
                channel.bind('new', (data) => {
                    debugPusher('Received new event on:', channelString, data);
                    handler(data);
                }, context);
                
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onDestroyedContract(handler, context) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-contracts` : `public-contracts`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('destroyed', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewTransaction(handler, context, address) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const params = [];
                if (address) params.push(`address=${address}`);
                const channelString = params.length ? 
                    (hasToken ? `private-transactions;${params.join(';')}` : `public-transactions;${params.join(';')}`) : 
                    (hasToken ? `private-transactions` : `public-transactions`);
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewToken(handler, context) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-tokens` : `public-tokens`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewNft(handler, context) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-nft` : `public-nft`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('new', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onUserUpdated(handler, context) {
                const userId = useUserStore().id;
                if (!userId) return { unbind: () => {} };
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-cache-users;id=${userId}` : `public-cache-users;id=${userId}`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
                const channel = pusher.subscribe(channelString);
                channel.bind('updated', handler, context);
                return { unbind: () => pusher.unsubscribe(channelString) };
            },

            onNewBlockEvent(handler, context) {
                const hasToken = localStorage.getItem('ssoApiToken') || localStorage.getItem('apiToken');
                const channelString = hasToken ? `private-cache-block-events` : `public-cache-block-events`;
                debugPusher('Subscribing to channel:', channelString, hasToken ? '(private)' : '(public)');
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
