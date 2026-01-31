import { FamilyMember } from "./member";

export interface Family {
  id: string;
  name: string;
  description: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
  members: FamilyMember[]
}
