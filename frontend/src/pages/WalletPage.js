import React, { useState, useEffect } from 'react';
import { Card } from '../components/UIComponents';
import { useWallet } from '../contexts/WalletContext';
import { 
  Wallet, 
  Download, 
  Upload, 
  Shield, 
  Copy, 
  ExternalLink,
  QrCode,
  Key,
  RefreshCw,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';

const WalletPage = () => {
  const { 
    isConnected, 
    connectedAccount, 
    connectWallet, 
    disconnectWallet, 
    getBalance,
    isLoading 
  } = useWallet();
  
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (isConnected) {
      fetchWalletData();
    }
  }, [isConnected, connectedAccount]);

  const fetchWalletData = async () => {
    try {
      const walletBalance = await getBalance();
      setBalance(walletBalance);
      
      // Mock transactions - replace with actual Stellar API calls
      const mockTransactions = [
        {
          id: '1',
          type: 'certificate_received',
          hash: '0x1234567890abcdef',
          amount: '0',
          timestamp: '2024-01-15T10:30:00Z',
          status: 'completed',
          description: 'Certificate: Bachelor of Computer Science'
        },
        {
          id: '2',
          type: 'payment',
          hash: '0xabcdef1234567890',
          amount: '10 XLM',
          timestamp: '2024-01-14T15:45:00Z',
          status: 'completed',
          description: 'Network fee payment'
        },
        {
          id: '3',
          type: 'certificate_issued',
          hash: '0x0987654321fedcba',
          amount: '0',
          timestamp: '2024-01-13T09:20:00Z',
          status: 'completed',
          description: 'Certificate: AWS Solutions Architect'
        }
      ];
      
      setTransactions(mockTransactions);
    } catch (error) {
      console.error('Failed to fetch wallet data:', error);
      toast.error('Failed to load wallet data');
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchWalletData();
    setIsRefreshing(false);
    toast.success('Wallet data refreshed');
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(connectedAccount);
    toast.success('Address copied to clipboard');
  };

  const exportWallet = () => {
    // Mock wallet export - in reality, this would handle secure key export
    const walletData = {
      address: connectedAccount,
      exportDate: new Date().toISOString(),
      network: 'testnet'
    };
    
    const blob = new Blob([JSON.stringify(walletData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wallet-backup-${Date.now()}.json`;
    a.click();
    
    toast.success('Wallet backup downloaded');
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  const formatBalance = (balance) => {
    if (!balance) return '0 XLM';
    return `${balance} XLM`;
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'certificate_received':
        return <Download className="h-4 w-4 text-green-500" />;
      case 'certificate_issued':
        return <Upload className="h-4 w-4 text-blue-500" />;
      case 'payment':
        return <RefreshCw className="h-4 w-4 text-purple-500" />;
      default:
        return <Wallet className="h-4 w-4 text-gray-500" />;
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-16">
            <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Connect Your Wallet</h2>
            <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
              Connect your Stellar wallet to start managing your academic certificates. 
              Your wallet gives you full control over your digital credentials.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto mb-8">
              <div className="text-center">
                <div className="bg-blue-100 rounded-full p-3 w-12 h-12 mx-auto mb-3">
                  <Shield className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Secure</h3>
                <p className="text-sm text-gray-600">Military-grade encryption protects your certificates</p>
              </div>
              <div className="text-center">
                <div className="bg-green-100 rounded-full p-3 w-12 h-12 mx-auto mb-3">
                  <Key className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Private</h3>
                <p className="text-sm text-gray-600">Only you control access to your academic credentials</p>
              </div>
              <div className="text-center">
                <div className="bg-purple-100 rounded-full p-3 w-12 h-12 mx-auto mb-3">
                  <QrCode className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Portable</h3>
                <p className="text-sm text-gray-600">Share certificates instantly with QR codes</p>
              </div>
            </div>
            
            <button
              onClick={connectWallet}
              disabled={isLoading}
              className="btn-primary disabled:opacity-50"
            >
              {isLoading ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Connecting...</span>
                </div>
              ) : (
                'Connect Wallet'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Wallet</h1>
            <p className="text-gray-600">Manage your Stellar wallet and certificates</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="btn-secondary disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={disconnectWallet}
              className="btn-secondary"
            >
              Disconnect
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Wallet Info */}
          <div className="lg:col-span-1">
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Wallet Information</h3>
              
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Address</p>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 text-sm bg-gray-100 px-2 py-1 rounded font-mono">
                      {formatAddress(connectedAccount)}
                    </code>
                    <button
                      onClick={copyAddress}
                      className="p-1 text-gray-500 hover:text-gray-700"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600 mb-1">Balance</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatBalance(balance)}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600 mb-1">Network</p>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm font-medium">Stellar Testnet</span>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-gray-200">
                  <button
                    onClick={exportWallet}
                    className="w-full btn-secondary"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export Wallet Backup
                  </button>
                </div>
              </div>
            </Card>

            {/* Quick Stats */}
            <Card className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Certificate Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Certificates</span>
                  <span className="font-medium">3</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Verified</span>
                  <span className="font-medium text-green-600">2</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Pending</span>
                  <span className="font-medium text-yellow-600">1</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Shared</span>
                  <span className="font-medium">5</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Transactions */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
                <button className="text-sm text-stellar-600 hover:text-stellar-700">
                  View All
                </button>
              </div>
              
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-white rounded-full p-2">
                        {getTransactionIcon(transaction.type)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {transaction.description}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(transaction.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-2">
                        {transaction.status === 'completed' ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-yellow-500" />
                        )}
                        <span className="text-sm font-medium">
                          {transaction.amount}
                        </span>
                      </div>
                      <button className="text-xs text-stellar-600 hover:text-stellar-700 mt-1">
                        <ExternalLink className="h-3 w-3 inline mr-1" />
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              {transactions.length === 0 && (
                <div className="text-center py-8">
                  <Wallet className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">No transactions yet</p>
                </div>
              )}
            </Card>

            {/* Wallet Actions */}
            <Card className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Wallet Actions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <QrCode className="h-6 w-6 text-stellar-600 mb-2" />
                  <h4 className="font-medium text-gray-900">Receive Certificate</h4>
                  <p className="text-sm text-gray-600 mt-1">Show QR code to receive certificates</p>
                </button>
                <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <Upload className="h-6 w-6 text-stellar-600 mb-2" />
                  <h4 className="font-medium text-gray-900">Send Certificate</h4>
                  <p className="text-sm text-gray-600 mt-1">Share certificates with employers</p>
                </button>
                <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <Shield className="h-6 w-6 text-stellar-600 mb-2" />
                  <h4 className="font-medium text-gray-900">Security Settings</h4>
                  <p className="text-sm text-gray-600 mt-1">Manage wallet security</p>
                </button>
                <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <Download className="h-6 w-6 text-stellar-600 mb-2" />
                  <h4 className="font-medium text-gray-900">Export Data</h4>
                  <p className="text-sm text-gray-600 mt-1">Download all certificate data</p>
                </button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WalletPage;
