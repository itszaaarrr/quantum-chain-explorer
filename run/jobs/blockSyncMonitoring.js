const { Sequelize } = require('sequelize');
const { Explorer, Workspace } = require('../models');
const logger = require('../lib/logger');
const { withTimeout } = require('../lib/utils');
const { createIncident } = require('../lib/opsgenie');
const { maxBlockNumberDiff } = require('../lib/env');
const { bulkEnqueue } = require('../lib/queue');

module.exports = async () => {
	const explorers = await Explorer.findAll({
		where: { shouldSync: true },
		include: [
			{
				model: Workspace,
				as: 'workspace',
				include: ['rpcHealthCheck', 'user']
			}
		]
	});

	console.log("explorers", explorers);
	
	for (const explorer of explorers) {
		if (explorer.workspace.rpcHealthCheck && !explorer.workspace.rpcHealthCheck.isReachable)
			continue;

		const [latestLocalBlock] = await explorer.workspace.getBlocks({
			order: [['number', 'DESC']],
			limit: 1
		});

        logger.info("latestLocalBlock", latestLocalBlock);
		if (!latestLocalBlock)
			continue;

		const provider = explorer.workspace.getProvider();
		let latestRemoteBlock;

		try {
			latestRemoteBlock = await withTimeout(provider.fetchLatestBlock());
		} catch (_error) {
			logger.info(`Couldn't reach network for blockSyncMonitoring`, { id: explorer.id, name: explorer.name });
			continue;
		}

		logger.info("latestRemoteBlock", latestRemoteBlock);
        

		const remoteNumber = parseInt(latestRemoteBlock.number);
		const localNumber = parseInt(latestLocalBlock.number);
		const blockNumberDiff = remoteNumber - localNumber;

		if (blockNumberDiff >= maxBlockNumberDiff())
			await createIncident(`Block sync is behind`, `Explorer: ${explorer.name} (#${explorer.id}) - Diff: ${blockNumberDiff} - Remote: ${remoteNumber} - Local: ${localNumber}`);
		else
			logger.info(`Block sync is OK`, { id: explorer.id, name: explorer.name, diff: blockNumberDiff });

		if (blockNumberDiff > 0 && explorer.workspace && explorer.workspace.user && explorer.workspace.user.firebaseUserId) {
			const MAX_BLOCKS_PER_TICK = 25;
			const start = localNumber + 1;
			const end = Math.min(remoteNumber, start + MAX_BLOCKS_PER_TICK - 1);
			const jobs = [];
			for (let n = start; n <= end; n++) {
				jobs.push({
					name: `blockSync-${explorer.workspace.id}-${n}`,
					data: {
						workspace: explorer.workspace.name,
						blockNumber: n,
						source: 'monitor',
						rateLimited: false
					}
				});
			}

			if (jobs.length > 0)
				await bulkEnqueue('blockSync', jobs, 1);
		}
	}
};

