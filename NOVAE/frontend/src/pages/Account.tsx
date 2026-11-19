import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Heart,
  LockKeyhole,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  User,
} from 'lucide-react';
import { api, authChanged, money, SavedOrder, session } from '@/lib/api';
import { Address } from '@/types';
import { useSiteContent } from '@/context/SiteContentContext';

type AccountUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  verified: boolean;
  preferences?: { marketing?: boolean } | null;
};

type SavedAddress = { id: string; data: Address };
type AuthMode = 'login' | 'register' | 'reset';

const emptyAddress: Address = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  province: '',
  postalCode: '',
  country: 'Pakistan',
};

const addressFields: { key: keyof Address; label: string; type?: string }[] = [
  { key: 'fullName', label: 'Full name' },
  { key: 'email', label: 'Email address', type: 'email' },
  { key: 'phone', label: 'Phone number', type: 'tel' },
  { key: 'address', label: 'Street address' },
  { key: 'city', label: 'City' },
  { key: 'province', label: 'State / province' },
  { key: 'postalCode', label: 'Postal code' },
  { key: 'country', label: 'Country' },
];

const dashboardLinks = [
  { tab: 'overview', label: 'Overview', icon: User },
  { tab: 'profile', label: 'Profile information', icon: ShieldCheck },
  { tab: 'password', label: 'Change password', icon: LockKeyhole },
  { tab: 'orders', label: 'My orders', icon: Package },
  { tab: 'addresses', label: 'Saved addresses', icon: MapPin },
  { tab: 'payments', label: 'Payment methods', icon: CreditCard },
];

