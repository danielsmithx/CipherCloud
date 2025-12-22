import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAccount, usePublicClient } from 'wagmi';

import { CONTRACT_ABI, CONTRACT_ADDRESS } from '../config/contracts';
import { useEthersSigner } from '../hooks/useEthersSigner';
import { decryptMessageWithAddress } from '../utils/crypto';
import type { DecryptedMessage, MessageOnChain } from '../types/messages';
import { MessageCard } from './MessageCard';
import '../styles/Inbox.css';

type Props = {
  refreshKey: number;
  zama: {
    instance: any;
    isLoading: boolean;
    error: string | null;
  };
};

export function Inbox({ refreshKey, zama }: Props) {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const signerPromise = useEthersSigner();
  const { instance, isLoading: zamaLoading } = zama;

  const [decryptingIndex, setDecryptingIndex] = useState<number | null>(null);
  const [decryptError, setDecryptError] = useState<string>('');
  const [decrypted, setDecrypted] = useState<Record<number, DecryptedMessage>>({});

  const contractReady = true;
  const queryEnabled = useMemo(() => Boolean(address && publicClient && contractReady), [address, publicClient, contractReady]);

  const { data: messages = [], isLoading, isFetching, refetch } = useQuery<MessageOnChain[]>({
    queryKey: ['ciphercloud-inbox', address],
    enabled: queryEnabled,
    queryFn: async () => {
      if (!address || !publicClient) {
        return [];
      }

      const count = (await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: 'getMessageCount',
        args: [address],
      })) as bigint;

      const total = Number(count);
      if (total === 0) {
        return [];
      }

      const indices = Array.from({ length: total }, (_v, idx) => idx);
      const entries = await Promise.all(
        indices.map((index) =>
          publicClient.readContract({
            address: CONTRACT_ADDRESS,
            abi: CONTRACT_ABI,
            functionName: 'getMessage',
            args: [address, BigInt(index)],
          })
        )
      );

      return entries.map((entry, index) => {
        const tuple = entry as unknown as {
          sender: string;
          recipient: string;
          ciphertext: string;
          encryptedEphemeralAddress: string;
          timestamp: bigint;
        };

        const rawTimestamp = (tuple.timestamp ?? (tuple as any)[4]) as bigint | number;
        return {
          index,
          sender: tuple.sender ?? (tuple as any)[0],
          recipient: tuple.recipient ?? (tuple as any)[1],
          ciphertext: tuple.ciphertext ?? (tuple as any)[2],
          encryptedEphemeralAddress: tuple.encryptedEphemeralAddress ?? (tuple as any)[3],
          timestamp: typeof rawTimestamp === 'bigint' ? rawTimestamp : BigInt(rawTimestamp),
        };
      });
    },
  });

  useEffect(() => {
    if (refreshKey) {
      refetch();
    }
  }, [refreshKey, refetch]);

  const decryptMessage = async (message: MessageOnChain) => {
    if (!instance) {
      setDecryptError('Encryption service is still loading.');
      return;
    }
    if (!address) {
      setDecryptError('Connect your wallet to decrypt messages.');
      return;
    }

    setDecryptingIndex(message.index);
    setDecryptError('');

    try {
      const signer = await signerPromise;
      if (!signer) {
        throw new Error('Signer is not available.');
      }

      const keypair = instance.generateKeypair();
      const contractAddresses = [CONTRACT_ADDRESS];
      const startTimeStamp = Math.floor(Date.now() / 1000).toString();
      const durationDays = '5';

      const eip712 = instance.createEIP712(keypair.publicKey, contractAddresses, startTimeStamp, durationDays);
      const signature = await signer.signTypedData(
        eip712.domain,
        { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
        eip712.message
      );

      const result = await instance.userDecrypt(
        [
          {
            handle: message.encryptedEphemeralAddress,
            contractAddress: CONTRACT_ADDRESS,
          },
        ],
        keypair.privateKey,
        keypair.publicKey,
        signature.replace('0x', ''),
        contractAddresses,
        address,
        startTimeStamp,
        durationDays
      );

      const clearKey = result[message.encryptedEphemeralAddress] as string;
      const plaintext = await decryptMessageWithAddress(message.ciphertext, clearKey);

      setDecrypted((prev) => ({
        ...prev,
        [message.index]: {
          plaintext,
          ephemeralAddress: clearKey,
        },
      }));
    } catch (error) {
      console.error('Failed to decrypt message', error);
      setDecryptError(error instanceof Error ? error.message : 'Failed to decrypt message.');
    } finally {
      setDecryptingIndex(null);
    }
  };

  return (
    <div className="panel inbox">
      <div className="panel-header">
        <div>
          <p className="panel-eyebrow">Inbox</p>
          <h2 className="panel-title">Messages for you</h2>
        </div>
        <div className="inbox-actions">
          <button className="ghost-button" onClick={() => refetch()} disabled={!address || isFetching}>
            {isFetching ? 'Refreshing...' : 'Refresh'}
          </button>
          <span className="panel-chip">{messages.length} stored</span>
        </div>
      </div>

      {!contractReady ? (
        <div className="empty-state">
          <p>Deploy the CipherCloud contract to Sepolia and update the address to view your inbox.</p>
        </div>
      ) : !address ? (
        <div className="empty-state">
          <p>Connect your wallet to load encrypted messages.</p>
        </div>
      ) : isLoading ? (
        <div className="empty-state">
          <p>Loading inbox...</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="empty-state">
          <p>No messages yet. Ask someone to send you an encrypted note.</p>
        </div>
      ) : (
        <div className="message-grid">
          {messages.map((message) => (
            <MessageCard
              key={message.index}
              message={message}
              decrypted={decrypted[message.index]}
              onDecrypt={() => decryptMessage(message)}
              isDecrypting={decryptingIndex === message.index}
              zamaLoading={zamaLoading}
              error={decryptError}
            />
          ))}
        </div>
      )}
    </div>
  );
}
