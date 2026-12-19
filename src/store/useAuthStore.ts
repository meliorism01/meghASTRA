import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EnterpriseRole } from '@/types/infrastructure';
import {
  AuthOrganizationRecord,
  AuthUserProfile,
  AuthWorkspaceRecord,
  meghastraAuthApi,
  SessionPayload,
} from '@/services/auth/meghastraAuthApi';

export const ENTERPRISE_ROLE_LABELS: Record<
  EnterpriseRole,
  { label: string; badgeTone: 'obsidian' | 'indigo' | 'emerald' | 'amber' | 'slate'; summary: string }
> = {
  SUPER_ADMIN: {
    label: 'Super Admin',
    badgeTone: 'obsidian',
    summary: 'Global platform governance, tenant audit, and full operational authority',
  },
  ORG_OWNER: {
    label: 'Organization Owner',
    badgeTone: 'obsidian',
    summary: 'Full organization, billing, RBAC, department, and cloud orchestration control',
  },
  ORG_ADMIN: {
    label: 'Organization Admin',
    badgeTone: 'indigo',
    summary: 'Manages workspaces, departments, team access, integrations, and approvals',
  },
  CLOUD_ARCHITECT: {
    label: 'Cloud Architect',
    badgeTone: 'indigo',
    summary: 'Designs topologies, runs simulations, configures IaC, and executes deployments',
  },
  DEVELOPER: {
    label: 'Developer',
    badgeTone: 'emerald',
    summary: 'Models workloads, monitors CI/CD & services, and requests deployment approvals',
  },
  FINANCE_MANAGER: {
    label: 'Finance Manager',
    badgeTone: 'amber',
    summary: 'Controls FinOps budgets, cost allocation, anomalies, and Reserved commitments',
  },
  VIEWER: {
    label: 'Viewer',
    badgeTone: 'slate',
    summary: 'Read-only visibility across dashboards, scenarios, and observability metrics',
  },
};

interface AuthState {
  isAuthenticated: boolean;
  user: AuthUserProfile | null;
  organization: AuthOrganizationRecord | null;
  orgWorkspaces: AuthWorkspaceRecord[];
  accessToken: string | null;
  accessTokenExpiresAt: number | null;
  refreshToken: string | null;
  lastTransferredCount: number;
  pendingTransferDraft: Record<string, unknown> | null;

  setPendingTransferDraft: (draft: Record<string, unknown> | null) => void;
  applySession: (session: SessionPayload) => void;
  loginWithCredentials: (
    email: string,
    password: string,
    includeTransferDraft?: boolean
  ) => Promise<SessionPayload>;
  registerAccount: (payload: {
    fullName: string;
    email: string;
    password: string;
    organizationName: string;
    role?: EnterpriseRole;
    includeTransferDraft?: boolean;
  }) => Promise<SessionPayload>;
  rotateRefreshToken: () => Promise<boolean>;
  logoutSession: () => Promise<void>;
  clearTransferBanner: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      user: null,
      organization: null,
      orgWorkspaces: [],
      accessToken: null,
      accessTokenExpiresAt: null,
      refreshToken: null,
      lastTransferredCount: 0,
      pendingTransferDraft: null,

      setPendingTransferDraft: (draft) => set({ pendingTransferDraft: draft }),

      applySession: (session) => {
        try {
          localStorage.setItem('cloudwise_auth_token', session.accessToken);
        } catch {
          // ignore
        }
        set({
          isAuthenticated: true,
          user: session.user,
          organization: session.organization,
          orgWorkspaces: session.workspaces || [],
          accessToken: session.accessToken,
          accessTokenExpiresAt: session.accessTokenExpiresAt,
          refreshToken: session.refreshToken,
          lastTransferredCount: session.transferredScenariosCount || 0,
          pendingTransferDraft: null,
        });
      },

      loginWithCredentials: async (email, password, includeTransferDraft = false) => {
        const draft = includeTransferDraft ? get().pendingTransferDraft : null;
        const session = await meghastraAuthApi.login({
          email,
          password,
          draftScenario: draft,
        });
        get().applySession(session);
        return session;
      },

      registerAccount: async ({
        fullName,
        email,
        password,
        organizationName,
        role,
        includeTransferDraft = true,
      }) => {
        const draft = includeTransferDraft ? get().pendingTransferDraft : null;
        const session = await meghastraAuthApi.register({
          fullName,
          email,
          password,
          organizationName,
          role,
          draftScenario: draft,
        });
        get().applySession(session);
        return session;
      },

      rotateRefreshToken: async () => {
        const rt = get().refreshToken;
        if (!rt) {
          await get().logoutSession();
          return false;
        }
        try {
          const rotated = await meghastraAuthApi.refresh(rt);
          get().applySession(rotated);
          return true;
        } catch {
          await get().logoutSession();
          return false;
        }
      },

      logoutSession: async () => {
        const rt = get().refreshToken;
        try {
          localStorage.removeItem('cloudwise_auth_token');
        } catch {
          // ignore
        }
        set({
          isAuthenticated: false,
          user: null,
          organization: null,
          orgWorkspaces: [],
          accessToken: null,
          accessTokenExpiresAt: null,
          refreshToken: null,
          lastTransferredCount: 0,
        });
        if (rt) {
          try {
            await meghastraAuthApi.logout(rt);
          } catch {
            // ignore network errors on logout
          }
        }
      },

      clearTransferBanner: () => set({ lastTransferredCount: 0 }),
    }),
    {
      name: 'meghastra-auth-session-v2',
    }
  )
);
