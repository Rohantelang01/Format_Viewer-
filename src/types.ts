export interface WorkspaceFile {
  id: string;
  name: string;
  type: string;
  path: string;
  fileObj?: File;
}

export interface TreeNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: TreeNode[];
  fileData?: WorkspaceFile;
}
