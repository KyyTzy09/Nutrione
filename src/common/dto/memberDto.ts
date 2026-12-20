import { UserModel } from "../model/user";

export interface FamilyMemberDto {
  ID: string;
  Role: string;
  FamilyID: string;
  UserID: string;
  Family: string;
  User: UserModel
  CreatedAt: string;
  UpdatedAt: string;
}

export interface AddFamilyMemberDto {
  userID: string;
  role: string;
}

export interface AddFamilyMembersRequestDto {
  familyID: string;
  members: AddFamilyMemberDto[];
}
