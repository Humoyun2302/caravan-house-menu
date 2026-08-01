export type GenericRelationship = {
  foreignKeyName: string
  columns: string[]
  isOneToOne?: boolean
  referencedRelation: string
  referencedColumns: string[]
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Language = 'en' | 'uz' | 'ru'

export type ProfileRole = 'owner' | 'admin' | 'editor' | 'viewer'

export type ImageStatus = 'pending' | 'processing' | 'ready' | 'failed' | 'none'

export type AnalyticsEventType =
  | 'page_view'
  | 'menu_view'
  | 'dish_view'
  | 'category_view'
  | 'search'
  | 'language_change'
  | 'contact_click'
  | 'phone_click'
  | 'share'

export type Restaurant = {
  id: string
  name: string
  slug: string
  tagline: string | null
  description: string | null
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  state: string | null
  zip: string | null
  country: string | null
  latitude: number | null
  longitude: number | null
  website: string | null
  instagram: string | null
  facebook: string | null
  logo_url: string | null
  hero_image_url: string | null
  is_halal: boolean
  created_at: string
  updated_at: string
}

export type RestaurantSettings = {
  id: string
  restaurant_id: string
  default_language: Language
  default_currency: string
  show_prices: boolean
  show_sold_out: boolean
  enable_reviews: boolean
  enable_analytics: boolean
  theme_primary: string | null
  theme_accent: string | null
  meta_title: string | null
  meta_description: string | null
  created_at: string
  updated_at: string
}

export type Profile = {
  id: string
  restaurant_id: string
  email: string | null
  full_name: string | null
  role: ProfileRole
  is_active: boolean
  created_at: string
  updated_at: string
}

export type Category = {
  id: string
  restaurant_id: string
  slug: string
  sort_order: number
  published: boolean
  icon: string | null
  created_at: string
  updated_at: string
}

export type CategoryTranslation = {
  id: string
  category_id: string
  language: Language
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export type Dish = {
  id: string
  restaurant_id: string
  category_id: string
  slug: string
  price_cents: number
  currency: string
  portion: string | null
  unit: string | null
  published: boolean
  available: boolean
  sold_out: boolean
  seasonal: boolean
  popular: boolean
  is_new: boolean
  vegetarian: boolean
  spicy: boolean
  sort_order: number
  source_menu_number: string | null
  image_status: ImageStatus
  needs_review: boolean
  archived_at: string | null
  created_at: string
  updated_at: string
}

export type DishTranslation = {
  id: string
  dish_id: string
  language: Language
  name: string
  description: string | null
  ingredients: string | null
  allergens: string | null
  created_at: string
  updated_at: string
}

export type DishImage = {
  id: string
  restaurant_id: string
  dish_id: string
  storage_path: string | null
  public_url: string
  alt_text: string | null
  sort_order: number
  is_primary: boolean
  width: number | null
  height: number | null
  created_at: string
  updated_at: string
}

export type Review = {
  id: string
  restaurant_id: string
  dish_id: string | null
  author_name: string
  author_email: string | null
  rating: number
  comment: string | null
  language: Language
  is_approved: boolean
  is_featured: boolean
  created_at: string
  updated_at: string
}

export type ReviewNote = {
  id: string
  review_id: string
  author_id: string
  note: string
  created_at: string
  updated_at: string
}

export type AnalyticsEvent = {
  id: string
  restaurant_id: string | null
  event_type: AnalyticsEventType
  payload: Json | null
  path: string | null
  language: Language | null
  user_agent: string | null
  created_at: string
}

export type AdminAuditLog = {
  id: string
  restaurant_id: string
  actor_id: string
  action: string
  entity_type: string
  entity_id: string | null
  changes: Json | null
  created_at: string
}

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.15'
  }
  public: {
    Tables: {
      restaurants: {
        Row: Restaurant
        Insert: Omit<Restaurant, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Restaurant, 'id'>>
        Relationships: GenericRelationship[]
      }
      restaurant_settings: {
        Row: RestaurantSettings
        Insert: Omit<RestaurantSettings, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<RestaurantSettings, 'id'>>
        Relationships: GenericRelationship[]
      }
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Profile, 'id'>>
        Relationships: GenericRelationship[]
      }
      categories: {
        Row: Category
        Insert: Omit<Category, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Category, 'id'>>
        Relationships: GenericRelationship[]
      }
      category_translations: {
        Row: CategoryTranslation
        Insert: Omit<CategoryTranslation, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<CategoryTranslation, 'id'>>
        Relationships: GenericRelationship[]
      }
      dishes: {
        Row: Dish
        Insert: Omit<Dish, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Dish, 'id'>>
        Relationships: GenericRelationship[]
      }
      dish_translations: {
        Row: DishTranslation
        Insert: Omit<DishTranslation, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<DishTranslation, 'id'>>
        Relationships: GenericRelationship[]
      }
      dish_images: {
        Row: DishImage
        Insert: Omit<DishImage, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<DishImage, 'id'>>
        Relationships: GenericRelationship[]
      }
      reviews: {
        Row: Review
        Insert: Omit<Review, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Review, 'id'>>
        Relationships: GenericRelationship[]
      }
      review_notes: {
        Row: ReviewNote
        Insert: Omit<ReviewNote, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<ReviewNote, 'id'>>
        Relationships: GenericRelationship[]
      }
      analytics_events: {
        Row: AnalyticsEvent
        Insert: Omit<AnalyticsEvent, 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Omit<AnalyticsEvent, 'id'>>
        Relationships: GenericRelationship[]
      }
      admin_audit_logs: {
        Row: AdminAuditLog
        Insert: Omit<AdminAuditLog, 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Omit<AdminAuditLog, 'id'>>
        Relationships: GenericRelationship[]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      language: Language
      profile_role: ProfileRole
      image_status: ImageStatus
      analytics_event_type: AnalyticsEventType
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type InsertTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type UpdateTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']
