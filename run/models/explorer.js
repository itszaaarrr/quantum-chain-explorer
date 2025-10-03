'use strict';
const {
  Model
} = require('sequelize');
const ethers = require('@armchain-ethersv6/ethers');
const { sanitize, slugify } = require('../lib/utils');
const { isStripeEnabled } = require('../lib/flags');
const { getDemoUserId, getAppDomain } = require('../lib/env');
const { enqueue } = require('../lib/queue');
const Analytics = require('../lib/analytics');
const analytics = new Analytics();
const IUniswapV2Router02 = require('../lib/abis/IUniswapV2Router02.json');
const IUniswapV2Factory = require('../lib/abis/IUniswapV2Factory.json');
const MAX_RPC_ATTEMPTS = 3;

module.exports = (sequelize, DataTypes) => {
  class Explorer extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Explorer.belongsTo(models.User, { foreignKey: 'userId', as: 'admin' });
      Explorer.belongsTo(models.Workspace, { foreignKey: 'workspaceId', as: 'workspace' });
      Explorer.hasOne(models.ExplorerFaucet, { foreignKey: 'explorerId', as: 'faucet' });
      Explorer.hasOne(models.ExplorerV2Dex, { foreignKey: 'explorerId', as: 'v2Dex' });
      Explorer.hasMany(models.ExplorerDomain, { foreignKey: 'explorerId', as: 'domains' });
    }

    static safeCreateExplorer(explorer) {
        return Explorer.create(sanitize({
            userId: explorer.userId,
            workspaceId: explorer.workspaceId,
            chainId: explorer.chainId,
            name: explorer.name,
            rpcServer: explorer.rpcServer,
            slug: explorer.slug,
            themes: explorer.themes,
            totalSupply: explorer.totalSupply,
            domain: explorer.domain,
            token: explorer.token
        }));
    }

    static findBySlug(slug) {
        return Explorer.findOne({
            attributes: ['id', 'chainId', 'domain', 'name', 'rpcServer', 'slug', 'token', 'themes', 'userId', 'workspaceId', 'gasAnalyticsEnabled', 'isDemo', 'totalSupply', 'displayTopAccounts'],
            where: { slug },
            include: [
                {
                    model: sequelize.models.ExplorerDomain,
                    as: 'domains',
                    attrbutes: ['domain']
                },
                {
                    model: sequelize.models.StripeSubscription,
                    attributes: ['id', 'stripePlanId'],
                    as: 'stripeSubscription',
                    include: {
                        model: sequelize.models.StripePlan,
                        attributes: ['capabilities'],
                        as: 'stripePlan',
                    }
                },
                {
                    model: sequelize.models.User,
                    attributes: ['firebaseUserId'],
                    as: 'admin'
                },
                {
                    model: sequelize.models.Workspace,
                    attributes: [
                        'id', 'name', 'storageEnabled', 'defaultAccount', 'gasPrice', 'gasLimit', 'erc721LoadingEnabled', 'statusPageEnabled', 'public',
                        [sequelize.literal('CASE WHEN tracing IS NOT NULL THEN true ELSE false END'), 'tracing']
                    ],
                    as: 'workspace',
                    include: [
                        {
                            model: sequelize.models.CustomField,
                            as: 'packages',
                            attributes: ['function']
                        },
                        {
                            model: sequelize.models.CustomField,
                            as: 'functions',
                            attributes: ['function']
                        },
                        {
                            model: sequelize.models.OrbitChainConfig,
                            as: 'orbitConfig',
                            attributes: ['parentChainExplorer']
                        }
                    ]
                },
                {
                    model: sequelize.models.ExplorerFaucet,
                    as: 'faucet',
                    attributes: ['id', 'address', 'amount', 'interval', 'active'],
                    where: { active: true },
                    required: false
                },
                {
                    model: sequelize.models.ExplorerV2Dex,
                    as: 'v2Dex',
                    attributes: ['id', 'routerAddress', 'active'],
                    required: false
                }
            ]
        });
    }

    static async findByDomain(domain) {
        return Explorer.findOne({
            where: { domain },
            attributes: [
                'id', 'chainId', 'domain', 'name', 'rpcServer', 'slug', 'token', 
                'themes', 'userId', 'workspaceId', 'gasAnalyticsEnabled', 
                'isDemo', 'totalSupply', 'displayTopAccounts'
            ],
                    include: [
                        {
                            model: sequelize.models.User,
                            attributes: ['firebaseUserId'],
                            as: 'admin'
                        },
                        {
                            model: sequelize.models.Workspace,
                            attributes: [
                        'id', 'name', 'storageEnabled', 'defaultAccount', 'gasPrice', 
                        'gasLimit', 'erc721LoadingEnabled', 'statusPageEnabled', 'public',
                            [sequelize.literal('CASE WHEN tracing IS NOT NULL THEN true ELSE false END'), 'tracing']
                        ],
                        as: 'workspace',
                        include: [
                            {
                                model: sequelize.models.CustomField,
                                as: 'packages',
                                attributes: ['function']
                            },
                            {
                                model: sequelize.models.CustomField,
                                as: 'functions',
                                attributes: ['function']
                            },
                            {
                                model: sequelize.models.OrbitChainConfig,
                                as: 'orbitConfig',
                                attributes: ['parentChainExplorer']
                            }
                        ]
                    },
                    {
                        model: sequelize.models.ExplorerFaucet,
                        as: 'faucet',
                        attributes: ['id', 'address', 'amount', 'interval', 'active'],
                        where: { active: true },
                        required: false
                    },
                    {
                        model: sequelize.models.ExplorerV2Dex,
                        as: 'v2Dex',
                        attributes: ['id', 'routerAddress', 'active'],
                        required: false
                    }
                ]
            });
    }

    startSync() {
        return this.update({ shouldSync: true });
    }

    stopSync() {
        return this.update({ shouldSync: false });
    }

    async safeCreateV2Dex(routerAddress, factoryAddress, wrappedNativeTokenAddress) {
        if (!routerAddress || !factoryAddress || !wrappedNativeTokenAddress)
            throw new Error('Missing parameter');

        const dex = await this.getV2Dex();
        if (dex)
            throw new Error('This explorer already has a dex.');

        let [routerContract] = await sequelize.models.Contract.findOrCreate({
            where: {
                workspaceId: this.workspaceId,
                address: routerAddress.toLowerCase()
            }
        });
        const routerContractProperties = sanitize({
            abi: routerContract.abi ? routerContract.abi : IUniswapV2Router02,
            name: routerContract.name ? routerContract.name : 'UniswapV2Router'
        });
        await routerContract.update(routerContractProperties);

        let [factoryContract] = await sequelize.models.Contract.findOrCreate({
            where: {
                workspaceId: this.workspaceId,
                address: factoryAddress.toLowerCase()
            }
        });
        const factoryContractProperties = sanitize({
            abi: factoryContract.abi ? factoryContract.abi : IUniswapV2Factory,
            name: factoryContract.name ? factoryContract.name : 'UniswapV2Factory'
        });
        await factoryContract.update(factoryContractProperties);

        const [wrappedNativeTokenContract] = await sequelize.models.Contract.findOrCreate({
            where: {
                workspaceId: this.workspaceId,
                address: wrappedNativeTokenAddress.toLowerCase()
            }
        });

        return this.createV2Dex({
            routerAddress, factoryAddress,
            explorerId: this.id,
            wrappedNativeTokenContractId: wrappedNativeTokenContract.id
        });
    }

    async safeCreateFaucet(amount, interval, transaction) {
        if (!amount || !interval)
            throw new Error('Missing parameter');

        const faucet = await this.getFaucet();
        if (faucet)
            throw new Error('This explorer already has a faucet.');

        const { address, privateKey } = ethers.Wallet.createRandom();
        return this.createFaucet({ address, privateKey, amount, interval, active: true }, { transaction });
    }

    async safeDelete() {
            const transaction = await sequelize.transaction();
            try {
                const domains = await this.getDomains();
                for (let i = 0; i < domains.length; i++)
                    await domains[i].destroy({ transaction });

                const workspace = await this.getWorkspace();
                await workspace.update({ public: false, rpcHealthCheckEnabled: false, integrityCheckStartBlockNumber: null }, { transaction });

                const faucet = await this.getFaucet();
                if (faucet)
                    await faucet.safeDestroy(transaction);

                const dex = await this.getV2Dex();
                if (dex)
                    await dex.safeDestroy(transaction);

                await this.destroy({ transaction });

                await transaction.commit();
            } catch(error) {
                await transaction.rollback();
                throw error;
            }
    }

    async safeUpdateSettings(settings) {
        const ALLOWED_SETTINGS = ['name', 'slug', 'token', 'totalSupply', 'rpcServer'];

        const filteredSettings = {};
        Object.keys(settings).forEach(key => {
            if (ALLOWED_SETTINGS.indexOf(key) > -1)
                filteredSettings[key] = settings[key];
        });

        if (Object.keys(filteredSettings).length > 0) {
            if (filteredSettings['slug'] && filteredSettings['slug'] != this.slug) {
                const existingExplorer = await sequelize.models.Explorer.findOne({ 
                    where: { slug: filteredSettings['slug'] }
                });
                if (existingExplorer)
                    throw new Error('This slug is not available');
                filteredSettings['slug'] = slugify(filteredSettings['slug']);
            }

            return this.update(filteredSettings);
        }
    }

    async safeUpdateBranding(branding, transaction) {
        const ALLOWED_OPTIONS = ['light', 'logo', 'favicon', 'font', 'links', 'banner'];
        const ALLOWED_COLORS = ['primary', 'secondary', 'accent', 'error', 'info', 'success', 'warning', 'background'];

        const filteredOptions = {};
        Object.keys(branding).forEach(key => {
            if (ALLOWED_OPTIONS.indexOf(key) > -1)
                filteredOptions[key] = branding[key];
        });

        if (filteredOptions['light']) {
            const filteredColors = {};
            Object.keys(filteredOptions['light']).forEach(key => {
                if (ALLOWED_COLORS.indexOf(key) > -1)
                    filteredColors[key] = filteredOptions['light'][key];
            });
            filteredOptions['light'] = filteredColors;
        }

        if (filteredOptions['links'] && filteredOptions['links'].length) {
            const links = [];
            for (let i = 0; i < filteredOptions['links'].length; i++) {
                const link = filteredOptions['links'][i];
                if (link.uid)
                    links.push(link);
                else
                    links.push({ ...link, uid: Math.floor(Math.random() * 10000 )});
            }
            filteredOptions['links'] = links;
        }

        return this.update({ themes: { ...this.themes, ...filteredOptions }}, { transaction });
    }
  }
  Explorer.init({
    userId: DataTypes.INTEGER,
    workspaceId: DataTypes.INTEGER,
    chainId: DataTypes.INTEGER,
    domain: {
        type: DataTypes.STRING,
        get() {
            return `${this.getDataValue('slug')}.${getAppDomain()}`;
        }
    },
    name: DataTypes.STRING,
    rpcServer: DataTypes.STRING,
    slug: DataTypes.STRING,
    themes: DataTypes.JSON,
    token: DataTypes.STRING,
    totalSupply: DataTypes.STRING,
    shouldSync: { type: DataTypes.BOOLEAN, defaultValue: true },
    shouldEnforceQuota: DataTypes.BOOLEAN,
    isDemo: DataTypes.BOOLEAN,
    gasAnalyticsEnabled: DataTypes.BOOLEAN,
    displayTopAccounts: DataTypes.BOOLEAN
  }, {
    hooks: {
        afterCreate(explorer, options) {
            const afterCreateFn = () => {
                // analytics disabled in self-hosted mode
                return true;
            };
            return options.transaction ? options.transaction.afterCommit(afterCreateFn) : afterCreateFn();
        },
        afterUpdate(explorer, options) {
            const afterUpdateFn = () => {
                return enqueue('updateExplorerSyncingProcess', `updateExplorerSyncingProcess-${explorer.slug}`, {
                    explorerSlug: explorer.slug
                });
            };
            return options.transaction ? options.transaction.afterCommit(afterUpdateFn) : afterUpdateFn();
        },
        afterDestroy(explorer, options) {
            const afterDestroyFn = () => {
                return enqueue('updateExplorerSyncingProcess', `updateExplorerSyncingProcess-${explorer.slug}`, {
                    explorerSlug: explorer.slug
                  });
            };
            return options.transaction ? options.transaction.afterCommit(afterDestroyFn) : afterDestroyFn();
        }
    },
    sequelize,
    modelName: 'Explorer',
    tableName: 'explorers'
  });
  return Explorer;
};