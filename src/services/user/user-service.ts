import { supabase } from '@/settings/supabase'
import type { User } from '@supabase/supabase-js'
import type { UserProfile, CreateUserProfileData, UpdateUserProfileData } from '@/types/user'

export const UserService = {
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


      const { data: profile, error } = await supabase
        .from('users')
        .insert(data)
        .select()
        .single()

      if (error) {
        console.error('Error creating user profile:', error)
        throw new Error(`Failed to create user profile: ${error.message}`)
      }

      return profile as UserProfile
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

      return profile as UserProfile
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


      const { data: profile, error } = await supabase
        .from('users')
        .update(data)
        .eq('id', userId)
        .select()
        .single()

      if (error) {
        console.error('Error updating user profile:', error)
        throw new Error(`Failed to update user profile: ${error.message}`)
      }

      return profile as UserProfile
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

      return profiles as UserProfile[] ?? []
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

      return profiles as UserProfile[] ?? []
    } catch (error) {
      console.error('Error fetching public profiles:', error)
      throw error
    }
  },

  async getPublicProfileByUserId(userId: string): Promise<UserProfile | null> {
      console.log('Getting public profile by user ID from Supabase:', userId)

      const { data: profile, error } = await supabase.from('users').select('*').eq('id', userId).single()

      if (error) {
        console.error('Error fetching public profile by user ID:', error)
        throw new Error(`Failed to fetch public profile by user ID: ${error.message}`)
      }

      return profile as UserProfile
  },
}

