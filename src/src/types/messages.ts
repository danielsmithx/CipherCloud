export type MessageOnChain = {
  index: number;
  sender: string;
  recipient: string;
  ciphertext: string;
  encryptedEphemeralAddress: string;
  timestamp: bigint;
};

export type DecryptedMessage = {
  plaintext: string;
  ephemeralAddress: string;
};
