import { useState, type FormEvent } from 'react';
import { Contract, Wallet } from 'ethers';
import { isAddress } from 'viem';
import { useAccount } from 'wagmi';

import { CONTRACT_ABI, CONTRACT_ADDRESS } from '../config/contracts';
import { useEthersSigner } from '../hooks/useEthersSigner';
import { encryptMessageWithAddress, shortenAddress } from '../utils/crypto';
import '../styles/ComposeMessage.css';

type Props = {
  onSent: () => void;
  zama: {
    instance: any;
    isLoading: boolean;
    error: string | null;
  };
};

export function ComposeMessage({ onSent, zama }: Props) {
  const { address } = useAccount();
  const signerPromise = useEthersSigner();
  const { instance, isLoading: zamaLoading, error: zamaError } = zama;

  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [ephemeralAddress, setEphemeralAddress] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const canSend = !!address && !!instance && !zamaLoading && !isSending;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!address) {
      setStatus('Connect your wallet before sending.');
      return;
    }
    if (!instance || zamaError) {
      setStatus('Encryption service is unavailable. Please refresh.');
      return;
    }
    if (!isAddress(recipient)) {
      setStatus('Enter a valid recipient address.');
      return;
    }
    if (!message.trim()) {
      setStatus('Write a message to send.');
      return;
    }

    try {
      setIsSending(true);
      setStatus('Encrypting message with a fresh EVM address...');

      const signer = await signerPromise;
      if (!signer) {
        throw new Error('Signer is not available. Connect your wallet.');
      }

      const ephemeral = Wallet.createRandom();
      const encryptedPayload = await encryptMessageWithAddress(message.trim(), ephemeral.address);

      const encryptedKey = await instance
        .createEncryptedInput(CONTRACT_ADDRESS, address)
        .addAddress(ephemeral.address)
        .encrypt();

      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      setStatus('Awaiting wallet confirmation...');
      const tx = await contract.sendMessage(
        recipient,
        encryptedPayload,
        encryptedKey.handles[0],
        encryptedKey.inputProof
      );

      setTxHash(tx.hash);
      setStatus('Submitting to the network...');
      await tx.wait();

      setEphemeralAddress(ephemeral.address);
      setStatus('Message sent. The recipient can now decrypt the key.');
      setMessage('');
      onSent();
    } catch (error) {
      console.error('Failed to send message', error);
      setStatus(error instanceof Error ? error.message : 'Failed to send message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="panel compose">
      <div className="panel-header">
        <div>
          <p className="panel-eyebrow">Send</p>
          <h2 className="panel-title">Encrypt a new message</h2>
        </div>
        <span className="panel-chip">Write</span>
      </div>

      <form className="compose-form" onSubmit={handleSubmit}>
        <label className="input-label">
          Recipient address
          <input
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="0x1234..."
            className="text-input"
          />
        </label>

        <label className="input-label">
          Message
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write something only your recipient can read..."
            rows={4}
            className="text-area"
          />
        </label>

        <div className="compose-actions">
          <div className="status-line">{status || 'A random EVM address will be generated per send.'}</div>
          <button className="primary-button" type="submit" disabled={!canSend}>
            {zamaLoading
              ? 'Loading Zama relayer...'
              : isSending
              ? 'Sending securely...'
              : 'Send encrypted message'}
          </button>
        </div>
      </form>

      <div className="compose-footnotes">
        <div>
          <p className="footnote-title">Last ephemeral address</p>
          <p className="footnote-value">{ephemeralAddress ? shortenAddress(ephemeralAddress) : 'Pending'}</p>
        </div>
        <div>
          <p className="footnote-title">Latest transaction</p>
          <p className="footnote-value">{txHash ? shortenAddress(txHash) : 'Not submitted'}</p>
        </div>
      </div>
    </div>
  );
}
