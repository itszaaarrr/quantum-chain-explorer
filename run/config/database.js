const logger = require('../lib/logger');
module.exports = {
    development: {
        "host": process.env.DB_HOST || 'localhost',
        "username": process.env.DB_USER || 'postgres',
        "database": process.env.DB_NAME || 'ethernal_dev',
        "password": process.env.DB_PASSWORD || 'postgres',
        "port": process.env.DB_PORT || 5432,
        "dialect": "postgres",
        "logging": function(sql, sequelizeObject) {
            logger.debug(sql, { instance: sequelizeObject.instance });
        },
        benchmark: true
    },
    production: {
        "username": process.env.DB_USER,
        "password": process.env.DB_PASSWORD,
        "database": process.env.DB_NAME,
        "host": process.env.DB_HOST,
        "port": process.env.DB_PORT,
        "dialect": "postgres",
        "logging": function(sql, sequelizeObject) {
            logger.debug(sql, { instance: sequelizeObject.instance });
        },
        "pool": {
            max: 400
        }
    }
}
