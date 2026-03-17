import express from 'express';
import { createWalletClient, createPublicClient, http, parseEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

const ninjaChain = {
  id: 310310,
  name: 'NinjaChain',
  nativeCurrency: { name: 'TN', symbol: 'TN', decimals: 18 },
  rpcUrls: { default: { http: ['https://ninjachain-sequencer.onrender.com'] } },
};

const account = privateKeyToAccount(process.env.PRIVATE_KEY);
const walletClient = createWalletClient({ account, chain: ninjaChain, transport: http() });
const publicClient = createPublicClient({ chain: ninjaChain, transport: http() });

const claimed = new Map();

app.post('/api/faucet', async (req, res) => {
  const { address } = req.body;
  if (!address) return res.status(400).json({ error: 'Address required' });

  const lastClaim = claimed.get(address);
  if (lastClaim && Date.now() - lastClaim < 24 * 60 * 60 * 1000) {
    return res.status(429).json({ error: 'Already claimed today' });
  }

  try {
    const hash = await walletClient.sendTransaction({
      to: address,
      value: parseEther('0.001'),
    });
    claimed.set(address, Date.now());
    res.json({ success: true, hash });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(3001, () => console.log('Faucet server on port 3001'));
