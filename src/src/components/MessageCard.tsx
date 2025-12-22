import type { DecryptedMessage, MessageOnChain } from '../types/messages';
import { formatTimestamp, shortenAddress } from '../utils/crypto';
import '../styles/MessageCard.css';

type Props = {
  message: MessageOnChain;
  decrypted?: DecryptedMessage;
  onDecrypt: () => void;
  isDecrypting: boolean;
  zamaLoading: boolean;
  error: string;
};

export function MessageCard({ message, decrypted, onDecrypt, isDecrypting, zamaLoading, error }: Props) {
  const preview = `${message.ciphertext.slice(0, 28)}...`;
  return (
    <div className="message-card">
      <div className="message-card-header">
        <div>
          <p className="message-label">From</p>
          <p className="message-value">{shortenAddress(message.sender)}</p>
        </div>
        <div className="message-timestamp">{formatTimestamp(message.timestamp)}</div>
      </div>

      <div className="message-body">
        <p className="message-label">Decrypted message</p>
        <p className={`message-plaintext ${decrypted ? 'revealed' : ''}`}>
          {decrypted ? decrypted.plaintext : 'Encrypted text. Decrypt the key to reveal it.'}
        </p>
      </div>

      <div className="message-meta">
        <div>
          <p className="message-label">Ciphertext</p>
          <p className="message-value monospace">{preview}</p>
        </div>
        <div>
          <p className="message-label">Ephemeral address</p>
          <p className="message-value monospace">
            {decrypted ? shortenAddress(decrypted.ephemeralAddress) : 'Locked'}
          </p>
        </div>
      </div>

      <div className="message-actions">
        <button
          className="secondary-button"
          onClick={onDecrypt}
          disabled={!!decrypted || isDecrypting || zamaLoading}
        >
          {zamaLoading ? 'Loading relayer...' : isDecrypting ? 'Decrypting...' : decrypted ? 'Decrypted' : 'Decrypt key'}
        </button>
        {error && !decrypted ? <p className="error-line">{error}</p> : null}
      </div>
    </div>
  );
}
