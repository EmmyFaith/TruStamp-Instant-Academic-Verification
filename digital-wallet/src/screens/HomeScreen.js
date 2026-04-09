import React, { useState, useEffect } from 'react';
import { 
  Wallet, 
  Plus, 
  Download, 
  Shield, 
  GraduationCap,
  TrendingUp,
  Clock,
  CheckCircle
} from 'lucide-react';
import WalletService from '../services/walletService';
import WalletCard from '../components/WalletCard';
import CertificateCard from '../components/CertificateCard';

const HomeScreen = ({ navigation }) => {
  const [wallets, setWallets] = useState([]);
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [balances, setBalances] = useState({});
  const [loading, setLoading] = useState(true);

  const walletService = new WalletService();

  useEffect(() => {
    loadWallets();
  }, []);

  useEffect(() => {
    if (selectedWallet) {
      loadCertificates();
      loadBalance();
    }
  }, [selectedWallet]);

  const loadWallets = async () => {
    try {
      const allWallets = await walletService.getAllWallets();
      setWallets(allWallets);
      
      if (allWallets.length > 0 && !selectedWallet) {
        setSelectedWallet(allWallets[0]);
      }
    } catch (error) {
      console.error('Error loading wallets:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCertificates = async () => {
    if (!selectedWallet) return;
    
    try {
      const certs = await walletService.getCertificates();
      setCertificates(certs);
    } catch (error) {
      console.error('Error loading certificates:', error);
    }
  };

  const loadBalance = async () => {
    if (!selectedWallet) return;
    
    try {
      const balance = await walletService.getBalance();
      const xlmBalance = balance.find(b => b.asset_type === 'native');
      setBalances({
        [selectedWallet.publicKey]: xlmBalance ? parseFloat(xlmBalance.balance) : 0
      });
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const handleCopyAddress = (publicKey) => {
    navigator.clipboard.writeText(publicKey);
    // Show toast notification
    alert('Address copied to clipboard');
  };

  const handleCreateWallet = () => {
    navigation.navigate('CreateWallet');
  };

  const handleImportWallet = () => {
    navigation.navigate('ImportWallet');
  };

  const handleShareCertificate = (certificate) => {
    navigation.navigate('ShareCertificate', { certificate });
  };

  const handleVerifyCertificate = (certificate) => {
    navigation.navigate('VerifyCertificate', { certificate });
  };

  const handleViewCertificateDetails = (certificate) => {
    navigation.navigate('CertificateDetails', { certificate });
  };

  const getStats = () => {
    const totalCertificates = certificates.length;
    const activeCertificates = certificates.filter(c => c.status === 'active').length;
    const totalBalance = Object.values(balances).reduce((sum, balance) => sum + balance, 0);

    return {
      totalCertificates,
      activeCertificates,
      totalBalance,
      walletCount: wallets.length
    };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">TruStamp Wallet</h1>
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={handleImportWallet}
                className="p-2 text-gray-600 hover:text-blue-600 transition-colors"
              >
                <Download className="h-5 w-5" />
              </button>
              <button
                onClick={handleCreateWallet}
                className="p-2 text-gray-600 hover:text-blue-600 transition-colors"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center space-x-2 mb-2">
              <Wallet className="h-5 w-5 text-blue-600" />
              <span className="text-sm text-gray-600">Wallets</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.walletCount}</p>
          </div>
          
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center space-x-2 mb-2">
              <GraduationCap className="h-5 w-5 text-purple-600" />
              <span className="text-sm text-gray-600">Certificates</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.totalCertificates}</p>
          </div>
          
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center space-x-2 mb-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-sm text-gray-600">Active</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.activeCertificates}</p>
          </div>
          
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="h-5 w-5 text-yellow-600" />
              <span className="text-sm text-gray-600">Balance</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.totalBalance.toFixed(2)} XLM</p>
          </div>
        </div>

        {/* Wallets Section */}
        {wallets.length > 0 && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Wallets</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {wallets.map((wallet) => (
                <WalletCard
                  key={wallet.publicKey}
                  wallet={wallet}
                  isSelected={selectedWallet?.publicKey === wallet.publicKey}
                  onSelect={setSelectedWallet}
                  onCopyAddress={handleCopyAddress}
                  showBalance={true}
                  balance={balances[wallet.publicKey]}
                />
              ))}
            </div>
          </div>
        )}

        {/* Certificates Section */}
        {selectedWallet && certificates.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Certificates</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {certificates.slice(0, 6).map((certificate) => (
                <CertificateCard
                  key={certificate.id}
                  certificate={certificate}
                  onShare={handleShareCertificate}
                  onVerify={handleVerifyCertificate}
                  onViewDetails={handleViewCertificateDetails}
                />
              ))}
            </div>
            
            {certificates.length > 6 && (
              <div className="mt-4 text-center">
                <button
                  onClick={() => navigation.navigate('AllCertificates')}
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  View All Certificates ({certificates.length})
                </button>
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {wallets.length === 0 && (
          <div className="text-center py-12">
            <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Wallets Found</h3>
            <p className="text-gray-600 mb-6">Create your first wallet to start managing your certificates</p>
            <div className="flex space-x-4 justify-center">
              <button
                onClick={handleCreateWallet}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Wallet
              </button>
              <button
                onClick={handleImportWallet}
                className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Import Wallet
              </button>
            </div>
          </div>
        )}

        {selectedWallet && certificates.length === 0 && (
          <div className="text-center py-12">
            <GraduationCap className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Certificates</h3>
            <p className="text-gray-600">You haven't received any certificates yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HomeScreen;
