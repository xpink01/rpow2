export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  token: string;
  expires_at: string;
}

export interface Challenge {
  id: string;
  user_id: string | null;
  nonce_prefix: string; // 32位十六进制 = 16字节
  difficulty_bits: number;
  created_at: string;
  used_at: string | null;
  expires_at: string;
}

export interface Token {
  id: string;
  owner_email: string;
  value: string; // 十进制字符串
  issued_at: string;
  signature: string;
  challenge_id: string;
  nonce: string;
  minted_at: string;
}

export interface Transfer {
  id: string;
  from_email: string;
  to_email: string;
  amount: string;
  token_ids: string[];
  created_at: string;
}

export interface NetworkStats {
  total_minted: string;
  total_miners: number;
  current_difficulty: number;
  current_reward: string;
  last_halving_at: string | null;
  updated_at: string;
}

export interface MiningChallengeResponse {
  challenge_id: string;
  nonce_prefix: string;
  difficulty_bits: number;
}

export interface MintRequest {
  challenge_id: string;
  nonce: string;
}

export interface MintResponse {
  token: {
    id: string;
    value: string;
    issued_at: string;
  };
}

export interface WalletResponse {
  email: string;
  balance: string;
  tokens: Token[];
}

export interface SendRequest {
  to_email: string;
  amount: string;
}

export interface ActivityItem {
  id: string;
  type: 'mint' | 'send' | 'receive';
  amount: string;
  counterparty: string | null;
  created_at: string;
}

export interface LedgerEntry {
  id: string;
  from_email: string;
  to_email: string;
  amount: string;
  created_at: string;
}

export interface StatsResponse {
  network_live: boolean;
  miners: number;
  minted: string;
  circulating: string;
  transferred: string;
  supply_progress: string;
  total_supply: string;
  remaining: string;
  difficulty: number;
  reward: string;
  halving: number;
  next_halving: string;
  next_reward: string;
  next_difficulty: number;
  wrapped: string;
  wrap_rate: string;
  velocity: string;
  avg_per_miner: string;
}
