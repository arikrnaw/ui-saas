import { apiClient } from '@/lib/axios'
import type {
  AdminUser,
  ApiEnvelope,
  ClientItem,
  DbCluster,
  LoginResponse,
  LoginTokenResponse,
  MigrationRollout,
  Plan,
  ProvisioningJob,
  ServiceItem,
  TenantServiceConfig,
} from '@/types/api'

export const authApi = {
  login: async (body: { email: string; password: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<LoginResponse>>('/auth/login', body)
    return data.data
  },
  verifyOtp: async (body: { challenge_token: string; code: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<LoginTokenResponse>>('/auth/verify-otp', body)
    return data.data
  },
  resendOtp: async (body: { challenge_token: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<{
      sent: boolean
      email_masked: string
      expires_in: number
      resend_cooldown: number
      delivery_mode: 'smtp' | 'console'
      dev_otp_code?: string
    }>>('/auth/resend-otp', body)
    return data.data
  },
  logout: async (refreshToken: string) => {
    await apiClient.post('/auth/logout', { refresh_token: refreshToken })
  },
  me: async () => {
    const { data } = await apiClient.get<ApiEnvelope<AdminUser>>('/auth/me')
    return data.data
  },
  updateMe: async (body: { name?: string; email?: string; login_otp_enabled?: boolean }) => {
    const { data } = await apiClient.patch<ApiEnvelope<AdminUser>>('/auth/me', body)
    return data.data
  },
  changePassword: async (body: { current_password: string; new_password: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<{ changed: boolean }>>('/auth/change-password', body)
    return data.data
  },
}

export interface ServiceControlSettings {
  maintenance_mode: {
    enabled: boolean
    message: string
  }
  announcement: {
    enabled: boolean
    level: 'info' | 'warning' | 'danger'
    title: string
    message: string
  }
  feature_flags: {
    registration_enabled: boolean
    google_oauth_enabled: boolean
    ai_chat_enabled: boolean
    whatsapp_bot_enabled: boolean
    web_push_enabled: boolean
  }
}

export interface ServicePresenceSnapshot {
  total_connections: number
  online_users_count: number
  guest_connections: number
  users: Array<{
    user_id: string
    email: string
    full_name: string
    devices: string[]
    tabs: number
    ip: string
    connected_at: string
  }>
}

export interface ServiceLiveMonitorData {
  _proxy_latency_ms?: number
  presence?: ServicePresenceSnapshot
  service: {
    name: string
    env: string
    timezone: string
    server_time: string
    hostname: string
    cpu_load_1m: number
    started_at: string
    uptime_seconds: number
    node_version: string
    pid: number
    memory_mb: { rss: number; heap_used: number; heap_total: number }
    totals: { requests: number; errors_4xx: number; errors_5xx: number; avg_latency_ms: number }
    rpm_series: Array<{ minute: string; requests: number; errors: number; avg_ms: number }>
    recent_requests: Array<{
      timestamp: string
      request_id: string | null
      method: string
      path: string
      status: number
      duration_ms: number
      ip: string | null
    }>
    recent_errors: Array<{
      timestamp: string
      request_id: string | null
      method: string
      path: string
      status: number
      duration_ms: number
      ip: string | null
    }>
  }
  dependencies: {
    postgres: { status: string; latency_ms?: number; database?: string; size?: string; active_connections?: number; error?: string }
    waha: { status: string; latency_ms?: number; session?: string; session_status?: string; me_id?: string | null; me_name?: string | null; error?: string }
    storage: { status: string; enabled?: boolean; endpoint?: string; bucket?: string | null; latency_ms?: number; error?: string }
    web_push: { status: string; configured: boolean; devices: number }
    ai: { primary_provider: string; allow_server_key: boolean; server_gemini_ready: boolean; server_openai_ready: boolean }
  }
  metrics: {
    total_users: number
    active_users: number
    suspended_users: number
    total_households: number
    total_transactions: number
    transactions_today: number
    wa_messages_today: number
    push_devices: number
    unread_notifications: number
  }
  settings: ServiceControlSettings
}

export interface ServiceControlUser {
  id: string
  email: string
  full_name: string
  whatsapp_phone: string | null
  is_active: boolean
  last_login_at: string | null
  created_at: string
  household_count: number
  transaction_count: number
  push_device_count: number
}

export interface ServiceControlHousehold {
  id: string
  name: string
  base_currency: string
  whatsapp_group_id: string | null
  created_at: string
  owner_name: string | null
  owner_email: string | null
  member_count: number
  wallet_count: number
  transaction_count: number
  total_balance: number
}

export const servicesApi = {
  list: async (params?: Record<string, unknown>) => {
    const { data } = await apiClient.get<ApiEnvelope<ServiceItem[]>>('/services', { params })
    return data
  },
  detail: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<ServiceItem>>(`/services/${id}`)
    return data.data
  },
  create: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<ServiceItem>>('/services', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<ServiceItem>>(`/services/${id}`, body)
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/services/${id}`)
    return data.data
  },
  testConnection: async (id: string) => {
    const { data } = await apiClient.post<ApiEnvelope<{ ok: boolean; latency_ms: number; error?: { message: string }; migrations?: { latest_version?: string } }>>(`/services/${id}/test-connection`)
    return data.data
  },
  monitorLive: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<ServiceLiveMonitorData>>(`/services/${id}/monitor/live`)
    return data.data
  },
  updateControlSettings: async (id: string, body: Partial<ServiceControlSettings>) => {
    const { data } = await apiClient.patch<ApiEnvelope<ServiceControlSettings>>(`/services/${id}/control/settings`, body)
    return data.data
  },
  listControlUsers: async (id: string, params?: { search?: string; status?: string; page?: number; limit?: number }) => {
    const { data } = await apiClient.get<
      ApiEnvelope<{ items: ServiceControlUser[]; meta: { page: number; limit: number; total: number; total_pages: number } }>
    >(`/services/${id}/control/users`, { params })
    return data.data
  },
  updateControlUserStatus: async (id: string, userId: string, is_active: boolean) => {
    const { data } = await apiClient.patch<ApiEnvelope<{ id: string; is_active: boolean; sessions_revoked: boolean }>>(
      `/services/${id}/control/users/${userId}/status`,
      { is_active },
    )
    return data.data
  },
  forceLogoutControlUser: async (id: string, userId: string) => {
    const { data } = await apiClient.post<ApiEnvelope<{ id: string; revoked_tokens: number }>>(
      `/services/${id}/control/users/${userId}/force-logout`,
    )
    return data.data
  },
  listControlHouseholds: async (id: string, params?: { search?: string }) => {
    const { data } = await apiClient.get<ApiEnvelope<{ items: ServiceControlHousehold[] }>>(
      `/services/${id}/control/households`,
      { params },
    )
    return data.data
  },
  runControlMigrations: async (id: string) => {
    const { data } = await apiClient.post<
      ApiEnvelope<{ batch: number; executed: string[]; applied_count: number; pending_count: number }>
    >(`/services/${id}/control/migrations/run`)
    return data.data
  },
  sendControlBroadcast: async (
    id: string,
    body: { title: string; message: string; severity: 'info' | 'warning' | 'danger' | 'success'; send_push: boolean; send_whatsapp: boolean; action_url?: string },
  ) => {
    const { data } = await apiClient.post<
      ApiEnvelope<{ households_notified: number; push_delivered: number; whatsapp_delivered: number }>
    >(`/services/${id}/control/broadcast`, body)
    return data.data
  },
  runControlScheduler: async (id: string) => {
    const { data } = await apiClient.post<ApiEnvelope<{ ran_at: string }>>(`/services/${id}/control/scheduler/run`)
    return data.data
  },
}

export const clustersApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const { data } = await apiClient.post<ApiEnvelope<DbCluster[]>>('/clusters/list', body)
    return data
  },
  create: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<DbCluster>>('/clusters', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<DbCluster>>(`/clusters/${id}`, body)
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/clusters/${id}`)
    return data.data
  },
  testConnection: async (id: string) => {
    const { data } = await apiClient.post<ApiEnvelope<{ ok: boolean; latency_ms?: number; message?: string; error?: string }>>(`/clusters/${id}/test-connection`)
    return data.data
  },
}

export const plansApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const { data } = await apiClient.post<ApiEnvelope<Plan[]>>('/plans/list', body)
    return data
  },
  create: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<Plan>>('/plans', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<Plan>>(`/plans/${id}`, body)
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/plans/${id}`)
    return data.data
  },
}

export const clientsApi = {
  list: async (body: Record<string, unknown> = { page: 1, limit: 50 }) => {
    const { data } = await apiClient.post<ApiEnvelope<ClientItem[]>>('/clients/list', body)
    return data
  },
  detail: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<ClientItem>>(`/clients/${id}`)
    return data.data
  },
  create: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<{ client: ClientItem; services: unknown[] }>>('/clients', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<ClientItem>>(`/clients/${id}`, body)
    return data.data
  },
  updateStatus: async (id: string, body: { status: 'active' | 'suspended'; reason?: string }) => {
    const { data } = await apiClient.patch<ApiEnvelope<ClientItem>>(`/clients/${id}/status`, body)
    return data.data
  },
  attachService: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<TenantServiceConfig & { job_id: string }>>(`/clients/${id}/services`, body)
    return data.data
  },
  updateServiceStatus: async (clientId: string, serviceId: string, body: { status: 'active' | 'suspended'; reason?: string }) => {
    const { data } = await apiClient.patch(`/clients/${clientId}/services/${serviceId}/status`, body)
    return data.data
  },
  rotatePassword: async (clientId: string, serviceId: string) => {
    const { data } = await apiClient.post(`/clients/${clientId}/services/${serviceId}/rotate-db-password`)
    return data.data
  },
  repairPermissions: async (clientId: string, serviceId: string) => {
    const { data } = await apiClient.post(`/clients/${clientId}/services/${serviceId}/repair-permissions`)
    return data.data
  },
  moveTenant: async (clientId: string, serviceId: string, body: { target_cluster_id: string; confirm_client_code: string }) => {
    const { data } = await apiClient.post(`/clients/${clientId}/services/${serviceId}/move`, body)
    return data.data
  },
  revealSystemUser: async (clientId: string, serviceId: string) => {
    const { data } = await apiClient.post<ApiEnvelope<{ username: string; password: string; client_code: string; service_code: string }>>(`/clients/${clientId}/services/${serviceId}/reveal-system-user`)
    return data.data
  },
  resetSystemUser: async (clientId: string, serviceId: string) => {
    const { data } = await apiClient.post(`/clients/${clientId}/services/${serviceId}/reset-system-user`)
    return data.data
  },
  deprovision: async (clientId: string, serviceId: string, body: { confirm_client_code: string; backup: boolean }) => {
    const { data } = await apiClient.post(`/clients/${clientId}/services/${serviceId}/deprovision`, body)
    return data.data
  },
}

export const provisioningApi = {
  list: async (body: Record<string, unknown> = { page: 1, limit: 30 }) => {
    const { data } = await apiClient.post<ApiEnvelope<ProvisioningJob[]>>('/provisioning-jobs/list', body)
    return data
  },
  detail: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<ProvisioningJob>>(`/provisioning-jobs/${id}`)
    return data.data
  },
  retry: async (id: string) => {
    const { data } = await apiClient.post(`/provisioning-jobs/${id}/retry`)
    return data.data
  },
  cleanupAndRerun: async (id: string) => {
    const { data } = await apiClient.post(`/provisioning-jobs/${id}/cleanup-and-rerun`)
    return data.data
  },
}

export const migrationsApi = {
  status: async (params?: { service_id?: string; service_code?: string }) => {
    const { data } = await apiClient.get<ApiEnvelope<{ services?: Array<{ service: { id: string; code: string; name: string }; service_api: { latest_version?: string; error?: unknown }; tenants_by_schema_version: Array<{ schema_version: string | null; tenants: number }> }> }>>('/migrations/status', { params })
    return data.data
  },
  rollouts: async (body: Record<string, unknown> = { page: 1, limit: 20 }) => {
    const { data } = await apiClient.post<ApiEnvelope<MigrationRollout[]>>('/migrations/rollouts', body)
    return data
  },
  rollout: async (body: { service_code?: string; service_id?: string; target?: string }) => {
    const { data } = await apiClient.post('/migrations/rollout', body)
    return data.data
  },
  retryFailed: async (id: string) => {
    const { data } = await apiClient.post(`/migrations/rollouts/${id}/retry-failed`)
    return data.data
  },
}

export const adminUsersApi = {
  list: async (body: Record<string, unknown> = { page: 1, limit: 50 }) => {
    const { data } = await apiClient.post<ApiEnvelope<AdminUser[]>>('/admin-users/list', body)
    return data
  },
  create: async (body: { email: string; name: string; password: string; role: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<AdminUser>>('/admin-users', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<AdminUser>>(`/admin-users/${id}`, body)
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/admin-users/${id}`)
    return data.data
  },
}

