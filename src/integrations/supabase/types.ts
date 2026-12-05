export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          balance: number
          balance_threshold: number | null
          created_at: string
          icon: string
          id: string
          name: string
          type: Database["public"]["Enums"]["account_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          balance_threshold?: number | null
          created_at?: string
          icon?: string
          id?: string
          name: string
          type?: Database["public"]["Enums"]["account_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          balance_threshold?: number | null
          created_at?: string
          icon?: string
          id?: string
          name?: string
          type?: Database["public"]["Enums"]["account_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      budgets: {
        Row: {
          amount_limit: number
          category_id: string
          created_at: string
          id: string
          month: number
          updated_at: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          amount_limit?: number
          category_id: string
          created_at?: string
          id?: string
          month: number
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          amount_limit?: number
          category_id?: string
          created_at?: string
          id?: string
          month?: number
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          nature: Database["public"]["Enums"]["category_nature"]
          type: Database["public"]["Enums"]["category_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          nature?: Database["public"]["Enums"]["category_nature"]
          type?: Database["public"]["Enums"]["category_type"]
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          nature?: Database["public"]["Enums"]["category_nature"]
          type?: Database["public"]["Enums"]["category_type"]
          user_id?: string
        }
        Relationships: []
      }
      fixed_charges: {
        Row: {
          amount: number
          auto_generate_obligation: boolean
          beneficiary: string
          category_id: string | null
          created_at: string
          due_day: number
          end_date: string | null
          frequency: Database["public"]["Enums"]["fixed_charge_frequency"]
          id: string
          is_active: boolean
          name: string
          payment_method_id: string | null
          reminder_days_before: number
          start_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          auto_generate_obligation?: boolean
          beneficiary?: string
          category_id?: string | null
          created_at?: string
          due_day?: number
          end_date?: string | null
          frequency?: Database["public"]["Enums"]["fixed_charge_frequency"]
          id?: string
          is_active?: boolean
          name: string
          payment_method_id?: string | null
          reminder_days_before?: number
          start_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          auto_generate_obligation?: boolean
          beneficiary?: string
          category_id?: string | null
          created_at?: string
          due_day?: number
          end_date?: string | null
          frequency?: Database["public"]["Enums"]["fixed_charge_frequency"]
          id?: string
          is_active?: boolean
          name?: string
          payment_method_id?: string | null
          reminder_days_before?: number
          start_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixed_charges_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixed_charges_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_contributions: {
        Row: {
          account_id: string | null
          amount: number
          created_at: string
          goal_id: string
          id: string
          payment_method_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          created_at?: string
          goal_id: string
          id?: string
          payment_method_id?: string | null
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          created_at?: string
          goal_id?: string
          id?: string
          payment_method_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_contributions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goal_contributions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goal_contributions_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          auto_contribute: boolean
          contribute_day: number
          created_at: string
          current_amount: number
          deadline: string
          icon: string
          id: string
          is_emergency_fund: boolean
          monthly_contribution: number
          name: string
          preferred_payment_method_id: string | null
          target_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_contribute?: boolean
          contribute_day?: number
          created_at?: string
          current_amount?: number
          deadline: string
          icon?: string
          id?: string
          is_emergency_fund?: boolean
          monthly_contribution?: number
          name: string
          preferred_payment_method_id?: string | null
          target_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_contribute?: boolean
          contribute_day?: number
          created_at?: string
          current_amount?: number
          deadline?: string
          icon?: string
          id?: string
          is_emergency_fund?: boolean
          monthly_contribution?: number
          name?: string
          preferred_payment_method_id?: string | null
          target_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_preferred_payment_method_id_fkey"
            columns: ["preferred_payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          cotisation_late: boolean
          cotisation_reminder: boolean
          created_at: string
          id: string
          obligation_late: boolean
          obligation_reminder: boolean
          pot_upcoming: boolean
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
          whatsapp_opt_in: boolean
          whatsapp_opt_in_at: string | null
        }
        ComputedFields: never
        Insert: {
          cotisation_late?: boolean
          cotisation_reminder?: boolean
          created_at?: string
          id?: string
          obligation_late?: boolean
          obligation_reminder?: boolean
          pot_upcoming?: boolean
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_at?: string | null
        }
        Update: {
          cotisation_late?: boolean
          cotisation_reminder?: boolean
          created_at?: string
          id?: string
          obligation_late?: boolean
          obligation_reminder?: boolean
          pot_upcoming?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_at?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          related_tontine_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          related_tontine_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          related_tontine_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_related_tontine_id_fkey"
            columns: ["related_tontine_id"]
            isOneToOne: false
            referencedRelation: "tontines"
            referencedColumns: ["id"]
          },
        ]
      }
      obligation_payments: {
        Row: {
          account_id: string | null
          amount: number
          created_at: string
          id: string
          notes: string | null
          obligation_id: string
          payment_date: string
          payment_method_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          created_at?: string
          id?: string
          notes?: string | null
          obligation_id: string
          payment_date?: string
          payment_method_id?: string | null
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          obligation_id?: string
          payment_date?: string
          payment_method_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obligation_payments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obligation_payments_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obligation_payments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      obligations: {
        Row: {
          confidence: Database["public"]["Enums"]["obligation_confidence"]
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          linked_fixed_charge_id: string | null
          linked_savings_goal_id: string | null
          linked_tontine_id: string | null
          person_name: string
          remaining_amount: number
          status: Database["public"]["Enums"]["obligation_status"]
          total_amount: number
          type: Database["public"]["Enums"]["obligation_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence?: Database["public"]["Enums"]["obligation_confidence"]
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          linked_fixed_charge_id?: string | null
          linked_savings_goal_id?: string | null
          linked_tontine_id?: string | null
          person_name: string
          remaining_amount: number
          status?: Database["public"]["Enums"]["obligation_status"]
          total_amount: number
          type: Database["public"]["Enums"]["obligation_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          confidence?: Database["public"]["Enums"]["obligation_confidence"]
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          linked_fixed_charge_id?: string | null
          linked_savings_goal_id?: string | null
          linked_tontine_id?: string | null
          person_name?: string
          remaining_amount?: number
          status?: Database["public"]["Enums"]["obligation_status"]
          total_amount?: number
          type?: Database["public"]["Enums"]["obligation_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obligations_linked_fixed_charge_id_fkey"
            columns: ["linked_fixed_charge_id"]
            isOneToOne: false
            referencedRelation: "fixed_charges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obligations_linked_savings_goal_id_fkey"
            columns: ["linked_savings_goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obligations_linked_tontine_id_fkey"
            columns: ["linked_tontine_id"]
            isOneToOne: false
            referencedRelation: "tontines"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          allow_negative_balance: boolean
          category: Database["public"]["Enums"]["account_type"]
          color: string
          created_at: string
          icon: string
          id: string
          initial_balance: number
          is_active: boolean
          method_type: Database["public"]["Enums"]["payment_method_type"]
          name: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_negative_balance?: boolean
          category?: Database["public"]["Enums"]["account_type"]
          color?: string
          created_at?: string
          icon?: string
          id?: string
          initial_balance?: number
          is_active?: boolean
          method_type?: Database["public"]["Enums"]["payment_method_type"]
          name: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_negative_balance?: boolean
          category?: Database["public"]["Enums"]["account_type"]
          color?: string
          created_at?: string
          icon?: string
          id?: string
          initial_balance?: number
          is_active?: boolean
          method_type?: Database["public"]["Enums"]["payment_method_type"]
          name?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          onboarding_done: boolean
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          onboarding_done?: boolean
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          onboarding_done?: boolean
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_transactions: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string
          created_at: string
          frequency: string
          id: string
          is_active: boolean
          label: string
          next_due_date: string
          payment_method_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          category_id: string
          created_at?: string
          frequency?: string
          id?: string
          is_active?: boolean
          label?: string
          next_due_date?: string
          payment_method_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string
          created_at?: string
          frequency?: string
          id?: string
          is_active?: boolean
          label?: string
          next_due_date?: string
          payment_method_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_transactions_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_imports: {
        Row: {
          created_at: string
          id: string
          linked_transaction_id: string | null
          parsed_amount: number
          parsed_balance: number | null
          parsed_fees: number
          parsed_recipient: string | null
          parsed_reference: string | null
          parsed_type: Database["public"]["Enums"]["sms_parsed_type"]
          raw_text: string
          status: Database["public"]["Enums"]["sms_import_status"]
          transaction_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          linked_transaction_id?: string | null
          parsed_amount?: number
          parsed_balance?: number | null
          parsed_fees?: number
          parsed_recipient?: string | null
          parsed_reference?: string | null
          parsed_type: Database["public"]["Enums"]["sms_parsed_type"]
          raw_text: string
          status?: Database["public"]["Enums"]["sms_import_status"]
          transaction_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          linked_transaction_id?: string | null
          parsed_amount?: number
          parsed_balance?: number | null
          parsed_fees?: number
          parsed_recipient?: string | null
          parsed_reference?: string | null
          parsed_type?: Database["public"]["Enums"]["sms_parsed_type"]
          raw_text?: string
          status?: Database["public"]["Enums"]["sms_import_status"]
          transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_imports_linked_transaction_id_fkey"
            columns: ["linked_transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_settings: {
        Row: {
          api_key: string
          category_mappings: NonNullable<Json>
          created_at: string
          default_payment_method_id: string | null
          enabled: boolean
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          api_key?: string
          category_mappings?: NonNullable<Json>
          created_at?: string
          default_payment_method_id?: string | null
          enabled?: boolean
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          api_key?: string
          category_mappings?: NonNullable<Json>
          created_at?: string
          default_payment_method_id?: string | null
          enabled?: boolean
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_settings_default_payment_method_id_fkey"
            columns: ["default_payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      tontine_members: {
        Row: {
          created_at: string
          has_received_pot: boolean
          id: string
          is_current_user: boolean
          member_name: string
          payout_date: string | null
          phone_number: string | null
          position_in_order: number
          tontine_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          has_received_pot?: boolean
          id?: string
          is_current_user?: boolean
          member_name: string
          payout_date?: string | null
          phone_number?: string | null
          position_in_order?: number
          tontine_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          has_received_pot?: boolean
          id?: string
          is_current_user?: boolean
          member_name?: string
          payout_date?: string | null
          phone_number?: string | null
          position_in_order?: number
          tontine_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tontine_members_tontine_id_fkey"
            columns: ["tontine_id"]
            isOneToOne: false
            referencedRelation: "tontines"
            referencedColumns: ["id"]
          },
        ]
      }
      tontine_payments: {
        Row: {
          amount: number
          created_at: string
          cycle_number: number
          id: string
          linked_account_id: string | null
          payment_date: string
          payment_method_id: string | null
          tontine_id: string
          type: Database["public"]["Enums"]["tontine_payment_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          cycle_number?: number
          id?: string
          linked_account_id?: string | null
          payment_date?: string
          payment_method_id?: string | null
          tontine_id: string
          type?: Database["public"]["Enums"]["tontine_payment_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          cycle_number?: number
          id?: string
          linked_account_id?: string | null
          payment_date?: string
          payment_method_id?: string | null
          tontine_id?: string
          type?: Database["public"]["Enums"]["tontine_payment_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tontine_payments_linked_account_id_fkey"
            columns: ["linked_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tontine_payments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tontine_payments_tontine_id_fkey"
            columns: ["tontine_id"]
            isOneToOne: false
            referencedRelation: "tontines"
            referencedColumns: ["id"]
          },
        ]
      }
      tontines: {
        Row: {
          contribution_amount: number
          created_at: string
          current_cycle: number
          frequency: Database["public"]["Enums"]["tontine_frequency"]
          id: string
          name: string
          start_date: string
          status: Database["public"]["Enums"]["tontine_status"]
          total_members: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contribution_amount?: number
          created_at?: string
          current_cycle?: number
          frequency?: Database["public"]["Enums"]["tontine_frequency"]
          id?: string
          name: string
          start_date?: string
          status?: Database["public"]["Enums"]["tontine_status"]
          total_members?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          contribution_amount?: number
          created_at?: string
          current_cycle?: number
          frequency?: Database["public"]["Enums"]["tontine_frequency"]
          id?: string
          name?: string
          start_date?: string
          status?: Database["public"]["Enums"]["tontine_status"]
          total_members?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string
          created_at: string
          date: string
          id: string
          label: string
          payment_method_id: string | null
          sms_reference: string | null
          status: Database["public"]["Enums"]["transaction_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          category_id: string
          created_at?: string
          date?: string
          id?: string
          label?: string
          payment_method_id?: string | null
          sms_reference?: string | null
          status?: Database["public"]["Enums"]["transaction_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string
          created_at?: string
          date?: string
          id?: string
          label?: string
          payment_method_id?: string | null
          sms_reference?: string | null
          status?: Database["public"]["Enums"]["transaction_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_log: {
        Row: {
          created_at: string
          id: string
          notification_id: string | null
          notification_type: string
          provider: string | null
          provider_message_id: string | null
          reason: string | null
          status: string
          template_name: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notification_id?: string | null
          notification_type: string
          provider?: string | null
          provider_message_id?: string | null
          reason?: string | null
          status: string
          template_name?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notification_id?: string | null
          notification_type?: string
          provider?: string | null
          provider_message_id?: string | null
          reason?: string | null
          status?: string
          template_name?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_log_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: true
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      account_type: "Bank" | "Mobile Money" | "Cash" | "Tontine"
      category_nature: "Essential" | "Desire" | "Savings"
      category_type: "Income" | "Expense"
      fixed_charge_frequency: "monthly" | "quarterly" | "yearly"
      obligation_confidence: "certain" | "probable" | "uncertain"
      obligation_status: "active" | "partially_paid" | "settled" | "cancelled"
      obligation_type: "creance" | "engagement"
      payment_method_type:
        | "cash"
        | "bank_account"
        | "mobile_money"
        | "credit_card"
        | "check"
      sms_import_status:
        | "pending_review"
        | "confirmed"
        | "rejected"
        | "duplicate"
      sms_parsed_type:
        | "transfer_out"
        | "transfer_in"
        | "bundle"
        | "merchant_payment"
        | "bill_payment"
      tontine_frequency: "weekly" | "monthly"
      tontine_payment_type: "contribution" | "pot_received"
      tontine_status: "active" | "completed"
      transaction_status: "Planned" | "Realized"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_type: ["Bank", "Mobile Money", "Cash", "Tontine"],
      category_nature: ["Essential", "Desire", "Savings"],
      category_type: ["Income", "Expense"],
      fixed_charge_frequency: ["monthly", "quarterly", "yearly"],
      obligation_confidence: ["certain", "probable", "uncertain"],
      obligation_status: ["active", "partially_paid", "settled", "cancelled"],
      obligation_type: ["creance", "engagement"],
      payment_method_type: [
        "cash",
        "bank_account",
        "mobile_money",
        "credit_card",
        "check",
      ],
      sms_import_status: [
        "pending_review",
        "confirmed",
        "rejected",
        "duplicate",
      ],
      sms_parsed_type: [
        "transfer_out",
        "transfer_in",
        "bundle",
        "merchant_payment",
        "bill_payment",
      ],
      tontine_frequency: ["weekly", "monthly"],
      tontine_payment_type: ["contribution", "pot_received"],
      tontine_status: ["active", "completed"],
      transaction_status: ["Planned", "Realized"],
    },
  },
} as const
