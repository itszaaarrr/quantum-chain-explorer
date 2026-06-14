const db = require('../lib/firebase');
const logger = require('../lib/logger');
const { singleTenantName } = require('../lib/env');

module.exports = async (req, res, next) => {
	const data = { ...req.body, ...req.body?.data, ...req.query };
	try {
		let workspaceName = data.workspace || singleTenantName();
		if (!workspaceName)
			throw new Error('Missing parameter');

		// In single-tenant mode, ignore auth; resolve workspace by name
		const workspace = await require('../models').Workspace.findOne({ where: { name: workspaceName }, include: ['explorer'] });
		if (!workspace)
			return res.sendStatus(404);

		req.query.workspace = workspace;
		req.query.authenticated = true;
		next();
	} catch(error) {
		logger.error(error.message, { location: 'middleware.workspaceAuth', error: error, data: data });
		res.status(401).send(error.message);
	}
};