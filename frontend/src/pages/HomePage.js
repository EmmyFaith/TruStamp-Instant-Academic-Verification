import React from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { 
  GraduationCap, 
  Shield, 
  Clock, 
  CheckCircle, 
  Users, 
  Building,
  ArrowRight,
  Zap,
  Lock,
  Globe
} from 'lucide-react';

const HomePage = () => {
  const { isConnected } = useWallet();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <GraduationCap className="h-16 w-16 animate-float" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              TruStamp
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100">
              Instant Academic Verification on Stellar Blockchain
            </p>
            <p className="text-lg mb-8 max-w-3xl mx-auto text-blue-50">
              Transform weeks of manual verification into seconds of cryptographic certainty. 
              Issue, store, and verify academic credentials with tamper-proof digital certificates.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isConnected ? (
                <Link
                  to="/dashboard"
                  className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors inline-flex items-center justify-center"
                >
                  Go to Dashboard
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              ) : (
                <Link
                  to="/wallet"
                  className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors inline-flex items-center justify-center"
                >
                  Get Started
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              )}
              <Link
                to="/verify"
                className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors inline-flex items-center justify-center"
              >
                Verify Certificate
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Problem/Solution Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                The Problem Takes Weeks
              </h2>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <Clock className="h-6 w-6 text-red-500 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Weeks of Waiting</h3>
                    <p className="text-gray-600">Traditional verification requires back-and-forth communication between HR and institutions.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Shield className="h-6 w-6 text-red-500 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Resume Fraud</h3>
                    <p className="text-gray-600">Fake degrees cost companies billions and damage hiring integrity.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Users className="h-6 w-6 text-red-500 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Manual Processes</h3>
                    <p className="text-gray-600">Human-dependent verification is slow, expensive, and error-prone.</p>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Our Solution Takes Seconds
              </h2>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <Zap className="h-6 w-6 text-green-500 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Instant Verification</h3>
                    <p className="text-gray-600">Cryptographic signatures verify credentials in under 3 seconds.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Lock className="h-6 w-6 text-green-500 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Tamper-Proof</h3>
                    <p className="text-gray-600">Stellar blockchain ensures certificates cannot be forged or altered.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-6 w-6 text-green-500 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Zero Fraud</h3>
                    <p className="text-gray-600">Mathematical certainty eliminates fake credentials completely.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Three simple steps to revolutionize academic verification
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-stellar-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Building className="h-8 w-8 text-stellar-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">1. Issue</h3>
              <p className="text-gray-600">Universities issue tamper-proof certificates directly to student wallets on Stellar.</p>
            </div>
            <div className="text-center">
              <div className="bg-stellar-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Lock className="h-8 w-8 text-stellar-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">2. Store</h3>
              <p className="text-gray-600">Students own and control their certificates in a private digital wallet.</p>
            </div>
            <div className="text-center">
              <div className="bg-stellar-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-stellar-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">3. Verify</h3>
              <p className="text-gray-600">Employers instantly verify authenticity with a single cryptographic check.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Choose TruStamp?</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Built on Stellar for speed, security, and accessibility
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="card">
              <Globe className="h-8 w-8 text-stellar-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Global Access</h3>
              <p className="text-gray-600">Works worldwide with Stellar's decentralized network.</p>
            </div>
            <div className="card">
              <Zap className="h-8 w-8 text-stellar-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Lightning Fast</h3>
              <p className="text-gray-600">3-5 second transaction confirmations on Stellar.</p>
            </div>
            <div className="card">
              <Lock className="h-8 w-8 text-stellar-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Bank-Grade Security</h3>
              <p className="text-gray-600">Military-grade encryption and blockchain security.</p>
            </div>
            <div className="card">
              <Users className="h-8 w-8 text-stellar-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">User Control</h3>
              <p className="text-gray-600">Students own and control their academic credentials.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 gradient-bg text-white">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Revolutionize Academic Verification?
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            Join universities and employers already using TruStamp for instant, secure verification.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/wallet"
              className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors inline-flex items-center justify-center"
            >
              Connect Wallet
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
            <Link
              to="/verify"
              className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors inline-flex items-center justify-center"
            >
              Try Verification
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
