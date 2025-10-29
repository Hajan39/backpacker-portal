import { supabase } from '@/settings/supabase'
import type { User } from '@supabase/supabase-js'
import type { Tables, TablesInsert, TablesUpdate } from '@/settings/supabase'

// Type aliases pro lepší čitelnost
export type UserProfile = Tables<'users'>
export type UserProfileInsert = TablesInsert<'users'>
export type UserProfileUpdate = TablesUpdate<'users'>

// Pomocný typ pro vytvoření profilu
export interface CreateUserProfileData {
  display_name?: string
  first_name?: string
  last_name?: string
  bio?: string
  location?: string
  nationality?: string
  date_of_birth?: string
  profile_picture?: string
  role?: 'USER' | 'ADMIN' | 'MODERATOR'
  travel_experience?: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  profile_data?: {
    languages?: string[]
    interests?: string[]
    socialMedia?: {
      instagram?: string
      facebook?: string
      linkedin?: string
    }
    preferences?: {
      accommodation?: string[]
      workTypes?: string[]
      destinations?: string[]
    }
  }
  is_visible_in_community?: boolean
}

// Pomocný typ pro aktualizaci profilu
export interface UpdateUserProfileData {
  name?: string
  display_name?: string
  first_name?: string
  last_name?: string
  bio?: string
  location?: string
  nationality?: string
  date_of_birth?: string
  profile_picture?: string
  role?: 'USER' | 'ADMIN' | 'MODERATOR'
  travel_experience?: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  profile_data?: {
    languages?: string[]
    interests?: string[]
    socialMedia?: {
      instagram?: string
      facebook?: string
      linkedin?: string
    }
    preferences?: {
      accommodation?: string[]
      workTypes?: string[]
      destinations?: string[]
    }
  }
  is_visible_in_community?: boolean
  last_login?: string
}

export const supabaseUserService = {
  /**
   * Create user profile
   * Volá se po registraci uživatele
   */
  async createProfile(
    user: User,
    data: CreateUserProfileData,
  ): Promise<UserProfile> {
    try {
      console.log('Creating user profile in Supabase:', user.id)

      const profileData: UserProfileInsert = {
        id: user.id,
        email: user.email!,
        name: data.display_name || user.user_metadata?.full_name || user.email!,
        display_name: data.display_name,
        first_name: data.first_name,
        last_name: data.last_name,
        bio: data.bio,
        location: data.location,
        nationality: data.nationality,
        date_of_birth: data.date_of_birth,
        profile_picture: data.profile_picture || user.user_metadata?.avatar_url,
        role: data.role || 'USER',
        travel_experience: data.travel_experience || 'beginner',
        profile_data: data.profile_data || {},
        is_visible_in_community: data.is_visible_in_community ?? true,
        last_login: new Date().toISOString(),
      }

      const { data: profile, error } = await supabase
        .from('users')
        .insert(profileData)
        .select()
        .single()

      if (error) {
        console.error('Error creating user profile:', error)
        throw new Error(`Failed to create user profile: ${error.message}`)
      }

      return profile
    } catch (error) {
      console.error('Error creating user profile:', error)
      throw error
    }
  },

  /**
   * Get user profile by ID
   */
  async getProfile(userId: string): Promise<UserProfile | null> {
    try {
      console.log('Getting user profile from Supabase:', userId)

      const { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .is('deleted_at', null)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // Not found
          return null
        }
        console.error('Error fetching user profile:', error)
        throw new Error(`Failed to fetch user profile: ${error.message}`)
      }

      return profile
    } catch (error) {
      console.error('Error fetching user profile:', error)
      throw error
    }
  },

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    data: UpdateUserProfileData,
  ): Promise<UserProfile> {
    try {
      console.log('Updating user profile in Supabase:', userId, data)

      // Zkontrolovat zda profil existuje
      const existingProfile = await this.getProfile(userId)
      if (!existingProfile) {
        throw new Error('User profile not found')
      }

      const updateData: UserProfileUpdate = {
        ...data,
        updated_at: new Date().toISOString(),
      }

      const { data: profile, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', userId)
        .select()
        .single()

      if (error) {
        console.error('Error updating user profile:', error)
        throw new Error(`Failed to update user profile: ${error.message}`)
      }

      return profile
    } catch (error) {
      console.error('Error updating user profile:', error)
      throw error
    }
  },

  /**
   * Delete user profile (soft delete)
   */
  async deleteProfile(userId: string): Promise<void> {
    try {
      console.log('Deleting user profile from Supabase:', userId)

      const { error } = await supabase
        .from('users')
        .update({
          is_visible_in_community: false,
          deleted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)

      if (error) {
        console.error('Error deleting user profile:', error)
        throw new Error(`Failed to delete user profile: ${error.message}`)
      }

      console.log('User profile marked as deleted')
    } catch (error) {
      console.error('Error deleting user profile:', error)
      throw error
    }
  },

  /**
   * Search user profiles
   * Používá helper funkci search_users vytvořenou v SQL
   */
  async searchProfiles(
    searchTerm: string,
    limit = 10,
  ): Promise<UserProfile[]> {
    try {
      console.log('Searching user profiles in Supabase:', searchTerm)

      const { data: profiles, error } = await supabase.rpc('search_users', {
        search_term: searchTerm,
        result_limit: limit,
      })

      if (error) {
        console.error('Error searching profiles:', error)
        throw new Error(`Failed to search profiles: ${error.message}`)
      }

      return profiles || []
    } catch (error) {
      console.error('Error searching profiles:', error)
      throw error
    }
  },

  /**
   * Get public user profiles
   * Používá helper funkci get_public_profiles vytvořenou v SQL
   */
  async getPublicProfiles(limit = 20): Promise<UserProfile[]> {
    try {
      console.log('Getting public user profiles from Supabase')

      const { data: profiles, error } = await supabase.rpc(
        'get_public_profiles',
        {
          result_limit: limit,
        },
      )

      if (error) {
        console.error('Error fetching public profiles:', error)
        throw new Error(`Failed to fetch public profiles: ${error.message}`)
      }

      return profiles || []
    } catch (error) {
      console.error('Error fetching public profiles:', error)
      throw error
    }
  },

  /**
   * Get user profile by email
   */
  async getProfileByEmail(email: string): Promise<UserProfile | null> {
    try {
      console.log('Getting user profile by email from Supabase:', email)

      const { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .is('deleted_at', null)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // Not found
          return null
        }
        console.error('Error fetching user profile by email:', error)
        throw new Error(
          `Failed to fetch user profile by email: ${error.message}`,
        )
      }

      return profile
    } catch (error) {
      console.error('Error fetching user profile by email:', error)
      throw error
    }
  },
}