export interface BackupAvailableDatabase {
  name: string
  size_pretty: string
  size_bytes: number
}

export type BackupFrequency = 'daily' | 'weekly' | 'monthly'

export interface BackupConfigData {
  enabled: boolean
  schedule_frequency: BackupFrequency
  schedule_day: number
  schedule_day_of_month: number
  schedule_hour: number
  schedule_minute: number
  timezone: string
  schedule_label: string | null
  databases: string[]
  retention_count: number
  last_run_at: string | null
  last_scheduled_key: string | null
  is_running: boolean
  gdrive: {
    connected: boolean
    email: string | null
    folder_id: string | null
    folder_name: string
    folder_url: string | null
    client_id: string
    has_client_secret: boolean
    using_env_credentials: boolean
    oauth_ready: boolean
    redirect_uri: string
    suggested_redirect_uri: string
  }
  whatsapp: {
    enabled: boolean
    waha_url: string
    effective_waha_url: string
    has_api_key: boolean
    session: string
    target_chat_id: string
    ready: boolean
  }
  available_databases: BackupAvailableDatabase[]
  stats: {
    success_count: number
    failed_count: number
    running_count: number
    total_bytes: number
  }
}

export interface BackupRunItem {
  id: string
  batch_id: string
  database_name: string
  trigger_type: 'manual' | 'scheduled'
  triggered_by: string | null
  triggered_by_email: string | null
  triggered_by_name: string | null
  status: 'running' | 'success' | 'failed'
  file_name: string | null
  file_size_bytes: number | null
  drive_file_id: string | null
  drive_web_url: string | null
  pruned_count: number
  error_message: string | null
  started_at: string
  finished_at: string | null
  duration_ms: number | null
}

