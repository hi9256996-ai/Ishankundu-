import React, { useEffect, useState } from 'react';
import { BarChart3, Bell, CheckSquare, FileText, FolderKanban, Megaphone, Shield, Sparkles, Users } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  AdminLog,
  AdminMember,
  Category,
  Dispute,
  MarketingCampaign,
  Order,
  PlatformSettings,
  ReportItem,
  Review,
  SellerProfile,
  ServiceListing,
  SupportTicket,
  UserPublic,
} from '../../types/marketplace';
import {
  createNotification,
  deleteCategoryAsAdmin,
  fetchAdminLogs,
  fetchAdminMembers,
  fetchAllOrdersAsAdmin,
  fetchAllReportsAsAdmin,
  fetchAllReviewsAsAdmin,
  fetchAllServicesAsAdmin,
  fetchAllUsersAsAdmin,
  fetchCampaignsAsAdmin,
  fetchDisputes,
  fetchSellerProfiles,
  fetchSupportTickets,
  grantStaffAdmin,
  moderateReviewAsAdmin,
  moderateServiceAsAdmin,
  resolveDisputeAsAdmin,
  resolveSupportTicketAsAdmin,
  revokeStaffAdmin,
  saveCampaignAsAdmin,
  savePlatformSettings,
  seedDefaultCategoriesAsAdmin,
  updateReportAsAdmin,
  updateUserAccountStatusAsAdmin,
  upsertCategoryAsAdmin,
  verifySellerAsAdmin,
} from '../../services/firestoreService';
import { DEFAULT_PLATFORM_SETTINGS, formatPrice, slugify } from '../../utils/marketplace';

type AdminTab =
  | 'analytics'
  | 'users'
  | 'verification'
  | 'services'
  | 'orders'
  | 'moderation'
  | 'marketing'
  | 'homepage'
  | 'logs';

