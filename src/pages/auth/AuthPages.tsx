import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { SoundFieldCanvas } from '@/components/common/SoundFieldCanvas';
import { EyebrowPill, NoticeBanner, StatusPill, WaveformGlyph } from '@/components/common/UIPrimitives';
import { TemplateBackground } from '@/components/layout/TemplateBackground';
import { meghastraAuthApi } from '@/services/auth/meghastraAuthApi';
import { ENTERPRISE_ROLE_LABELS, useAuthStore } from '@/store/useAuthStore';
import { EnterpriseRole } from '@/types/infrastructure';

const ABES_DEMO_ACCOUNTS: Array<{
  role: EnterpriseRole;
  email: string;
  title: string;
}> = [
  { role: 'ORG_OWNER', email: 'owner@abes-demo.meghastra.local', title: 'Org Owner (Full Access)' },
  { role: 'CLOUD_ARCHITECT', email: 'architect@abes-demo.meghastra.local', title: 'Cloud Architect' },
  { role: 'ORG_ADMIN', email: 'admin@abes-demo.meghastra.local', title: 'Organization Admin' },
  { role: 'DEVELOPER', email: 'developer@abes-demo.meghastra.local', title: 'Developer' },
  { role: 'FINANCE_MANAGER', email: 'finops@abes-demo.meghastra.local', title: 'Finance Manager' },
  { role: 'VIEWER', email: 'viewer@abes-demo.meghastra.local', title: 'Viewer (Read-Only)' },
  { role: 'SUPER_ADMIN', email: 'superadmin@abes-demo.meghastra.local', title: 'Super Admin' },
];

