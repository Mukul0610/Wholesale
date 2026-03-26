import { DEFAULT_LOG_LEVEL, MAX_PERSISTED_LOG_ENTRIES, STORAGE_KEYS } from './constants';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVEL_ORDER: Record<LogLevel, number> = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40,
};

type LogContext = Record<string, unknown>;

type LogEntry = {
    timestamp: string;
    level: LogLevel;
    scope: string;
    message: string;
    context?: LogContext;
    error?: string;
};

type SearchLogsInput = {
    level?: LogLevel;
    query?: string;
    scope?: string;
    limit?: number;
};

type EnvContainer = {
    process?: {
        env?: Record<string, string | undefined>;
    };
};

type AsyncStorageLike = {
    getItem?: (key: string) => Promise<string | null>;
    setItem?: (key: string, value: string) => Promise<void>;
};

const EFFECTIVE_LOG_LEVEL = (
    (globalThis as EnvContainer).process?.env?.EXPO_PUBLIC_LOG_LEVEL || DEFAULT_LOG_LEVEL
) as LogLevel;
const DETAILED_LOGS =
    (globalThis as EnvContainer).process?.env?.EXPO_PUBLIC_LOG_DETAILED === 'true';

function shouldLog(level: LogLevel): boolean {
    const configured = DETAILED_LOGS ? 'debug' : EFFECTIVE_LOG_LEVEL;
    return LOG_LEVEL_ORDER[level] >= LOG_LEVEL_ORDER[configured];
}

async function getAsyncStorage(): Promise<AsyncStorageLike> {
    const module = await import('@react-native-async-storage/async-storage');
    return module.default as AsyncStorageLike;
}

async function loadStoredLogs(): Promise<LogEntry[]> {
    const storage = await getAsyncStorage();
    if (typeof storage.getItem !== 'function') return [];
    const raw = await storage.getItem(STORAGE_KEYS.logs);
    if (!raw) return [];

    try {
        const parsed = JSON.parse(raw) as LogEntry[];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

async function saveStoredLogs(logs: LogEntry[]): Promise<void> {
    const storage = await getAsyncStorage();
    if (typeof storage.setItem !== 'function') return;
    const trimmed = logs.slice(-MAX_PERSISTED_LOG_ENTRIES);
    await storage.setItem(STORAGE_KEYS.logs, JSON.stringify(trimmed));
}

function emitToConsole(entry: LogEntry): void {
    const line = JSON.stringify(entry);

    if (entry.level === 'error') {
        console.error(line);
        return;
    }

    if (entry.level === 'warn') {
        console.warn(line);
        return;
    }

    console.log(line);
}

async function writeEntry(entry: LogEntry): Promise<void> {
    if (!shouldLog(entry.level)) return;

    emitToConsole(entry);
    const current = await loadStoredLogs();
    current.push(entry);
    await saveStoredLogs(current);
}

type AppLogger = {
    debug: (message: string, context?: LogContext) => void;
    info: (message: string, context?: LogContext) => void;
    warn: (message: string, context?: LogContext, error?: unknown) => void;
    error: (message: string, context?: LogContext, error?: unknown) => void;
};

export function createAppLogger(scope: string): AppLogger {
    return {
        debug(message: string, context?: LogContext): void {
            void writeEntry({ timestamp: new Date().toISOString(), level: 'debug', scope, message, context });
        },
        info(message: string, context?: LogContext): void {
            void writeEntry({ timestamp: new Date().toISOString(), level: 'info', scope, message, context });
        },
        warn(message: string, context?: LogContext, error?: unknown): void {
            void writeEntry({
                timestamp: new Date().toISOString(),
                level: 'warn',
                scope,
                message,
                context,
                error: error instanceof Error ? error.message : typeof error === 'string' ? error : undefined,
            });
        },
        error(message: string, context?: LogContext, error?: unknown): void {
            void writeEntry({
                timestamp: new Date().toISOString(),
                level: 'error',
                scope,
                message,
                context,
                error: error instanceof Error ? error.message : typeof error === 'string' ? error : undefined,
            });
        },
    };
}

export async function searchLogs(input: SearchLogsInput = {}): Promise<LogEntry[]> {
    const logs = await loadStoredLogs();
    const result = logs.filter((entry) => {
        if (input.level && entry.level !== input.level) return false;
        if (input.scope && entry.scope !== input.scope) return false;
        if (input.query && !JSON.stringify(entry).toLowerCase().includes(input.query.toLowerCase())) return false;
        return true;
    });

    const limit = input.limit && input.limit > 0 ? input.limit : 200;
    return result.slice(-limit);
}

export async function purgeLogs(): Promise<void> {
    await saveStoredLogs([]);
}

export type { LogEntry, LogLevel, LogContext };
