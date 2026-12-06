export interface ActivityNotification {
  id: string;
  type: 'upvote' | 'reply';
  actorPseudonym: string;
  postId: string;
  postPreview: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationsResponse {
  notifications: ActivityNotification[];
  nextCursor: string;
}
