import React from 'react';
import { 
  GraduationCap, 
  Award, 
  FileCheck, 
  CheckCircle, 
  Clock,
  AlertCircle,
  Share2,
  Download,
  ExternalLink,
  Calendar,
  Building
} from 'lucide-react';

const CertificateCard = ({ 
  certificate, 
  onShare, 
  onVerify, 
  onViewDetails,
  showActions = true 
}) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'revoked':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FileCheck className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'degree':
        return <GraduationCap className="h-4 w-4 text-blue-500" />;
      case 'certification':
        return <Award className="h-4 w-4 text-purple-500" />;
      case 'certificate':
        return <FileCheck className="h-4 w-4 text-green-500" />;
      default:
        return <FileCheck className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'revoked':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="bg-gray-100 rounded-full p-2">
            {getTypeIcon(certificate.type)}
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">{certificate.title}</h4>
            <div className="flex items-center space-x-2 mt-1">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(certificate.status)}`}>
                {certificate.status}
              </span>
              {getStatusIcon(certificate.status)}
            </div>
          </div>
        </div>
        
        {showActions && (
          <div className="flex space-x-1">
            <button
              onClick={() => onShare(certificate)}
              className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
              title="Share Certificate"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => onVerify(certificate)}
              className="p-1 text-gray-400 hover:text-green-600 transition-colors"
              title="Verify Certificate"
            >
              <CheckCircle className="h-4 w-4" />
            </button>
            <button
              onClick={() => onViewDetails(certificate)}
              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              title="View Details"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <Building className="h-4 w-4" />
          <span>{certificate.issuer}</span>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <Calendar className="h-4 w-4" />
          <span>Issued: {formatDate(certificate.issueDate)}</span>
        </div>

        {certificate.verificationCode && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Verification Code:</span>
            <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">
              {certificate.verificationCode}
            </code>
          </div>
        )}
      </div>

      {certificate.transactionHash && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Transaction Hash:</span>
            <button
              onClick={() => navigator.clipboard.writeText(certificate.transactionHash)}
              className="text-xs text-blue-600 hover:text-blue-800 font-mono"
            >
              {certificate.transactionHash.slice(0, 10)}...
            </button>
          </div>
        </div>
      )}

      {certificate.addedAt && (
        <div className="mt-2 text-xs text-gray-400">
          Added to wallet: {formatDate(certificate.addedAt)}
        </div>
      )}
    </div>
  );
};

export default CertificateCard;
