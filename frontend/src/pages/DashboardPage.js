import React, { useState, useEffect } from 'react';
import { useWallet } from '../contexts/WalletContext';
import { Card, CertificateCard, StatsCard } from '../components/UIComponents';
import { 
  GraduationCap, 
  Award, 
  FileCheck, 
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Download,
  Share2
} from 'lucide-react';

const DashboardPage = () => {
  const { isConnected, connectedAccount } = useWallet();
  const [certificates, setCertificates] = useState([]);
  const [stats, setStats] = useState({
    totalCertificates: 0,
    verifiedCertificates: 0,
    pendingVerifications: 0,
    recentActivity: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isConnected) {
      fetchDashboardData();
    }
  }, [isConnected, connectedAccount]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Mock data - replace with actual API calls
      const mockCertificates = [
        {
          id: '1',
          title: 'Bachelor of Computer Science',
          institution: 'Stanford University',
          issueDate: '2023-06-15',
          status: 'verified',
          type: 'degree'
        },
        {
          id: '2',
          title: 'AWS Solutions Architect',
          institution: 'Amazon Web Services',
          issueDate: '2023-09-20',
          status: 'verified',
          type: 'certification'
        },
        {
          id: '3',
          title: 'Data Science Professional Certificate',
          institution: 'IBM',
          issueDate: '2023-11-10',
          status: 'pending',
          type: 'certificate'
        }
      ];

      setCertificates(mockCertificates);
      setStats({
        totalCertificates: mockCertificates.length,
        verifiedCertificates: mockCertificates.filter(c => c.status === 'verified').length,
        pendingVerifications: mockCertificates.filter(c => c.status === 'pending').length,
        recentActivity: 2
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <GraduationCap className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Connect Your Wallet</h2>
          <p className="text-gray-600 mb-6">Please connect your Stellar wallet to view your dashboard</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-stellar-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Manage your academic certificates and verification status</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Total Certificates"
            value={stats.totalCertificates}
            icon={<GraduationCap className="h-6 w-6" />}
            color="blue"
          />
          <StatsCard
            title="Verified"
            value={stats.verifiedCertificates}
            icon={<CheckCircle className="h-6 w-6" />}
            color="green"
          />
          <StatsCard
            title="Pending"
            value={stats.pendingVerifications}
            icon={<Clock className="h-6 w-6" />}
            color="yellow"
          />
          <StatsCard
            title="Recent Activity"
            value={stats.recentActivity}
            icon={<TrendingUp className="h-6 w-6" />}
            color="purple"
          />
        </div>

        {/* Certificates Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Certificates List */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Your Certificates</h2>
                <button className="btn-primary">
                  Add Certificate
                </button>
              </div>
              
              <div className="space-y-4">
                {certificates.map((certificate) => (
                  <CertificateCard
                    key={certificate.id}
                    certificate={certificate}
                    onShare={() => console.log('Share certificate:', certificate.id)}
                    onDownload={() => console.log('Download certificate:', certificate.id)}
                  />
                ))}
              </div>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="space-y-6">
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className="w-full flex items-center justify-center space-x-2 btn-primary">
                  <FileCheck className="h-4 w-4" />
                  <span>Verify Certificate</span>
                </button>
                <button className="w-full flex items-center justify-center space-x-2 btn-secondary">
                  <Share2 className="h-4 w-4" />
                  <span>Share Profile</span>
                </button>
                <button className="w-full flex items-center justify-center space-x-2 btn-secondary">
                  <Download className="h-4 w-4" />
                  <span>Export Data</span>
                </button>
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="bg-green-100 rounded-full p-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">Certificate verified</p>
                    <p className="text-xs text-gray-500">2 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="bg-blue-100 rounded-full p-2">
                    <Award className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">New certificate issued</p>
                    <p className="text-xs text-gray-500">1 day ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="bg-yellow-100 rounded-full p-2">
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">Verification pending</p>
                    <p className="text-xs text-gray-500">3 days ago</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