export const backupsApi = {
  getConfig: async () => {
    const { data } = await apiClient.get<ApiEnvelope<BackupConfigData>>('/backups/config')
    return data.data
  },
  updateConfig: async (body: {
    enabled?: boolean
    schedule_frequency?: BackupFrequency
    schedule_day?: number
    schedule_day_of_month?: number
    schedule_hour?: number
    schedule_minute?: number
    databases?: string[]
    retention_count?: number
    gdrive_folder_name?: string
    gdrive_folder_id?: string | null
    gdrive_client_id?: string | null
    gdrive_client_secret?: string | null
    gdrive_redirect_uri?: string | null
    wa_notify_enabled?: boolean
    wa_waha_url?: string | null
    wa_waha_api_key?: string | null
    wa_waha_session?: string | null
    wa_target_chat_id?: string | null
  }) => {
    const { data } = await apiClient.patch<ApiEnvelope<BackupConfigData>>('/backups/config', body)
    return data.data
  },
  getGoogleAuthUrl: async (returnTo: string) => {
    const { data } = await apiClient.get<ApiEnvelope<{ auth_url: string; redirect_uri: string }>>(
      '/backups/google/auth-url',
      { params: { return_to: returnTo } },
    )
    return data.data
  },
  disconnectGoogle: async () => {
    const { data } = await apiClient.post<ApiEnvelope<BackupConfigData>>('/backups/google/disconnect')
    return data.data
  },
  testWhatsapp: async () => {
    const { data } = await apiClient.post<ApiEnvelope<{
      sent: boolean
      chat_id: string
      session: string
    }>>('/backups/whatsapp/test')
    return data.data
  },
  triggerRun: async (database?: string) => {
    const { data } = await apiClient.post<ApiEnvelope<{
      batch_id: string
      databases: string[]
      status: string
      message: string
    }>>('/backups/run', database ? { database } : {})
    return data.data
  },
  listRuns: async (params?: { page?: number; limit?: number; database?: string; status?: string }) => {
    const { data } = await apiClient.get<ApiEnvelope<BackupRunItem[]>>('/backups/runs', { params })
    return data
  },
  deleteRun: async (id: string, deleteFromDrive = false) => {
    const { data } = await apiClient.delete<ApiEnvelope<{
      id: string
      deleted: boolean
      deleted_from_drive: boolean
    }>>(`/backups/runs/${id}`, { params: { delete_from_drive: deleteFromDrive } })
    return data.data
  },
}