export const AdminDashboard: React.FC = () => {
  const {
    firebaseUser,
    isAdmin,
    isSuperAdmin,
    categories,
    platformSettings,
    refreshMarketplace,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [admins, setAdmins] = useState<AdminMember[]>([]);
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Staff admin form
  const [staffUid, setStaffUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');

  // Category form
  const [catName, setCatName] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catOrder, setCatOrder] = useState('12');

  // Homepage / SEO settings state
  const [settingsForm, setSettingsForm] = useState<PlatformSettings>(platformSettings || DEFAULT_PLATFORM_SETTINGS);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [broadcastGroup, setBroadcastGroup] = useState<'all' | 'sellers' | 'customers'>('all');

  // AI Marketing Assistant state
  const [mktChannel, setMktChannel] = useState<'facebook' | 'instagram' | 'youtube' | 'telegram' | 'seo'>('instagram');
  const [mktType, setMktType] = useState('Creator Spotlight');
  const [mktTopic, setMktTopic] = useState('Free Fire montage editors and gaming thumbnail designers on FRAGZIVO');
  const [mktLang, setMktLang] = useState<'en' | 'bn'>('en');
  const [generatingMkt, setGeneratingMkt] = useState(false);
  const [aiPreview, setAiPreview] = useState<{
    title: string;
    caption: string;
    hashtags: string[];
    seoTopics: string[];
    contentCalendar: string[];
  } | null>(null);

  const loadAllAdminData = async () => {
    if (!firebaseUser || !isAdmin) return;
    setLoading(true);
    try {
      const [u, adm, sel, svc, ord, rev, rep, dsp, tkt, cmp, lg] = await Promise.all([
        fetchAllUsersAsAdmin(),
        fetchAdminMembers(),
        fetchSellerProfiles(),
        fetchAllServicesAsAdmin(),
        fetchAllOrdersAsAdmin(),
        fetchAllReviewsAsAdmin(),
        fetchAllReportsAsAdmin(),
        fetchDisputes(firebaseUser.uid, true),
        fetchSupportTickets(firebaseUser.uid, true),
        fetchCampaignsAsAdmin(),
        fetchAdminLogs(),
      ]);
      setUsers(u);
      setAdmins(adm);
      setSellers(sel);
      setServices(svc);
      setOrders(ord);
      setReviews(rev);
      setReports(rep);
      setDisputes(dsp);
      setTickets(tkt);
      setCampaigns(cmp);
      setLogs(lg);
    } catch (err) {
      console.error('Admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    setSettingsForm(platformSettings);
  }, [platformSettings]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-[#0D1322] p-8 text-center">
        <h2 className="text-lg font-bold text-white">Administrator Access Required</h2>
        <p className="text-sm text-slate-400 mt-1">
          Only verified Super Admin or authorized Staff Administrators can access this control center.
        </p>
      </div>
    );
  }

  const handleGenerateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setGeneratingMkt(true);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch('/api/ai/marketing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          channel: mktChannel,
          contentType: mktType,
          topic: mktTopic,
          language: mktLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate campaign.');
      setAiPreview(data.campaign);
      showToast('success', 'AI marketing draft generated. Review before approving.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Marketing assistant error.');
    } finally {
      setGeneratingMkt(false);
    }
  };

  const handleSaveCampaign = async (status: MarketingCampaign['status']) => {
    if (!firebaseUser || !aiPreview) return;
    await saveCampaignAsAdmin({
      title: aiPreview.title,
      channel: mktChannel,
      contentType: mktType,
      caption: aiPreview.caption,
      hashtags: aiPreview.hashtags,
      status,
      createdBy: firebaseUser.uid,
    });
    showToast('success', `Campaign saved as ${status}.`);
    await loadAllAdminData();
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'users', label: `Users (${users.length})`, icon: <Users className="w-4 h-4" /> },
    { id: 'verification', label: `Verification (${sellers.filter((s) => s.verificationStatus === 'pending').length})`, icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'services', label: `Services & Categories`, icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'orders', label: `Orders & Disputes (${disputes.filter((d) => d.status !== 'resolved').length})`, icon: <Shield className="w-4 h-4" /> },
    { id: 'moderation', label: `Reports & Tickets (${reports.filter((r) => r.status === 'pending').length})`, icon: <Bell className="w-4 h-4" /> },
    { id: 'marketing', label: 'AI Marketing', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'homepage', label: 'Homepage & SEO', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'logs', label: 'Audit Logs', icon: <FileText className="w-4 h-4" /> },
  ];

  const customerCount = users.filter((u) => u.role === 'customer').length;
  const sellerCount = users.filter((u) => u.role === 'seller').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                tab === item.id
                  ? 'bg-violet-600 text-white'
                  : 'border border-white/10 bg-[#0D1322] text-slate-300 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={loadAllAdminData} className="text-xs text-cyan-300 hover:underline">
          Refresh Admin Data
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading real-time platform records...</p>
      ) : (
        <>
          {tab === 'analytics' && (
            <section className="space-y-6">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
                  <div className="text-xs text-slate-400">Registered Users</div>
                  <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">{users.length}</div>
                  <div className="text-xs text-slate-400 mt-1 tabular-nums">{customerCount} customers · {sellerCount} creators</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
                  <div className="text-xs text-slate-400">Published Services</div>
                  <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                    {services.filter((s) => s.status === 'active').length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 tabular-nums">{services.length} total listings</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
                  <div className="text-xs text-slate-400">Orders Recorded</div>
                  <div className="font-mono text-2xl font-bold text-cyan-300 tabular-nums mt-1">{orders.length}</div>
                  <div className="text-xs text-slate-400 mt-1 tabular-nums">
                    {orders.filter((o) => o.status === 'completed').length} completed · {orders.filter((o) => o.status === 'disputed').length} disputed
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
                  <div className="text-xs text-slate-400">Reviews & Reports</div>
                  <div className="font-mono text-2xl font-bold text-amber-300 tabular-nums mt-1">{reviews.length}</div>
                  <div className="text-xs text-slate-400 mt-1 tabular-nums">
                    {reports.filter((r) => r.status === 'pending').length} pending reports · {tickets.filter((t) => t.status === 'open').length} open tickets
                  </div>
                </div>
              </div>
              {users.length === 0 && services.length === 0 && (
                <p className="text-xs text-slate-400">
                  All figures reflect real Firestore database records (currently zero where no activity exists).
                </p>
              )}
            </section>
          )}

          {tab === 'users' && (
            <section className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">Registered Users ({users.length})</h2>
                {users.length === 0 ? (
                  <p className="text-sm text-slate-400">No users registered yet.</p>
                ) : (
                  <div className="space-y-2">
                    {users.map((u) => (
                      <div key={u.uid} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-bold text-white">{u.displayName}</div>
                          <div className="text-xs font-mono text-slate-400">
                            {u.uid} · Role: {u.role} · Status: {u.accountStatus} · Verified: {u.emailVerified ? 'Yes' : 'No'}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!firebaseUser) return;
                              const nextStatus = u.accountStatus === 'active' ? 'suspended' : 'active';
                              await updateUserAccountStatusAsAdmin(u.uid, nextStatus, u.role, firebaseUser.uid);
                              showToast('info', `User ${nextStatus}.`);
                              await loadAllAdminData();
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                              u.accountStatus === 'active'
                                ? 'border border-rose-500/40 text-rose-300'
                                : 'bg-emerald-600 text-white'
                            }`}
                          >
                            {u.accountStatus === 'active' ? 'Suspend Account' : 'Restore Account'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {isSuperAdmin && (
                <div className="rounded-2xl border border-violet-500/30 bg-[#0D1322] p-5 space-y-4">
                  <h3 className="text-base font-bold text-white">Staff Administrator Permissions (Super Admin Only)</h3>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={staffUid}
                      onChange={(e) => setStaffUid(e.target.value)}
                      placeholder="Target User UID"
                      className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                    />
                    <input
                      type="email"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="Staff Email"
                      className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!firebaseUser || !staffUid.trim() || !staffEmail.trim()) return;
                        await grantStaffAdmin(staffUid.trim(), staffEmail.trim(), ['moderate_services', 'moderate_reviews', 'support'], firebaseUser.uid);
                        setStaffUid('');
                        setStaffEmail('');
                        showToast('success', 'Staff admin granted.');
                        await loadAllAdminData();
                      }}
                      className="px-4 py-2 rounded-lg bg-violet-600 text-xs font-semibold text-white"
                    >
                      Grant Staff Admin
                    </button>
                  </div>
                  <div className="space-y-2">
                    {admins.map((adm) => (
                      <div key={adm.uid} className="flex items-center justify-between text-xs bg-[#060913] p-3 rounded-lg border border-white/10">
                        <span>{adm.email} ({adm.uid}) · {adm.tier}</span>
                        {adm.uid !== firebaseUser?.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!firebaseUser) return;
                              await revokeStaffAdmin(adm.uid, firebaseUser.uid);
                              showToast('info', 'Staff admin revoked.');
                              await loadAllAdminData();
                            }}
                            className="text-rose-300 hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {tab === 'verification' && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-white">Creator Verification Queue</h2>
              {sellers.length === 0 ? (
                <p className="text-sm text-slate-400">No creator profiles submitted yet.</p>
              ) : (
                sellers.map((s) => (
                  <div key={s.sellerId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-white">{s.displayName}</div>
                      <div className="text-xs text-slate-400">
                        Status: <strong className="text-cyan-300">{s.verificationStatus}</strong> · Skills: {(s.skills || []).join(', ') || 'None'}
                      </div>
                      {s.portfolioLink && (
                        <a href={s.portfolioLink} target="_blank" rel="noreferrer" className="text-xs text-cyan-300 underline">
                          {s.portfolioLink}
                        </a>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!firebaseUser) return;
                          await verifySellerAsAdmin(s.sellerId, 'approved', 'Verified creator identity and portfolio.', firebaseUser.uid);
                          showToast('success', `${s.displayName} approved.`);
                          await Promise.all([loadAllAdminData(), refreshMarketplace()]);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!firebaseUser) return;
                          await verifySellerAsAdmin(s.sellerId, 'rejected', 'Please attach genuine gaming portfolio samples.', firebaseUser.uid);
                          showToast('info', `${s.displayName} rejected.`);
                          await loadAllAdminData();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs text-rose-300"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          )}

          {tab === 'services' && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-white">Category Management ({categories.length})</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!firebaseUser) return;
                      await seedDefaultCategoriesAsAdmin(firebaseUser.uid);
                      showToast('success', 'Default 11 gaming categories synced to Firestore.');
                      await refreshMarketplace();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 text-xs font-semibold text-white"
                  >
                    Sync Default 11 Categories
                  </button>
                </div>

                <div className="grid sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="New Category (English)"
                    className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={catNameBn}
                    onChange={(e) => setCatNameBn(e.target.value)}
                    placeholder="Bengali Name (বাংলা)"
                    className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={catOrder}
                    onChange={(e) => setCatOrder(e.target.value)}
                    placeholder="Order"
                    className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!firebaseUser || catName.trim().length < 2) return;
                      const slug = slugify(catName);
                      await upsertCategoryAsAdmin(
                        {
                          categoryId: slug,
                          name: catName,
                          nameBn: catNameBn,
                          slug,
                          description: '',
                          orderIndex: Number(catOrder) || 1,
                          active: true,
                        } as Category,
                        firebaseUser.uid,
                      );
                      setCatName('');
                      setCatNameBn('');
                      showToast('success', 'Category saved.');
                      await refreshMarketplace();
                    }}
                    className="px-4 py-2 rounded-lg bg-violet-600 text-xs font-semibold text-white"
                  >
                    Add / Update Category
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {categories.map((cat) => (
                    <div key={cat.categoryId} className="flex items-center justify-between gap-2 text-xs bg-[#060913] px-3 py-2 rounded-lg border border-white/10">
                      <span className="truncate">{cat.orderIndex}. {cat.name}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!firebaseUser) return;
                          await deleteCategoryAsAdmin(cat.categoryId, firebaseUser.uid);
                          showToast('info', 'Category deleted.');
                          await refreshMarketplace();
                        }}
                        className="text-rose-400 hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">Service Moderation ({services.length})</h2>
                {services.length === 0 ? (
                  <p className="text-sm text-slate-400">No services listed yet.</p>
                ) : (
                  services.map((svc) => (
                    <div key={svc.serviceId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white">{svc.title}</div>
                        <div className="text-xs text-slate-400">
                          Creator: {svc.sellerName} · Status: {svc.status} · Price: {formatPrice(svc.price, svc.currency)}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!firebaseUser) return;
                            await moderateServiceAsAdmin(svc.serviceId, 'active', 'Approved by moderation', true, firebaseUser.uid);
                            showToast('success', 'Service approved.');
                            await Promise.all([loadAllAdminData(), refreshMarketplace()]);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!firebaseUser) return;
                            await moderateServiceAsAdmin(svc.serviceId, 'rejected', 'Policy violation or incomplete scope', false, firebaseUser.uid);
                            showToast('info', 'Service rejected.');
                            await Promise.all([loadAllAdminData(), refreshMarketplace()]);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs text-rose-300"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {tab === 'orders' && (
            <section className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">Disputes ({disputes.length})</h2>
                {disputes.length === 0 ? (
                  <p className="text-sm text-slate-400">No disputes opened.</p>
                ) : (
                  disputes.map((dsp) => (
                    <div key={dsp.disputeId} className="rounded-xl border border-rose-500/20 bg-[#0D1322] p-4 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="font-mono text-slate-400">{dsp.disputeId} · Order {dsp.orderId}</span>
                        <span className="text-amber-300 uppercase font-semibold">{dsp.status}</span>
                      </div>
                      <p className="text-xs text-slate-200">{dsp.reason}</p>
                      {dsp.status !== 'resolved' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!firebaseUser) return;
                              await resolveDisputeAsAdmin(dsp.disputeId, dsp.orderId, 'resolved', 'Resolved and order completed by admin.', 'completed', firebaseUser.uid);
                              showToast('success', 'Dispute resolved (completed).');
                              await loadAllAdminData();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white"
                          >
                            Resolve: Complete Order
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!firebaseUser) return;
                              await resolveDisputeAsAdmin(dsp.disputeId, dsp.orderId, 'resolved', 'Cancelled by admin review.', 'cancelled', firebaseUser.uid);
                              showToast('info', 'Dispute resolved (cancelled).');
                              await loadAllAdminData();
                            }}
                            className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs text-rose-300"
                          >
                            Resolve: Cancel Order
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">All Platform Orders ({orders.length})</h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-400">No orders recorded yet.</p>
                ) : (
                  orders.map((o) => (
                    <div key={o.orderId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono text-slate-400">{o.orderId}</span> · <strong className="text-white">{o.serviceTitle}</strong>
                        <div className="text-slate-400">{o.customerName} → {o.sellerName}</div>
                      </div>
                      <div className="font-mono text-right">
                        <div className="text-white font-bold">{formatPrice(o.agreedPrice, o.currency)}</div>
                        <div className="text-cyan-300 uppercase">{o.status}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {tab === 'moderation' && (
            <section className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">Abuse & Content Reports ({reports.length})</h2>
                {reports.length === 0 ? (
                  <p className="text-sm text-slate-400">No reports submitted.</p>
                ) : (
                  reports.map((rep) => (
                    <div key={rep.reportId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs space-y-1">
                        <div className="font-semibold text-white">{rep.targetType.toUpperCase()} · {rep.targetId}</div>
                        <p className="text-slate-300">{rep.reason}</p>
                        <div className="text-slate-400">Status: {rep.status}</div>
                      </div>
                      {rep.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!firebaseUser) return;
                              await updateReportAsAdmin(rep.reportId, 'action_taken', 'Reviewed and moderated.', firebaseUser.uid);
                              await loadAllAdminData();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-semibold text-white"
                          >
                            Mark Action Taken
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!firebaseUser) return;
                              await updateReportAsAdmin(rep.reportId, 'dismissed', 'No violation found.', firebaseUser.uid);
                              await loadAllAdminData();
                            }}
                            className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-300"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">Reviews Moderation ({reviews.length})</h2>
                {reviews.map((rev) => (
                  <div key={rev.reviewId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-white">{rev.customerName} ({rev.rating}★) · {rev.moderationStatus}</div>
                      <p className="text-slate-300">{rev.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!firebaseUser) return;
                        await moderateReviewAsAdmin(rev.reviewId, rev.moderationStatus === 'removed' ? 'visible' : 'removed', firebaseUser.uid);
                        await loadAllAdminData();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-300 shrink-0"
                    >
                      {rev.moderationStatus === 'removed' ? 'Restore' : 'Remove'}
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">Support Tickets ({tickets.length})</h2>
                {tickets.map((tkt) => (
                  <div key={tkt.ticketId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="font-bold text-white">{tkt.subject}</span>
                      <span className="text-cyan-300 uppercase">{tkt.status}</span>
                    </div>
                    <p className="text-slate-300">{tkt.description}</p>
                    {tkt.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!firebaseUser) return;
                          await resolveSupportTicketAsAdmin(tkt.ticketId, 'resolved', 'Resolved by FRAGZIVO Support Admin.', tkt.userId, firebaseUser.uid);
                          showToast('success', 'Ticket resolved.');
                          await loadAllAdminData();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 font-semibold text-white"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'marketing' && (
            <section className="grid lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={handleGenerateCampaign} className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-3">
                <h2 className="text-base font-bold text-white">AI Marketing Assistant</h2>
                <p className="text-xs text-slate-400">
                  Generate truthful social captions, hashtag sets, content calendars, and SEO briefs. Admin approval is required before publishing.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={mktChannel}
                    onChange={(e) => setMktChannel(e.target.value as typeof mktChannel)}
                    className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  >
                    <option value="instagram">Instagram</option>
                    <option value="facebook">Facebook</option>
                    <option value="youtube">YouTube Community</option>
                    <option value="telegram">Telegram</option>
                    <option value="seo">SEO / Blog Brief</option>
                  </select>
                  <select
                    value={mktLang}
                    onChange={(e) => setMktLang(e.target.value as 'en' | 'bn')}
                    className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  >
                    <option value="en">English</option>
                    <option value="bn">Bengali (বাংলা)</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={mktType}
                  onChange={(e) => setMktType(e.target.value)}
                  placeholder="Campaign Type (e.g. Creator Spotlight, Service Launch)"
                  className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                />
                <textarea
                  rows={3}
                  value={mktTopic}
                  onChange={(e) => setMktTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={generatingMkt}
                  className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {generatingMkt ? 'Generating with Gemini...' : 'Generate Campaign Pack'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                {aiPreview && (
                  <div className="rounded-2xl border border-cyan-400/30 bg-[#0D1322] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white">{aiPreview.title}</h3>
                      <span className="text-xs text-cyan-300 uppercase">{mktChannel}</span>
                    </div>
                    <p className="text-xs text-slate-200 whitespace-pre-wrap">{aiPreview.caption}</p>
                    <div className="text-xs text-cyan-300">{aiPreview.hashtags.join(' ')}</div>
                    <div className="text-xs text-slate-300 space-y-1">
                      <div className="font-semibold text-white">SEO Topics:</div>
                      {aiPreview.seoTopics.map((topic) => (
                        <div key={topic}>· {topic}</div>
                      ))}
                    </div>
                    <div className="text-xs text-slate-300 space-y-1">
                      <div className="font-semibold text-white">Content Calendar:</div>
                      {aiPreview.contentCalendar.map((item) => (
                        <div key={item}>· {item}</div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleSaveCampaign('approved')}
                        className="px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white"
                      >
                        Approve & Save Campaign
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveCampaign('draft')}
                        className="px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-200"
                      >
                        Save as Draft
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(`${aiPreview.caption}\n\n${aiPreview.hashtags.join(' ')}`);
                          showToast('success', 'Caption and hashtags copied.');
                        }}
                        className="px-4 py-2 rounded-lg border border-cyan-400/30 text-xs text-cyan-300"
                      >
                        Copy Post Text
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-white">Saved Campaigns ({campaigns.length})</h3>
                  {campaigns.map((c) => (
                    <div key={c.campaignId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 space-y-1 text-xs">
                      <div className="flex justify-between text-cyan-300 font-semibold uppercase">
                        <span>{c.channel}</span>
                        <span>{c.status}</span>
                      </div>
                      <div className="text-sm font-bold text-white">{c.title}</div>
                      <p className="text-slate-300 line-clamp-3">{c.caption}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {tab === 'homepage' && (
            <section className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-4">
                <h2 className="text-base font-bold text-white">Homepage, SEO & Phase 1 Monetization Lock</h2>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Announcement Banner</label>
                  <input
                    type="text"
                    value={settingsForm.announcementBanner || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, announcementBanner: e.target.value })}
                    placeholder="Optional top announcement bar message"
                    className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Hero Headline</label>
                  <input
                    type="text"
                    value={settingsForm.promoHeadline || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, promoHeadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Hero Supporting Text</label>
                  <textarea
                    rows={2}
                    value={settingsForm.promoSubtext || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, promoSubtext: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Production Domain (Canonical SEO)</label>
                    <input
                      type="text"
                      value={settingsForm.productionDomain || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, productionDomain: e.target.value })}
                      placeholder="https://fragzivo.com"
                      className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Google Search Console Verification Token</label>
                    <input
                      type="text"
                      value={settingsForm.searchConsoleToken || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, searchConsoleToken: e.target.value })}
                      placeholder="Paste verified token only"
                      className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#060913] p-4 space-y-2">
                  <div className="text-xs font-bold text-cyan-300">Phase 1 Monetization Architecture (Locked Disabled)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono text-slate-400">
                    <div>paymentsEnabled: {String(settingsForm.paymentsEnabled)}</div>
                    <div>commissionEnabled: {String(settingsForm.commissionEnabled)}</div>
                    <div>commissionRate: {settingsForm.commissionRate}%</div>
                    <div>membershipsEnabled: {String(settingsForm.membershipsEnabled)}</div>
                    <div>featuredListingsEnabled: {String(settingsForm.featuredListingsEnabled)}</div>
                    <div>platformFeesEnabled: {String(settingsForm.platformFeesEnabled)}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    if (!firebaseUser) return;
                    await savePlatformSettings(
                      {
                        ...settingsForm,
                        paymentsEnabled: false,
                        commissionEnabled: false,
                        commissionRate: 0,
                        membershipsEnabled: false,
                        featuredListingsEnabled: false,
                        advertisementsEnabled: false,
                        platformFeesEnabled: false,
                        paidPromotionsEnabled: false,
                        referralRewardsEnabled: false,
                      },
                      firebaseUser.uid,
                    );
                    showToast('success', 'Homepage and SEO settings saved.');
                    await refreshMarketplace();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
                >
                  Save Settings
                </button>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-3">
                <h2 className="text-base font-bold text-white">Publish Broadcast Notification</h2>
                <select
                  value={broadcastGroup}
                  onChange={(e) => setBroadcastGroup(e.target.value as typeof broadcastGroup)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                >
                  <option value="all">All Users</option>
                  <option value="sellers">Creators Only</option>
                  <option value="customers">Customers Only</option>
                </select>
                <input
                  type="text"
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="Announcement Title"
                  className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                />
                <textarea
                  rows={3}
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  placeholder="Notification message..."
                  className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (broadcastTitle.trim().length < 2 || broadcastBody.trim().length < 2) return;
                    await createNotification({
                      userId: 'broadcast',
                      targetGroup: broadcastGroup,
                      type: 'announcement',
                      title: broadcastTitle,
                      body: broadcastBody,
                      link: '/explore',
                    });
                    setBroadcastTitle('');
                    setBroadcastBody('');
                    showToast('success', 'Announcement notification published.');
                  }}
                  className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white"
                >
                  Send Notification
                </button>
              </div>
            </section>
          )}

          {tab === 'logs' && (
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">Administrative Audit Logs ({logs.length})</h2>
              {logs.length === 0 ? (
                <p className="text-sm text-slate-400">No admin actions logged yet.</p>
              ) : (
                logs.map((log) => (
                  <div key={log.logId} className="rounded-xl border border-white/10 bg-[#0D1322] p-3 text-xs flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-mono text-cyan-300 font-semibold">{log.action}</span> · {log.details}
                    </div>
                    <span className="font-mono text-slate-400">Admin: {log.adminUid.slice(0, 10)}</span>
                  </div>
                ))
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};
