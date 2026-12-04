/**
 * Neos7 Gold - Luxury Auction Identifier Encryption & Codec
 * Obfuscates internal database integer IDs into prestigious encrypted alphanumeric lot tokens.
 * Example: ID 8 -> 'AUC-P3GXND', ID 12 -> 'AUC-P38NNH', ID 24 -> 'AUC-P2FMX5'
 */

const MASK = 0x5a7e3d91;
const PRIME_MULT = 104729;
const MOD_INV = 2609034025; // Exact modular inverse of 104729 modulo 2^32

/**
 * Encrypt a numeric database ID into a luxury auction lot token.
 */
export function encodeAuctionId(id: number | string | null | undefined): string {
  if (id === null || id === undefined) return '';
  const num = typeof id === 'number' ? id : parseInt(String(id), 10);
  if (isNaN(num) || num <= 0) return String(id);

  // Bijective modular scramble
  const scrambled = (Math.imul(num, PRIME_MULT) ^ MASK) >>> 0;
  const token = scrambled.toString(36).toUpperCase();

  return `AUC-${token}`;
}

/**
 * Decrypt a luxury auction lot token back into its integer database ID.
 * Supports encrypted tokens ('AUC-P3GXND'), plain numbers ('8'), or mixed query strings.
 */
export function decodeAuctionId(token: string | number | null | undefined): number | string {
  if (token === null || token === undefined) return '';
  if (typeof token === 'number') return token;

  const trimmed = String(token).trim();

  // If already a plain integer, return it directly
  if (/^\d+$/.test(trimmed)) {
    return parseInt(trimmed, 10);
  }

  // Check for AUC-<TOKEN> format
  const match = trimmed.match(/^AUC-([A-Za-z0-9]+)$/i);
  if (match) {
    const rawToken = match[1].toLowerCase();
    const scrambled = parseInt(rawToken, 36);

    if (!isNaN(scrambled)) {
      const unmasked = (scrambled ^ MASK) >>> 0;
      const num = Math.imul(unmasked, MOD_INV) >>> 0;

      if (num > 0 && num < 100000000) {
        return num;
      }
    }
  }

  return trimmed;
}

/**
 * Helper to build an encrypted lot URL
 */
export function getAuctionDetailUrl(auctionId: number | string): string {
  const enc = encodeAuctionId(auctionId);
  return `/auctions/${enc}/`;
}

