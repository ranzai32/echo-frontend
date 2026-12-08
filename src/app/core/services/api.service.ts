import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { firstValueFrom, Observable } from 'rxjs';
import {
  FeedLatestResponse,
  FeedTrendingResponse,
  PostCreatePayload,
  PostItem,
  ReactionKind,
  SearchPostsResponse,
  RepliesResponse,
  ReplyItem
} from '../models/post.model';
import { NotificationsResponse } from '../models/notification.model';
import { environment } from '../../../environments/environment';

interface AuthRegisterResponse {
  token: string;
  pseudonym: string;
}

interface AuthRefreshResponse {
  token: string;
}

interface SharePostResponse {
  url: string;
  postId: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  register(): Promise<AuthRegisterResponse> {
    return firstValueFrom(this.http.post<AuthRegisterResponse>(`${this.apiBaseUrl}/auth/register`, {}));
  }

  refresh(token: string): Promise<AuthRefreshResponse> {
    return firstValueFrom(
      this.http.post<AuthRefreshResponse>(`${this.apiBaseUrl}/auth/refresh`, { token }, { headers: this.authHeaders(token) })
    );
  }

  latest(limit: number, cursor = '', token = ''): Promise<FeedLatestResponse> {
    let params = new HttpParams().set('limit', String(limit));
    if (cursor) {
      params = params.set('cursor', cursor);
    }

    const options = token ? { params, headers: this.authHeaders(token) } : { params };
    return firstValueFrom(this.http.get<FeedLatestResponse>(`${this.apiBaseUrl}/feed/latest`, options));
  }

  trending(limit: number): Promise<FeedTrendingResponse> {
    const params = new HttpParams().set('limit', String(limit));
    return firstValueFrom(this.http.get<FeedTrendingResponse>(`${this.apiBaseUrl}/feed/trending`, { params }));
  }

  createPost(token: string, payload: PostCreatePayload): Promise<PostItem> {
    if (payload.file) {
      const body = new FormData();
      body.append('content', payload.content);
      body.append('file', payload.file);

      return firstValueFrom(
        this.http.post<PostItem>(`${this.apiBaseUrl}/posts`, body, { headers: this.authHeaders(token) })
      );
    }

    return firstValueFrom(
      this.http.post<PostItem>(`${this.apiBaseUrl}/posts`, { content: payload.content }, { headers: this.authHeaders(token) })
    );
  }

  attachmentUrl(id: string): string {
    return `${this.apiBaseUrl}/posts/attachments/${id}`;
  }

  getPost(id: string, token = ''): Promise<PostItem> {
    const options = token ? { headers: this.authHeaders(token) } : {};
    return this.withLegacyFallback(
      () => this.http.get<PostItem>(`${this.apiBaseUrl}/posts/${id}`, options),
      () => this.http.post<PostItem>(`${this.apiBaseUrl}/posts/get`, { id }, options)
    );
  }

  getShareUrl(postId: string): Promise<string> {
    return firstValueFrom(this.http.get<SharePostResponse>(`${this.apiBaseUrl}/posts/${postId}/share`)).then(
      (response) => response.url
    );
  }

  searchPosts(query: string, limit = 20): Promise<SearchPostsResponse> {
    return firstValueFrom(this.http.post<SearchPostsResponse>(`${this.apiBaseUrl}/posts/search`, { query, limit }));
  }

  deletePost(token: string, id: string): Promise<{ ok: boolean }> {
    return firstValueFrom(
      this.http.delete<{ ok: boolean }>(`${this.apiBaseUrl}/posts/${id}`, { headers: this.authHeaders(token) })
    );
  }

  react(token: string, postId: string, kind: ReactionKind): Promise<{ ok: boolean }> {
    return this.withLegacyFallback(
      () =>
        this.http.post<{ ok: boolean }>(
          `${this.apiBaseUrl}/posts/${postId}/react`,
          { kind },
          { headers: this.authHeaders(token) }
        ),
      () =>
        this.http.post<{ ok: boolean }>(
          `${this.apiBaseUrl}/posts/react`,
          { postId, kind },
          { headers: this.authHeaders(token) }
        )
    );
  }

  unreactPost(token: string, postId: string): Promise<{ ok: boolean }> {
    const headers = this.authHeaders(token);
    return firstValueFrom(this.http.delete<{ ok: boolean }>(`${this.apiBaseUrl}/posts/${postId}/react`, { headers }));
  }

  listReplies(postId: string, limit = 20, token = ''): Promise<RepliesResponse> {
    const params = new HttpParams().set('limit', String(limit));
    const options = token ? { params, headers: this.authHeaders(token) } : { params };
    const legacyOptions = token ? { headers: this.authHeaders(token) } : {};
    return this.withLegacyFallback(
      () => this.http.get<RepliesResponse>(`${this.apiBaseUrl}/posts/${postId}/replies`, options),
      () => this.http.post<RepliesResponse>(`${this.apiBaseUrl}/posts/replies/list`, { postId, limit }, legacyOptions)
    );
  }