export interface DeploymentEvent {
  id: string
  run_id: string | null
  service_code: string
  repo: string
  component: 'api' | 'ui' | 'worker'
  status: 'building' | 'success' | 'failed'
  branch: string
  commit_sha: string | null
  commit_message: string | null
  actor: string | null
  run_url: string | null
  error_message: string | null
  started_at: string
  finished_at: string | null
  duration_ms: number | null
}

export const deploymentsApi = {
  list: async (params?: { service_code?: string; repo?: string; limit?: number }) => {
    const { data } = await apiClient.get<ApiEnvelope<{
      active_builds: DeploymentEvent[]
      items: DeploymentEvent[]
    }>>('/deployments', { params })
    return data.data
  },
}

export type UptimeTargetType = 'service_internal' | 'http' | 'ssl' | 'postgres' | 'disk'

export interface UptimeMonitorItem {
  id: string
  name: string
  target_type: UptimeTargetType
  target_url: string | null
  service_id: string | null
  enabled: boolean
  disk_threshold_pct: number
  ssl_warn_days: number
  last_status: 'up' | 'degraded' | 'down' | 'unknown'
  last_latency_ms: number | null
  last_message: string | null
  last_details: Record<string, unknown> | null
  last_checked_at: string | null
  last_alerted_at: string | null
  last_alert_status: string | null
  consecutive_failures: number
}

