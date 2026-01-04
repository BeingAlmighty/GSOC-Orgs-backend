import NodeCache from 'node-cache';
import config from '../config/index.js';

class CacheHelper {
    static cache = new NodeCache({ 
        stdTTL: config.cacheTTL,
        checkperiod: 600 
    });

    static get(key) {
        return this.cache.get(key);
    }

    static set(key, value, ttl = null) {
        if (ttl) {
            return this.cache.set(key, value, ttl);
        }
        return this.cache.set(key, value);
    }

    static delete(key) {
        return this.cache.del(key);
    }

    static flush() {
        return this.cache.flushAll();
    }

    static getStats() {
        return this.cache.getStats();
    }

    static has(key) {
        return this.cache.has(key);
    }

    static keys() {
        return this.cache.keys();
    }
}

export default CacheHelper;