  createReply(token: string, postId: string, content: string): Promise<ReplyItem> {
    const options = { headers: this.authHeaders(token) };
    return this.withLegacyFallback(
      () => this.http.post<ReplyItem>(`${this.apiBaseUrl}/posts/${postId}/replies`, { content }, options),
      () => this.http.post<ReplyItem>(`${this.apiBaseUrl}/posts/replies/create`, { postId, content }, options)
    );
  }

  createSubReply(token: string, postId: string, parentReplyId: string, content: string): Promise<ReplyItem> {
    return firstValueFrom(
      this.http.post<ReplyItem>(
        `${this.apiBaseUrl}/posts/replies/create`,
        { postId, parentReplyId, content },
        { headers: this.authHeaders(token) }
      )
    );
  }

  updateReply(token: string, replyId: string, content: string): Promise<ReplyItem> {
    return firstValueFrom(
      this.http.post<ReplyItem>(
        `${this.apiBaseUrl}/posts/replies/update`,
        { replyId, content },
        { headers: this.authHeaders(token) }
      )
    );
  }

  deleteReply(token: string, replyId: string): Promise<{ ok: boolean }> {
    return firstValueFrom(
      this.http.post<{ ok: boolean }>(
        `${this.apiBaseUrl}/posts/replies/delete`,
        { replyId },
        { headers: this.authHeaders(token) }
      )
    );
  }

  reactReply(token: string, replyId: string, kind: ReactionKind): Promise<{ ok: boolean }> {
    return this.withLegacyFallback(
      () =>
        this.http.post<{ ok: boolean }>(
          `${this.apiBaseUrl}/posts/replies/${replyId}/react`,
          { kind },
          { headers: this.authHeaders(token) }
        ),
      () =>
        this.http.post<{ ok: boolean }>(
          `${this.apiBaseUrl}/posts/replies/react`,
          { replyId, kind },
          { headers: this.authHeaders(token) }
        )
    );
  }

  unreactReply(token: string, replyId: string): Promise<{ ok: boolean }> {
    const headers = this.authHeaders(token);
    return firstValueFrom(
      this.http.delete<{ ok: boolean }>(`${this.apiBaseUrl}/posts/replies/${replyId}/react`, { headers })
    );
  }

  reportPost(token: string, postId: string, reason: string): Promise<{ ok: boolean; autoHidden: boolean }> {
    return firstValueFrom(
      this.http.post<{ ok: boolean; autoHidden: boolean }>(
        `${this.apiBaseUrl}/posts/${postId}/report`,
        { reason },
        { headers: this.authHeaders(token) }
      )
    );
  }

  notifications(token: string, cursor: string): Promise<NotificationsResponse> {
    const params = cursor ? new HttpParams().set('cursor', cursor) : new HttpParams();
    return firstValueFrom(this.http.get<NotificationsResponse>(`${this.apiBaseUrl}/notifications`, {
      headers: this.authHeaders(token),
      params
    }));
  }

  notificationUnreadCount(token: string): Promise<{ unreadCount: number }> {
    return firstValueFrom(this.http.get<{ unreadCount: number }>(`${this.apiBaseUrl}/notifications/unread-count`, {
      headers: this.authHeaders(token)
    }));
  }

  markNotificationRead(token: string, id: string): Promise<{ ok: boolean }> {
    return firstValueFrom(this.http.post<{ ok: boolean }>(`${this.apiBaseUrl}/notifications/read`, { id }, {
      headers: this.authHeaders(token)
    }));
  }

  markAllNotificationsRead(token: string): Promise<{ ok: boolean }> {
    return firstValueFrom(this.http.post<{ ok: boolean }>(`${this.apiBaseUrl}/notifications/read-all`, {}, {
      headers: this.authHeaders(token)
    }));
  }

  toWsFeedUrl(): string {
    if (this.apiBaseUrl.startsWith('https://')) {
      return `${this.apiBaseUrl.replace('https://', 'wss://')}/ws/feed`;
    }

    return `${this.apiBaseUrl.replace('http://', 'ws://')}/ws/feed`;
  }

  private authHeaders(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  private withLegacyFallback<T>(primary: () => Observable<T>, legacy: () => Observable<T>): Promise<T> {
    return firstValueFrom(primary()).catch((error) => {
      if (this.shouldTryLegacy(error)) {
        return firstValueFrom(legacy());
      }

      throw error;
    });
  }

  private requestCascade<T>(attempts: Array<() => Observable<T>>): Promise<T> {
    const run = async (index: number, lastError: unknown): Promise<T> => {
      if (index >= attempts.length) {
        throw lastError;
      }

      try {
        return await firstValueFrom(attempts[index]());
      } catch (error) {
        if (this.shouldTryNextAttempt(error)) {
          return run(index + 1, error);
        }

        throw error;
      }
    };

    return run(0, new Error('No reaction request attempts configured.'));
  }

  private shouldTryLegacy(error: unknown): boolean {
    return this.shouldTryNextAttempt(error);
  }

  private shouldTryNextAttempt(error: unknown): boolean {
    return error instanceof HttpErrorResponse && (error.status === 404 || error.status === 405);
  }
}
