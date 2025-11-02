const lookup = (names: string[]): string | undefined => {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.length > 0) {
      return value;
    }
  }
  return undefined;
};

export function requireEnv(name: string): string;
export function requireEnv(names: string[]): string;
export function requireEnv(arg: string | string[]): string {
  const names = Array.isArray(arg) ? arg : [arg];
  const value = lookup(names);
  if (!value) {
    const printable = names.join(' / ');
    throw new Error(`Missing required environment variable: ${printable}`);
  }
  return value;
}

export function optionalEnv(name: string): string | undefined;
export function optionalEnv(names: string[]): string | undefined;
export function optionalEnv(arg: string | string[]): string | undefined {
  const names = Array.isArray(arg) ? arg : [arg];
  return lookup(names);
}

export const env = {
  supabaseUrl: requireEnv(['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']),
  supabaseAnonKey: requireEnv(['SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']),
  supabaseServiceRoleKey: optionalEnv(['SUPABASE_SERVICE_ROLE_KEY']),
  mapboxToken: optionalEnv(['MAPBOX_TOKEN', 'NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN']),
  openWeatherKey: optionalEnv(['OPENWEATHER_API_KEY', 'NEXT_PUBLIC_OPENWEATHER_API_KEY']),
  openaiKey: optionalEnv(['OPENAI_API_KEY']),
  infuraProjectId: optionalEnv(['INFURA_PROJECT_ID']),
  etherscanApiKey: optionalEnv(['ETHERSCAN_API_KEY']),
};

export type EnvSnapshot = typeof env;
