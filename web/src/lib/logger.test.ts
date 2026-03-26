import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const appendFile = vi.fn();
const mkdir = vi.fn();
const readdir = vi.fn();
const readFile = vi.fn();
const stat = vi.fn();
const unlink = vi.fn();

vi.mock('fs/promises', () => ({
    appendFile,
    mkdir,
    readdir,
    readFile,
    stat,
    unlink,
}));

describe('logger', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();

        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('LOG_PERSIST_TO_FILE', 'true');
        vi.stubEnv('LOG_DETAILED', 'false');
        vi.stubEnv('LOG_LEVEL', 'info');
        vi.stubEnv('LOG_DIR', './logs');
        vi.stubEnv('LOG_RETENTION_DAYS', '14');
        vi.stubEnv('LOG_PURGE_INTERVAL_MS', '3600000');

        readdir.mockResolvedValue([]);
        stat.mockResolvedValue({ mtimeMs: Date.now() });
        readFile.mockResolvedValue('');
        appendFile.mockResolvedValue(undefined);
        mkdir.mockResolvedValue(undefined);
        unlink.mockResolvedValue(undefined);

        vi.spyOn(global, 'setInterval').mockReturnValue({
            unref: vi.fn(),
        } as unknown as NodeJS.Timeout);

        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
    });

    it('writes structured logs to console and filesystem', async () => {
        const loggerModule = await import('./logger');
        const logger = loggerModule.createAppLogger('api.test');

        logger.info('request completed', { path: '/api/test', status: 200 });
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(mkdir).toHaveBeenCalled();
        expect(console.log).toHaveBeenCalled();
        expect(appendFile).toHaveBeenCalledTimes(1);

        const payload = appendFile.mock.calls[0][1] as string;
        expect(payload).toContain('"scope":"api.test"');
        expect(payload).toContain('"message":"request completed"');
        expect(payload).toContain('"level":"info"');
    });

    it('suppresses debug logs when detailed logging is disabled', async () => {
        const loggerModule = await import('./logger');
        const logger = loggerModule.createAppLogger('api.debug');

        logger.debug('hidden debug', { flag: true });
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(appendFile).not.toHaveBeenCalled();
        expect(console.log).not.toHaveBeenCalled();
    });

    it('searches log files with filters', async () => {
        const loggerModule = await import('./logger');

        readdir.mockResolvedValue(['2026-03-25.jsonl']);
        readFile.mockResolvedValue(
            [
                JSON.stringify({
                    timestamp: '2026-03-25T10:00:00.000Z',
                    level: 'info',
                    scope: 'api.products',
                    message: 'ok',
                }),
                JSON.stringify({
                    timestamp: '2026-03-25T10:01:00.000Z',
                    level: 'error',
                    scope: 'api.products',
                    message: 'boom happened',
                }),
            ].join('\n'),
        );

        const found = await loggerModule.searchLogs({
            level: 'error',
            scope: 'api.products',
            query: 'boom',
        });

        expect(found).toHaveLength(1);
        expect(found[0].message).toBe('boom happened');
    });

    it('logs warn/error payloads and normalizes non-error values', async () => {
        const loggerModule = await import('./logger');
        const logger = loggerModule.createAppLogger('api.normalize');

        logger.warn('warn with string error', {}, 'warn-string');
        logger.error('error with unknown value', undefined, { not: 'an-error' });
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(console.warn).toHaveBeenCalledTimes(1);
        expect(console.error).toHaveBeenCalledTimes(1);

        const warnPayload = appendFile.mock.calls[0][1] as string;
        const errorPayload = appendFile.mock.calls[1][1] as string;
        expect(warnPayload).toContain('"message":"warn-string"');
        expect(errorPayload).toContain('"message":"Unknown error"');
    });

    it('applies date range and limit while ignoring invalid lines in search', async () => {
        const loggerModule = await import('./logger');

        readdir.mockResolvedValue(['2026-03-25.jsonl']);
        readFile.mockResolvedValue(
            [
                'not-json-line',
                JSON.stringify({
                    timestamp: '2026-03-25T09:00:00.000Z',
                    level: 'info',
                    scope: 'api.any',
                    message: 'old',
                }),
                JSON.stringify({
                    timestamp: '2026-03-25T12:00:00.000Z',
                    level: 'info',
                    scope: 'api.any',
                    message: 'inside-window',
                }),
            ].join('\n'),
        );

        const found = await loggerModule.searchLogs({
            from: new Date('2026-03-25T11:00:00.000Z'),
            to: new Date('2026-03-25T13:00:00.000Z'),
            limit: 1,
        });

        expect(found).toHaveLength(1);
        expect(found[0].message).toBe('inside-window');
    });

    it('skips file operations when persistence is disabled', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('LOG_PERSIST_TO_FILE', 'false');

        const loggerModule = await import('./logger');
        const logger = loggerModule.createAppLogger('api.no.persist');

        logger.info('no file write');
        await new Promise((resolve) => setTimeout(resolve, 0));

        const found = await loggerModule.searchLogs({ query: 'no file write' });
        await loggerModule.forceLogPurge();

        expect(appendFile).not.toHaveBeenCalled();
        expect(mkdir).not.toHaveBeenCalled();
        expect(found).toEqual([]);
    });

    it('purges old log files according to retention policy', async () => {
        vi.stubEnv('LOG_RETENTION_DAYS', '1');

        const loggerModule = await import('./logger');

        const now = Date.now();
        readdir.mockResolvedValue(['old.jsonl', 'fresh.jsonl']);
        stat.mockImplementation(async (filePath: string) => {
            if (filePath.endsWith('old.jsonl')) {
                return { mtimeMs: now - (3 * 24 * 60 * 60 * 1000) };
            }
            return { mtimeMs: now };
        });

        await loggerModule.forceLogPurge();

        expect(unlink).toHaveBeenCalledTimes(1);
        expect(unlink.mock.calls[0][0]).toContain('old.jsonl');
    });
});
