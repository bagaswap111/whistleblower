export interface Report {
  id: string;
  title: string;
  content: string;
  location_province?: string;
  location_city?: string;
  location_detail?: string;
  status: "pending" | "verified" | "investigating" | "resolved" | "rejected";
  priority: "low" | "normal" | "high" | "critical";
  view_count: number;
  created_at: string;
  updated_at: string;
  category_name?: string;
  category_slug?: string;
  category_color?: string;
  category_icon?: string;
  author_display_id?: string;
  comment_count?: number;
  support_count?: number;
  important_count?: number;
  contact_hint?: string;
}

export interface Comment {
  id: string;
  content: string;
  is_government: boolean;
  created_at: string;
  author_display_id?: string;
  gov_name?: string;
  gov_agency?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  color: string;
  icon: string;
}

export interface User {
  id: string;
  displayId: string;
  contactHint?: string;
}

export interface GovernmentOfficial {
  id: string;
  username: string;
  fullName: string;
  agency: string;
  role: string;
}

export interface DashboardStats {
  total: number;
  byStatus: { status: string; count: number }[];
  byCategory: { name: string; color: string; slug: string; count: number }[];
  byProvince: { location_province: string; count: number }[];
  recentReports: Report[];
  trendingReports: Report[];
}
