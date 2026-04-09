import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import VerifyPage from './pages/VerifyPage';
import IssuePage from './pages/IssuePage';
import WalletPage from './pages/WalletPage';
import { WalletProvider } from './contexts/WalletContext';
import './App.css';
import './index.css';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WalletProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Navbar />
            <main>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route path="/issue" element={<IssuePage />} />
                <Route path="/wallet" element={<WalletPage />} />
              </Routes>
            </main>
            <Toaster position="top-right" />
          </div>
        </Router>
      </WalletProvider>
    </QueryClientProvider>
  );
}

export default App;