function AuthHeaderBar() {
  return (
    <header className="max-w-5xl mx-auto ut-nav-pill-light h-[54px] px-5 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2">
        <WaveformGlyph colorClass="bg-[#0A2540]" size="sm" />
        <span className="font-display font-semibold text-[15px] tracking-[-0.03em] text-[#0A2540]">
          meghastra
        </span>
      </Link>
      <div className="flex items-center gap-2 text-xs">
        <Link to="/" className="text-[#425466] hover:text-[#0A2540] px-2.5 py-1 font-medium inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Dual-Entry Home
        </Link>
        <Link
          to="/calculator"
          className="cw-btn-secondary px-3.5 py-1.5 font-semibold inline-flex items-center gap-1.5"
        >
          <Calculator className="w-3.5 h-3.5 text-[#2459C9]" /> Public Calculator
        </Link>
      </div>
    </header>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginWithCredentials, pendingTransferDraft } = useAuthStore();

  const redirectTarget =
    searchParams.get('redirect') || '/platform/overview/command-center';
  const [email, setEmail] = useState('owner@abes-demo.meghastra.local');
  const [password, setPassword] = useState('Demo@Meghastra2026!');
  const [claimCalculatorData, setClaimCalculatorData] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await loginWithCredentials(email, password, claimCalculatorData);
      navigate(redirectTarget, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen text-[#0A2540] p-4 sm:p-6 space-y-6">
      <TemplateBackground />
      <AuthHeaderBar />

      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch relative z-10">
        {/* Left Enterprise Showcase */}
        <div className="lg:col-span-6 rounded-[26px] ut-hero-sky p-7 sm:p-9 text-white flex flex-col justify-between gap-6 relative overflow-hidden">
          <SoundFieldCanvas
            clear={0.62}
            step={15}
            speed={0.75}
            className="absolute inset-0 w-full h-full opacity-85"
          />
          <div className="relative z-10 space-y-4">
            <EyebrowPill variant="dark" label="Journey B · Enterprise Cloud Workspace" />
            <h1 className="text-2xl sm:text-4xl font-semibold font-display !text-white tracking-[-0.03em] leading-tight">
              Enter MEGHASTRA Platform
            </h1>
            <p className="text-xs sm:text-sm text-[#E4F2FF]/90 leading-relaxed">
              Authenticate to access interactive React Flow architecture design, OpenTofu provisioning, human approval workflows, FinOps budgets, CI/CD intelligence, and organization ERP governance.
            </p>
          </div>

          {/* ABES Fictional Demo Role Selector */}
          <div className="relative z-10 rounded-2xl bg-[#091536]/80 backdrop-blur-md border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-[#7DB8FF] font-semibold">
                ABES FICTIONAL DEMO CREDENTIALS (7 ROLES)
              </span>
              <span className="text-[#9CC7FF]">Click to auto-fill</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {ABES_DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Demo@Meghastra2026!');
                  }}
                  className={`text-left px-2.5 py-1.5 rounded-xl border transition-all ${
                    email === acc.email
                      ? 'bg-white text-[#0A2540] border-white font-semibold'
                      : 'bg-white/[0.06] text-[#DCE8FA] border-white/10 hover:bg-white/[0.12]'
                  }`}
                >
                  <div className="truncate">{acc.title}</div>
                  <div className="text-[9.5px] font-mono opacity-75 truncate">{acc.email}</div>
                </button>
              ))}
            </div>
            <p className="text-[10.5px] text-[#9BB0D0] leading-snug">
              Disclaimer: Fictional demonstration organization &amp; synthetic credentials for testing RBAC and multi-tenancy—not affiliated with any official institution.
            </p>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="lg:col-span-6 cw-card rounded-[26px] p-7 sm:p-9 flex flex-col justify-between gap-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold font-display text-[#0A2540]">
                Sign in to your workspace
              </h2>
              <p className="text-xs text-[#5C6B80] mt-1">
                Protected by BCrypt password hashing, HS256 JWTs, and rotating refresh tokens.
              </p>
            </div>

            {error && (
              <NoticeBanner title="Authentication Failed" tone="warning">
                {error}
              </NoticeBanner>
            )}

            {pendingTransferDraft && (
              <div className="rounded-2xl bg-[#EAF4FF] border border-[#CFE8FF] p-3.5 text-xs space-y-1">
                <div className="font-semibold text-[#2459C9] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Pending Calculator Workload Ready
                </div>
                <p className="text-[#0A2540]">
                  <strong>{String(pendingTransferDraft.name || 'Calculator Scenario')}</strong> will be imported into your workspace upon login.
                </p>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#0A2540] mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-[#0A2540]">Password</label>
                  <Link
                    to="/auth/forgot-password"
                    className="text-[#2459C9] font-semibold hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl font-mono"
                />
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={claimCalculatorData}
                  onChange={(e) => setClaimCalculatorData(e.target.checked)}
                  className="accent-[#2459C9]"
                />
                <span className="text-[#425466]">
                  Claim any anonymous scenarios saved in this browser’s Public Calculator
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full cw-btn-primary py-3 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{busy ? 'Authenticating...' : 'Login to MEGHASTRA Platform'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#5C6B80]">New organization or engineering team?</span>
            <Link to="/auth/register" className="font-semibold text-[#2459C9] hover:underline">
              Create MEGHASTRA Account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { registerAccount, pendingTransferDraft } = useAuthStore();

  const fromTransfer = searchParams.get('transfer') === '1' || Boolean(pendingTransferDraft);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [role, setRole] = useState<EnterpriseRole>('ORG_OWNER');
  const [password, setPassword] = useState('');
  const [transferAnonymous, setTransferAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await registerAccount({
        fullName,
        email,
        password,
        organizationName,
        role,
        includeTransferDraft: transferAnonymous,
      });
      navigate('/platform/overview/command-center', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen text-[#0A2540] p-4 sm:p-6 space-y-6">
      <TemplateBackground />
      <AuthHeaderBar />

      <div className="max-w-3xl mx-auto cw-card rounded-[26px] p-7 sm:p-10 space-y-6 relative z-10">
        <div className="space-y-2">
          <EyebrowPill
            label={
              fromTransfer
                ? 'Seamless Calculator-to-Platform Upgrade'
                : 'Create Enterprise Organization & Workspace'
            }
          />
          <h1 className="text-2xl sm:text-3xl font-semibold font-display text-[#0A2540]">
            Create your MEGHASTRA Platform workspace
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6B80]">
            Provisions an isolated multi-tenant organization, primary cloud workspace, and transfers your calculated scenarios without losing any entered data.
          </p>
        </div>

        {fromTransfer && (
          <div className="rounded-2xl bg-[#ECFDF5] border border-[#9FE6D8] p-4 text-xs text-[#065F46] flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">
                Calculator Workload &amp; Anonymous Scenarios Queued for Transfer
              </div>
              <p className="mt-0.5">
                {pendingTransferDraft
                  ? `Active draft "${String(pendingTransferDraft.name)}" plus any saved scenarios bound to your browser key will be bound to your new workspace.`
                  : 'All saved scenarios from your Public Calculator session will be transferred into your new workspace.'}
              </p>
            </div>
          </div>
        )}

        {error && (
          <NoticeBanner title="Registration Error" tone="warning">
            {error}
          </NoticeBanner>
        )}

        <form onSubmit={handleRegister} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Full Name *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Manik Mehra"
                className="w-full px-3.5 py-2.5 border rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Work Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.io"
                className="w-full px-3.5 py-2.5 border rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                Organization / Company Name *
              </label>
              <input
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g., Horizon Cloud FinTech"
                className="w-full px-3.5 py-2.5 border rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Initial Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as EnterpriseRole)}
                className="w-full px-3.5 py-2.5 border rounded-xl"
              >
                {(
                  [
                    'ORG_OWNER',
                    'ORG_ADMIN',
                    'CLOUD_ARCHITECT',
                    'DEVELOPER',
                    'FINANCE_MANAGER',
                  ] as EnterpriseRole[]
                ).map((r) => (
                  <option key={r} value={r}>
                    {ENTERPRISE_ROLE_LABELS[r].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Password (minimum 8 characters, BCrypt hashed) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-3.5 py-2.5 border rounded-xl font-mono"
            />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={transferAnonymous}
              onChange={(e) => setTransferAnonymous(e.target.checked)}
              className="accent-[#2459C9]"
            />
            <span className="font-medium text-[#0A2540]">
              Transfer my calculated workload, architecture &amp; anonymous saved scenarios into this workspace
            </span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full cw-btn-cobalt py-3 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{busy ? 'Creating Workspace & Transferring Data...' : 'Create Account & Enter Platform'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#EEF2F7] flex items-center justify-between text-xs">
          <span className="text-[#5C6B80]">Already have a MEGHASTRA account?</span>
          <Link to="/auth/login" className="font-semibold text-[#2459C9] hover:underline">
            Sign in instead →
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ForgotAndResetPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('developer@abes-demo.meghastra.local');
  const [issuedToken, setIssuedToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await meghastraAuthApi.forgotPassword(email);
      setStatusMsg(res.message);
      if (res.demoResetToken) {
        setIssuedToken(res.demoResetToken);
        setResetToken(res.demoResetToken);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to request password reset.');
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await meghastraAuthApi.resetPassword(resetToken, newPassword);
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    }
  };

  return (
    <div className="relative min-h-screen text-[#0A2540] p-4 sm:p-6 space-y-6">
      <TemplateBackground />
      <AuthHeaderBar />

      <div className="max-w-xl mx-auto cw-card rounded-[26px] p-7 sm:p-9 space-y-5 relative z-10">
        <div className="space-y-1.5">
          <EyebrowPill label="Account Recovery · Time-Limited Token" />
          <h1 className="text-2xl font-semibold font-display text-[#0A2540]">
            Forgot &amp; Reset Password
          </h1>
          <p className="text-xs text-[#5C6B80]">
            Generates a single-use SHA-256 hashed reset token (30-minute TTL) and revokes active refresh sessions upon password change.
          </p>
        </div>

        {error && (
          <NoticeBanner title="Reset Error" tone="warning">
            {error}
          </NoticeBanner>
        )}
        {statusMsg && (
          <NoticeBanner title="Reset Token Generated" tone="info">
            {statusMsg}
            {issuedToken && (
              <div className="mt-1.5 font-mono text-[11px] text-[#0A2540]">
                Local Sandbox Preview Token (auto-filled below): <strong>{issuedToken}</strong>
              </div>
            )}
          </NoticeBanner>
        )}

        {done ? (
          <div className="space-y-4">
            <NoticeBanner title="Password Updated Successfully" tone="success">
              Your BCrypt password hash has been updated and previous refresh tokens have been invalidated.
            </NoticeBanner>
            <button
              onClick={() => navigate('/auth/login')}
              className="w-full cw-btn-primary py-2.5 text-xs font-semibold"
            >
              Return to Platform Login →
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleRequestToken} className="space-y-3 text-xs">
              <label className="block font-semibold text-[#0A2540]">
                1. Request Password Reset Token
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-3.5 py-2 border rounded-xl"
                />
                <button type="submit" className="cw-btn-secondary px-4 py-2 font-semibold">
                  Generate Token
                </button>
              </div>
            </form>

            <form
              onSubmit={handleConfirmReset}
              className="pt-4 border-t border-[#EEF2F7] space-y-3 text-xs"
            >
              <div className="font-semibold text-[#0A2540]">2. Confirm New Password</div>
              <input
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset token"
                className="w-full px-3.5 py-2 border rounded-xl font-mono"
              />
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="w-full px-3.5 py-2 border rounded-xl font-mono"
              />
              <button
                type="submit"
                className="w-full cw-btn-primary py-2.5 font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" /> Reset Password
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