export interface UptimeIncidentItem {
  id: string
  monitor_id: string
  monitor_name: string
  monitor_type: UptimeTargetType
  status: 'up' | 'degraded' | 'down'
  previous_status: string | null
  latency_ms: number | null
  message: string | null
  alert_sent: boolean
  created_at: string
}

export const uptimeApi = {
  list: async () => {
    const { data } = await apiClient.get<ApiEnvelope<{
      whatsapp_alert_ready: boolean
      summary: { total: number; enabled: number; up: number; degraded: number; down: number }
      items: UptimeMonitorItem[]
    }>>('/uptime')
    return data.data
  },
  incidents: async (limit = 30) => {
    const { data } = await apiClient.get<ApiEnvelope<UptimeIncidentItem[]>>('/uptime/incidents', {
      params: { limit },
    })
    return data.data
  },
  checkNow: async () => {
    const { data } = await apiClient.post<ApiEnvelope<{
      checked: number
      up: number
      degraded: number
      down: number
    }>>('/uptime/check-now')
    return data.data
  },
  checkOne: async (id: string) => {
    const { data } = await apiClient.post<ApiEnvelope<UptimeMonitorItem>>(`/uptime/${id}/check`)
    return data.data
  },
  create: async (body: {
    name: string
    target_type: UptimeTargetType
    target_url?: string | null
    service_id?: string | null
    disk_threshold_pct?: number
    ssl_warn_days?: number
  }) => {
    const { data } = await apiClient.post<ApiEnvelope<UptimeMonitorItem>>('/uptime', body)
    return data.data
  },
  update: async (id: string, body: Partial<{
    name: string
    target_url: string | null
    enabled: boolean
    disk_threshold_pct: number
    ssl_warn_days: number
  }>) => {
    const { data } = await apiClient.patch<ApiEnvelope<UptimeMonitorItem>>(`/uptime/${id}`, body)
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/uptime/${id}`)
    return data.data
  },
}

export interface AiHubStatus {
  configured: boolean
  connected: boolean
  url: string | null
  latency_ms?: number
  http_status?: number
  error?: string
}

export interface AiHubApp {
  id: string
  code: string
  name: string
  description: string | null
  api_key_prefix: string
  api_key?: string
  webhook_url: string | null
  has_webhook_secret: boolean
  allowed_providers: string[] | null
  rate_limit_rpm: number
  is_active: boolean
  created_at: string
}

export interface AiHubProvider {
  id: string
  code: string
  name: string
  driver: 'gemini' | 'openai_compat'
  base_url: string | null
  has_api_key: boolean
  has_env_fallback: boolean
  ready: boolean
  default_model: string
  vision_model: string | null
  audio_model: string | null
  priority: number
  is_enabled: boolean
  supports_vision: boolean
  supports_audio: boolean
  supports_tools: boolean
}

export interface AiHubWahaInstance {
  id: string
  code: string
  name: string
  base_url: string
  has_api_key: boolean
  default_session: string
  webhook_secret: string | null
  is_active: boolean
}

export interface AiHubRoutingRule {
  id: string
  name: string
  waha_instance_id: string
  waha_instance_code: string
  waha_instance_name: string
  app_id: string
  app_code: string
  app_name: string
  match_type: 'all' | 'group' | 'phone' | 'prefix'
  match_value: string | null
  strip_prefix: boolean
  auto_transcribe_vn: boolean
  priority: number
  is_active: boolean
}

export interface AiHubOverview {
  summary: {
    apps_count: number
    active_providers_count: number
    waha_instances_count: number
    routing_rules_count: number
  }
  ai_24h: {
    total: number
    success: number
    failed: number
    total_tokens: number
    avg_latency_ms: number
    by_app: Array<{ app_code: string; calls: number; tokens: number }>
    by_provider: Array<{ provider_code: string; calls: number; avg_ms: number }>
  }
  wa_24h: {
    inbound: number
    outbound: number
    failed: number
  }
  apps: AiHubApp[]
  providers: AiHubProvider[]
  waha_instances: AiHubWahaInstance[]
}

export interface AiHubAiLog {
  id: string
  app_code: string
  operation: string
  provider_code: string | null
  model: string | null
  key_source: string
  status: string
  total_tokens: number | null
  latency_ms: number
  fallback_used: boolean
  error_message: string | null
  created_at: string
}

export interface AiHubWaLog {
  id: string
  waha_instance_code: string
  app_code: string | null
  direction: 'in' | 'out'
  chat_id: string
  sender_phone: string | null
  has_media: boolean
  media_type: string | null
  body_preview: string | null
  status: string
  error_message: string | null
  created_at: string
}

export const aiHubApi = {
  status: async () => {
    const { data } = await apiClient.get<ApiEnvelope<AiHubStatus>>('/ai-hub/status')
    return data.data
  },
  overview: async () => {
    const { data } = await apiClient.get<ApiEnvelope<AiHubOverview>>('/ai-hub/overview')
    return data.data
  },
  createApp: async (body: {
    code: string
    name: string
    description?: string
    webhook_url?: string
    webhook_secret?: string
  }) => {
    const { data } = await apiClient.post<ApiEnvelope<AiHubApp>>('/ai-hub/apps', body)
    return data.data
  },
  updateApp: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<AiHubApp>>(`/ai-hub/apps/${id}`, body)
    return data.data
  },
  rotateAppKey: async (id: string) => {
    const { data } = await apiClient.post<ApiEnvelope<AiHubApp>>(`/ai-hub/apps/${id}/rotate-key`)
    return data.data
  },
  deleteApp: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/ai-hub/apps/${id}`)
    return data.data
  },
  upsertProvider: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.put<ApiEnvelope<AiHubProvider>>('/ai-hub/providers', body)
    return data.data
  },
  testProvider: async (code: string) => {
    const { data } = await apiClient.post<ApiEnvelope<{
      provider: string
      model: string
      text: string
      latency_ms: number
    }>>(`/ai-hub/providers/${encodeURIComponent(code)}/test`)
    return data.data
  },
  createWaha: async (body: {
    code: string
    name: string
    base_url: string
    api_key?: string
    default_session?: string
  }) => {
    const { data } = await apiClient.post<ApiEnvelope<AiHubWahaInstance>>('/ai-hub/waha-instances', body)
    return data.data
  },
  deleteWaha: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/ai-hub/waha-instances/${id}`)
    return data.data
  },
  wahaHealth: async (code: string) => {
    const { data } = await apiClient.get<ApiEnvelope<{
      status: string
      latency_ms?: number
      sessions: Array<{ name: string; status: string; me_id: string | null; me_name: string | null }>
    }>>(`/ai-hub/waha-instances/${encodeURIComponent(code)}/health`)
    return data.data
  },
  wahaTestSend: async (body: { instance_code?: string; chat_id: string; text?: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<{ sent: boolean; chat_id: string }>>(
      '/ai-hub/waha-instances/test-send',
      body,
    )
    return data.data
  },
  listRules: async () => {
    const { data } = await apiClient.get<ApiEnvelope<AiHubRoutingRule[]>>('/ai-hub/routing-rules')
    return data.data
  },
  createRule: async (body: {
    name: string
    waha_instance_id: string
    app_id: string
    match_type: 'all' | 'group' | 'phone' | 'prefix'
    match_value?: string | null
    strip_prefix?: boolean
    auto_transcribe_vn?: boolean
    priority?: number
  }) => {
    const { data } = await apiClient.post<ApiEnvelope<AiHubRoutingRule>>('/ai-hub/routing-rules', body)
    return data.data
  },
  deleteRule: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/ai-hub/routing-rules/${id}`)
    return data.data
  },
  aiLogs: async (limit = 40) => {
    const { data } = await apiClient.get<ApiEnvelope<AiHubAiLog[]>>('/ai-hub/logs/ai', { params: { limit } })
    return data.data
  },
  waLogs: async (limit = 40) => {
    const { data } = await apiClient.get<ApiEnvelope<AiHubWaLog[]>>('/ai-hub/logs/wa', { params: { limit } })
    return data.data
  },
}
