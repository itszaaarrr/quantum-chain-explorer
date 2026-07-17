/**
 * This job is used to backfill native token transfers for a workspace.

 - Get each transaction for a workspace
 - Get the native token transfer for the transaction,
 - Create the token transfer from:
    - value field
    - trace steps
    - balance changes
 */
 
const { Transaction, TransactionTraceStep, TokenTransfer, BalanceChange, Block } = require('../models');
const { getProvider } = require('../lib/rpc');
const BigNumber = require('../lib/bigNumberShim');
const logger = require('../lib/logger');

const backfillNativeTokenTransfers = async (workspaceId) => {
    try {
        logger.info(`Starting backfill of native token transfers for workspace ${workspaceId}`);

        const transactions = await Transaction.findAll({
            where: { workspaceId },
            order: [['blockNumber', 'ASC']],
            include: [{
                model: Block,
                as: 'block',
                required: false
            }]
        });

        logger.info(`Found ${transactions.length} transactions to process`);

        for (const transaction of transactions) {
            try {
                // Check if native token transfer already exists
                const existingTransfer = await TokenTransfer.findOne({
                    where: {
                        workspaceId,
                        transactionHash: transaction.hash,
                        token: '0x0000000000000000000000000000000000000000' // Native token
                    }
                });

                if (existingTransfer) {
                    logger.debug(`Native token transfer already exists for transaction ${transaction.hash}`);
                    continue;
                }

                // Get trace steps for this transaction
                const traceSteps = await TransactionTraceStep.findAll({
                    where: {
                        workspaceId,
                        transactionHash: transaction.hash
                    },
                    order: [['step', 'ASC']]
                });

                // Calculate native token transfer from trace steps
                let totalValue = BigNumber.from('0');
                let fromAddress = transaction.from;
                let toAddress = transaction.to;

                for (const step of traceSteps) {
                    if (step.op === 'CALL' && step.value && step.value !== '0') {
                        totalValue = BigNumber.add(totalValue, BigNumber.from(step.value));
                    }
                }

                // If no value found in trace steps, use transaction value
                if (BigNumber.eq(totalValue, BigNumber.from('0'))) {
                    totalValue = BigNumber.from(transaction.value || '0');
                }

                // Only create transfer if there's a value
                if (BigNumber.gt(totalValue, BigNumber.from('0'))) {
                    await TokenTransfer.create({
                        workspaceId,
                        transactionHash: transaction.hash,
                        blockNumber: transaction.blockNumber,
                        token: '0x0000000000000000000000000000000000000000', // Native token
                        from: fromAddress,
                        to: toAddress,
                        value: BigNumber.toString(totalValue),
                        tokenId: null,
                        tokenName: 'Ether',
                        tokenSymbol: 'ETH',
                        tokenDecimals: 18
                    });

                    logger.debug(`Created native token transfer for transaction ${transaction.hash}: ${BigNumber.toString(totalValue)} wei`);
                }

            } catch (error) {
                logger.error(`Error processing transaction ${transaction.hash}:`, error);
                continue;
            }
        }

        logger.info(`Completed backfill of native token transfers for workspace ${workspaceId}`);
        return { success: true, processed: transactions.length };

    } catch (error) {
        logger.error(`Error in backfillNativeTokenTransfers for workspace ${workspaceId}:`, error);
        throw error;
    }
};

module.exports = backfillNativeTokenTransfers;
