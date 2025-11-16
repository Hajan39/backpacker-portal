import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";
import type {
  ConsentType,
  DataRequest,
  DataRequestStatus,
  GDPRComplianceConfig,
  GDPRConsent,
  PrivacySettings,
} from "@/types/gdpr";

type Tables = Database["public"]["Tables"];
type GDPRConsentRow = Tables["gdpr_consents"]["Row"];
type GDPRConsentInsert = Tables["gdpr_consents"]["Insert"];
type PrivacySettingsInsert = Tables["privacy_settings"]["Insert"];
type DataRequestRow = Tables["data_requests"]["Row"];
type DataRequestInsert = Tables["data_requests"]["Insert"];
type DataRequestUpdate = Tables["data_requests"]["Update"];
export class GDPRService {
  /**
   * Save user consent
   */
  async saveConsent(
    consent: Omit<GDPRConsent, "id" | "grantedAt" | "revokedAt">
  ): Promise<string> {
    try {
      const consentData: GDPRConsentInsert = {
        user_id: consent.userId,
        consent_type: consent.consentType,
        consent_version: consent.consentVersion,
        granted: consent.granted,
        granted_at: consent.granted ? new Date().toISOString() : null,
        ip_address: consent.ipAddress,
        user_agent: consent.userAgent,
        metadata: consent.metadata || {},
      };

      const { data, error } = await supabase
        .from("gdpr_consents")
        .insert(consentData)
        .select("id")
        .single();

      if (error) {
        throw new Error(`Failed to save consent: ${error.message}`);
      }

      return data.id;
    } catch (error) {
      console.error("Error saving consent:", error);
      throw error;
    }
  }

