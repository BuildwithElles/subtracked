// Generated TypeScript types for Supabase
// This file contains type definitions for the Subtracker database schema

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string
          name: string
          color: string
          icon: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          color?: string
          icon?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          color?: string
          icon?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          category_id: string | null
          name: string
          description: string | null
          cost: number
          billing_cycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          next_billing_date: string
          is_active: boolean
          has_free_trial: boolean
          trial_end_date: string | null
          website_url: string | null
          cancellation_url: string | null
          notes: string | null
          currency: string
          reminder_days_before: number
          auto_renewal: boolean
          last_payment_date: string | null
          payment_method: string | null
          tags: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          category_id?: string | null
          name: string
          description?: string | null
          cost: number
          billing_cycle?: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          next_billing_date: string
          is_active?: boolean
          has_free_trial?: boolean
          trial_end_date?: string | null
          website_url?: string | null
          cancellation_url?: string | null
          notes?: string | null
          currency?: string
          reminder_days_before?: number
          auto_renewal?: boolean
          last_payment_date?: string | null
          payment_method?: string | null
          tags?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          category_id?: string | null
          name?: string
          description?: string | null
          cost?: number
          billing_cycle?: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          next_billing_date?: string
          is_active?: boolean
          has_free_trial?: boolean
          trial_end_date?: string | null
          website_url?: string | null
          cancellation_url?: string | null
          notes?: string | null
          currency?: string
          reminder_days_before?: number
          auto_renewal?: boolean
          last_payment_date?: string | null
          payment_method?: string | null
          tags?: string[]
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_category_id_fkey"
            columns: ["category_id"]
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      budgets: {
        Row: {
          id: string
          user_id: string
          name: string
          amount: number
          period: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          category_ids: string[]
          is_active: boolean
          alert_threshold: number
          currency: string
          spent_amount: number
          rollover_unused: boolean
          notification_enabled: boolean
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          amount: number
          period?: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          category_ids?: string[]
          is_active?: boolean
          alert_threshold?: number
          currency?: string
          spent_amount?: number
          rollover_unused?: boolean
          notification_enabled?: boolean
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          amount?: number
          period?: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          category_ids?: string[]
          is_active?: boolean
          alert_threshold?: number
          currency?: string
          spent_amount?: number
          rollover_unused?: boolean
          notification_enabled?: boolean
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budgets_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      subscription_reminders: {
        Row: {
          id: string
          subscription_id: string
          reminder_date: string
          reminder_type: 'billing' | 'trial_ending' | 'renewal'
          is_sent: boolean
          created_at: string
        }
        Insert: {
          id?: string
          subscription_id: string
          reminder_date: string
          reminder_type?: 'billing' | 'trial_ending' | 'renewal'
          is_sent?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          subscription_id?: string
          reminder_date?: string
          reminder_type?: 'billing' | 'trial_ending' | 'renewal'
          is_sent?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_reminders_subscription_id_fkey"
            columns: ["subscription_id"]
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          }
        ]
      }
      subscription_history: {
        Row: {
          id: string
          subscription_id: string
          field_name: string
          old_value: string | null
          new_value: string | null
          changed_by: string | null
          changed_at: string
        }
        Insert: {
          id?: string
          subscription_id: string
          field_name: string
          old_value?: string | null
          new_value?: string | null
          changed_by?: string | null
          changed_at?: string
        }
        Update: {
          id?: string
          subscription_id?: string
          field_name?: string
          old_value?: string | null
          new_value?: string | null
          changed_by?: string | null
          changed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_history_subscription_id_fkey"
            columns: ["subscription_id"]
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_history_changed_by_fkey"
            columns: ["changed_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      budget_entries: {
        Row: {
          id: string
          budget_id: string
          subscription_id: string | null
          amount: number
          entry_date: string
          entry_type: 'allocation' | 'spent' | 'adjustment'
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          budget_id: string
          subscription_id?: string | null
          amount: number
          entry_date?: string
          entry_type?: 'allocation' | 'spent' | 'adjustment'
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          budget_id?: string
          subscription_id?: string | null
          amount?: number
          entry_date?: string
          entry_type?: 'allocation' | 'spent' | 'adjustment'
          description?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_entries_budget_id_fkey"
            columns: ["budget_id"]
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_entries_subscription_id_fkey"
            columns: ["subscription_id"]
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          }
        ]
      }
      budget_alerts: {
        Row: {
          id: string
          budget_id: string
          alert_type: 'threshold_reached' | 'budget_exceeded' | 'period_ending'
          threshold_percentage: number | null
          is_sent: boolean
          sent_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          budget_id: string
          alert_type: 'threshold_reached' | 'budget_exceeded' | 'period_ending'
          threshold_percentage?: number | null
          is_sent?: boolean
          sent_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          budget_id?: string
          alert_type?: 'threshold_reached' | 'budget_exceeded' | 'period_ending'
          threshold_percentage?: number | null
          is_sent?: boolean
          sent_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_alerts_budget_id_fkey"
            columns: ["budget_id"]
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_default_categories: {
        Args: {
          user_uuid: string
        }
        Returns: number
      }
      setup_new_user: {
        Args: {
          user_uuid: string
        }
        Returns: Json
      }
      cleanup_user_data: {
        Args: {
          user_uuid: string
        }
        Returns: Json
      }
      calculate_budget_spending: {
        Args: {
          budget_uuid: string
        }
        Returns: number
      }
      get_budget_utilization: {
        Args: {
          budget_uuid: string
        }
        Returns: number
      }
      create_sample_data: {
        Args: {
          user_uuid: string
        }
        Returns: Json
      }
      test_rls_policies: {
        Args: {
          test_user_id: string
        }
        Returns: {
          table_name: string
          operation: string
          success: boolean
          message: string
        }[]
      }
    }
    Enums: {
      billing_cycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
      budget_period: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
      reminder_type: 'billing' | 'trial_ending' | 'renewal'
      entry_type: 'allocation' | 'spent' | 'adjustment'
      alert_type: 'threshold_reached' | 'budget_exceeded' | 'period_ending'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Convenience types for common operations
export type Category = Database['public']['Tables']['categories']['Row']
export type CategoryInsert = Database['public']['Tables']['categories']['Insert']
export type CategoryUpdate = Database['public']['Tables']['categories']['Update']

export type Subscription = Database['public']['Tables']['subscriptions']['Row']
export type SubscriptionInsert = Database['public']['Tables']['subscriptions']['Insert']
export type SubscriptionUpdate = Database['public']['Tables']['subscriptions']['Update']

export type Budget = Database['public']['Tables']['budgets']['Row']
export type BudgetInsert = Database['public']['Tables']['budgets']['Insert']
export type BudgetUpdate = Database['public']['Tables']['budgets']['Update']

export type SubscriptionReminder = Database['public']['Tables']['subscription_reminders']['Row']
export type SubscriptionHistory = Database['public']['Tables']['subscription_history']['Row']
export type BudgetEntry = Database['public']['Tables']['budget_entries']['Row']
export type BudgetAlert = Database['public']['Tables']['budget_alerts']['Row']

// Enums for type safety
export type BillingCycle = Database['public']['Enums']['billing_cycle']
export type BudgetPeriod = Database['public']['Enums']['budget_period']
export type ReminderType = Database['public']['Enums']['reminder_type']
export type EntryType = Database['public']['Enums']['entry_type']
export type AlertType = Database['public']['Enums']['alert_type']

// Extended types with relationships
export type SubscriptionWithCategory = Subscription & {
  categories: Category | null
}

export type BudgetWithEntries = Budget & {
  budget_entries: BudgetEntry[]
}

export type SubscriptionWithReminders = Subscription & {
  subscription_reminders: SubscriptionReminder[]
}
