import { beforeEach, describe, expect, it, vi } from 'vitest';

const PrismaPgMock = vi.fn();
const PrismaClientMock = vi.fn();

vi.mock('@prisma/adapter-pg', () => ({
  PrismaPg: PrismaPgMock,
}));

vi.mock('@prisma/client', () => ({
  PrismaClient: PrismaClientMock,
}));

describe('prisma', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    delete (globalThis as { prisma?: unknown }).prisma;
  });

  it('throws when DATABASE_URL is not set', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DATABASE_URL', '');

    await expect(import('./prisma')).rejects.toThrow('DATABASE_URL is not set');
    expect(PrismaPgMock).not.toHaveBeenCalled();
    expect(PrismaClientMock).not.toHaveBeenCalled();
  });

  it('creates and caches prisma in non-production', async () => {
    const adapter = { kind: 'adapter' };
    const client = { kind: 'client' };

    vi.stubEnv('DATABASE_URL', 'postgres://example');
    vi.stubEnv('NODE_ENV', 'development');
    PrismaPgMock.mockReturnValue(adapter);
    PrismaClientMock.mockReturnValue(client);

    const mod = await import('./prisma');

    expect(PrismaPgMock).toHaveBeenCalledWith({ connectionString: 'postgres://example' });
    expect(PrismaClientMock).toHaveBeenCalledWith({ adapter });
    expect(mod.prisma).toBe(client);
    expect((globalThis as { prisma?: unknown }).prisma).toBe(client);
  });

  it('reuses global prisma instance when already available', async () => {
    const existing = { kind: 'existing-client' };
    (globalThis as { prisma?: unknown }).prisma = existing;

    const mod = await import('./prisma');

    expect(mod.prisma).toBe(existing);
    expect(PrismaPgMock).not.toHaveBeenCalled();
    expect(PrismaClientMock).not.toHaveBeenCalled();
  });

  it('does not cache prisma on global in production', async () => {
    const adapter = { kind: 'adapter' };
    const client = { kind: 'client' };

    vi.stubEnv('DATABASE_URL', 'postgres://example');
    vi.stubEnv('NODE_ENV', 'production');
    PrismaPgMock.mockReturnValue(adapter);
    PrismaClientMock.mockReturnValue(client);

    const mod = await import('./prisma');

    expect(mod.prisma).toBe(client);
    expect((globalThis as { prisma?: unknown }).prisma).toBeUndefined();
  });
});
