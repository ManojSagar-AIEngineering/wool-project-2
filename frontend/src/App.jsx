import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Layout from './components/Layout';
import ChatWidget from './components/ChatWidget';

// ─── Code Split Pages ────────────────────────────────────────────────────────
const Home = React.lazy(() => import('./pages/Home'));
const Login = React.lazy(() => import('./pages/Login'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const LogBatch = React.lazy(() => import('./pages/LogBatch'));
const Marketplace = React.lazy(() => import('./pages/Marketplace'));
const Stories = React.lazy(() => import('./pages/Stories'));
const RegionDirectory = React.lazy(() => import('./pages/RegionDirectory'));
const Education = React.lazy(() => import('./pages/Education'));
const BatchDetails = React.lazy(() => import('./pages/BatchDetails'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const Profile = React.lazy(() => import('./pages/Profile'));
const Cart = React.lazy(() => import('./pages/Cart'));
const Checkout = React.lazy(() => import('./pages/Checkout'));
const OrderHistory = React.lazy(() => import('./pages/OrderHistory'));
const OrderDetails = React.lazy(() => import('./pages/OrderDetails'));

const SetupRole = React.lazy(() => import('./pages/SetupRole'));
const KYCVerification = React.lazy(() => import('./pages/KYCVerification'));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const Inbox = React.lazy(() => import('./pages/Inbox'));

const ProducerHub = React.lazy(() => import('./pages/ProducerHub'));
const ProductManagement = React.lazy(() => import('./pages/ProductManagement'));
const OrderManagement = React.lazy(() => import('./pages/OrderManagement'));
const InventoryManagement = React.lazy(() => import('./pages/InventoryManagement'));
const ProducerWallet = React.lazy(() => import('./pages/ProducerWallet'));
const SalesAnalytics = React.lazy(() => import('./pages/SalesAnalytics'));
const StoreSettings = React.lazy(() => import('./pages/StoreSettings'));
const ProducerStore = React.lazy(() => import('./pages/ProducerStore'));

const PolicyPage = React.lazy(() => import('./pages/PolicyPage'));

import './i18n';

// Global router fallback spinner
const GlobalLoader = () => (
  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg)' }}>
    <div style={{ width: '40px', height: '40px', border: '3px solid rgba(216,125,74,0.2)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

function App() {
  return (
    <HelmetProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Layout>
              <ChatWidget />
              <Suspense fallback={<GlobalLoader />}>
                <Routes>
                  {/* Public */}
                  {/* Public Core */}
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/setup-role" element={<SetupRole />} />
                  <Route path="/store/:id" element={<ProducerStore />} />
                  <Route path="/marketplace" element={<Marketplace />} />
                  <Route path="/stories" element={<Stories />} />
                  <Route path="/directory" element={<RegionDirectory />} />
                  <Route path="/education" element={<Education />} />

                  {/* Legal & Policy CMS */}
                  <Route path="/terms" element={<PolicyPage slug="terms" />} />
                  <Route path="/privacy" element={<PolicyPage slug="privacy" />} />
                  <Route path="/refund" element={<PolicyPage slug="refund" />} />
                  <Route path="/seller-agreement" element={<PolicyPage slug="seller-agreement" />} />

                  {/* App */}
                  {/* Customer / Authenticated Global */}
                  <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><Dashboard /></ProtectedRoute>} />
                  <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
                  <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
                  <Route path="/log-batch" element={<ProtectedRoute><LogBatch /></ProtectedRoute>} />
                  <Route path="/batch/:id" element={<ProtectedRoute><BatchDetails /></ProtectedRoute>} />

                  {/* User Profile & Orders */}
                  <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                  <Route path="/kyc" element={<ProtectedRoute><KYCVerification /></ProtectedRoute>} />
                  <Route path="/user-orders" element={<ProtectedRoute><OrderHistory /></ProtectedRoute>} />
                  <Route path="/user-orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />

                  {/* Admin Only */}
                  <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminPanel /></ProtectedRoute>} />

                  {/* Producer Only */}
                  <Route path="/producer" element={<ProtectedRoute allowedRoles={['producer']}><ProducerHub /></ProtectedRoute>} />
                  <Route path="/products" element={<ProtectedRoute allowedRoles={['producer']}><ProductManagement /></ProtectedRoute>} />
                  <Route path="/orders" element={<ProtectedRoute allowedRoles={['producer']}><OrderManagement /></ProtectedRoute>} />
                  <Route path="/inventory" element={<ProtectedRoute allowedRoles={['producer']}><InventoryManagement /></ProtectedRoute>} />
                  <Route path="/wallet" element={<ProtectedRoute allowedRoles={['producer']}><ProducerWallet /></ProtectedRoute>} />
                  <Route path="/analytics" element={<ProtectedRoute allowedRoles={['producer']}><SalesAnalytics /></ProtectedRoute>} />
                  <Route path="/store-settings" element={<ProtectedRoute allowedRoles={['producer']}><StoreSettings /></ProtectedRoute>} />

                  {/* Communication */}
                  <Route path="/messages" element={<ProtectedRoute><Inbox /></ProtectedRoute>} />

                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </Layout>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </HelmetProvider>
  );
}

export default App;
