import redisClient from '../services/redis.service.js';

// In-memory store as fallback
const requestCounts = new Map();

const rateLimiter = (options = {}) => {
    const {
        windowMs = 15 * 60 * 1000, // 15 minutes
        max = 100, // limit each IP to 100 requests per windowMs
        message = 'Too many requests, please try again later.',
        skipSuccessfulRequests = false,
    } = options;

    return async (req, res, next) => {
        const key = `rate_limit:${req.ip}`;
        
        try {
            // Try to use Redis first
            const current = await redisClient.get(key);
            const count = current ? parseInt(current) : 0;

            if (count >= max) {
                return res.status(429).json({
                    error: message,
                    retryAfter: Math.ceil(windowMs / 1000)
                });
            }

            // Increment counter
            await redisClient.set(key, (count + 1).toString(), 'EX', Math.ceil(windowMs / 1000));
            
            // If skipSuccessfulRequests, decrement on successful response
            if (skipSuccessfulRequests) {
                const originalSend = res.send;
                res.send = function(data) {
                    if (res.statusCode < 400) {
                        redisClient.get(key).then(val => {
                            if (val) {
                                const newCount = Math.max(0, parseInt(val) - 1);
                                redisClient.set(key, newCount.toString(), 'EX', Math.ceil(windowMs / 1000));
                            }
                        });
                    }
                    return originalSend.call(this, data);
                };
            }

            next();
        } catch (error) {
            // Fallback to in-memory if Redis fails
            console.log('Rate limiter using in-memory fallback');
            
            const now = Date.now();
            const record = requestCounts.get(key) || { count: 0, resetTime: now + windowMs };

            if (now > record.resetTime) {
                record.count = 0;
                record.resetTime = now + windowMs;
            }

            if (record.count >= max) {
                return res.status(429).json({
                    error: message,
                    retryAfter: Math.ceil((record.resetTime - now) / 1000)
                });
            }

            record.count++;
            requestCounts.set(key, record);

            // Cleanup old entries periodically
            if (Math.random() < 0.01) {
                for (const [k, v] of requestCounts.entries()) {
                    if (now > v.resetTime) {
                        requestCounts.delete(k);
                    }
                }
            }

            next();
        }
    };
};

export default rateLimiter;
