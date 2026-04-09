import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { GraduationCap, Wallet, LogOut, LogIn, Shield, Home, FileCheck, PlusCircle } from 'lucide-react';

const Navbar = () => {
  const { isConnected, connectedAccount, connectWallet, disconnectWallet, isLoading } = useWallet();
  const navigate = useNavigate();

  const handleConnect = async () => {
    if (isConnected) {
      disconnectWallet();
    } else {
      await connectWallet();
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  return (
    <nav className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <GraduationCap className="h-8 w-8 text-stellar-600" />
              <span className="text-xl font-bold text-gradient">TruStamp</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-1 text-gray-700 hover:text-stellar-600 transition-colors">
              <Home className="h-4 w-4" />
              <span>Home</span>
            </Link>
            <Link to="/dashboard" className="flex items-center space-x-1 text-gray-700 hover:text-stellar-600 transition-colors">
              <Shield className="h-4 w-4" />
              <span>Dashboard</span>
            </Link>
            <Link to="/verify" className="flex items-center space-x-1 text-gray-700 hover:text-stellar-600 transition-colors">
              <FileCheck className="h-4 w-4" />
              <span>Verify</span>
            </Link>
            <Link to="/issue" className="flex items-center space-x-1 text-gray-700 hover:text-stellar-600 transition-colors">
              <PlusCircle className="h-4 w-4" />
              <span>Issue</span>
            </Link>
            <Link to="/wallet" className="flex items-center space-x-1 text-gray-700 hover:text-stellar-600 transition-colors">
              <Wallet className="h-4 w-4" />
              <span>Wallet</span>
            </Link>
          </div>

          {/* Wallet Connection */}
          <div className="flex items-center space-x-4">
            {isConnected ? (
              <div className="flex items-center space-x-3">
                <div className="hidden sm:block">
                  <span className="text-sm text-gray-600">Connected:</span>
                  <span className="ml-2 text-sm font-mono bg-gray-100 px-2 py-1 rounded">
                    {formatAddress(connectedAccount)}
                  </span>
                </div>
                <button
                  onClick={handleConnect}
                  disabled={isLoading}
                  className="flex items-center space-x-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Disconnect</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleConnect}
                disabled={isLoading}
                className="flex items-center space-x-2 bg-stellar-600 text-white px-4 py-2 rounded-lg hover:bg-stellar-700 transition-colors disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                <span className="hidden sm:inline">Connect Wallet</span>
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button className="text-gray-700 hover:text-stellar-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t border-gray-200">
        <div className="px-2 pt-2 pb-3 space-y-1">
          <Link to="/" className="block px-3 py-2 text-gray-700 hover:text-stellar-600">Home</Link>
          <Link to="/dashboard" className="block px-3 py-2 text-gray-700 hover:text-stellar-600">Dashboard</Link>
          <Link to="/verify" className="block px-3 py-2 text-gray-700 hover:text-stellar-600">Verify</Link>
          <Link to="/issue" className="block px-3 py-2 text-gray-700 hover:text-stellar-600">Issue</Link>
          <Link to="/wallet" className="block px-3 py-2 text-gray-700 hover:text-stellar-600">Wallet</Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
