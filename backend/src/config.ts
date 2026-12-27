import * as z from 'zod/mini'

const DEFAULT_APP_CONFIG = {
  dailyCallCap: 600,
  dailyCallCapPerIp: 100,
  perIpPerMin: 60,
  trustProxyHops: 0,
} as const

const DEFAULT_PORT = 3000

const nonBlank = z.string().check(z.trim(), z.minLength(1))
const positiveInt = z.coerce.number().check(z.int(), z.gt(0))
// Number('') is 0, a valid value here: a blank var must fail, not pass as 0
const nonNegativeInt = z.pipe(
  nonBlank,
  z.coerce.number<string>().check(z.int(), z.gte(0)),
)
const port = z.coerce.number().check(z.int(), z.gte(1), z.lte(65535))

// Keyed by the env var names, so a validation error names the variable to fix.
const EnvSchema = z.object({
  PORT: z._default(port, DEFAULT_PORT),
  RATE_LIMIT_PER_IP_PER_MIN: z._default(
    positiveInt,
    DEFAULT_APP_CONFIG.perIpPerMin,
  ),
  // Only checked here: `rawgClient` reads it from process.env itself
  RAWG_API_KEY: nonBlank,
  RAWG_DAILY_CALL_CAP: z._default(positiveInt, DEFAULT_APP_CONFIG.dailyCallCap),
  RAWG_DAILY_CALL_CAP_PER_IP: z._default(
    positiveInt,
    DEFAULT_APP_CONFIG.dailyCallCapPerIp,
  ),
  TRUST_PROXY_HOPS: z._default(
    nonNegativeInt,
    DEFAULT_APP_CONFIG.trustProxyHops,
  ),
})

/** Rate-limit and proxy settings passed to `createApp`. */
type AppConfig = {
  dailyCallCap: number
  dailyCallCapPerIp: number
  perIpPerMin: number
  trustProxyHops: number
}

/**
 * Parses the backend env vars, applying defaults to unset ones (`RAWG_API_KEY`
 * has none and is required). Throws an `Error` listing every missing or invalid
 * variable by name, so startup fails loudly.
 */
function parseEnv(env: NodeJS.ProcessEnv): {
  config: AppConfig
  port: number
} {
  const result = z.safeParse(EnvSchema, env)

  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
      { cause: result.error },
    )
  }

  const parsed = result.data

  return {
    config: {
      dailyCallCap: parsed.RAWG_DAILY_CALL_CAP,
      dailyCallCapPerIp: parsed.RAWG_DAILY_CALL_CAP_PER_IP,
      perIpPerMin: parsed.RATE_LIMIT_PER_IP_PER_MIN,
      trustProxyHops: parsed.TRUST_PROXY_HOPS,
    },
    port: parsed.PORT,
  }
}

export { type AppConfig, DEFAULT_APP_CONFIG, parseEnv }
