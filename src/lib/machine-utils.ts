/**
 * Machine Utilities
 * 
 * Centralized logic for determining machine status and availability.
 */

// A machine is considered offline if it hasn't synced in 5 minutes.
// We use 5 minutes to be safe, as ESP32 might have intermittent network issues.
export const HEARTBEAT_THRESHOLD_MS = 5 * 60 * 1000;

/**
 * Checks if a machine is truly "Online" based on its last_sync timestamp.
 * Even if the status column says 'online', a stale last_sync means it's offline.
 */
export function isMachineOnline(lastSync: string | null | undefined, status: string | null | undefined): boolean {
    if (!lastSync) return false;
    if (status === 'offline') return false;

    const lastSyncDate = new Date(lastSync);
    const now = new Date();
    const diff = now.getTime() - lastSyncDate.getTime();

    return diff < HEARTBEAT_THRESHOLD_MS;
}

/**
 * Normalizes machine status for UI display.
 * Returns 'online' only if both status and heartbeat are valid.
 */
export function getMachineStatus(lastSync: string | null | undefined, status: string | null | undefined): 'online' | 'offline' {
    return isMachineOnline(lastSync, status) ? 'online' : 'offline';
}
