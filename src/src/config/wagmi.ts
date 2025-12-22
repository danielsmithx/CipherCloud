import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { sepolia } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'CipherCloud',
  projectId: 'ciphercloud-connect',
  chains: [sepolia],
  ssr: false,
});
