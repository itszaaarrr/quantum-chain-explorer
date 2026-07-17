const { Transaction, Workspace, Block } = require('./models');
const { getProvider } = require('./lib/rpc');
const logger = require('./lib/logger');

async function debugTransactionSync() {
    console.log('🔍 Debugging Transaction Sync Issues...\n');

    try {
        // 1. Check transaction states
        console.log('1. Checking transaction states:');
        const txStates = await Transaction.findAll({
            attributes: ['state'],
            group: ['state'],
            raw: true
        });
        
        if (txStates.length === 0) {
            console.log('   ❌ No transactions found in database');
            return;
        }

        for (const state of txStates) {
            const count = await Transaction.count({ where: { state: state.state } });
            console.log(`   ${state.state}: ${count} transactions`);
        }

        // 2. Check stuck transactions (syncing for too long)
        console.log('\n2. Checking stuck transactions:');
        const stuckTxs = await Transaction.findAll({
            where: {
                state: 'syncing',
                updatedAt: {
                    [require('sequelize').Op.lt]: new Date(Date.now() - 5 * 60 * 1000) // 5 minutes ago
                }
            },
            limit: 10,
            attributes: ['id', 'hash', 'state', 'updatedAt', 'workspaceId']
        });

        if (stuckTxs.length > 0) {
            console.log(`   ⚠️  Found ${stuckTxs.length} stuck transactions:`);
            stuckTxs.forEach(tx => {
                console.log(`   - ${tx.hash} (${tx.id}) - stuck since ${tx.updatedAt}`);
            });
        } else {
            console.log('   ✅ No stuck transactions found');
        }

        // 3. Check workspaces and their RPC status
        console.log('\n3. Checking workspace RPC status:');
        const workspaces = await Workspace.findAll({
            include: ['rpcHealthCheck'],
            attributes: ['id', 'name', 'rpcServer']
        });

        for (const workspace of workspaces) {
            console.log(`   Workspace: ${workspace.name} (${workspace.id})`);
            console.log(`   RPC: ${workspace.rpcServer}`);
            
            if (workspace.rpcHealthCheck) {
                console.log(`   RPC Health: ${workspace.rpcHealthCheck.isReachable ? '✅ Reachable' : '❌ Not reachable'}`);
            } else {
                console.log('   RPC Health: ⚠️  No health check data');
            }

            // Test RPC connection
            try {
                const provider = getProvider(workspace.rpcServer);
                const latestBlock = await provider.getBlockNumber();
                console.log(`   Latest Block: ${latestBlock}`);
            } catch (error) {
                console.log(`   RPC Error: ${error.message}`);
            }
            console.log('');
        }

        // 4. Check recent blocks and their transaction counts
        console.log('4. Checking recent blocks:');
        const recentBlocks = await Block.findAll({
            order: [['number', 'DESC']],
            limit: 5,
            attributes: ['number', 'transactionsCount', 'createdAt'],
            include: [{
                model: Transaction,
                as: 'transactions',
                attributes: ['id', 'state'],
                required: false
            }]
        });

        for (const block of recentBlocks) {
            const syncingCount = block.transactions.filter(tx => tx.state === 'syncing').length;
            const readyCount = block.transactions.filter(tx => tx.state === 'ready').length;
            console.log(`   Block ${block.number}: ${block.transactionsCount} total, ${readyCount} ready, ${syncingCount} syncing`);
        }

        // 5. Check for failed transactions
        console.log('\n5. Checking failed transactions:');
        const failedTxs = await Transaction.findAll({
            where: {
                state: 'ready',
                '$receipts.status$': 0
            },
            include: ['receipts'],
            limit: 10,
            attributes: ['id', 'hash', 'state']
        });

        if (failedTxs.length > 0) {
            console.log(`   Found ${failedTxs.length} failed transactions:`);
            failedTxs.forEach(tx => {
                console.log(`   - ${tx.hash} (${tx.id})`);
            });
        } else {
            console.log('   ✅ No failed transactions found');
        }

        // 6. Check job queue status (if available)
        console.log('\n6. Checking job queue status:');
        try {
            const { getQueue } = require('./lib/queue');
            const receiptQueue = getQueue('receiptSync');
            const waiting = await receiptQueue.getWaiting();
            const active = await receiptQueue.getActive();
            const failed = await receiptQueue.getFailed();
            
            console.log(`   Receipt Sync Queue: ${waiting.length} waiting, ${active.length} active, ${failed.length} failed`);
            
            if (failed.length > 0) {
                console.log('   Recent failures:');
                failed.slice(0, 3).forEach(job => {
                    console.log(`   - ${job.name}: ${job.failedReason}`);
                });
            }
        } catch (error) {
            console.log(`   ⚠️  Could not check queue status: ${error.message}`);
        }

    } catch (error) {
        console.error('❌ Error during debugging:', error);
    }
}

// Run the debug script
debugTransactionSync().then(() => {
    console.log('\n✅ Debug complete');
    process.exit(0);
}).catch(error => {
    console.error('❌ Debug failed:', error);
    process.exit(1);
});
