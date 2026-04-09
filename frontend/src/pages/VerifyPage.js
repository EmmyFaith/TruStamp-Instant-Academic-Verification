import React, { useState } from 'react';
import { Card } from '../components/UIComponents';
import { useWallet } from '../contexts/WalletContext';
import { 
  FileCheck, 
  Search, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Shield,
  Clock,
  User,
  Building,
  Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';

const VerifyPage = () => {
  const { isConnected } = useWallet();
  const [certificateId, setCertificateId] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerify = async () => {
    if (!certificateId.trim()) {
      toast.error('Please enter a certificate ID');
      return;
    }

    setIsVerifying(true);
    try {
      // Mock verification - replace with actual Stellar verification
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock result - in reality, this would query the Stellar blockchain
      const mockResult = {
        isValid: certificateId.includes('valid'),
        certificate: {
          id: certificateId,
          title: 'Bachelor of Computer Science',
          institution: 'Stanford University',
          recipient: 'John Doe',
          issueDate: '2023-06-15',
          status: 'verified',
          transactionHash: '0x1234567890abcdef',
          verifiedAt: new Date().toISOString()
        }
      };

      setVerificationResult(mockResult);
      
      if (mockResult.isValid) {
        toast.success('Certificate verified successfully!');
      } else {
        toast.error('Certificate verification failed');
      }
    } catch (error) {
      console.error('Verification error:', error);
      toast.error('Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Connect Your Wallet</h2>
          <p className="text-gray-600 mb-6">Please connect your Stellar wallet to verify certificates</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Certificate Verification</h1>
          <p className="text-gray-600">Instantly verify the authenticity of academic certificates</p>
        </div>

        {/* Verification Form */}
        <Card className="mb-8">
          <div className="text-center">
            <Shield className="h-12 w-12 text-stellar-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Enter Certificate ID</h2>
            <div className="max-w-md mx-auto">
              <input
                type="text"
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
                placeholder="Enter certificate ID or transaction hash"
                className="input-field mb-4"
              />
              <button
                onClick={handleVerify}
                disabled={isVerifying || !certificateId.trim()}
                className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isVerifying ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Verifying...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2">
                    <Search className="h-4 w-4" />
                    <span>Verify Certificate</span>
                  </div>
                )}
              </button>
            </div>
          </div>
        </Card>

        {/* Verification Result */}
        {verificationResult && (
          <Card>
            <div className="text-center mb-6">
              {verificationResult.isValid ? (
                <div className="flex items-center justify-center space-x-2 text-green-600">
                  <CheckCircle className="h-8 w-8" />
                  <span className="text-xl font-semibold">Certificate Verified</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-2 text-red-600">
                  <XCircle className="h-8 w-8" />
                  <span className="text-xl font-semibold">Verification Failed</span>
                </div>
              )}
            </div>

            {verificationResult.isValid && verificationResult.certificate && (
              <div className="space-y-6">
                {/* Certificate Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Certificate Details</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <FileCheck className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Certificate Title</p>
                          <p className="font-medium">{verificationResult.certificate.title}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Building className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Issuing Institution</p>
                          <p className="font-medium">{verificationResult.certificate.institution}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Issue Date</p>
                          <p className="font-medium">{verificationResult.certificate.issueDate}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Recipient Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <User className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Recipient Name</p>
                          <p className="font-medium">{verificationResult.certificate.recipient}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Shield className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Certificate ID</p>
                          <p className="font-mono text-sm">{verificationResult.certificate.id}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Clock className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Verified At</p>
                          <p className="font-medium">
                            {new Date(verificationResult.certificate.verifiedAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Blockchain Verification */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-2">Blockchain Verification</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Transaction Hash:</span>
                      <span className="font-mono text-sm">{verificationResult.certificate.transactionHash}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Network:</span>
                      <span className="text-sm">Stellar Testnet</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Status:</span>
                      <span className="text-sm text-green-600 font-medium">Confirmed</span>
                    </div>
                  </div>
                </div>

                {/* Trust Indicators */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="font-semibold text-green-800">Trust Indicators</span>
                  </div>
                  <ul className="space-y-1 text-sm text-green-700">
                    <li> Cryptographic signature verified</li>
                    <li> Issuer is a verified institution</li>
                    <li> Certificate has not been revoked</li>
                    <li> Transaction confirmed on Stellar network</li>
                  </ul>
                </div>
              </div>
            )}

            {!verificationResult.isValid && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <span className="font-semibold text-red-800">Verification Failed</span>
                </div>
                <p className="text-sm text-red-700">
                  This certificate could not be verified. This may indicate:
                </p>
                <ul className="mt-2 space-y-1 text-sm text-red-700">
                  <li> The certificate ID is invalid or doesn't exist</li>
                  <li> The certificate has been revoked</li>
                  <li> The cryptographic signature is invalid</li>
                  <li> The certificate was not issued by a verified institution</li>
                </ul>
              </div>
            )}
          </Card>
        )}

        {/* How Verification Works */}
        <Card className="mt-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">How Verification Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="bg-blue-100 rounded-full p-3 w-12 h-12 mx-auto mb-3">
                <Search className="h-6 w-6 text-blue-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-2">1. Search</h4>
              <p className="text-sm text-gray-600">Enter the certificate ID or transaction hash</p>
            </div>
            <div className="text-center">
              <div className="bg-blue-100 rounded-full p-3 w-12 h-12 mx-auto mb-3">
                <Shield className="h-6 w-6 text-blue-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-2">2. Verify</h4>
              <p className="text-sm text-gray-600">System checks the Stellar blockchain for cryptographic proof</p>
            </div>
            <div className="text-center">
              <div className="bg-blue-100 rounded-full p-3 w-12 h-12 mx-auto mb-3">
                <CheckCircle className="h-6 w-6 text-blue-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-2">3. Confirm</h4>
              <p className="text-sm text-gray-600">Get instant verification results with trust indicators</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default VerifyPage;
