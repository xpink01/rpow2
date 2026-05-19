import nacl from 'tweetnacl';

export interface Keypair {
  publicHex: string;
  privateHex: string;
}

// 生成新的Ed25519密钥对
export function generateKeypair(): Keypair {
  const kp = nacl.sign.keyPair();
  return {
    publicHex: Buffer.from(kp.publicKey).toString('hex'),
    privateHex: Buffer.from(kp.secretKey).toString('hex'),
  };
}

// 从环境变量加载密钥对
export function loadKeypair(): { publicKey: Uint8Array; secretKey: Uint8Array } {
  const pubHex = process.env.RPOW_SIGNING_PUBLIC_KEY_HEX;
  const privHex = process.env.RPOW_SIGNING_PRIVATE_KEY_HEX;
  if (!pubHex || !privHex) {
    throw new Error('缺少环境变量 RPOW_SIGNING_PUBLIC_KEY_HEX 或 RPOW_SIGNING_PRIVATE_KEY_HEX');
  }
  return {
    publicKey: Uint8Array.from(Buffer.from(pubHex, 'hex')),
    secretKey: Uint8Array.from(Buffer.from(privHex, 'hex')),
  };
}

// 对Token进行签名
export function signToken(tokenId: string, ownerEmail: string, value: string, issuedAt: string): string {
  const { secretKey } = loadKeypair();
  const message = new TextEncoder().encode(`${tokenId}:${ownerEmail}:${value}:${issuedAt}`);
  const sig = nacl.sign.detached(message, secretKey);
  return Buffer.from(sig).toString('hex');
}

// 验证Token签名
export function verifyToken(tokenId: string, ownerEmail: string, value: string, issuedAt: string, signatureHex: string): boolean {
  const { publicKey } = loadKeypair();
  const message = new TextEncoder().encode(`${tokenId}:${ownerEmail}:${value}:${issuedAt}`);
  const sig = Uint8Array.from(Buffer.from(signatureHex, 'hex'));
  return nacl.sign.detached.verify(message, sig, publicKey);
}
