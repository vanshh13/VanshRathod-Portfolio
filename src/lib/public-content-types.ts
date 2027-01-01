export type CareerEntryType =
  | "EDUCATION"
  | "EMPLOYMENT"
  | "INTERNSHIP"
  | "CERTIFICATION"
  | "MILESTONE";

export interface PublicCareerAchievement {
  id: string;
  title: string;
  description: string | null;
  achievedOn: string | null;
  displayOrder: number;
}

export interface PublicCareerSkill {
  id: string;
  name: string;
  slug: string;
  proficiencyLevel: string | null;
  categoryName: string | null;
  iconUrl: string | null;
}

export interface PublicCareerEntry {
  id: string;
  entryType: CareerEntryType;
  organization: string;
  title: string;
  location: string | null;
  description: string | null;
  startedOn: string | null;
  endedOn: string | null;
  isCurrent: boolean;
  displayOrder: number;
  achievements: PublicCareerAchievement[];
  skills: PublicCareerSkill[];
}

export interface PublicSkill {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  proficiencyLevel: string | null;
  iconUrl: string | null;
  displayOrder: number;
}

export interface PublicSkillCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  skills: PublicSkill[];
}

export interface PublicSkillCatalog {
  categories: PublicSkillCategory[];
  uncategorizedSkills: PublicSkill[];
}

export interface PublicCreativeTag {
  name: string;
  slug: string;
}

export interface PublicCreativeWork {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  category: string | null;
  createdOn: string | null;
  displayOrder: number;
  mediaUrl: string | null;
  mediaType: "IMAGE" | "VIDEO" | "INSTAGRAM_REEL";
  thumbnailUrl: string | null;
  embedUrl: string | null;
  isFeatured: boolean;
  tags: PublicCreativeTag[];
}

export interface PublicSocialPost {
  id: string;
  platform: string;
  postUrl: string;
  embedUrl: string | null;
  caption: string | null;
  postedAt: string | null;
  creativeWork: { title: string; slug: string } | null;
}
