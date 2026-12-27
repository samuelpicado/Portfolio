import { EventEmitter } from 'node:events';

export const LASTS = 60 * 24 * 60 * 60;
const PATIENCE = 8000;
const SWAP = [
  "if (redis.call('GET', KEYS[1]) or '') ~= ARGV[1] then return 0 end",
  "if ARGV[2] == '' then",
  "  redis.call('DEL', KEYS[1])",
  "  redis.call('HDEL', KEYS[2], ARGV[3])",
  'else',
  "  redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[5])",
  "  redis.call('HSET', KEYS[2], ARGV[3], ARGV[4])",
  'end',
  'return 1',
].join('\n');

export const swap = ({
  key, list, before, after, field, brief,
}) => ['EVAL', SWAP, '2', key, list, before ?? '', after ?? '', field, brief ?? '', String(LASTS)];

function createCloud(address, token) {
  const home = address.replace(/\/$/, '');
  const headers = { authorization: `Bearer ${token}` };

  return {
    async run(...commands) {
      const response = await fetch(`${home}/pipeline`, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(commands), signal: AbortSignal.timeout(PATIENCE),
      });
      if (!response.ok) throw new Error(`La mesa no responde: ${response.status}`);
      return (await response.json()).map(({ result, error }) => {
        if (error) throw new Error(`La mesa no pudo: ${error}`);
        return result;
      });
    },

    async follow(channel, signal, { onOpen, onText }) {
      const response = await fetch(`${home}/subscribe/${encodeURIComponent(channel)}`, {
        method: 'POST', headers: { ...headers, accept: 'text/event-stream' }, signal,
      });
      if (!response.ok) throw new Error(`La mesa no deja escuchar: ${response.status}`);
      const [opened, heard] = [`subscribe,${channel},`, `message,${channel},`];
      const reader = new TextDecoder();
      let rest = '';
      for await (const chunk of response.body) {
        const lines = (rest + reader.decode(chunk, { stream: true })).split('\n');
        rest = lines.pop();
        lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trim()).forEach((said) => {
          if (said.startsWith(opened)) onOpen();
          else if (said.startsWith(heard)) onText(said.slice(heard.length));
        });
      }
    },
  };
}

function createMemory() {
  const values = new Map();
  const ears = new EventEmitter().setMaxListeners(0);
  const get = (key) => {
    const { value, until } = values.get(key) ?? {};
    if (until > Date.now()) return value;
    values.delete(key);
    return null;
  };
  const put = (key, value, seconds) => {
    values.set(key, { value, until: Date.now() + seconds * 1000 });
    return 'OK';
  };
  const orders = {
    GET: get,
    SET: (key, value, word, seconds) => put(key, value, seconds),
    DEL: (key) => Number(values.delete(key)),
    HGETALL: (key) => Object.entries(get(key) ?? {}).flat(),
    PUBLISH: (channel, text) => Number(ears.emit(channel, text)),
    EVAL(script, count, key, list, before, after, field, brief, seconds) {
      if ((get(key) ?? '') !== before) return 0;
      const { [field]: old, ...others } = get(list) ?? {};
      if (after) put(key, after, seconds);
      else values.delete(key);
      put(list, after ? { ...others, [field]: brief } : others, seconds);
      return 1;
    },
  };

  return {
    run: async (...commands) => commands.map(([name, ...rest]) => orders[name](...rest)),
    follow: (channel, signal, { onOpen, onText }) => new Promise((resolve) => {
      ears.on(channel, onText);
      signal.addEventListener('abort', () => {
        ears.off(channel, onText);
        resolve();
      }, { once: true });
      onOpen();
    }),
  };
}

let store;
export function findStore() {
  const {
    KV_REST_API_URL, KV_REST_API_TOKEN, UPSTASH_REDIS_REST_URL = KV_REST_API_URL, UPSTASH_REDIS_REST_TOKEN = KV_REST_API_TOKEN, VERCEL,
  } = process.env;
  if (UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN) store ??= createCloud(UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN);
  else if (!VERCEL) store ??= createMemory();
  return store;
}
