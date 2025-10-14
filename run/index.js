const logger = require('./lib/logger');
// Ensure we load env vars from this directory explicitly so run/.env is used
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const app = require('./app');
const { Workspace, Explorer } = require('./models');
const { singleTenantName, singleTenantRpc, singleTenantPublic, singleTenantDomain, singleTenantChainId } = require('./lib/env');

async function bootstrapSingleTenant() {
	const name = singleTenantName();
	const rpc = singleTenantRpc();
	if (!name || !rpc) return;
	let ws = await Workspace.findOne({ where: { name } });
	if (!ws) {
		ws = await Workspace.create({ name, rpcServer: rpc, public: singleTenantPublic() });
		logger.info(`Created workspace '${name}' with rpc ${rpc}`);
	} else if (ws.rpcServer !== rpc) {
		ws.rpcServer = rpc;
		await ws.save();
		logger.info(`Updated workspace '${name}' rpc to ${rpc}`);
	}
	let exp = await Explorer.findOne({ where: { workspaceId: ws.id } });
	if (!exp) {
		const slug = name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
		exp = await Explorer.create({ userId: ws.userId, workspaceId: ws.id, name, slug, domain: singleTenantDomain(), shouldSync: true, isPublic: !!ws.public, rpcServer: ws.rpcServer, chainId: singleTenantChainId(), themes: { "default": {}} });
		logger.info(`Created explorer for workspace '${name}'`);
	} else if (exp.rpcServer !== ws.rpcServer) {
		exp.rpcServer = ws.rpcServer;
		await exp.save();
		logger.info(`Updated explorer '${exp.name}' rpc to ${ws.rpcServer}`);
	}
}

const port = parseInt(process.env.PORT) || 6000;
app.listen(port, '::', async () => {
	console.log(process.env.NODE_ENV == 'development' ? process.env : `App started on port ${port}`);
	logger.info(`Listening on port ${port}`);
	try { await bootstrapSingleTenant(); } catch (e) { logger.error(e.message || String(e)); }
});