  /**
   * Get user consent history
   */
  async getUserConsents(userId: string): Promise<GDPRConsent[]> {
    try {
      const { data, error } = await supabase
        .from("gdpr_consents")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to get user consents: ${error.message}`);
      }

      return data.map(
        (row: GDPRConsentRow): GDPRConsent => ({
          id: row.id,
          userId: row.user_id,
          consentType: row.consent_type as ConsentType,
          consentVersion: row.consent_version,
          granted: row.granted,
          grantedAt: row.granted_at ? new Date(row.granted_at) : undefined,
          revokedAt: row.revoked_at ? new Date(row.revoked_at) : undefined,
          ipAddress: row.ip_address as string,
          userAgent: row.user_agent || undefined,
          metadata: row.metadata as Record<string, string>,
        })
      );
    } catch (error) {
      console.error("Error getting user consents:", error);
      throw error;
    }
  }

  /**
   * Check if user has given consent for specific type
   */
  async hasConsent(userId: string, consentType: ConsentType): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from("gdpr_consents")
        .select("granted")
        .eq("user_id", userId)
        .eq("consent_type", consentType)
        .eq("granted", true)
        .is("revoked_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows found
        throw new Error(`Failed to check consent: ${error.message}`);
      }

      return data?.granted ?? false;
    } catch (error) {
      console.error("Error checking consent:", error);
      throw error;
    }
  }

  /**
   * Revoke user consent
   */
  async revokeConsent(userId: string, consentType: ConsentType): Promise<void> {
    try {
      const { error } = await supabase
        .from("gdpr_consents")
        .update({
          revoked_at: new Date().toISOString(),
          granted: false,
        })
        .eq("user_id", userId)
        .eq("consent_type", consentType)
        .eq("granted", true)
        .is("revoked_at", null);

      if (error) {
        throw new Error(`Failed to revoke consent: ${error.message}`);
      }
    } catch (error) {
      console.error("Error revoking consent:", error);
      throw error;
    }
  }

  /**
   * Save privacy settings
   */
  async savePrivacySettings(
    settings: Omit<PrivacySettings, "lastUpdated">
  ): Promise<void> {
    try {
      const settingsData: PrivacySettingsInsert = {
        user_id: settings.userId,
        allow_analytics: settings.allowAnalytics,
        allow_marketing: settings.allowMarketing,
        allow_third_party: settings.allowThirdParty,
        allow_data_processing: settings.allowDataProcessing,
        allow_communications: settings.allowCommunications,
        allow_cookies: settings.allowCookies,
        last_updated: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("privacy_settings")
        .upsert(settingsData);

      if (error) {
        throw new Error(`Failed to save privacy settings: ${error.message}`);
      }
    } catch (error) {
      console.error("Error saving privacy settings:", error);
      throw error;
    }
  }

  /**
   * Get user privacy settings
   */
  async getPrivacySettings(userId: string): Promise<PrivacySettings | null> {
    try {
      const { data, error } = await supabase
        .from("privacy_settings")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows found
        throw new Error(`Failed to get privacy settings: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        userId: data.user_id,
        allowAnalytics: data.allow_analytics,
        allowMarketing: data.allow_marketing,
        allowThirdParty: data.allow_third_party,
        allowDataProcessing: data.allow_data_processing,
        allowCommunications: data.allow_communications,
        allowCookies: data.allow_cookies,
        lastUpdated: new Date(data.last_updated!),
      };
    } catch (error) {
      console.error("Error getting privacy settings:", error);
      throw error;
    }
  }

  /**
   * Create data request
   */
  async createDataRequest(
    request: Omit<DataRequest, "id" | "status" | "requestedAt">
  ): Promise<string> {
    try {
      const requestData: DataRequestInsert = {
        user_id: request.userId,
        request_type: request.requestType,
        status: "pending",
        requested_at: new Date().toISOString(),
        description: request.description,
        metadata: request.metadata || {},
      };

      const { data, error } = await supabase
        .from("data_requests")
        .insert(requestData)
        .select("id")
        .single();

      if (error) {
        throw new Error(`Failed to create data request: ${error.message}`);
      }

      return data.id;
    } catch (error) {
      console.error("Error creating data request:", error);
      throw error;
    }
  }

  /**
   * Get user data requests
   */
  async getUserDataRequests(userId: string): Promise<DataRequest[]> {
    try {
      const { data, error } = await supabase
        .from("data_requests")
        .select("*")
        .eq("user_id", userId)
        .order("requested_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to get user data requests: ${error.message}`);
      }

      return data.map(
        (row: DataRequestRow): DataRequest => ({
          id: row.id,
          userId: row.user_id,
          requestType: row.request_type as any,
          status: row.status as DataRequestStatus,
          requestedAt: new Date(row.requested_at!),
          completedAt: row.completed_at
            ? new Date(row.completed_at)
            : undefined,
          description: row.description || undefined,
          metadata: row.metadata as Record<string, string>,
        })
      );
    } catch (error) {
      console.error("Error getting user data requests:", error);
      throw error;
    }
  }

  /**
   * Update data request status
   */
  async updateDataRequestStatus(
    requestId: string,
    status: DataRequestStatus
  ): Promise<void> {
    try {
      const updateData: DataRequestUpdate = {
        status,
        completed_at: status === "completed" ? new Date().toISOString() : null,
      };

      const { error } = await supabase
        .from("data_requests")
        .update(updateData)
        .eq("id", requestId);

      if (error) {
        throw new Error(
          `Failed to update data request status: ${error.message}`
        );
      }
    } catch (error) {
      console.error("Error updating data request status:", error);
      throw error;
    }
  }

  /**
   * Get GDPR configuration
   */
  async getGDPRConfig(): Promise<GDPRComplianceConfig | null> {
    try {
      const { data, error } = await supabase
        .from("gdpr_config")
        .select("*")
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows found
        throw new Error(`Failed to get GDPR config: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        enableConsentManagement: data.enable_consent_management,
        enableCookieBanner: data.enable_cookie_banner,
        enablePrivacySettings: data.enable_privacy_settings,
        enableDataRequests: data.enable_data_requests,
        requireExplicitConsent: data.require_explicit_consent,
        enableAnalytics: data.enable_analytics,
        enableMarketing: data.enable_marketing,
        cookieExpiryDays: data.cookie_expiry_days,
        contactEmail: data.contact_email,
        dataProtectionOfficer: data.data_protection_officer || "",
        privacyPolicyUrl: data.privacy_policy_url || "",
        termsOfServiceUrl: data.terms_of_service_url || "",
      };
    } catch (error) {
      console.error("Error getting GDPR config:", error);
      throw error;
    }
  }

  /**
   * Export user data (GDPR compliance)
   * This gathers data from multiple existing tables
   */
  async exportUserData(userId: string): Promise<Record<string, unknown>> {
    try {
      // Get user profile
      const { data: userProfile } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      // Get user's jobs
      const { data: jobs } = await supabase
        .from("jobs")
        .select("*")
        .eq("author_id", userId);

      // Get user's vehicles
      const { data: vehicles } = await supabase
        .from("listings")
        .select("*")
        .eq("owner_id", userId);

      // Get user's travel plans
      const { data: travelPlans } = await supabase
        .from("travel_plans")
        .select("*")
        .eq("owner_id", userId);

      // Get user's feedback
      const { data: feedback } = await supabase
        .from("feedback")
        .select("*")
        .eq("user_id", userId);

      // Get user's GDPR data
      const { data: consents } = await supabase
        .from("gdpr_consents")
        .select("*")
        .eq("user_id", userId);

      const { data: privacySettings } = await supabase
        .from("privacy_settings")
        .select("*")
        .eq("user_id", userId)
        .single();

      const { data: dataRequests } = await supabase
        .from("data_requests")
        .select("*")
        .eq("user_id", userId);

      return {
        userId,
        exportedAt: new Date().toISOString(),
        userProfile,
        jobs: jobs || [],
        vehicles: vehicles || [],
        travelPlans: travelPlans || [],
        feedback: feedback || [],
        // GDPR-specific data:
        consents: consents || [],
        privacySettings: privacySettings || null,
        dataRequests: dataRequests || [],
      };
    } catch (error) {
      console.error("Error exporting user data:", error);
      throw error;
    }
  }

  /**
   * Delete user data (GDPR compliance)
   * This uses the soft delete approach with deleted_at timestamp
   */
  async deleteUserData(userId: string): Promise<void> {
    try {
      // Soft delete user profile (using deleted_at column)
      const { error: userError } = await supabase
        .from("users")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", userId);

      if (userError) {
        throw new Error(`Failed to delete user profile: ${userError.message}`);
      }

      // Note: Related data (jobs, vehicles, etc.) will be handled by
      // CASCADE DELETE constraints in the database schema
      // Or can be explicitly deleted/soft-deleted here if needed
    } catch (error) {
      console.error("Error deleting user data:", error);
      throw error;
    }
  }

  /**
   * Get consent statistics (for admin purposes)
   */
  async getConsentStatistics(): Promise<
    Record<ConsentType, { granted: number; revoked: number }>
  > {
    try {
      const { data, error } = await supabase
        .from("gdpr_consents")
        .select("consent_type, granted, revoked_at");

      if (error) {
        throw new Error(`Failed to get consent statistics: ${error.message}`);
      }

      const stats: Record<ConsentType, { granted: number; revoked: number }> = {
        essential: { granted: 0, revoked: 0 },
        functional: { granted: 0, revoked: 0 },
        analytics: { granted: 0, revoked: 0 },
        marketing: { granted: 0, revoked: 0 },
        third_party: { granted: 0, revoked: 0 },
        data_processing: { granted: 0, revoked: 0 },
        communication: { granted: 0, revoked: 0 },
        cookies: { granted: 0, revoked: 0 },
        privacy_policy: { granted: 0, revoked: 0 },
        terms_of_service: { granted: 0, revoked: 0 },
      };

      data.forEach((row) => {
        const consentType = row.consent_type as ConsentType;
        if (row.granted) {
          stats[consentType].granted++;
        } else if (row.revoked_at) {
          stats[consentType].revoked++;
        }
      });

      return stats;
    } catch (error) {
      console.error("Error getting consent statistics:", error);
      throw error;
    }
  }
}

export const gdprService = new GDPRService();
