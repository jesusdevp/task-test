export interface TaskNode {
  id: string;
  type: 'task';
  text: string;
  subtitle: string;
  createdAt: string;
  favorite?: boolean;
  version: number;
  lockedBy: string | null;
  assignees?: Array<{ url?: string; initials?: string }>;
  optimistic?: boolean;
}

export interface ColumnNode {
  id: string;
  type: 'column';
  title: string;
  children: TaskNode[];
}

export interface BoardTree {
  id: string;
  type: 'board';
  title: string;
  collapsed?: boolean;
  children: ColumnNode[];
}

export interface BoardState {
  boards: BoardTree[];
  activeBoardId: string | null;
  boardTree: BoardTree;
  currentUser: string;
  loading: boolean;
  error: string | null;
}
