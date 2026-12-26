import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { compareReminders, type Reminder } from '../model/plan-reminders';

const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
});

let working: Promise<void> = Promise.resolve();

export function applyReminders(planned: readonly Reminder[]): Promise<void> {
  working = working.catch(() => undefined).then(() => apply(planned));
  return working;
}

export const clearReminders = () => applyReminders([]);

export async function askToNotify(): Promise<boolean> {
  await createChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) {
    return current.granted;
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function canNotify(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

async function apply(planned: readonly Reminder[]): Promise<void> {
  await createChannel();
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const { cancel, schedule } = compareReminders(
    planned,
    scheduled.map(({ identifier, content }) => ({
      id: identifier,
      title: content.title,
      body: content.body,
    })),
  );
  for (const id of cancel) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
  for (const { id, title, body, at, url } of schedule) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, data: { url } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL,
      },
    });
  }
}

async function createChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Lembretes',
    importance: AndroidImportance.HIGH,
  });
}
