import { auditSummary } from './audit.service.js';
import { listApprovals } from './approval.service.js';
import { getEnterpriseBilling } from './billing-governance.service.js';
import { getComplianceCenter } from './compliance.service.js';
import { listPolicies } from './policy.service.js';
import { listQuotas } from './quota.service.js';
import { listRiskEvents } from './risk.service.js';
import { getSecurityCenter } from './security-center.service.js';

export async function getGovernanceDashboard({ workspace }) {
  const [audit, approvals, policies, billing, compliance, quotas, risks, security] = await Promise.all([
    auditSummary({ workspace }),
    listApprovals({ query: { status: 'pending', limit: 20 }, workspace }),
    listPolicies({ query: { status: 'active', limit: 20 }, workspace }),
    getEnterpriseBilling({ workspace }),
    getComplianceCenter({ workspace }),
    listQuotas({ workspace }),
    listRiskEvents({ workspace }),
    getSecurityCenter({ workspace })
  ]);
  return { modules: ['governance_dashboard', 'policy_engine', 'approval_center', 'billing_center', 'audit_explorer', 'compliance_center', 'security_center', 'quota_manager', 'risk_dashboard', 'organization_health'], audit, approvals: approvals.approvals, policies: policies.policies, billing, compliance, quotas, risks, security, health: { status: risks.dashboard.critical ? 'attention' : 'healthy', riskScore: risks.events.reduce((sum, event) => sum + Number(event.riskScore || 0), 0) } };
}
export async function getGovernanceOverview(args) { return getGovernanceDashboard(args); }
