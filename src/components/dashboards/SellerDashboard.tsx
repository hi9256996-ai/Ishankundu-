import React, { useEffect, useState } from 'react';
import { Briefcase, FolderPlus, ImagePlus, Package, Plus, Trash2, Upload, UserCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { CustomRequest, Order, PortfolioItem, SellerProfile, ServiceListing } from '../../types/marketplace';
import {
  createOrUpdateService,
  createPortfolioItem,
  deletePortfolioItem,
  deleteService,
  fetchCustomRequests,
  fetchOrdersForUser,
  fetchPortfolios,
  fetchSellerProfile,
  fetchSellerServices,
  saveSellerProfile,
  updateOrderBySeller,
  uploadFileToStorage,
} from '../../services/firestoreService';
import {
  formatPrice,
  getOrderDeadlineState,
  PAYMENT_STATUS_LABELS,
  toMillis,
  validateAttachmentFile,
  validatePortfolioFile,
  validateServiceInput,
} from '../../utils/marketplace';
import { OrderChatPanel } from '../OrderChatPanel';

type SellerTab = 'orders' | 'services' | 'portfolio' | 'profile' | 'requests' | 'analytics';

export const SellerDashboard: React.FC = () => {
  const { firebaseUser, userPublic, categories, language, refreshMarketplace, showToast } = useApp();

  const [tab, setTab] = useState<SellerTab>('orders');
  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(null);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Delivery submission state
  const [deliverOrderId, setDeliverOrderId] = useState<string | null>(null);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [deliveryFile, setDeliveryFile] = useState<File | null>(null);

  // Service form state
  const [editingService, setEditingService] = useState<ServiceListing | null>(null);
  const [svcTitle, setSvcTitle] = useState('');
  const [svcCategoryId, setSvcCategoryId] = useState(categories[0]?.categoryId || 'gaming-video-editing');
  const [svcDescription, setSvcDescription] = useState('');
  const [svcPrice, setSvcPrice] = useState('');
  const [svcCurrency, setSvcCurrency] = useState<'INR' | 'USD'>('INR');
  const [svcDays, setSvcDays] = useState('3');
  const [svcRevisions, setSvcRevisions] = useState('2');
  const [svcPackages, setSvcPackages] = useState('');
  const [svcReqsPrompt, setSvcReqsPrompt] = useState('');
  const [svcSkills, setSvcSkills] = useState('');
  const [svcCoverFile, setSvcCoverFile] = useState<File | null>(null);
  const [svcStatus, setSvcStatus] = useState<'active' | 'draft' | 'paused'>('active');
  const [savingService, setSavingService] = useState(false);

  // Portfolio form state
  const [pfTitle, setPfTitle] = useState('');
  const [pfDesc, setPfDesc] = useState('');
  const [pfServiceId, setPfServiceId] = useState('');
  const [pfFile, setPfFile] = useState<File | null>(null);
  const [uploadingPf, setUploadingPf] = useState(false);

  // Seller profile state
  const [profName, setProfName] = useState(userPublic?.displayName || '');
  const [profHeadline, setProfHeadline] = useState('');
  const [profBio, setProfBio] = useState('');
  const [profSkills, setProfSkills] = useState('');
  const [profAvailability, setProfAvailability] = useState<'available' | 'busy' | 'vacation'>('available');
  const [profPortfolioLink, setProfPortfolioLink] = useState('');
  const [profAvatarFile, setProfAvatarFile] = useState<File | null>(null);
  const [profCoverFile, setProfCoverFile] = useState<File | null>(null);
  const [requestVerification, setRequestVerification] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const loadSellerData = async () => {
    if (!firebaseUser) return;
    try {
      const [prof, svcs, pfs, ords, reqs] = await Promise.all([
        fetchSellerProfile(firebaseUser.uid),
        fetchSellerServices(firebaseUser.uid),
        fetchPortfolios(firebaseUser.uid),
        fetchOrdersForUser(firebaseUser.uid, 'seller'),
        fetchCustomRequests(),
      ]);
      setSellerProfile(prof);
      if (prof) {
        setProfName(prof.displayName);
        setProfHeadline(prof.headline || '');
        setProfBio(prof.bio || '');
        setProfSkills((prof.skills || []).join(', '));
        setProfAvailability(prof.availability);
        setProfPortfolioLink(prof.portfolioLink || '');
      }
      setServices(svcs);
      setPortfolios(pfs);
      ords.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setOrders(ords);
      setCustomRequests(reqs.filter((r) => r.status === 'open'));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSellerData();
  }, [firebaseUser]);

  const startEditService = (svc: ServiceListing | null) => {
    setEditingService(svc);
    if (svc) {
      setSvcTitle(svc.title);
      setSvcCategoryId(svc.categoryId);
      setSvcDescription(svc.description);
      setSvcPrice(String(svc.price));
      setSvcCurrency(svc.currency);
      setSvcDays(String(svc.deliveryDays));
      setSvcRevisions(String(svc.revisionsLimit));
      setSvcPackages(svc.packagesSummary || '');
      setSvcReqsPrompt(svc.requirementsPrompt || '');
      setSvcSkills((svc.skills || []).join(', '));
      setSvcStatus(svc.status === 'draft' || svc.status === 'paused' ? svc.status : 'active');
    } else {
      setSvcTitle('');
      setSvcDescription('');
      setSvcPrice('');
      setSvcDays('3');
      setSvcRevisions('2');
      setSvcPackages('');
      setSvcReqsPrompt('');
      setSvcSkills('');
      setSvcCoverFile(null);
      setSvcStatus('active');
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userPublic) return;
    if (!firebaseUser.emailVerified) {
      showToast('error', 'Please verify your email before publishing services.');
      return;
    }

    const parsedPrice = Number(svcPrice);
    const parsedDays = Number(svcDays);
    const parsedRevs = Number(svcRevisions);
    const validationErr = validateServiceInput({
      title: svcTitle,
      description: svcDescription,
      price: parsedPrice,
      deliveryDays: parsedDays,
      revisionsLimit: parsedRevs,
      categoryId: svcCategoryId,
    });
    if (validationErr) {
      showToast('error', validationErr);
      return;
    }

    setSavingService(true);
    try {
      let coverUrl = editingService?.coverImageUrl || '';
      if (svcCoverFile) {
        coverUrl = await uploadFileToStorage(
          `services/${firebaseUser.uid}/${Date.now()}_${svcCoverFile.name}`,
          svcCoverFile,
        );
      }

      const catObj = categories.find((c) => c.categoryId === svcCategoryId);
      if (!sellerProfile) {
        await saveSellerProfile(firebaseUser.uid, null, {
          displayName: userPublic.displayName,
          headline: 'Independent Gaming Creator',
          bio: '',
          avatarUrl: userPublic.photoURL || '',
          coverUrl: '',
          skills: svcSkills.split(',').map((s) => s.trim()).filter(Boolean),
          categories: [svcCategoryId],
          availability: 'available',
          portfolioLink: '',
        });
      }

      await createOrUpdateService(firebaseUser.uid, sellerProfile?.displayName || userPublic.displayName, editingService, {
        title: svcTitle,
        categoryId: svcCategoryId,
        categoryName: catObj?.name || svcCategoryId,
        description: svcDescription,
        price: parsedPrice,
        currency: svcCurrency,
        deliveryDays: parsedDays,
        revisionsLimit: parsedRevs,
        packagesSummary: svcPackages,
        requirementsPrompt: svcReqsPrompt,
        skills: svcSkills.split(',').map((s) => s.trim()).filter(Boolean),
        coverImageUrl: coverUrl,
        status: svcStatus,
      });

      startEditService(null);
      showToast('success', editingService ? 'Service updated.' : 'Service published!');
      await Promise.all([loadSellerData(), refreshMarketplace()]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSavingService(false);
    }
  };

  const handleUploadPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!firebaseUser.emailVerified) {
      showToast('error', 'Verify your email before uploading portfolio projects.');
      return;
    }
    if (!pfFile) {
      showToast('error', 'Select an image or video preview file to upload.');
      return;
    }
    const fileErr = validatePortfolioFile(pfFile);
    if (fileErr) {
      showToast('error', fileErr);
      return;
    }
    if (pfTitle.trim().length < 2) {
      showToast('error', 'Enter a project title.');
      return;
    }

    setUploadingPf(true);
    try {
      const mediaUrl = await uploadFileToStorage(
        `portfolios/${firebaseUser.uid}/${Date.now()}_${pfFile.name}`,
        pfFile,
      );
      await createPortfolioItem(firebaseUser.uid, {
        title: pfTitle,
        description: pfDesc,
        serviceId: pfServiceId,
        mediaUrl,
        mediaType: pfFile.type.startsWith('video/') ? 'video' : 'image',
      });
      setPfTitle('');
      setPfDesc('');
      setPfFile(null);
      showToast('success', 'Portfolio item uploaded to Firebase Storage!');
      await loadSellerData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingPf(false);
    }
  };

  const handleSaveSellerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!firebaseUser.emailVerified) {
      showToast('error', 'Verify your email to edit your creator storefront.');
      return;
    }
    setSavingProfile(true);
    try {
      let avatarUrl = sellerProfile?.avatarUrl || '';
      let coverUrl = sellerProfile?.coverUrl || '';
      if (profAvatarFile) {
        avatarUrl = await uploadFileToStorage(`users/${firebaseUser.uid}/profile/avatar_${Date.now()}_${profAvatarFile.name}`, profAvatarFile);
      }
      if (profCoverFile) {
        coverUrl = await uploadFileToStorage(`users/${firebaseUser.uid}/profile/cover_${Date.now()}_${profCoverFile.name}`, profCoverFile);
      }
      await saveSellerProfile(firebaseUser.uid, sellerProfile, {
        displayName: profName,
        headline: profHeadline,
        bio: profBio,
        avatarUrl,
        coverUrl,
        skills: profSkills.split(',').map((s) => s.trim()).filter(Boolean),
        categories: sellerProfile?.categories || [],
        availability: profAvailability,
        portfolioLink: profPortfolioLink,
        requestVerification,
      });
      showToast('success', requestVerification ? 'Profile saved and verification submitted for admin review.' : 'Creator profile updated.');
      await Promise.all([loadSellerData(), refreshMarketplace()]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitDelivery = async (order: Order) => {
    if (deliveryNote.trim().length < 4) {
      showToast('error', 'Include delivery notes or links for the customer.');
      return;
    }
    const urls = [...(order.deliveryAttachmentUrls || [])];
    if (deliveryFile) {
      const err = validateAttachmentFile(deliveryFile);
      if (err) {
        showToast('error', err);
        return;
      }
      const url = await uploadFileToStorage(`orders/${order.orderId}/deliveries/${Date.now()}_${deliveryFile.name}`, deliveryFile);
      urls.push(url);
    }
    await updateOrderBySeller(order.orderId, order.customerId, {
      status: 'submitted',
      deliveryNote: deliveryNote.trim(),
      deliveryAttachmentUrls: urls,
      submitted: true,
    });
    setDeliverOrderId(null);
    setDeliveryNote('');
    setDeliveryFile(null);
    showToast('success', 'Work submitted to customer for review.');
    await loadSellerData();
  };

  const completedOrders = orders.filter((o) => o.status === 'completed');
  const activeOrders = orders.filter((o) => !['completed', 'rejected', 'cancelled'].includes(o.status));
  const totalViews = services.reduce((acc, s) => acc + (s.viewsCount || 0), 0);

  const tabs: { id: SellerTab; label: string; icon: React.ReactNode }[] = [
    { id: 'orders', label: `Orders (${orders.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'services', label: `Services (${services.length})`, icon: <Briefcase className="w-4 h-4" /> },
    { id: 'portfolio', label: `Portfolio (${portfolios.length})`, icon: <FolderPlus className="w-4 h-4" /> },
    { id: 'profile', label: 'Creator Profile', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'requests', label: `Open Requests (${customRequests.length})`, icon: <Plus className="w-4 h-4" /> },
    { id: 'analytics', label: 'Analytics', icon: <Upload className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-cyan-600 text-white'
                : 'border border-white/10 bg-[#0D1322] text-slate-300 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-white">Incoming & Active Orders</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-400">No incoming orders yet. Publish active services and upload portfolio samples.</p>
          ) : (
            orders.map((order) => {
              const deadlineState = getOrderDeadlineState(toMillis(order.deliveryDeadline), order.status);
              return (
                <article key={order.orderId} className="rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono text-slate-400">{order.orderId} · Customer: {order.customerName}</div>
                      <h3 className="text-base font-bold text-white">{order.serviceTitle}</h3>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="font-mono text-base font-bold text-white tabular-nums">
                        {formatPrice(order.agreedPrice, order.currency)}
                      </div>
                      <div className="text-xs text-cyan-300 font-semibold uppercase">{order.status.replace('_', ' ')}</div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-300 bg-[#060913] rounded-xl p-3 border border-white/10 space-y-1">
                    <div><strong>Scope:</strong> {order.agreedScope}</div>
                    <div><strong>Customer Requirements:</strong> {order.requirements}</div>
                    {order.revisionNote && <div className="text-amber-300"><strong>Revision Requested:</strong> {order.revisionNote}</div>}
                    <div>
                      <strong>Deadline Status:</strong>{' '}
                      <span className={deadlineState === 'overdue' ? 'text-rose-400 font-semibold' : 'text-slate-200'}>
                        {deadlineState.replace('_', ' ')}
                      </span>
                      {' · '}
                      <strong>Direct Payment:</strong> {PAYMENT_STATUS_LABELS[order.paymentStatus]?.[language]}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedOrderId(expandedOrderId === order.orderId ? null : order.orderId)}
                      className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white"
                    >
                      {expandedOrderId === order.orderId ? 'Hide Chat' : 'Open Order Chat'}
                    </button>

                    {order.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateOrderBySeller(order.orderId, order.customerId, { status: 'accepted' });
                            showToast('success', 'Order accepted.');
                            await loadSellerData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white"
                        >
                          Accept Order
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateOrderBySeller(order.orderId, order.customerId, { status: 'rejected' });
                            showToast('info', 'Order rejected.');
                            await loadSellerData();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs text-rose-300"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {order.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateOrderBySeller(order.orderId, order.customerId, { status: 'in_progress' });
                          showToast('success', 'Order moved to In Progress.');
                          await loadSellerData();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-semibold text-white"
                      >
                        Start Work
                      </button>
                    )}

                    {['accepted', 'in_progress', 'revision_requested'].includes(order.status) && (
                      <button
                        type="button"
                        onClick={() => setDeliverOrderId(order.orderId)}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600 text-xs font-semibold text-white"
                      >
                        Submit Completed Work
                      </button>
                    )}

                    {order.paymentStatus === 'arrangement_pending' && !['rejected', 'cancelled'].includes(order.status) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateOrderBySeller(order.orderId, order.customerId, {
                            paymentStatus: 'seller_reported_received',
                          });
                          showToast('success', 'Recorded payment received report.');
                          await loadSellerData();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-cyan-400/30 text-xs text-cyan-300"
                      >
                        Mark Direct Payment Received
                      </button>
                    )}
                  </div>

                  {deliverOrderId === order.orderId && (
                    <div className="p-3 rounded-xl bg-[#060913] border border-cyan-400/30 space-y-2">
                      <textarea
                        rows={2}
                        value={deliveryNote}
                        onChange={(e) => setDeliveryNote(e.target.value)}
                        placeholder="Summarize completed deliverables or include high-res download instructions..."
                        className="w-full px-3 py-2 rounded-lg bg-[#0D1322] border border-white/15 text-xs text-white"
                      />
                      <input type="file" onChange={(e) => setDeliveryFile(e.target.files?.[0] || null)} className="text-xs text-slate-300" />
                      <div className="flex gap-2">
                        <button type="button" onClick={() => handleSubmitDelivery(order)} className="px-3 py-1.5 rounded-lg bg-cyan-600 text-xs font-semibold text-white">
                          Send Delivery
                        </button>
                        <button type="button" onClick={() => setDeliverOrderId(null)} className="px-3 py-1.5 text-xs text-slate-400">
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {expandedOrderId === order.orderId && <OrderChatPanel order={order} />}
                </article>
              );
            })
          )}
        </section>
      )}

      {tab === 'services' && (
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveService} className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">{editingService ? 'Edit Service' : 'Publish New Service'}</h2>
            <input
              type="text"
              required
              value={svcTitle}
              onChange={(e) => setSvcTitle(e.target.value)}
              placeholder="Service Title (e.g. Free Fire Beat-Sync Montage)"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <select
              value={svcCategoryId}
              onChange={(e) => setSvcCategoryId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            >
              {categories.filter((c) => c.active).map((c) => (
                <option key={c.categoryId} value={c.categoryId}>{c.name}</option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              value={svcDescription}
              onChange={(e) => setSvcDescription(e.target.value)}
              placeholder="Detailed service description..."
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                min={1}
                value={svcPrice}
                onChange={(e) => setSvcPrice(e.target.value)}
                placeholder="Your Price"
                className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
              <select
                value={svcCurrency}
                onChange={(e) => setSvcCurrency(e.target.value as 'INR' | 'USD')}
                className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                max={90}
                value={svcDays}
                onChange={(e) => setSvcDays(e.target.value)}
                placeholder="Days"
                className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={50}
                value={svcRevisions}
                onChange={(e) => setSvcRevisions(e.target.value)}
                placeholder="Revisions"
                className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
              <select
                value={svcStatus}
                onChange={(e) => setSvcStatus(e.target.value as typeof svcStatus)}
                className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              >
                <option value="active">Publish Active</option>
                <option value="draft">Save as Draft</option>
                <option value="paused">Paused</option>
              </select>
            </div>
            <input
              type="text"
              value={svcSkills}
              onChange={(e) => setSvcSkills(e.target.value)}
              placeholder="Skills (comma-separated: Premiere, After Effects)"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <textarea
              rows={2}
              value={svcPackages}
              onChange={(e) => setSvcPackages(e.target.value)}
              placeholder="Packages / deliverables summary (optional)"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <textarea
              rows={2}
              value={svcReqsPrompt}
              onChange={(e) => setSvcReqsPrompt(e.target.value)}
              placeholder="Requirements prompt for customers (optional)"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <label className="block text-xs text-slate-300">
              <span>Cover Image (optional)</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setSvcCoverFile(e.target.files?.[0] || null)}
                className="mt-1 block w-full text-xs text-slate-400"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingService}
                className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white disabled:opacity-50"
              >
                {savingService ? 'Saving...' : editingService ? 'Update Service' : 'Publish Service'}
              </button>
              {editingService && (
                <button
                  type="button"
                  onClick={() => startEditService(null)}
                  className="px-4 py-2 rounded-xl border border-white/15 text-xs text-slate-300"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-white">Your Services ({services.length})</h2>
            {services.length === 0 ? (
              <p className="text-sm text-slate-400">You have not created any services yet.</p>
            ) : (
              services.map((svc) => (
                <div key={svc.serviceId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-cyan-300 font-semibold uppercase">
                      {svc.status} · {svc.categoryName}
                    </div>
                    <h3 className="text-sm font-bold text-white">{svc.title}</h3>
                    <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                      {formatPrice(svc.price, svc.currency)} · {svc.deliveryDays}d · {svc.revisionsLimit} revisions · {svc.viewsCount} views
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditService(svc)}
                      className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteService(svc.serviceId);
                        showToast('info', 'Service deleted.');
                        await Promise.all([loadSellerData(), refreshMarketplace()]);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-xs text-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {tab === 'portfolio' && (
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleUploadPortfolio} className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-3">
            <h2 className="text-base font-bold text-white inline-flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-cyan-300" />
              <span>Upload Real Portfolio Project</span>
            </h2>
            <p className="text-xs text-slate-400">Upload genuine work you created (images up to 8 MB, MP4/WEBM previews up to 25 MB).</p>
            <input
              type="text"
              required
              value={pfTitle}
              onChange={(e) => setPfTitle(e.target.value)}
              placeholder="Project Title"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <select
              value={pfServiceId}
              onChange={(e) => setPfServiceId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            >
              <option value="">Link to service (optional)</option>
              {services.map((s) => (
                <option key={s.serviceId} value={s.serviceId}>{s.title}</option>
              ))}
            </select>
            <textarea
              rows={2}
              value={pfDesc}
              onChange={(e) => setPfDesc(e.target.value)}
              placeholder="Project notes / tools used"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <input
              type="file"
              accept="image/*,video/mp4,video/webm"
              required
              onChange={(e) => setPfFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-300"
            />
            <button
              type="submit"
              disabled={uploadingPf}
              className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white disabled:opacity-50"
            >
              {uploadingPf ? 'Uploading...' : 'Upload Portfolio Item'}
            </button>
          </form>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {portfolios.length === 0 ? (
              <p className="text-sm text-slate-400">No portfolio projects uploaded yet.</p>
            ) : (
              portfolios.map((pf) => (
                <div key={pf.portfolioId} className="rounded-xl border border-white/10 bg-[#0D1322] overflow-hidden">
                  {pf.mediaType === 'video' ? (
                    <video src={pf.mediaUrl} controls className="w-full aspect-video bg-black" />
                  ) : (
                    <img src={pf.mediaUrl} alt={pf.title} referrerPolicy="no-referrer" className="w-full aspect-[4/3] object-cover" />
                  )}
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{pf.title}</div>
                      {pf.description && <p className="text-xs text-slate-400 truncate">{pf.description}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${pf.title}`}
                      onClick={async () => {
                        await deletePortfolioItem(pf.portfolioId);
                        showToast('info', 'Portfolio item removed.');
                        await loadSellerData();
                      }}
                      className="p-1.5 text-rose-300 hover:bg-rose-500/10 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveSellerProfile} className="max-w-2xl rounded-2xl border border-white/10 bg-[#0D1322] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Creator Storefront & Verification</h2>
            <span className="text-xs font-semibold text-cyan-300 uppercase">
              Verification: {sellerProfile?.verificationStatus || 'unverified'}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Studio / Creator Name</label>
              <input
                type="text"
                required
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Availability / Vacation Mode</label>
              <select
                value={profAvailability}
                onChange={(e) => setProfAvailability(e.target.value as typeof profAvailability)}
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
              >
                <option value="available">Available for Orders</option>
                <option value="busy">Busy (Limited Capacity)</option>
                <option value="vacation">Vacation Mode (Paused)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Headline</label>
            <input
              type="text"
              value={profHeadline}
              onChange={(e) => setProfHeadline(e.target.value)}
              placeholder="e.g. Free Fire Montage Editor & 3D Thumbnail Designer"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Bio & Experience</label>
            <textarea
              rows={3}
              value={profBio}
              onChange={(e) => setProfBio(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Skills (comma-separated)</label>
            <input
              type="text"
              value={profSkills}
              onChange={(e) => setProfSkills(e.target.value)}
              placeholder="After Effects, Premiere Pro, Photoshop, Blender"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">External Showreel / Channel Link (for verification)</label>
            <input
              type="url"
              value={profPortfolioLink}
              onChange={(e) => setProfPortfolioLink(e.target.value)}
              placeholder="https://youtube.com/@yourchannel"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs text-slate-300">
            <label>
              <span>Profile Image</span>
              <input type="file" accept="image/*" onChange={(e) => setProfAvatarFile(e.target.files?.[0] || null)} className="mt-1 block w-full" />
            </label>
            <label>
              <span>Banner Cover Image</span>
              <input type="file" accept="image/*" onChange={(e) => setProfCoverFile(e.target.files?.[0] || null)} className="mt-1 block w-full" />
            </label>
          </div>

          {sellerProfile?.verificationStatus !== 'approved' && (
            <label className="flex items-center gap-2 text-xs text-cyan-200 cursor-pointer">
              <input
                type="checkbox"
                checked={requestVerification}
                onChange={(e) => setRequestVerification(e.target.checked)}
              />
              <span>Submit profile for Admin Creator Verification review</span>
            </label>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Creator Profile'}
          </button>
        </form>
      )}

      {tab === 'requests' && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Open Customer Custom Requests</h2>
          {customRequests.length === 0 ? (
            <p className="text-sm text-slate-400">No open custom requests at this moment.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {customRequests.map((req) => (
                <div key={req.requestId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 space-y-2">
                  <div className="flex justify-between text-xs text-cyan-300">
                    <span>{req.customerName}</span>
                    <span className="font-mono tabular-nums">{formatPrice(req.budget, req.currency)} · {req.deliveryDays}d</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{req.title}</h3>
                  <p className="text-xs text-slate-300">{req.description}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'analytics' && (
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
            <div className="text-xs text-slate-400">Published Services</div>
            <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
              {services.filter((s) => s.status === 'active').length}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
            <div className="text-xs text-slate-400">Total Service Views</div>
            <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">{totalViews}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
            <div className="text-xs text-slate-400">Active Orders</div>
            <div className="font-mono text-2xl font-bold text-cyan-300 tabular-nums mt-1">{activeOrders.length}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D1322] p-5">
            <div className="text-xs text-slate-400">Completed Orders</div>
            <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">{completedOrders.length}</div>
          </div>
        </section>
      )}
    </div>
  );
};
