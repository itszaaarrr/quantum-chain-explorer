/*
    This middleware tries to prevent conflicts between browser sync & external sync.
    It does 2 things:
    1. Throws an error if the browser tries to sync something on a workspace where browser sync has been explicitely disabled
    2. Disable browser sync if we receive a sync from something that is not the browser

    Not sure if it's a good idea to have a middleware updating the db but it's pretty convenient...
*/

const db = require('../lib/firebase');
const logger = require('../lib/logger');

module.exports = async (req, res, next) => {
	// Firebase browser sync disabled in self-hosted mode; proceed immediately
	return next();
};
