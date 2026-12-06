import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  NgZone,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityNotification } from '../../core/models/notification.model';
import { NOTIFICATION_POLL_MS, NotificationsService } from '../../core/services/notifications.service';
import { SessionService } from '../../core/services/session.service';
import { EmojiContentComponent } from '../../ui/emoji-content/emoji-content.component';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-activity-page',
  standalone: true,
  imports: [DatePipe, EmojiContentComponent, IconComponent, RouterLink],
  templateUrl: './activity-page.component.html',
  styleUrl: './activity-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ActivityPageComponent {
  private readonly notifications = inject(NotificationsService);
  private readonly session = inject(SessionService);
  private readonly page = signal({ userId: '', items: [] as ActivityNotification[], nextCursor: '' });
  readonly browsingOlder = signal(false);

  readonly items = computed(() => this.page().userId === this.session.userID() ? this.page().items : []);
  readonly nextCursor = computed(() => this.page().userId === this.session.userID() ? this.page().nextCursor : '');
  readonly hasUnread = computed(() => this.notifications.unreadCount() > 0 || this.items().some((item) => !item.read));
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');

  constructor() {
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      void this.load();
      const timer = zone.runOutsideAngular(() => setInterval(() => {
        if (!this.browsingOlder() && !this.error()) {
          void this.load(false, true);
        }
      }, NOTIFICATION_POLL_MS));
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  async load(append = false, background = false): Promise<void> {
    if (this.busy()) {
      return;
    }
    const cursor = append ? this.nextCursor() : '';
    if (append && !cursor) {
      return;
    }
    this.busy.set(true);
    if (!background) {
      this.error.set('');
    }
    try {
      const before = this.page();
      const { data, userId } = await this.notifications.list(cursor);
      if (userId !== this.session.userID() || (append && userId !== before.userId)) {
        return;
      }
      this.page.set({
        userId,
        items: append ? [...this.page().items, ...data.notifications] : data.notifications,
        nextCursor: data.nextCursor
      });
      this.browsingOlder.set(append);
    } catch {
      if (!background) {
        this.error.set(append ? 'Could not load older notifications.' : 'Could not load your activity.');
      }
    } finally {
      this.loading.set(false);
      this.busy.set(false);
    }
  }

  async markAllRead(): Promise<void> {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const userId = this.page().userId;
      await this.notifications.markAllRead();
      if (userId === this.session.userID()) {
        this.page.update((page) => ({ ...page, items: page.items.map((item) => ({ ...item, read: true })) }));
      }
    } catch {
      this.error.set('Could not mark notifications as read.');
    } finally {
      this.busy.set(false);
    }
  }

  async markRead(item: ActivityNotification): Promise<void> {
    if (item.read) {
      return;
    }
    try {
      await this.notifications.markRead(item.id);
      this.page.update((page) => ({
        ...page,
        items: page.items.map((notification) => notification.id === item.id ? { ...notification, read: true } : notification)
      }));
    } catch {
      this.error.set('Could not mark the notification as read.');
    }
  }
}
