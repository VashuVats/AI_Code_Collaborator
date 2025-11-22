import { createClient } from "redis";
import dotenv from "dotenv";

dotenv.config();

let client = null;
let isConnected = false;

// Create a Redis client instance
export const createRedisClient = async () => {
  if (client) return client;
  
  try {
    client = createClient({
      username: process.env.REDIS_USERNAME,
      password: process.env.REDIS_PASSWORD,
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT) || 6379,
      },
    });

    client.on("error", (err) => console.log("Redis Client Error", err));

    // Connect to Redis
    await client.connect();
    isConnected = true;
    console.log("Redis connected successfully");
    return client;
  } catch (error) {
    console.log("Redis connection failed, will use in-memory fallback:", error.message);
    isConnected = false;
    return null;
  }
};

// In-memory token blacklist as fallback
const tokenBlacklist = new Set();

// Redis methods that work with or without Redis
export const redisClient = {
  async get(key) {
    // Initialize client if not already connected
    if (!client && !isConnected) {
      await createRedisClient();
    }
    
    if (isConnected && client) {
      try {
        return await client.get(key);
      } catch (error) {
        console.log("Redis get error:", error.message);
      }
    }
    return tokenBlacklist.has(key) ? 'logout' : null;
  },

  async set(key, value, mode = null, expiration = null) {
    // Initialize client if not already connected
    if (!client && !isConnected) {
      await createRedisClient();
    }
    
    if (isConnected && client) {
      try {
        if (mode === 'EX' && expiration) {
          await client.setEx(key, expiration, value);
        } else {
          await client.set(key, value);
        }
        return;
      } catch (error) {
        console.log("Redis set error:", error.message);
      }
    }
    tokenBlacklist.add(key);
    // Simulate expiration in memory
    if (mode === 'EX' && expiration) {
      setTimeout(() => tokenBlacklist.delete(key), expiration * 1000);
    }
    return;
  },

  async del(key) {
    // Initialize client if not already connected
    if (!client && !isConnected) {
      await createRedisClient();
    }
    
    if (isConnected && client) {
      try {
        await client.del(key);
      } catch (error) {
        console.log("Redis del error:", error.message);
      }
    }
    tokenBlacklist.delete(key);
    return;
  }
};

export default redisClient;
