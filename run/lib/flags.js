module.exports = {
    isSelfHosted: () => process.env.SELF_HOSTED,
    isPusherEnabled: () => true, // We have defaults now
    isStripeEnabled: () => process.env.STRIPE_WEBHOOK_SECRET && process.env.STRIPE_SECRET_KEY,
    isFirebaseAuthEnabled: () => !!process.env.ENABLE_FIREBASE_AUTH,
    isGoogleApiEnabled: () => !!process.env.GOOGLE_API_KEY,
    isApproximatedEnabled: () => process.env.APPROXIMATED_API_KEY && process.env.APPROXIMATED_TARGET_IP,
    isProductionEnvironment: () => process.env.NODE_ENV == 'production',
    isDevelopmentEnvironment: () => process.env.NODE_ENV == 'development',
    isDemoEnabled: () => !!process.env.DEMO_USER_ID,
    isQuicknodeEnabled: () => !!process.env.QUICKNODE_CREDENTIALS,
    isMailjetEnabled: () => !!process.env.MAILJET_PUBLIC_KEY && !!process.env.MAILJET_PRIVATE_KEY
};
