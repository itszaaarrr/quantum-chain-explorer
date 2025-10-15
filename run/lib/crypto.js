const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { getEncryptionKey, getEncryptionJwtSecret, getFirebaseSignerKey, getFirebaseSaltSeparator, getFirebaseRounds, getFirebaseMemCost } = require('./env');
const { FirebaseScrypt } = require('firebase-scrypt');
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;
const firebaseParameters = {
    algorithm: 'SCRYPT',
    signerKey: getFirebaseSignerKey(),
    saltSeparator: getFirebaseSaltSeparator(),
    rounds: getFirebaseRounds(),
    memCost: getFirebaseMemCost(),
};

const getKeyBytes = () => {
    const k = getEncryptionKey();
    if (!k) throw new Error('ENCRYPTION_KEY missing');
    // hex (64 chars => 32 bytes)
    if (/^[0-9a-fA-F]{64}$/.test(k)) return Buffer.from(k, 'hex');
    // base64 form
    if (/^[A-Za-z0-9+/=]{43,45}$/.test(k)) return Buffer.from(k, 'base64');
    // fallback: hash arbitrary string to 32 bytes
    return crypto.createHash('sha256').update(k).digest();
};


const getJWTBytes = () => {
    const k = getEncryptionJwtSecret();
    if (!k) throw new Error('ENCRYPTION_JWT_SECRET missing');
    // hex (64 chars => 32 bytes)
    if (/^[0-9a-fA-F]{64}$/.test(k)) return Buffer.from(k, 'hex');
    // base64 form
    if (/^[A-Za-z0-9+/=]{43,45}$/.test(k)) return Buffer.from(k, 'base64');
    // fallback: hash arbitrary string to 32 bytes
    return crypto.createHash('sha256').update(k).digest();
};

module.exports = {
    encrypt: (data) => {
        const iv = crypto.randomBytes(IV_LENGTH);
        console.log(getEncryptionKey(), Buffer.from(getEncryptionKey()).length);
        const cipher = crypto.createCipheriv(ALGORITHM, getKeyBytes(), iv);

        let encryptedData = cipher.update(data);
        encryptedData = Buffer.concat([encryptedData, cipher.final()]);

        return iv.toString('hex') + ':' + encryptedData.toString('hex');
    },
    decrypt: (data) => {
        const textParts = data.split(':');
        const iv = Buffer.from(textParts.shift(), 'hex');

        const encryptedText = Buffer.from(textParts.join(':'), 'hex');
        const decipher = crypto.createDecipheriv('aes-256-cbc', getKeyBytes(), iv);
        decipher.setAutoPadding(false);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);

        return decrypted.toString();
    },
    encode: (data) => {;
        return jwt.sign(data, getJWTBytes());
    },
    decode: (token) => {
        return jwt.verify(token, getJWTBytes());
    },
    firebaseHash: async (password) => {
        const salt = crypto.randomBytes(12).toString('base64');
        const scrypt = new FirebaseScrypt(firebaseParameters);
        const passwordHash = await scrypt.hash(password, salt);
        return {
            passwordHash: passwordHash,
            passwordSalt: salt
        };
    },
    firebaseVerify: (password, salt, hash) => {
        if (hash.startsWith('fakeHash')) {
            const unhashedPassword = hash.split('password=')[1];
            return unhashedPassword === password;
        }

        const scrypt = new FirebaseScrypt(firebaseParameters);
        return scrypt.verify(password, salt, hash);
    }
};
