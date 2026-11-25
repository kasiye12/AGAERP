export interface UserDocumentPermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canToggleStatus: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canExport: boolean;
  canIssuePads: boolean;
  canVoidPads: boolean;
  roleName: string;
  username: string;
  grantedPermissions: string[];
}

export interface UserModulePermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canExport: boolean;
  roleName: string;
  roleCode: string;
  username: string;
  grantedPermissions: string[];
}
