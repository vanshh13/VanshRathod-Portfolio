export interface Profile {
  fullName: string;
  displayName: string | null;
  professionalTitle: string | null;
  introduction: string | null;
  professionalSummary: string | null;
  contactEmail: string | null;
  location: string | null;
  profileImageUrl: string | null;
  resumeUrl: string | null;
  titles: Array<{
    title: string;
    displayOrder: number;
  }>;
  socialLinks: Array<{
    platform: string;
    label: string;
    url: string;
    displayOrder: number;
  }>;
}
