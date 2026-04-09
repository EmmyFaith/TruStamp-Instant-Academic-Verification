import React, { useState } from 'react';
import { Card } from '../components/UIComponents';
import { useWallet } from '../contexts/WalletContext';
import { 
  PlusCircle, 
  Building, 
  User, 
  FileText, 
  Calendar,
  Award,
  CheckCircle,
  AlertCircle,
  Upload
} from 'lucide-react';
import toast from 'react-hot-toast';

const IssuePage = () => {
  const { isConnected } = useWallet();
  const [formData, setFormData] = useState({
    recipientName: '',
    recipientEmail: '',
    certificateTitle: '',
    institution: '',
    issueDate: '',
    certificateType: 'degree',
    description: '',
    supportingDocument: null
  });
  const [isIssuing, setIsIssuing] = useState(false);
  const [issuedCertificate, setIssuedCertificate] = useState(null);

  const certificateTypes = [
    { value: 'degree', label: 'Degree', icon: <GraduationCap className="h-4 w-4" /> },
    { value: 'certification', label: 'Certification', icon: <Award className="h-4 w-4" /> },
    { value: 'certificate', label: 'Certificate', icon: <FileText className="h-4 w-4" /> },
    { value: 'diploma', label: 'Diploma', icon: <Award className="h-4 w-4" /> }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        supportingDocument: file
      }));
    }
  };

  const handleIssue = async () => {
    // Validate form
    const requiredFields = ['recipientName', 'recipientEmail', 'certificateTitle', 'institution', 'issueDate'];
    const missingFields = requiredFields.filter(field => !formData[field].trim());
    
    if (missingFields.length > 0) {
      toast.error(`Please fill in all required fields: ${missingFields.join(', ')}`);
      return;
    }

    setIsIssuing(true);
    try {
      // Mock certificate issuance - replace with actual Stellar transaction
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const certificateId = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const mockCertificate = {
        id: certificateId,
        ...formData,
        issuedAt: new Date().toISOString(),
        transactionHash: `0x${Math.random().toString(16).substr(2, 64)}`,
        status: 'issued',
        issuer: connectedAccount
      };

      setIssuedCertificate(mockCertificate);
      toast.success('Certificate issued successfully!');
      
      // Reset form
      setFormData({
        recipientName: '',
        recipientEmail: '',
        certificateTitle: '',
        institution: '',
        issueDate: '',
        certificateType: 'degree',
        description: '',
        supportingDocument: null
      });
    } catch (error) {
      console.error('Issuance error:', error);
      toast.error('Failed to issue certificate. Please try again.');
    } finally {
      setIsIssuing(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <PlusCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Connect Your Wallet</h2>
          <p className="text-gray-600 mb-6">Please connect your Stellar wallet to issue certificates</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Issue Certificate</h1>
          <p className="text-gray-600">Create and issue tamper-proof academic certificates</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Certificate Information</h2>
              
              <div className="space-y-6">
                {/* Recipient Information */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Recipient Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="text"
                          name="recipientName"
                          value={formData.recipientName}
                          onChange={handleInputChange}
                          placeholder="John Doe"
                          className="input-field pl-10"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        name="recipientEmail"
                        value={formData.recipientEmail}
                        onChange={handleInputChange}
                        placeholder="john@example.com"
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>

                {/* Certificate Details */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Certificate Details</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Certificate Title *
                      </label>
                      <input
                        type="text"
                        name="certificateTitle"
                        value={formData.certificateTitle}
                        onChange={handleInputChange}
                        placeholder="Bachelor of Computer Science"
                        className="input-field"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Certificate Type *
                      </label>
                      <select
                        name="certificateType"
                        value={formData.certificateType}
                        onChange={handleInputChange}
                        className="input-field"
                      >
                        {certificateTypes.map(type => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Issuing Institution *
                      </label>
                      <div className="relative">
                        <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="text"
                          name="institution"
                          value={formData.institution}
                          onChange={handleInputChange}
                          placeholder="Stanford University"
                          className="input-field pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Issue Date *
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="date"
                          name="issueDate"
                          value={formData.issueDate}
                          onChange={handleInputChange}
                          className="input-field pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        placeholder="Additional details about the certificate..."
                        rows={3}
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Supporting Document (Optional)
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                        <input
                          type="file"
                          onChange={handleFileUpload}
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          id="file-upload"
                        />
                        <label
                          htmlFor="file-upload"
                          className="cursor-pointer flex flex-col items-center"
                        >
                          <Upload className="h-8 w-8 text-gray-400 mb-2" />
                          <span className="text-sm text-gray-600">
                            {formData.supportingDocument ? formData.supportingDocument.name : 'Click to upload document'}
                          </span>
                          <span className="text-xs text-gray-500 mt-1">PDF, DOC, DOCX (max. 5MB)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Issue Button */}
                <button
                  onClick={handleIssue}
                  disabled={isIssuing}
                  className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isIssuing ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Issuing Certificate...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <PlusCircle className="h-4 w-4" />
                      <span>Issue Certificate</span>
                    </div>
                  )}
                </button>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Issuance Process</h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="bg-blue-100 rounded-full p-1 mt-1">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">1. Fill Information</h4>
                    <p className="text-sm text-gray-600">Complete all required certificate details</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="bg-gray-100 rounded-full p-1 mt-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">2. Sign Transaction</h4>
                    <p className="text-sm text-gray-600">Sign the issuance transaction with your wallet</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="bg-gray-100 rounded-full p-1 mt-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">3. Blockchain Record</h4>
                    <p className="text-sm text-gray-600">Certificate is recorded on Stellar blockchain</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="bg-gray-100 rounded-full p-1 mt-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">4. Recipient Notified</h4>
                    <p className="text-sm text-gray-600">Recipient receives the certificate in their wallet</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Requirements</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-gray-600">Verified institution account</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-gray-600">Connected Stellar wallet</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-gray-600">Sufficient XLM balance</span>
                </div>
                <div className="flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm text-gray-600">Valid recipient information</span>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Issued Certificate Result */}
        {issuedCertificate && (
          <Card className="mt-8">
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <h3 className="text-lg font-semibold text-gray-900">Certificate Issued Successfully!</h3>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Certificate ID</p>
                  <p className="font-mono text-sm">{issuedCertificate.id}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Transaction Hash</p>
                  <p className="font-mono text-sm">{issuedCertificate.transactionHash}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Recipient</p>
                  <p className="font-medium">{issuedCertificate.recipientName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Issued At</p>
                  <p className="font-medium">{new Date(issuedCertificate.issuedAt).toLocaleString()}</p>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-green-200">
                <p className="text-sm text-green-700">
                  The certificate has been recorded on the Stellar blockchain and sent to the recipient's wallet. 
                  They can now view and share their verified certificate.
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default IssuePage;
