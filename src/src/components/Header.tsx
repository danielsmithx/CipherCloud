import { ConnectButton } from '@rainbow-me/rainbowkit';
import '../styles/Header.css';

export function Header() {
  return (
    <header className="header">
      <div className="header-container">
        <div className="header-brand">
          <div className="header-mark">CC</div>
          <div>
            <p className="header-title">CipherCloud</p>
            <p className="header-subtitle">Encrypted messaging powered by Zama FHE</p>
          </div>
        </div>
        <ConnectButton />
      </div>
    </header>
  );
}