export default function Account() {
  const { content } = useSiteContent();
  const { tab = 'overview' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<AccountUser | null | undefined>(undefined);
  const [mode, setMode] = useState<AuthMode>('login');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [address, setAddress] = useState<Address>(emptyAddress);
  const [editId, setEditId] = useState('');

  const refresh = useCallback(async () => {
    const current = await session(true);
    const accountUser = current.user as AccountUser | null;
    setUser(accountUser);
    if (!accountUser) {
      setOrders([]);
      setAddresses([]);
      return;
    }
    const [savedOrders, savedAddresses] = await Promise.all([
      api<SavedOrder[]>('/orders'),
      api<SavedAddress[]>('/addresses'),
    ]);
    setOrders(savedOrders);
    setAddresses(savedAddresses);
  }, []);

  useEffect(() => {
    refresh().catch((cause: Error) => setError(cause.message));
  }, [refresh]);

  const run = async (action: () => Promise<unknown>, success = 'Saved'): Promise<boolean> => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(success);
      return true;
    } catch (cause) {
      setError((cause as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const token = params.get('verify') || params.get('reset');
  const isResetToken = params.has('reset');
  const activeTab = tab === 'settings' ? 'profile' : tab;
  const currentTab = dashboardLinks.some((item) => item.tab === activeTab) ? activeTab : 'overview';

  const submitAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get('email') || '');
    if (mode === 'reset') {
      await run(
        () => api('/auth/reset-request', { method: 'POST', body: { email } }),
        'If an account exists for that email, a password reset link has been sent.',
      );
      return;
    }

    const password = String(values.get('password') || '');
    const rememberMe = values.get('rememberMe') === 'on';
    const body: Record<string, unknown> = { email, password, rememberMe };
    if (mode === 'register') {
      const confirmPassword = String(values.get('confirmPassword') || '');
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      body.name = String(values.get('name') || '');
    }

    const succeeded = await run(async () => {
      await api(`/auth/${mode}`, { method: 'POST', body });
      await authChanged();
      await refresh();
    }, mode === 'register' ? 'Your account has been created.' : 'Welcome back.');
    if (succeeded) form.reset();
  };

  const submitToken = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const password = String(values.get('password') || '');
    if (isResetToken && password !== String(values.get('confirmPassword') || '')) {
      setError('Passwords do not match.');
      return;
    }
    const succeeded = await run(async () => {
      await api('/auth/token', {
        method: 'POST',
        body: {
          token,
          kind: isResetToken ? 'reset' : 'verify',
          ...(isResetToken ? { password } : {}),
        },
      });
      setParams({}, { replace: true });
      await authChanged();
      await refresh();
    }, isResetToken ? 'Your password has been updated. Please sign in.' : 'Your email address is verified.');
    if (succeeded && isResetToken) setMode('login');
  };

  const signOut = async () => {
    await run(async () => {
      await api('/auth/logout', { method: 'POST' });
      await authChanged();
      await refresh();
      navigate('/account');
    }, 'You have been signed out.');
  };

  return (
    <div className="section-padding mx-auto max-w-6xl pb-20 pt-24 lg:pt-28">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-nova-500">Your NOVAÉ account</p>
        <h1 className="mt-2 text-3xl font-semibold text-nova-950">{content.pages.account.title}</h1>
      </div>

      {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {message && <p role="status" className="mb-5 rounded-lg bg-green-50 p-4 text-green-800">{message}</p>}

      {token ? (
        <form className="panel mx-auto max-w-lg space-y-5" onSubmit={submitToken}>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-nova-100 text-nova-800">
            {isResetToken ? <LockKeyhole aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
          </div>
          <div>
            <h2 className="text-xl font-semibold">{isResetToken ? 'Choose a new password' : 'Verify your email'}</h2>
            <p className="mt-1 text-sm text-nova-500">
              {isResetToken ? 'Use at least 12 characters for your new password.' : 'Confirm your email address to finish setting up your account.'}
            </p>
          </div>
          {isResetToken && (
            <>
              <label className="block text-sm font-medium">
                New password
                <input className="field" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
              </label>
              <label className="block text-sm font-medium">
                Confirm new password
                <input className="field" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
              </label>
            </>
          )}
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'Please wait…' : isResetToken ? 'Update password' : 'Verify email'}
          </button>
        </form>
      ) : user === undefined ? (
        <div className="panel text-sm text-nova-600" role="status">Loading your account…</div>
      ) : !user ? (
        <div className="panel mx-auto max-w-lg p-6 sm:p-9">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold">
              {mode === 'register' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Welcome back'}
            </h2>
            <p className="mt-2 text-sm text-nova-500">
              {mode === 'reset'
                ? 'Enter your email and we’ll send a secure reset link if an account exists.'
                : mode === 'register'
                  ? 'Create an account to keep your orders, addresses, and wishlist together.'
                  : 'Sign in to manage your orders and account details.'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-lg bg-nova-50 p-1">
            {(['login', 'register'] as AuthMode[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                onClick={() => { setMode(option); setError(''); setMessage(''); }}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${mode === option ? 'bg-white text-nova-950 shadow-sm' : 'text-nova-500 hover:text-nova-900'}`}
              >
                {option === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form className="space-y-4" onSubmit={submitAuth}>
            {mode === 'register' && (
              <label className="block text-sm font-medium">
                Full name
                <input className="field" name="name" autoComplete="name" minLength={2} maxLength={120} required />
              </label>
            )}
            <label className="block text-sm font-medium">
              Email address
              <input className="field" name="email" type="email" autoComplete="email" maxLength={254} required />
            </label>
            {mode !== 'reset' && (
              <>
                <label className="block text-sm font-medium">
                  Password
                  <input
                    className="field"
                    name="password"
                    type="password"
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    minLength={12}
                    maxLength={128}
                    required
                  />
                </label>
                {mode === 'register' && (
                  <label className="block text-sm font-medium">
                    Confirm password
                    <input className="field" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
                  </label>
                )}
              </>
            )}
            {mode !== 'reset' && (
              <label className="flex items-center gap-2 text-sm text-nova-600">
                <input className="h-4 w-4 accent-nova-900" name="rememberMe" type="checkbox" />
                Remember me on this device
              </label>
            )}
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'reset' ? 'Send reset link' : mode === 'register' ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <button
            type="button"
            className="mt-5 text-sm font-medium text-nova-600 underline underline-offset-4 hover:text-nova-950"
            onClick={() => { setMode(mode === 'reset' ? 'login' : 'reset'); setError(''); setMessage(''); }}
          >
            {mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}
          </button>
          <div className="mt-7 border-t border-nova-100 pt-5 text-center text-sm text-nova-500">
            Continue browsing? <Link className="font-medium text-nova-900 underline underline-offset-4" to="/shop">Explore the shop</Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="panel h-fit p-4 sm:p-5">
            <div className="mb-5 border-b border-nova-100 px-2 pb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-nova-100 text-nova-800">
                <User aria-hidden="true" />
              </div>
              <p className="mt-3 font-semibold text-nova-950">{user.name}</p>
              <p className="break-all text-sm text-nova-500">{user.email}</p>
            </div>
            <nav aria-label="Account navigation" className="space-y-1">
              {dashboardLinks.map(({ tab: linkTab, label, icon: Icon }) => (
                <Link
                  key={linkTab}
                  to={`/account/${linkTab}`}
                  aria-current={currentTab === linkTab ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${currentTab === linkTab ? 'bg-nova-900 text-white' : 'text-nova-600 hover:bg-nova-50 hover:text-nova-950'}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </Link>
              ))}
              <Link to="/wishlist" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-nova-600 transition-colors hover:bg-nova-50 hover:text-nova-950">
                <Heart className="h-4 w-4" aria-hidden="true" /> Wishlist
              </Link>
              {user.role === 'ADMIN' && (
                <Link to="/admin" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-nova-600 transition-colors hover:bg-nova-50 hover:text-nova-950">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Administration
                </Link>
              )}
            </nav>
            <button type="button" onClick={signOut} disabled={busy} className="mt-5 flex w-full items-center gap-3 border-t border-nova-100 px-3 pt-5 text-left text-sm font-medium text-nova-600 hover:text-red-700">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
            </button>
          </aside>

          <section className="panel min-h-[420px] p-5 sm:p-8">
            {currentTab === 'overview' && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-nova-950">Welcome, {user.name}</h2>
                    <p className="mt-1 text-sm text-nova-500">Manage your profile, orders, and saved details.</p>
                  </div>
                  <Link to="/account/profile" className="btn-secondary px-4 py-2.5">Edit profile</Link>
                </div>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {[
                    { label: 'Orders', value: orders.length, to: '/account/orders', icon: Package },
                    { label: 'Saved addresses', value: addresses.length, to: '/account/addresses', icon: MapPin },
                  ].map(({ label, value, to, icon: Icon }) => (
                    <Link key={label} to={to} className="rounded-xl border border-nova-100 p-5 transition-colors hover:border-nova-300 hover:bg-nova-50">
                      <div className="flex items-center justify-between">
                        <Icon className="h-5 w-5 text-nova-600" aria-hidden="true" />
                        <ArrowRight className="h-4 w-4 text-nova-400" aria-hidden="true" />
                      </div>
                      <p className="mt-5 text-2xl font-semibold">{value}</p>
                      <p className="text-sm text-nova-500">{label}</p>
                    </Link>
                  ))}
                </div>
                <div className="mt-6 flex flex-col gap-3 rounded-xl bg-nova-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className={`mt-0.5 h-5 w-5 ${user.verified ? 'text-green-700' : 'text-nova-400'}`} aria-hidden="true" />
                    <div>
                      <p className="font-medium">{user.verified ? 'Email verified' : 'Verify your email address'}</p>
                      <p className="text-sm text-nova-500">{user.verified ? user.email : 'Verification helps protect your account.'}</p>
                    </div>
                  </div>
                  {!user.verified && (
                    <button
                      type="button"
                      disabled={busy}
                      className="text-left text-sm font-semibold text-nova-900 underline underline-offset-4 sm:text-right"
                      onClick={() => void run(() => api('/auth/verify-request', { method: 'POST' }), 'Verification email queued.')}
                    >
                      Send verification email
                    </button>
                  )}
                </div>
                <Link to="/wishlist" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-nova-800 hover:underline">
                  View your wishlist <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}

            {currentTab === 'profile' && (
              <form
                className="max-w-xl space-y-5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const values = new FormData(event.currentTarget);
                  await run(async () => {
                    await api('/account', {
                      method: 'PATCH',
                      body: {
                        name: values.get('name'),
                        preferences: { marketing: values.get('marketing') === 'on' },
                      },
                    });
                    await refresh();
                  }, 'Your profile has been updated.');
                }}
              >
                <div>
                  <h2 className="text-xl font-semibold">Profile information</h2>
                  <p className="mt-1 text-sm text-nova-500">Update your personal details and preferences.</p>
                </div>
                <label className="block text-sm font-medium">
                  Full name
                  <input className="field" name="name" autoComplete="name" defaultValue={user.name} minLength={2} maxLength={120} required />
                </label>
                <label className="block text-sm font-medium">
                  Email address
                  <input className="field bg-nova-50 text-nova-500" value={user.email} readOnly />
                  <span className="mt-1 block text-xs font-normal text-nova-500">Email addresses cannot be changed here.</span>
                </label>
                <label className="flex items-start gap-3 text-sm text-nova-700">
                  <input className="mt-1 h-4 w-4 accent-nova-900" name="marketing" type="checkbox" defaultChecked={Boolean(user.preferences?.marketing)} />
                  <span>Send me occasional product updates and offers.</span>
                </label>
                <button className="btn-primary" disabled={busy}>Save profile</button>
              </form>
            )}

            {currentTab === 'password' && (
              <form
                className="max-w-xl space-y-5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  const values = new FormData(form);
                  const newPassword = String(values.get('newPassword') || '');
                  if (newPassword !== String(values.get('confirmPassword') || '')) {
                    setError('New passwords do not match.');
                    return;
                  }
                  const succeeded = await run(
                    () => api('/account/password', {
                      method: 'POST',
                      body: { currentPassword: values.get('currentPassword'), newPassword },
                    }),
                    'Your password has been changed. Other signed-in sessions have been signed out.',
                  );
                  if (succeeded) form.reset();
                }}
              >
                <div>
                  <h2 className="text-xl font-semibold">Change password</h2>
                  <p className="mt-1 text-sm text-nova-500">Choose a unique password with at least 12 characters.</p>
                </div>
                <label className="block text-sm font-medium">
                  Current password
                  <input className="field" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required />
                </label>
                <label className="block text-sm font-medium">
                  New password
                  <input className="field" name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
                </label>
                <label className="block text-sm font-medium">
                  Confirm new password
                  <input className="field" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
                </label>
                <button className="btn-primary" disabled={busy}>Update password</button>
              </form>
            )}

            {currentTab === 'orders' && (
              <div>
                <div className="mb-5">
                  <h2 className="text-xl font-semibold">My orders</h2>
                  <p className="mt-1 text-sm text-nova-500">Review your order history and tracking updates.</p>
                </div>
                {orders.length === 0 ? (
                  <div className="rounded-xl bg-nova-50 p-8 text-center">
                    <Package className="mx-auto h-8 w-8 text-nova-400" aria-hidden="true" />
                    <p className="mt-3 font-medium">No orders yet</p>
                    <Link className="mt-3 inline-block text-sm font-semibold underline underline-offset-4" to="/shop">Explore the shop</Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <article key={order.id} className="rounded-xl border border-nova-100 p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="break-all font-semibold text-nova-950">{order.orderNumber}</p>
                            <p className="mt-1 text-sm text-nova-500">{new Date(order.createdAt).toLocaleDateString()} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}</p>
                          </div>
                          <span className="rounded-full bg-nova-100 px-3 py-1 text-xs font-semibold capitalize text-nova-800">{order.status}</span>
                        </div>
                        <div className="mt-4 grid gap-3 border-t border-nova-100 pt-4 text-sm sm:grid-cols-3">
                          <p><span className="text-nova-500">Total</span><br /><strong>{money(order.total)}</strong></p>
                          <p><span className="text-nova-500">Payment</span><br /><strong className="capitalize">{order.paymentStatus}</strong></p>
                          <p><span className="text-nova-500">Fulfillment</span><br /><strong className="capitalize">{order.fulfillment}</strong></p>
                        </div>
                        <p className="mt-4 text-sm">
                          <span className="font-medium">Tracking: </span>
                          {order.tracking || 'Tracking information will appear here when available.'}
                        </p>
                        {order.history.length > 0 && (
                          <div className="mt-4 border-t border-nova-100 pt-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-nova-500">Latest update</p>
                            <p className="mt-1 text-sm">{order.history[order.history.length - 1].note}</p>
                          </div>
                        )}
                        <Link className="mt-4 inline-block text-sm font-semibold text-nova-900 underline underline-offset-4" to={`/order-confirmation?id=${encodeURIComponent(order.id)}`}>
                          View order details and tracking
                        </Link>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {currentTab === 'addresses' && (
              <div>
                <div className="mb-5">
                  <h2 className="text-xl font-semibold">Saved addresses</h2>
                  <p className="mt-1 text-sm text-nova-500">Keep delivery details ready for your next order.</p>
                </div>
                {addresses.length === 0 ? (
                  <p className="mb-5 rounded-lg bg-nova-50 p-4 text-sm text-nova-600">You have not saved an address yet.</p>
                ) : (
                  <div className="mb-6 grid gap-3 sm:grid-cols-2">
                    {addresses.map((saved) => (
                      <article key={saved.id} className="rounded-xl border border-nova-100 p-4">
                        <p className="font-semibold">{saved.data.fullName}</p>
                        <p className="mt-2 text-sm leading-6 text-nova-600">
                          {saved.data.address}<br />
                          {saved.data.city}, {saved.data.province} {saved.data.postalCode}<br />
                          {saved.data.country}<br />
                          {saved.data.phone}
                        </p>
                        <div className="mt-3 flex gap-4 text-sm">
                          <button type="button" className="font-medium underline underline-offset-4" onClick={() => { setAddress(saved.data); setEditId(saved.id); }}>
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            className="font-medium text-red-700 underline underline-offset-4"
                            onClick={() => void run(async () => {
                              await api(`/addresses/${encodeURIComponent(saved.id)}`, { method: 'DELETE' });
                              if (editId === saved.id) { setAddress(emptyAddress); setEditId(''); }
                              await refresh();
                            }, 'Address removed.')}
                          >
                            Remove
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                <form
                  className="grid gap-4 border-t border-nova-100 pt-6 sm:grid-cols-2"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const succeeded = await run(async () => {
                      await api(editId ? `/addresses/${encodeURIComponent(editId)}` : '/addresses', {
                        method: editId ? 'PUT' : 'POST',
                        body: address,
                      });
                      setAddress(emptyAddress);
                      setEditId('');
                      await refresh();
                    }, editId ? 'Address updated.' : 'Address saved.');
                    if (succeeded) setAddress(emptyAddress);
                  }}
                >
                  <h3 className="text-lg font-semibold sm:col-span-2">{editId ? 'Edit address' : 'Add an address'}</h3>
                  {addressFields.map(({ key, label, type = 'text' }) => (
                    <label className="block text-sm font-medium" key={key}>
                      {label}
                      <input
                        className="field"
                        type={type}
                        value={address[key]}
                        autoComplete={key === 'fullName' ? 'name' : key === 'email' ? 'email' : key === 'phone' ? 'tel' : undefined}
                        required
                        onChange={(event) => setAddress((current) => ({ ...current, [key]: event.target.value }))}
                      />
                    </label>
                  ))}
                  <div className="flex flex-wrap gap-3 sm:col-span-2">
                    <button className="btn-primary" disabled={busy}>{editId ? 'Update address' : 'Save address'}</button>
                    {editId && (
                      <button type="button" className="btn-secondary" onClick={() => { setEditId(''); setAddress(emptyAddress); }}>
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}

            {currentTab === 'payments' && (
              <div>
                <h2 className="text-xl font-semibold">Payment methods</h2>
                <p className="mt-2 text-sm leading-6 text-nova-600">
                  Cash on delivery is currently available. Online payments and saved cards are not enabled until a payment provider is configured.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
