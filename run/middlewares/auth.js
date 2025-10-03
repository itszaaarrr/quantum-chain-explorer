// Single-tenant: no auth required; pass-through middleware
const logger = require('../lib/logger');
const { singleTenantName } = require('../lib/env');
const { Workspace } = require('../models');

module.exports = async (req, res, next) => {
    try {
        // In single-tenant mode, skip auth and resolve workspace by name
        const workspaceName = singleTenantName();
        if (!workspaceName) {
            // If no single tenant name is set, just pass through
            next();
            return;
        }

        const workspace = await Workspace.findOne({ where: { name: workspaceName }, include: ['explorer'] });
        if (!workspace) {
            next();
            return;
        }

        // Set workspace context for routes that expect it
        req.body.data = req.body.data || {};
        req.body.data.workspace = workspace.name;
        req.query.workspace = workspace.name;
        req.body.data.uid = workspace.userId || 'single-tenant';
        req.query.firebaseUserId = workspace.userId || 'single-tenant';

        next();
    } catch (error) {
        logger.error(error.message, { location: 'middleware.auth', error: error });
        // Don't block on errors; just pass through
        next();
    }
};
