export interface ApiMeta {
  request_id?: string
  page?: number
  limit?: number
  total?: number
  total_pages?: number
}

export interface ApiEnvelope<T> {
  success: boolean
  data: T
  meta?: ApiMeta
}

export interface AdminUser {
  id: string
  email: string
  name: string
  role: 'superadmin' | 'operator' | 'viewer'
  is_active: boolean
  login_otp_enabled?: boolean
  smtp_configured?: boolean
  last_login_at?: string | null
  created_at?: string
}

export interface LoginTokenResponse {
  requires_otp?: false
  access_token: string
  refresh_token: string
  admin: AdminUser
}

export interface LoginOtpChallengeResponse {
  requires_otp: true
  challenge_token: string
  email_masked: string
  expires_in: number
  resend_cooldown: number
  delivery_mode: 'smtp' | 'console'
  dev_otp_code?: string
}

export type LoginResponse = LoginTokenResponse | LoginOtpChallengeResponse

export interface ServiceItem {
  id: string
  code: string
  name: string
  description?: string | null
  internal_url: string
  db_prefix: string
  default_system_username: string
  default_pool_max: number
  default_cluster_id?: string | null
  migrate_timeout_ms: number
  seed_timeout_ms: number
  default_timeout_ms: number
  metadata: Record<string, unknown>
  status: 'active' | 'maintenance' | 'disabled'
  is_default: boolean
  has_custom_internal_api_key?: boolean
  has_custom_provisioning_key?: boolean
  tenant_count?: number
  plan_count?: number
  created_at: string
  updated_at?: string
}

export interface DbCluster {
  id: string
  name: string
  host: string
  port: number
  pooler_host?: string | null
  pooler_port?: number | null
  admin_secret_ref?: string | null
  admin_username?: string | null
  admin_database?: string | null
  use_ssl?: boolean
  has_stored_credentials?: boolean
  max_tenants: number
  tenant_count: number
  status: 'active' | 'full' | 'maintenance' | 'disabled'
  is_default: boolean
  created_at: string
}

export interface Plan {
  id: string
  service_id: string
  service_code?: string
  service_name?: string
  code: string
  name: string
  max_users?: number | null
  limits: Record<string, unknown>
  features: Record<string, unknown>
  price_monthly: string | number
  is_active: boolean
  is_default: boolean
  created_at: string
}

export interface ClientItem {
  id: string
  client_code: string
  name: string
  legal_name?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  tax_id?: string | null
  status: 'active' | 'suspended' | 'deleted'
  status_reason?: string | null
  settings: Record<string, unknown>
  service_count?: number
  services?: TenantServiceConfig[]
  recent_jobs?: ProvisioningJob[]
  created_at: string
}

export interface TenantServiceConfig {
  id: string
  client_id: string
  service_id: string
  service_code: string
  service_name: string
  internal_url?: string
  cluster_id: string
  cluster_name?: string
  cluster_host?: string
  cluster_port?: number
  status: string
  status_reason?: string | null
  db_name: string
  db_owner_username: string
  db_app_username: string
  system_user_username: string
  schema_version?: string | null
  pool_max: number
  subscription_status?: string | null
  plan_code?: string | null
  plan_name?: string | null
  provisioned_at?: string | null
  password_rotated_at?: string | null
  created_at: string
}

export interface ProvisioningStep {
  id: string
  job_id: string
  step_order: number
  step_name: string
  executor: string
  status: string
  attempt: number
  message?: string | null
  error_message?: string | null
  http_status?: number | null
  response_body?: unknown
  started_at?: string | null
  finished_at?: string | null
}

export interface ProvisioningJob {
  id: string
  client_id: string
  client_code?: string
  client_name?: string
  service_id: string
  service_code?: string
  service_name?: string
  type: string
  status: string
  mode: string
  failed_step?: string | null
  error_message?: string | null
  worker_id?: string | null
  attempt: number
  queued_at: string
  started_at?: string | null
  finished_at?: string | null
  steps?: ProvisioningStep[]
}

export interface MigrationRollout {
  id: string
  service_id: string
  service_code?: string
  service_name?: string
  target_version: string
  total_tenants: number
  success_count: number
  failed_count: number
  status: string
  created_at: string
  finished_at?: string | null
}
