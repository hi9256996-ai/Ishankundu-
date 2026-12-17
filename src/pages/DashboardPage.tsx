import React from 'react';
import { LogOut, MailWarning, ShieldAlert } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { CustomerDashboard } from '../components/dashboards/CustomerDashboard';
import { SellerDashboard } from '../components/dashboards/SellerDashboard';
import { AdminDashboard } from '../components/dashboards/AdminDashboard';

export const DashboardPage: React.FC = () => {
  const {
    authReady,
    firebaseUser,
    userPublic,
    isAdmin,
    dashboardPersona,
    setDashboardPersona,
    setAuthModalOpen,
    resendVerificationEmail,
    logout,
    navigate,
    t,
  } = useApp();

  if (!authReady) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-48 rounded-2xl bg-[#0D1322] border border-white/10 animate-pulse" />
      </main>
    );
  }

  if (!firebaseUser) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Sign In to Access Your Workspace</h1>
        <p className="text-sm text-slate-400">
          Manage your gaming creator services, orders, messages, saved wishlist, and support tickets.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white"
        >
          Sign In or Create Free Account
        </button>
      </main>
    );
  }

  if (userPublic?.accountStatus === 'suspended') {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-16 space-y-4">
        <div className="rounded-2xl border border-rose-500/40 bg-[#0D1322] p-6 space-y-3">
          <div className="flex items-center gap-2 text-rose-400 font-bold">
            <ShieldAlert className="w-5 h-5" />
            <span>Account Suspended</span>
          </div>
          <p className="text-sm text-slate-300">
            Your account is currently suspended by platform moderation. You can submit an appeal through the Support Center.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('support')}
              className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-semibold text-white"
            >
              Submit Account Appeal
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 rounded-xl border border-white/15 text-xs text-slate-300"
            >
              Sign Out
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
      {/* Workspace Header Toolbar */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            {dashboardPersona === 'admin'
              ? t.adminDashboard
              : dashboardPersona === 'seller'
                ? t.sellerDashboard
                : t.customerDashboard}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Signed in as <span className="text-slate-200">{userPublic?.displayName || firebaseUser.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#060913] border border-white/10">
            <button
              type="button"
              onClick={() => setDashboardPersona('customer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                dashboardPersona === 'customer' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => setDashboardPersona('seller')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                dashboardPersona === 'seller' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Creator Studio
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setDashboardPersona('admin')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  dashboardPersona === 'admin' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Admin Center
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={logout}
            className="px-3 py-2 rounded-xl border border-white/15 hover:border-rose-400/40 text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {!firebaseUser.emailVerified && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <MailWarning className="w-4 h-4 shrink-0" />
            <span>
              Verify your email address ({firebaseUser.email}) to unlock service publishing, ordering, messaging, and reviews.
            </span>
          </div>
          <button
            type="button"
            onClick={resendVerificationEmail}
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white shrink-0"
          >
            Resend Verification Email
          </button>
        </div>
      )}

      {dashboardPersona === 'customer' && <CustomerDashboard />}
      {dashboardPersona === 'seller' && <SellerDashboard />}
      {dashboardPersona === 'admin' && <AdminDashboard />}
    </main>
  );
};
