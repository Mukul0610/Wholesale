import { appendFile, mkdir, readdir, readFile, stat, unlink } from 'fs/promises';
import path from 'path';
import {
    DEFAULT_LOG_LEVEL,
    DEFAULT_LOG_PURGE_INTERVAL_MS,
    DEFAULT_LOG_RETENTION_DAYS,
    LOG_LEVELS,
} from '@/lib/constants';

type LogLevel = keyof typeof LOG_LEVELS;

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
    error?: {
        name?: string;
        message: string;
        stack?: string;
    };
};

type SearchLogsInput = {
    level?: LogLevel;
    query?: string;
    scope?: string;
    from?: Date;
    to?: Date;
    limit?: number;
};

const LOG_DIR = process.env.LOG_DIR?.trim() || path.join(process.cwd(), 'logs');
const LOG_RETENTION_DAYS = Number.parseInt(process.env.LOG_RETENTION_DAYS || '', 10) || DEFAULT_LOG_RETENTION_DAYS;
const LOG_PURGE_INTERVAL_MS = Number.parseInt(process.env.LOG_PURGE_INTERVAL_MS || '', 10) || DEFAULT_LOG_PURGE_INTERVAL_MS;
const DETAILED_LOGS = process.env.LOG_DETAILED === 'true';
const IS_LOCAL = (process.env.NODE_ENV || 'development') !== 'production';
const PERSIST_TO_FILE = process.env.LOG_PERSIST_TO_FILE === 'true' || IS_LOCAL;
const configuredLogLevel = process.env.LOG_LEVEL?.toLowerCase() as LogLevel | undefined;
const EFFECTIVE_LOG_LEVEL =
    configuredLogLevel ||
    (DETAILED_LOGS ? LOG_LEVELS.debug : (DEFAULT_LOG_LEVEL as LogLevel));

let purgeTimerStarted = false;
let writeQueue: Promise<void> = Promise.resolve();

function getLogFilePath(date: Date): string {
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(date.getUTCDate()).padStart(2, '0');
    return path.join(LOG_DIR, `${yyyy}-${mm}-${dd}.jsonl`);
}

function parseJsonSafely(value: string): LogEntry | null {
    try {
        return JSON.parse(value) as LogEntry;
    } catch {
        return null;
    }
}

function shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_ORDER[level] >= LOG_LEVEL_ORDER[EFFECTIVE_LOG_LEVEL];
}

function normalizeError(error: unknown): LogEntry['error'] | undefined {
    if (!error) return undefined;
    if (error instanceof Error) {
        return {
            name: error.name,
            message: error.message,
            stack: error.stack,
        };
    }

    if (typeof error === 'string') {
        return { message: error };
    }

    return { message: 'Unknown error' };
}

async function ensureLogDir(): Promise<void> {
    await mkdir(LOG_DIR, { recursive: true });
}

async function appendLogEntry(entry: LogEntry): Promise<void> {
    if (!PERSIST_TO_FILE) return;

    writeQueue = writeQueue.then(async () => {
        await ensureLogDir();
        const filePath = getLogFilePath(new Date(entry.timestamp));
        await appendFile(filePath, `${JSON.stringify(entry)}\n`, 'utf8');
    }).catch(() => {
        // Prevent queue poisoning if one write fails.
    });

    await writeQueue;
}

async function purgeExpiredLogs(): Promise<void> {
    if (!PERSIST_TO_FILE) return;

    await ensureLogDir();
    const files = await readdir(LOG_DIR);
    const now = Date.now();
    const retentionMs = LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000;

    await Promise.all(
        files
            .filter((name) => name.endsWith('.jsonl'))
            .map(async (name) => {
                const fullPath = path.join(LOG_DIR, name);
                const fileStats = await stat(fullPath);
                if (now - fileStats.mtimeMs > retentionMs) {
                    await unlink(fullPath);
                }
            }),
    );
}

function startPurgeTimer(): void {
    if (purgeTimerStarted || !PERSIST_TO_FILE) return;

    purgeTimerStarted = true;
    void purgeExpiredLogs();

    const timer = setInterval(() => {
        void purgeExpiredLogs();
    }, LOG_PURGE_INTERVAL_MS);

    timer.unref?.();
}

function emitToConsole(entry: LogEntry): void {
    const payload = JSON.stringify(entry);

    if (entry.level === 'error') {
        console.error(payload);
        return;
    }

    if (entry.level === 'warn') {
        console.warn(payload);
        return;
    }

    console.log(payload);
}

async function writeEntry(entry: LogEntry): Promise<void> {
    if (!shouldLog(entry.level)) return;

    emitToConsole(entry);
    await appendLogEntry(entry);
}

function isWithinTimeRange(entry: LogEntry, input: SearchLogsInput): boolean {
    const stamp = new Date(entry.timestamp).getTime();
    if (input.from && stamp < input.from.getTime()) return false;
    if (input.to && stamp > input.to.getTime()) return false;
    return true;
}

function matchesSearchInput(entry: LogEntry, line: string, input: SearchLogsInput): boolean {
    if (input.level && entry.level !== input.level) return false;
    if (input.scope && entry.scope !== input.scope) return false;
    if (input.query && !line.toLowerCase().includes(input.query.toLowerCase())) return false;
    return isWithinTimeRange(entry, input);
}

export function createAppLogger(scope: string): {
    debug: (message: string, context?: LogContext) => void;
    info: (message: string, context?: LogContext) => void;
    warn: (message: string, context?: LogContext, error?: unknown) => void;
    error: (message: string, context?: LogContext, error?: unknown) => void;
} {
    startPurgeTimer();

    function withEntry(level: LogLevel, message: string, context?: LogContext, error?: unknown): Promise<void> {
        const entry: LogEntry = {
            timestamp: new Date().toISOString(),
            level,
            scope,
            message,
        };

        if (context && Object.keys(context).length > 0) {
            entry.context = context;
        }

        const normalizedError = normalizeError(error);
        if (normalizedError) {
            entry.error = normalizedError;
        }

        return writeEntry(entry);
    }

    return {
        debug(message: string, context?: LogContext): void {
            void withEntry('debug', message, context);
        },
        info(message: string, context?: LogContext): void {
            void withEntry('info', message, context);
        },
        warn(message: string, context?: LogContext, error?: unknown): void {
            void withEntry('warn', message, context, error);
        },
        error(message: string, context?: LogContext, error?: unknown): void {
            void withEntry('error', message, context, error);
        },
    };
}

export async function searchLogs(input: SearchLogsInput = {}): Promise<LogEntry[]> {
    if (!PERSIST_TO_FILE) return [];

    await ensureLogDir();
    const files = (await readdir(LOG_DIR))
        .filter((name) => name.endsWith('.jsonl'))
        .sort();

    const max = input.limit && input.limit > 0 ? input.limit : 200;
    const results: LogEntry[] = [];

    for (const file of files) {
        const content = await readFile(path.join(LOG_DIR, file), 'utf8');
        const lines = content.split('\n').filter(Boolean);

        for (const line of lines) {
            const entry = parseJsonSafely(line);
            if (!entry) continue;
            if (!matchesSearchInput(entry, line, input)) continue;

            results.push(entry);
            if (results.length >= max) {
                return results;
            }
        }
    }

    return results;
}

export async function forceLogPurge(): Promise<void> {
    await purgeExpiredLogs();
}

export type { LogEntry, LogLevel, LogContext, SearchLogsInput };
