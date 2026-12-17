import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, testFirestoreConnection } from '../firebase';
import {
  AdminMember,
  AppLanguage,
  AppNotification,
  Category,
  PlatformSettings,
  SellerProfile,
  ServiceListing,
  UserPrivate,
  UserPublic,
} from '../types/marketplace';
import {
  fetchActiveServices,
  fetchCategories,
  fetchNotificationsForUser,
  fetchPlatformSettings,
  fetchSellerProfiles,
  isUserSuperAdmin,
  syncUserOnAuth,
  updateUserPrivateSettings,
  updateUserProfileFields,
} from '../services/firestoreService';
import { DEFAULT_CATEGORIES, DEFAULT_PLATFORM_SETTINGS } from '../utils/marketplace';
import { TRANSLATIONS } from '../i18n/translations';

export type RouteView =
  | 'home'
  | 'explore'
  | 'creators'
  | 'service_detail'
  | 'creator_detail'
  | 'dashboard'
  | 'support'
  | 'legal';

export type DashboardPersona = 'customer' | 'seller' | 'admin';

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userPublic: UserPublic | null;
  userPrivate: UserPrivate | null;
  adminMember: AdminMember | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  t: (typeof TRANSLATIONS)['en'];
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  route: RouteView;
  selectedServiceId: string | null;
  selectedCreatorId: string | null;
  navigate: (view: RouteView, paramId?: string) => void;
  dashboardPersona: DashboardPersona;
  setDashboardPersona: (p: DashboardPersona) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authMode: 'signin' | 'signup';
  setAuthMode: (m: 'signin' | 'signup') => void;
  categories: Category[];
  services: ServiceListing[];
  sellersById: Record<string, SellerProfile>;
  platformSettings: PlatformSettings;
  notifications: AppNotification[];
  compareIds: string[];
  toggleCompare: (serviceId: string) => void;
  toggleWishlist: (serviceId: string) => Promise<void>;
  recordRecentlyViewed: (serviceId: string) => Promise<void>;
  refreshMarketplace: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  signInWithGoogle: (role?: 'customer' | 'seller') => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string, role: 'customer' | 'seller') => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  showToast: (type: 'success' | 'error' | 'info', message: string) => void;
  clearToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function parseInitialRoute(): { route: RouteView; id: string | null; refUid: string | null } {
  const params = new URLSearchParams(window.location.search);
  const refUid = params.get('ref');
  const path = window.location.pathname;
  if (path.startsWith('/explore')) return { route: 'explore', id: null, refUid };
  if (path.startsWith('/creators')) return { route: 'creators', id: null, refUid };
  if (path.startsWith('/service/')) return { route: 'service_detail', id: path.replace('/service/', '').split('/')[0] || null, refUid };
  if (path.startsWith('/creator/')) return { route: 'creator_detail', id: path.replace('/creator/', '').split('/')[0] || null, refUid };
  if (path.startsWith('/dashboard')) return { route: 'dashboard', id: null, refUid };
  if (path.startsWith('/support')) return { route: 'support', id: null, refUid };
  if (path.startsWith('/legal')) return { route: 'legal', id: null, refUid };
  return { route: 'home', id: null, refUid };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = parseInitialRoute();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userPublic, setUserPublic] = useState<UserPublic | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [adminMember, setAdminMember] = useState<AdminMember | null>(null);

  const [language, setLanguageState] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem('fragzivo_lang');
    return saved === 'bn' ? 'bn' : 'en';
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    return localStorage.getItem('fragzivo_reduced_motion') === 'true';
  });

  const [route, setRoute] = useState<RouteView>(initial.route);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(initial.id);
  const [selectedCreatorId, setSelectedCreatorId] = useState<string | null>(initial.id);
  const [referralUid] = useState<string | null>(initial.refUid);
  const [dashboardPersona, setDashboardPersona] = useState<DashboardPersona>('customer');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [pendingRole, setPendingRole] = useState<'customer' | 'seller'>('customer');

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES.map((c) => ({ ...c })));
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [sellersById, setSellersById] = useState<Record<string, SellerProfile>>({});
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
    localStorage.setItem('fragzivo_reduced_motion', String(reducedMotion));
  }, [reducedMotion]);

  const refreshMarketplace = useCallback(async () => {
    try {
      const [cats, svcs, sellers, settings] = await Promise.all([
        fetchCategories(),
        fetchActiveServices(),
        fetchSellerProfiles(),
        fetchPlatformSettings(),
      ]);
      setCategories(cats);
      setServices(svcs);
      const map: Record<string, SellerProfile> = {};
      sellers.forEach((s) => {
        map[s.sellerId] = s;
      });
      setSellersById(map);
      setPlatformSettings(settings);
    } catch (err) {
      console.error('Marketplace refresh error:', err);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!firebaseUser) {
      setNotifications([]);
      return;
    }
    try {
      const list = await fetchNotificationsForUser(firebaseUser.uid);
      setNotifications(list);
    } catch (err) {
      console.error('Notification load error:', err);
    }
  }, [firebaseUser]);

  useEffect(() => {
    testFirestoreConnection();
    refreshMarketplace();
  }, [refreshMarketplace]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFirebaseUser(u);
      if (u) {
        try {
          const synced = await syncUserOnAuth(u, pendingRole, referralUid);
          setUserPublic(synced.publicProfile);
          setUserPrivate(synced.privateProfile);
          setAdminMember(synced.adminMember);
          if (synced.publicProfile.preferredLanguage) {
            setLanguageState(synced.publicProfile.preferredLanguage);
          }
          if (isUserSuperAdmin(u.email, u.emailVerified) || synced.adminMember) {
            setDashboardPersona('admin');
          } else if (synced.publicProfile.role === 'seller') {
            setDashboardPersona('seller');
          } else {
            setDashboardPersona('customer');
          }
          const notifs = await fetchNotificationsForUser(u.uid);
          setNotifications(notifs);
        } catch (err) {
          console.error('Auth sync failed:', err);
        }
      } else {
        setUserPublic(null);
        setUserPrivate(null);
        setAdminMember(null);
        setNotifications([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [pendingRole, referralUid]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseInitialRoute();
      setRoute(parsed.route);
      if (parsed.route === 'service_detail') setSelectedServiceId(parsed.id);
      if (parsed.route === 'creator_detail') setSelectedCreatorId(parsed.id);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((view: RouteView, paramId?: string) => {
    setRoute(view);
    let url = '/';
    if (view === 'explore') url = '/explore';
    else if (view === 'creators') url = '/creators';
    else if (view === 'service_detail' && paramId) {
      setSelectedServiceId(paramId);
      url = `/service/${paramId}`;
    } else if (view === 'creator_detail' && paramId) {
      setSelectedCreatorId(paramId);
      url = `/creator/${paramId}`;
    } else if (view === 'dashboard') url = '/dashboard';
    else if (view === 'support') url = '/support';
    else if (view === 'legal') url = '/legal';

    if (window.location.pathname !== url) {
      window.history.pushState({}, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setLanguage = useCallback(
    async (lang: AppLanguage) => {
      setLanguageState(lang);
      localStorage.setItem('fragzivo_lang', lang);
      if (firebaseUser) {
        try {
          await updateUserProfileFields(firebaseUser.uid, { preferredLanguage: lang });
        } catch {
          // non-blocking
        }
      }
    },
    [firebaseUser],
  );

  const signInWithGoogle = useCallback(
    async (role: 'customer' | 'seller' = 'customer') => {
      setPendingRole(role);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setAuthModalOpen(false);
      showToast('success', 'Signed in to FRAGZIVO successfully.');
    },
    [showToast],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthModalOpen(false);
      showToast('success', 'Signed in successfully.');
    },
    [showToast],
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string, role: 'customer' | 'seller') => {
      setPendingRole(role);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      await sendEmailVerification(cred.user);
      await syncUserOnAuth(cred.user, role, referralUid);
      setAuthModalOpen(false);
      showToast('info', 'Account created! Please verify your email via the link sent to your inbox.');
    },
    [referralUid, showToast],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast('success', 'Verification email sent.');
  }, [showToast]);

  const sendPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      showToast('success', 'Password reset email sent.');
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    navigate('home');
    showToast('info', 'Signed out.');
  }, [navigate, showToast]);

  const toggleCompare = useCallback(
    (serviceId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(serviceId)) return prev.filter((id) => id !== serviceId);
        if (prev.length >= 3) {
          showToast('info', 'You can compare up to 3 services at once.');
          return prev;
        }
        return [...prev, serviceId];
      });
    },
    [showToast],
  );

  const toggleWishlist = useCallback(
    async (serviceId: string) => {
      if (!firebaseUser || !userPrivate) {
        setAuthModalOpen(true);
        return;
      }
      const current = userPrivate.wishlistIds || [];
      const next = current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [serviceId, ...current].slice(0, 100);
      await updateUserPrivateSettings(firebaseUser.uid, { wishlistIds: next });
      setUserPrivate({ ...userPrivate, wishlistIds: next });
      showToast('success', current.includes(serviceId) ? 'Removed from wishlist.' : 'Saved to wishlist.');
    },
    [firebaseUser, showToast, userPrivate],
  );

  const recordRecentlyViewed = useCallback(
    async (serviceId: string) => {
      if (!firebaseUser || !userPrivate) return;
      const current = userPrivate.recentlyViewedIds || [];
      if (current[0] === serviceId) return;
      const next = [serviceId, ...current.filter((id) => id !== serviceId)].slice(0, 30);
      try {
        await updateUserPrivateSettings(firebaseUser.uid, { recentlyViewedIds: next });
        setUserPrivate({ ...userPrivate, recentlyViewedIds: next });
      } catch {
        // non-blocking
      }
    },
    [firebaseUser, userPrivate],
  );

  const isSuperAdmin = isUserSuperAdmin(firebaseUser?.email, firebaseUser?.emailVerified);
  const isAdmin = isSuperAdmin || (Boolean(firebaseUser?.emailVerified) && Boolean(adminMember));

  return (
    <AppContext.Provider
      value={{
        authReady,
        firebaseUser,
        userPublic,
        userPrivate,
        adminMember,
        isAdmin,
        isSuperAdmin,
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        reducedMotion,
        setReducedMotion,
        route,
        selectedServiceId,
        selectedCreatorId,
        navigate,
        dashboardPersona,
        setDashboardPersona,
        authModalOpen,
        setAuthModalOpen,
        authMode,
        setAuthMode,
        categories,
        services,
        sellersById,
        platformSettings,
        notifications,
        compareIds,
        toggleCompare,
        toggleWishlist,
        recordRecentlyViewed,
        refreshMarketplace,
        refreshNotifications,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resendVerificationEmail,
        sendPasswordReset,
        logout,
        toast,
        showToast,
        clearToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
