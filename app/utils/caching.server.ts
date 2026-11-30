import { RedisClient } from "bun";

const redis = new RedisClient(process.env.KV_URL as string);

/** Returns the cached value for `key`, or calls `getter` and caches a truthy result for `ttl` seconds. */
export async function getOrSetToCache(key: string, getter: () => Promise<any>, ttl = 60) {
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
  const value = await getter().catch((error) => console.error("Error calling getter for key: ", key, error));
  if (!value) return null;
  await redis.setex(key, ttl, JSON.stringify(value));
  return value;
}
