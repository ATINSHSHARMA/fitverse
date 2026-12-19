import AsyncStorage from '@react-native-async-storage/async-storage';

const QUEUE_KEY = 'fitverse_offline_queue_v1';

export interface QueuedMutation {
  id: string;
  table: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export async function enqueueOfflineMutation(
  table: string,
  payload: Record<string, unknown>
): Promise<void> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  const current: QueuedMutation[] = raw ? JSON.parse(raw) : [];
  current.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    table,
    payload,
    createdAt: new Date().toISOString(),
  });
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(current));
}

export async function getOfflineQueueCount(): Promise<number> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  const current: QueuedMutation[] = raw ? JSON.parse(raw) : [];
  return current.length;
}

export async function flushOfflineQueue(
  executor: (item: QueuedMutation) => Promise<boolean>
): Promise<number> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  const current: QueuedMutation[] = raw ? JSON.parse(raw) : [];
  if (current.length === 0) return 0;

  const remaining: QueuedMutation[] = [];
  let synced = 0;

  for (const item of current) {
    try {
      const ok = await executor(item);
      if (ok) synced += 1;
      else remaining.push(item);
    } catch {
      remaining.push(item);
    }
  }

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return synced;
}
