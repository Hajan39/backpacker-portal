import type { Database as Generated, Json } from "./database.generated";

export type { Json } from "./database.generated";

/**
 * The types of the database. The generator does not see everything: whether a
 * function takes or gives null, and that a column of a view is always there.
 * That is written down here by hand, and only that. Everything else comes from
 * `npm run db:types`.
 */
type Rows = {
  Tables: {
    employer_verifications: { name_key: string; town_key: string };
    rides: { from_key: string; to_key: string };
    stay_offers: { town_key: string };
  };
  Views: {
    public_employer_reviews: {
      id: string;
      employer_slug: string;
      worked_from: string;
      worked_to: string;
      role: string;
      rating_pay: number;
      rating_conditions: number;
      would_return: boolean;
      text: string;
      approved_at: string;
    };
    public_questions: { mine: boolean; top_answers: Json };
    public_answers: { mine: boolean; voted: boolean };
    public_question_comments: { mine: boolean };
    public_employers: {
      id: string;
      slug: string;
      name: string;
      town: string;
      country_code: string;
      kind: string;
      review_count: number;
      rating: number;
      rating_pay: number;
      rating_conditions: number;
      would_return_count: number;
      updated_at: string;
    };
  };
};

type Functions = {
  job_checked_since: { Returns: string | null };
  member_trust: {
    Returns: {
      member_since: string;
      email_confirmed: boolean;
      deals: number | null;
      deal_partners: number | null;
      rating: number | null;
      rating_count: number;
      stars: number[];
    }[];
  };
  member_reviews: {
    Returns: {
      id: string;
      rating: number;
      comment: string | null;
      deal: string;
      created_at: string;
    }[];
  };
  similar_stories: {
    Returns: {
      id: string;
      title: string;
      location: string | null;
      mine: boolean;
      author_id: string | null;
    }[];
  };
  admin_post_signals: {
    Returns: {
      id: string;
      kind: string;
      amount: number;
      words: string[] | null;
      other_id: string | null;
      other_title: string | null;
    }[];
  };
  admin_members: {
    Returns: {
      id: string;
      name: string;
      picture: string | null;
      role: string;
      created_at: string;
      last_login: string | null;
      blocked: boolean;
      blocked_until: string | null;
      open_reports: number;
      total: number;
    }[];
  };
  admin_content: {
    Returns: {
      id: string;
      owner_id: string | null;
      owner_name: string | null;
      title: string | null;
      body: string | null;
      created_at: string;
      state: string;
      link: string;
      reason: string | null;
      total: number;
      photos: string[] | null;
    }[];
  };
  admin_messages: {
    Returns: {
      id: string;
      name: string;
      email: string;
      subject: string;
      message: string;
      status: string;
      user_id: string | null;
      created_at: string;
      total: number;
    }[];
  };
  admin_feedback: {
    Returns: {
      id: string;
      user_id: string;
      user_name: string | null;
      type: string;
      category: string | null;
      title: string;
      description: string;
      status: string;
      page_url: string | null;
      created_at: string;
      votes: number;
      comments: number;
      hidden: boolean;
      total: number;
    }[];
  };
  admin_history: {
    Returns: {
      id: number;
      actor_id: string | null;
      actor_name: string | null;
      action: string;
      target_type: string;
      target_id: string | null;
      member_id: string | null;
      member_name: string | null;
      title: string | null;
      note: string | null;
      created_at: string;
      total: number;
    }[];
  };
  people_nearby: {
    Returns: {
      from_date: string;
      member_id: string;
      name: string;
      note: string | null;
      picture: string | null;
      stay_id: string;
      to_date: string;
    }[];
  };
  stay_host: {
    Returns: { member_id: string; name: string; picture: string | null }[];
  };
  spot_author: {
    Returns: { member_id: string; name: string; picture: string | null }[];
  };
  ride_people: {
    Returns: {
      member_id: string;
      name: string;
      picture: string | null;
      ride_id: string;
    }[];
  };
  member_portfolio: {
    Returns: {
      entries: {
        id: string;
        section: "travel" | "work" | "volunteer" | "skills";
        title: string;
        country_code: string | null;
        from_year: number | null;
        to_year: number | null;
        details: string | null;
      }[];
      logs: { id: string; title: string }[];
      checked: {
        name: string;
        town: string;
        country_code: string;
        position: string;
      }[];
      in_search: boolean;
    }[];
  };
  save_question: {
    Args: {
      p_id: string | null;
      p_title: string;
      p_country: string;
      p_body?: string | null;
      p_place?: string | null;
      p_context?: string | null;
      p_tags?: string[];
      p_language?: string;
    };
  };
  save_answer: {
    Args: {
      p_id: string | null;
      p_question: string;
      p_body: string;
      p_log?: string | null;
    };
  };
  save_question_comment: {
    Args: {
      p_id: string | null;
      p_question: string;
      p_answer: string | null;
      p_body: string;
    };
  };
  admin_promote_job: {
    Args: { p_job: string; p_until: string | null; p_note?: string };
  };
  admin_save_ad: {
    Args: {
      p_advertiser: string;
      p_kind: string;
      p_place: string;
      p_category: string | null;
      p_country: string | null;
      p_url: string;
      p_texts: Json;
      p_starts_on: string;
      p_ends_on: string | null;
      p_id?: string;
      p_seen?: string;
    };
  };
  admin_add_boost_discount: {
    Args: {
      p_percent: number;
      p_code: string | null;
      p_kind: string | null;
      p_people: number | null;
      p_ends_on: string | null;
    };
  };
  accept_answer: { Args: { p_question: string; p_answer: string | null } };
  save_plan_stop: {
    Args: {
      p_plan: string;
      p_id: string;
      p_version: number | null;
      p_title: string;
      p_day?: string | null;
      p_place?: string | null;
      p_note?: string | null;
      p_link?: string | null;
      p_cost?: number | null;
      p_currency?: string | null;
    };
  };
  save_plan_budget: {
    Args: {
      p_plan: string;
      p_seen: string | null;
      p_currency: string;
      p_split: string;
      p_total?: number | null;
      p_per_person?: number | null;
      p_shared_costs?: string | null;
      p_own_costs?: string | null;
      p_deposit?: number | null;
      p_deposit_due?: string | null;
      p_settling?: string | null;
      p_note?: string | null;
      p_in_links?: boolean;
    };
  };
  set_plan_ride: {
    Args: { p_plan: string; p_ride: string; p_in_links: boolean | null };
  };
  set_plan_member: {
    Args: { p_plan: string; p_user: string; p_role: string | null };
  };
  create_plan_link: {
    Args: {
      p_plan: string;
      p_kind: string;
      p_days: number;
      p_role?: string | null;
    };
  };
  get_my_profile: { Returns: Database["public"]["Tables"]["users"]["Row"][] };
  get_user_profile: { Returns: Database["public"]["Tables"]["users"]["Row"][] };
};

type Public = Generated["public"];
type Replace<Old, New> = Omit<Old, keyof New> & New;
type WithRows<Old, New> = {
  [Name in keyof Old]: Name extends keyof New
    ? Old[Name] extends { Row: infer Row }
      ? Replace<Old[Name], { Row: Replace<Row, New[Name]> }>
      : never
    : Old[Name];
};

export type Database = {
  // Tells createClient what the live API can do.
  __InternalSupabase: {
    PostgrestVersion: "13.0.5";
  };
  public: {
    Tables: WithRows<Public["Tables"], Rows["Tables"]>;
    Views: WithRows<Public["Views"], Rows["Views"]>;
    Functions: {
      [Name in keyof Public["Functions"]]: Name extends keyof Functions
        ? Replace<Public["Functions"][Name], Functions[Name]>
        : Public["Functions"][Name];
    };
    Enums: Public["Enums"];
    CompositeTypes: Public["CompositeTypes"];
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
