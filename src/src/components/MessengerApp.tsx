import { useState } from 'react';
import { useAccount } from 'wagmi';

import { useZamaInstance } from '../hooks/useZamaInstance';
import { ComposeMessage } from './ComposeMessage';
import { Header } from './Header';
import { Inbox } from './Inbox';
import '../styles/MessengerApp.css';

export function MessengerApp() {
  const { address, isConnected } = useAccount();
  const [refreshKey, setRefreshKey] = useState(0);
  const zama = useZamaInstance();

  return (
    <div className="messenger-shell">
      <Header />
      <main className="messenger-main">
        <section className="hero">
          <div>
            <p className="eyebrow">Private messaging • Zama FHE</p>
            <h1 className="hero-title">CipherCloud keeps your words encrypted end-to-end.</h1>
            <p className="hero-subtitle">
              Messages are encrypted locally with a one-time EVM address, and only the intended recipient can decrypt
              the key on-chain through Zama&rsquo;s relayer.
            </p>
            <div className="hero-status">
              <span className="status-dot" aria-hidden />
              {isConnected ? (
                <span>Connected as {address}</span>
              ) : (
                <span>Connect your wallet to start exchanging encrypted notes</span>
              )}
            </div>
          </div>
          <div className="hero-card">
            <p className="hero-card-title">Flow</p>
            <ul>
              <li>1. Generate a random EVM address A</li>
              <li>2. Encrypt your message locally with A</li>
              <li>3. Send ciphertext + FHE-encrypted A to the contract</li>
              <li>4. Recipient decrypts A through the relayer and unlocks the message</li>
            </ul>
          </div>
        </section>

        <section className="panels">
          <ComposeMessage zama={zama} onSent={() => setRefreshKey(Date.now())} />
          <Inbox zama={zama} refreshKey={refreshKey} />
        </section>
      </main>
    </div>
  );
}
