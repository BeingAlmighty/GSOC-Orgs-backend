const rateLimitStore = new Map();

const rateLimiter = (options = {}) => {
    const {
        windowMs = 60000,
        max = 100,
        message = 'Too many requests, please try again later'
    } = options;

    return (req, res, next) => {
        const key = req.ip;
        const now = Date.now();

        if (!rateLimitStore.has(key)) {
            rateLimitStore.set(key, {
                count: 1,
                startTime: now
            });
            return next();
        }

        const record = rateLimitStore.get(key);

        if (now - record.startTime > windowMs) {
            rateLimitStore.set(key, {
                count: 1,
                startTime: now
            });
            return next();
        }

        if (record.count >= max) {
            return res.status(429).json({
                success: false,
                message
            });
        }

        record.count++;
        next();
    };
};

export default rateLimiter;
