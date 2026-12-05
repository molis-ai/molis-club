import type {
  TenantCreateRequest,
  PlatformTenantView,
  PlatformTenantViewPage,
  PlatformVersionRequest,
  AuditEventPage,
} from '../../lib/account/contracts/types';
type Call = <T>(
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
  method?: 'PATCH',
) => Promise<T>;
const part = encodeURIComponent;
const page = (cursor?: string | null) =>
  '?limit=100' + (cursor ? '&cursor=' + part(cursor) : '');
export function createPlatformAccount(call: Call) {
  const tenant = (id: string) => '/platform/tenants/' + part(id);
  const write = <T>(path: string, body: unknown) =>
    call<T>(path, body, { 'Idempotency-Key': crypto.randomUUID() });
  return {
    platformTenants: (cursor?: string | null) =>
      call<PlatformTenantViewPage>('/platform/tenants' + page(cursor)),
    platformTenant: (id: string) => call<PlatformTenantView>(tenant(id)),
    createTenant: (body: TenantCreateRequest) =>
      write<PlatformTenantView>('/platform/tenants', body),
    tenantStatus: (
      id: string,
      action: 'disable' | 'enable',
      body: PlatformVersionRequest,
    ) => write<PlatformTenantView>(tenant(id) + '/' + action, body),
    platformAudit: (cursor?: string | null) =>
      call<AuditEventPage>('/platform/audit-events' + page(cursor)),
  };
}
