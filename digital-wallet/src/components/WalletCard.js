import React from 'react';
import { 
  Wallet, 
  Shield, 
  Calendar, 
  ChevronRight,
  Copy,
  Eye,
  EyeOff
} from 'lucide-react';

const WalletCard = ({ 
  wallet, 
  isSelected, 
  onSelect, 
  onCopyAddress,
  showBalance = false,
  balance = null
}) => {
  const formatAddress = (address) => {
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div 
      className={`bg-white rounded-lg border-2 p-4 cursor-pointer transition-all hover:shadow-md ${
        isSelected ? 'border-blue-500 shadow-md' : 'border-gray-200'
      }`}
      onClick={() => onSelect(wallet)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-100 rounded-full p-2">
            <Wallet className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{wallet.name}</h3>
            <p className="text-sm text-gray-500 font-mono">
              {formatAddress(wallet.publicKey)}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onCopyAddress(wallet.publicKey);
            }}
            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Copy className="h-4 w-4" />
          </button>
          <ChevronRight className="h-5 w-5 text-gray-400" />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center space-x-2 text-gray-500">
          <Calendar className="h-4 w-4" />
          <span>Created {formatDate(wallet.createdAt)}</span>
        </div>
        
        {showBalance && balance && (
          <div className="flex items-center space-x-2">
            <Shield className="h-4 w-4 text-green-500" />
            <span className="font-medium text-gray-900">
              {balance} XLM
            </span>
          </div>
        )}
      </div>

      {wallet.certificates && wallet.certificates.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">Certificates</span>
            <span className="text-sm font-medium text-blue-600">
              {wallet.certificates.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletCard;
