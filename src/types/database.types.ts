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
            profiles: {
                Row: {
                    id: string
                    full_name: string | null
                    email: string
                    role: 'admin' | 'owner' | 'contractor' | 'customer'
                    credits_available: number
                    credits_reserved: number
                    stripe_connect_id: string | null
                    avatar_url: string | null
                    stripe_customer_id: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id: string
                    full_name?: string | null
                    email: string
                    role?: 'admin' | 'owner' | 'contractor' | 'customer'
                    credits_available?: number
                    credits_reserved?: number
                    stripe_connect_id?: string | null
                    avatar_url?: string | null
                    stripe_customer_id?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    full_name?: string | null
                    email?: string
                    role?: 'admin' | 'owner' | 'contractor' | 'customer'
                    credits_available?: number
                    credits_reserved?: number
                    stripe_connect_id?: string | null
                    avatar_url?: string | null
                    stripe_customer_id?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Relationships: []
            }
            machines: {
                Row: {
                    id: string
                    owner_id: string
                    name: string
                    location: string | null
                    status: 'online' | 'offline'
                    active_until: string | null
                    price_self_serve: number
                    price_service: number
                    soap_level: number
                    qr_code_url: string | null
                    last_sync: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    owner_id: string
                    name: string
                    location?: string | null
                    status?: 'online' | 'offline'
                    active_until?: string | null
                    price_self_serve?: number
                    price_service?: number
                    soap_level?: number
                    qr_code_url?: string | null
                    last_sync?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    owner_id?: string
                    name?: string
                    location?: string | null
                    status?: 'online' | 'offline'
                    active_until?: string | null
                    price_self_serve?: number
                    price_service?: number
                    soap_level?: number
                    qr_code_url?: string | null
                    last_sync?: string | null
                    created_at?: string
                }
                Relationships: []
            }
            machine_assignments: {
                Row: {
                    id: string
                    machine_id: string
                    user_id: string
                    created_at: string
                }
                Insert: {
                    id?: string
                    machine_id: string
                    user_id: string
                    created_at?: string
                }
                Update: {
                    id?: string
                    machine_id?: string
                    user_id?: string
                    created_at?: string
                }
                Relationships: []
            }
            device_keys: {
                Row: {
                    id: string
                    machine_id: string
                    key_value: string
                    created_at: string
                    revoked_at: string | null
                }
                Insert: {
                    id?: string
                    machine_id: string
                    key_value: string
                    created_at?: string
                    revoked_at?: string | null
                }
                Update: {
                    id?: string
                    machine_id?: string
                    key_value?: string
                    created_at?: string
                    revoked_at?: string | null
                }
                Relationships: []
            }
            service_codes: {
                Row: {
                    id: string
                    code: string
                    creator_id: string
                    machine_id: string
                    status: 'pending' | 'used' | 'cancelled'
                    amount_credits: number
                    created_at: string
                    expires_at: string
                    used_at: string | null
                    used_by: string | null
                }
                Insert: {
                    id?: string
                    code: string
                    creator_id: string
                    machine_id: string
                    status?: 'pending' | 'used' | 'cancelled'
                    amount_credits?: number
                    created_at?: string
                    expires_at?: string
                    used_at?: string | null
                    used_by?: string | null
                }
                Update: {
                    id?: string
                    code?: string
                    creator_id?: string
                    machine_id?: string
                    status?: 'pending' | 'used' | 'cancelled'
                    amount_credits?: number
                    created_at?: string
                    expires_at?: string
                    used_at?: string | null
                    used_by?: string | null
                }
                Relationships: []
            }
            device_logs: {
                Row: {
                    id: string
                    machine_id: string
                    actor_id: string | null
                    payer_id: string | null
                    action_type: 'SELF_SERVE' | 'VOUCHER_REDEEM' | 'MANUAL_OVERRIDE'
                    amount_charged: number | null
                    metadata: Json | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    machine_id: string
                    actor_id?: string | null
                    payer_id?: string | null
                    action_type: 'SELF_SERVE' | 'VOUCHER_REDEEM' | 'MANUAL_OVERRIDE'
                    amount_charged?: number | null
                    metadata?: Json | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    machine_id?: string
                    actor_id?: string | null
                    payer_id?: string | null
                    action_type?: 'SELF_SERVE' | 'VOUCHER_REDEEM' | 'MANUAL_OVERRIDE'
                    amount_charged?: number | null
                    metadata?: Json | null
                    created_at?: string
                }
                Relationships: []
            }
            transactions: {
                Row: {
                    id: string
                    user_id: string
                    stripe_payment_intent: string | null
                    amount: number
                    type: 'credit_purchase' | 'self_serve' | 'service' | 'refund'
                    machine_id: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    stripe_payment_intent?: string | null
                    amount: number
                    type: 'credit_purchase' | 'self_serve' | 'service' | 'refund'
                    machine_id?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    stripe_payment_intent?: string | null
                    amount?: number
                    type?: 'credit_purchase' | 'self_serve' | 'service' | 'refund'
                    machine_id?: string | null
                    created_at?: string
                }
                Relationships: []
            }
        }
        // eslint-disable-next-line @typescript-eslint/no-empty-object-type
        Views: {}
        // eslint-disable-next-line @typescript-eslint/no-empty-object-type
        Functions: {}
        // eslint-disable-next-line @typescript-eslint/no-empty-object-type
        Enums: {}
        // eslint-disable-next-line @typescript-eslint/no-empty-object-type
        CompositeTypes: {}
    }
}
