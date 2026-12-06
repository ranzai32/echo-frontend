import { HttpErrorResponse } from '@angular/common/http';
import { afterNextRender, computed, DestroyRef, effect, inject, Injectable, NgZone, signal, untracked } from '@angular/core';
import { NotificationsResponse } from '../models/notification.model';
import { ApiService } from './api.service';
import { SessionService } from './session.service';

export const NOTIFICATION_POLL_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionService);
  private readonly count = signal({ userId: '', value: 0 });
  private countRequest = 0;

  readonly unreadCount = computed(() => {
    const count = this.count();
    return count.userId === this.session.userID() ? count.value : 0;
  });

  constructor() {
    const ready = signal(false);
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      ready.set(true);
      const timer = zone.runOutsideAngular(() => setInterval(() => void this.refreshCount(), NOTIFICATION_POLL_MS));
      destroyRef.onDestroy(() => clearInterval(timer));
    });
    effect(() => {
      if (ready()) {
        const token = this.session.token();
        untracked(() => void this.refreshCount(token));
      }
    });
  }

  list(cursor = ''): Promise<{ data: NotificationsResponse; userId: string }> {
    return this.withSession((token) => this.api.notifications(token, cursor));
  }

  async markRead(id: string): Promise<void> {
    await this.withSession((token) => this.api.markNotificationRead(token, id), false);
    void this.refreshCount();
  }

  async markAllRead(): Promise<void> {
    await this.withSession((token) => this.api.markAllNotificationsRead(token), false);
    void this.refreshCount();
  }

  private async refreshCount(token = this.session.token()): Promise<void> {
    if (!token) {
      return;
    }
    const userId = this.session.userID();
    const request = ++this.countRequest;
    try {
      const { unreadCount } = await this.api.notificationUnreadCount(token);
      if (request === this.countRequest && token === this.session.token()) {
        this.count.set({ userId, value: unreadCount });
      }
    } catch {
      // Keep the last count for this session and retry on the next poll.
    }
  }

  private async withSession<T>(request: (token: string) => Promise<T>, allowUserChange = true): Promise<{ data: T; userId: string }> {
    if (!this.session.token()) {
      await this.session.ensureSession();
    }
    const token = this.session.token();
    const userId = this.session.userID();
    try {
      return { data: await request(token), userId };
    } catch (error) {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        throw error;
      }
    }

    if (token === this.session.token()) {
      await this.session.ensureSession();
    }
    const retriedUser = this.session.userID();
    if (!allowUserChange && retriedUser !== userId) {
      throw new Error('The anonymous session has changed.');
    }
    return { data: await request(this.session.token()), userId: retriedUser };
  }
}
