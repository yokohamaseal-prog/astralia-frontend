export interface UserProfile {
  id: number;
  username: string;
  email: string;
  role: "OWNER" | "USER";
  plan_tier: number;
  plan_name: string;
  credits: number | null;
  is_unlimited_credits: boolean;
  is_banned: boolean;
  last_daily_bonus_at: string | null;
  created_at: string | null;
}

export interface AIModelItem {
  id: number;
  model_key: string;
  display_name: string;
  category: "general" | "specialized";
  model_type: "text" | "media";
  description: string;
  required_plan_tier: number;
  required_plan_name: string;
  base_credit_cost: number;
  status: "DRAFT" | "BETA" | "PUBLIC";
  weight_filename: string;
  tokenizer_filename: string | null;
  default_temperature: number;
  sort_order: number;
  can_use: boolean;
  locked_reason: string | null;
  checkpoint_ready: boolean;
  using_fallback_weight: boolean;
  resolved_weight_file: string | null;
}

export interface ThinkingLevel {
  level: number;
  code: string;
  label: string;
  description: string;
  target_think_tokens: number;
  num_candidates: number;
  self_critique: boolean;
  rounds: number;
  credit_multiplier: number;
  owner_only: boolean;
  ui_color: string;
}

export interface EventItem {
  id: number;
  title: string;
  description: string;
  banner_text: string;
  is_active: boolean;
  unlock_all_public_models: boolean;
  unlock_beta_models: boolean;
  credit_multiplier: number;
  start_at: string;
  end_at: string;
  created_at: string | null;
}

export interface EventEffects {
  unlock_all_public_models: boolean;
  unlock_beta_models: boolean;
  credit_multiplier: number;
}

export interface FeatureFlagItem {
  id?: number;
  flag_key: string;
  label: string;
  description: string;
  enabled?: boolean;
  visibility: "OFF" | "OWNER_ONLY" | "ALL_USERS";
  updated_at?: string | null;
}

export interface ChatSessionItem {
  id: number;
  title: string;
  model_key: string;
  thinking_level: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface ChatMessageItem {
  id: number | string;
  role: "user" | "assistant";
  content: string;
  thinking_content: string;
  model_key: string;
  thinking_level: number;
  credits_used: number;
  created_at: string | null;
  meta?: {
    weight_file?: string | null;
    elapsed_ms?: number;
    total_params?: number;
    thinking_label?: string;
  };
}

export interface CheckpointFile {
  filename: string;
  size_mb: number;
  modified_at: number;
}

export interface AdminStats {
  total_users: number;
  total_models: number;
  draft_models: number;
  beta_models: number;
  public_models: number;
  active_events: number;
  total_chats: number;
  total_messages: number;
  checkpoints: {
    weights: CheckpointFile[];
    tokenizers: CheckpointFile[];
  };
}
