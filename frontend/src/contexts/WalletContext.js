import React, { createContext, useContext, useState, useEffect } from 'react';
import { StellarWalletsKit, WalletNetwork } from '@stellar/freighter-api';
import toast from 'react-hot-toast';

const WalletContext = createContext();

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};

export const WalletProvider = ({ children }) => {
  const [walletKit, setWalletKit] = useState(null);
  const [connectedAccount, setConnectedAccount] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const initWallet = async () => {
      try {
        const kit = new StellarWalletsKit({
          network: WalletNetwork.TESTNET,
        });
        setWalletKit(kit);
      } catch (error) {
        console.error('Failed to initialize wallet:', error);
      }
    };

    initWallet();
  }, []);

  const connectWallet = async () => {
    if (!walletKit) {
      toast.error('Wallet not initialized');
      return;
    }

    setIsLoading(true);
    try {
      const { address } = await walletKit.connect();
      setConnectedAccount(address);
      setIsConnected(true);
      toast.success('Wallet connected successfully');
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      toast.error('Failed to connect wallet');
    } finally {
      setIsLoading(false);
    }
  };

  const disconnectWallet = () => {
    setConnectedAccount(null);
    setIsConnected(false);
    toast.success('Wallet disconnected');
  };

  const signTransaction = async (transactionXDR) => {
    if (!walletKit || !isConnected) {
      toast.error('Wallet not connected');
      return null;
    }

    try {
      const signedTx = await walletKit.signTransaction(transactionXDR);
      return signedTx;
    } catch (error) {
      console.error('Failed to sign transaction:', error);
      toast.error('Failed to sign transaction');
      return null;
    }
  };

  const getBalance = async () => {
    if (!connectedAccount) return null;

    try {
      const balance = await walletKit.getBalance();
      return balance;
    } catch (error) {
      console.error('Failed to get balance:', error);
      return null;
    }
  };

  const value = {
    walletKit,
    connectedAccount,
    isConnected,
    isLoading,
    connectWallet,
    disconnectWallet,
    signTransaction,
    getBalance,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};
