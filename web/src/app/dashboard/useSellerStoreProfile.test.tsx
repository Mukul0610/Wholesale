import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UI_STRINGS } from '@/lib/constants';
import { useSellerStoreProfile } from './useSellerStoreProfile';

const UI = UI_STRINGS.dashboardSeller.settings;

function jsonResponse(
    ok: boolean,
    body: unknown,
): { ok: boolean; json: () => Promise<unknown> } {
    return { ok, json: async () => body };
}

function Harness(props: {
    enabled: boolean;
    showError: (t: string) => void;
    showSuccess: (t: string) => void;
}): React.JSX.Element {
    const hook = useSellerStoreProfile({
        enabled: props.enabled,
        showError: props.showError,
        showSuccess: props.showSuccess,
    });

    return (
        <div>
            <div data-testid="storeName">{hook.storeProfileForm.storeName}</div>
            <div data-testid="logoUrl">{hook.storeProfileForm.logoUrl}</div>
            <div data-testid="linksCount">{hook.accessLinks.length}</div>
            <button onClick={() => void hook.saveStoreProfile()}>save</button>
            <button onClick={() => void hook.createAccessLink()}>create</button>
            <button onClick={() => void hook.revokeAccessLink('token1234')}>revoke</button>
            <input
                data-testid="shop-picture-input"
                type="file"
                onChange={(e) => void hook.handleShopPictureSelected(e.target.files)}
            />
        </div>
    );
}

describe('useSellerStoreProfile', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.unstubAllGlobals();
    });

    it('does not load when disabled', async () => {
        const fetchMock = vi.fn(async () => jsonResponse(true, {}));
        vi.stubGlobal('fetch', fetchMock);

        render(<Harness enabled={false} showError={vi.fn()} showSuccess={vi.fn()} />);
        await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
    });

    it('loads store profile and supports save/create/revoke happy paths', async () => {
        const showError = vi.fn();
        const showSuccess = vi.fn();

        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(true, {
                store: {
                    slug: 'new-rai',
                    displayName: 'New Rai',
                    description: 'desc',
                    logoUrl: 'https://cdn.example.com/old-shop.png',
                },
                accessLinks: [{ token: 'token1234', createdAt: 'x', revokedAt: null }],
            }))
            .mockResolvedValueOnce(jsonResponse(true, {
                url: 'https://cdn.example.com/new-shop.png',
            }))
            .mockResolvedValueOnce(jsonResponse(true, {
                store: {
                    slug: 'new-rai-updated',
                    logoUrl: 'https://cdn.example.com/new-shop.png',
                },
            }))
            .mockResolvedValueOnce(jsonResponse(true, {
                accessLink: { token: 'token9999', createdAt: 'x', revokedAt: null },
            }))
            .mockResolvedValueOnce(jsonResponse(true, {}));
        vi.stubGlobal('fetch', fetchMock);

        const { getByTestId, getByText } = render(
            <Harness enabled showError={showError} showSuccess={showSuccess} />,
        );

        await waitFor(() => expect(getByTestId('storeName').textContent).toBe('new-rai'));
        await waitFor(() => expect(getByTestId('logoUrl').textContent).toBe('https://cdn.example.com/old-shop.png'));
        await waitFor(() => expect(getByTestId('linksCount').textContent).toBe('1'));

        fireEvent.change(getByTestId('shop-picture-input'), {
            target: { files: [new File(['x'], 'shop.png', { type: 'image/png' })] },
        });
        await waitFor(() => expect(getByTestId('logoUrl').textContent).toBe('https://cdn.example.com/new-shop.png'));

        fireEvent.click(getByText('save'));
        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(UI.profileSaved));

        fireEvent.click(getByText('create'));
        await waitFor(() => expect(getByTestId('linksCount').textContent).toBe('2'));

        fireEvent.click(getByText('revoke'));
        await waitFor(() => expect(showError).not.toHaveBeenCalled());
    });

    it('handles load failure and action error/catch paths', async () => {
        const showError = vi.fn();
        const showSuccess = vi.fn();

        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(false, {}))
            .mockResolvedValueOnce(jsonResponse(false, { error: 'upload failed' }))
            .mockResolvedValueOnce(jsonResponse(false, { error: 'bad' }))
            .mockRejectedValueOnce('boom')
            .mockResolvedValueOnce(jsonResponse(false, {}));
        vi.stubGlobal('fetch', fetchMock);

        const { getByTestId, getByText } = render(
            <Harness enabled showError={showError} showSuccess={showSuccess} />,
        );

        fireEvent.change(getByTestId('shop-picture-input'), {
            target: { files: [new File(['x'], 'shop.png', { type: 'image/png' })] },
        });
        await waitFor(() => expect(showError).toHaveBeenCalledWith('upload failed'));

        fireEvent.click(getByText('save'));
        await waitFor(() => expect(showError).toHaveBeenCalledWith('bad'));
        expect(showSuccess).not.toHaveBeenCalled();

        fireEvent.click(getByText('create'));
        await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.fallbackAccessLinkCreateError));

        fireEvent.click(getByText('revoke'));
        await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.fallbackAccessLinkRevokeError));
    });

    it('surfaces server error text for create/revoke responses', async () => {
        const showError = vi.fn();
        const showSuccess = vi.fn();

        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(true, {
                store: { slug: 'new-rai', displayName: '', description: '', logoUrl: '' },
                accessLinks: [],
            }))
            .mockResolvedValueOnce(jsonResponse(false, { error: 'create failed' }))
            .mockResolvedValueOnce(jsonResponse(false, { error: 'revoke failed' }));
        vi.stubGlobal('fetch', fetchMock);

        const { getByText } = render(
            <Harness enabled showError={showError} showSuccess={showSuccess} />,
        );

        fireEvent.click(getByText('create'));
        await waitFor(() => expect(showError).toHaveBeenCalledWith('create failed'));

        fireEvent.click(getByText('revoke'));
        await waitFor(() => expect(showError).toHaveBeenCalledWith('revoke failed'));
        expect(showSuccess).not.toHaveBeenCalled();
    });

    it('falls back when accessLinks is not an array', async () => {
        const fetchMock = vi.fn(async () => jsonResponse(true, {
            store: { slug: 'new-rai', displayName: '', description: '', logoUrl: '' },
            accessLinks: 'nope',
        }));
        vi.stubGlobal('fetch', fetchMock);

        const { getByTestId } = render(
            <Harness enabled showError={vi.fn()} showSuccess={vi.fn()} />,
        );
        await waitFor(() => expect(getByTestId('linksCount').textContent).toBe('0'));
    });

    it('uses fallback error messages when save/revoke throw non-Error values', async () => {
        const showError = vi.fn();
        const showSuccess = vi.fn();

        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(true, {
                store: { slug: 'new-rai', displayName: '', description: '', logoUrl: '' },
                accessLinks: [],
            }))
            .mockRejectedValueOnce('boom')
            .mockRejectedValueOnce({ nope: true });
        vi.stubGlobal('fetch', fetchMock);

        const { getByText } = render(
            <Harness enabled showError={showError} showSuccess={showSuccess} />,
        );

        fireEvent.click(getByText('save'));
        await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.fallbackProfileSaveError));

        fireEvent.click(getByText('revoke'));
        await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.fallbackAccessLinkRevokeError));
        expect(showSuccess).not.toHaveBeenCalled();
    });

    it('ignores empty shop picture selections', async () => {
        const fetchMock = vi.fn(async () => jsonResponse(true, {
            store: { slug: 'new-rai', displayName: '', description: '', logoUrl: '' },
            accessLinks: [],
        }));
        vi.stubGlobal('fetch', fetchMock);

        const { getByTestId } = render(
            <Harness enabled showError={vi.fn()} showSuccess={vi.fn()} />,
        );

        fireEvent.change(getByTestId('shop-picture-input'), {
            target: { files: [] },
        });

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    });

    it('skips access link insertion when token is missing', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(true, {
                store: { slug: 'new-rai', displayName: '', description: '', logoUrl: '' },
                accessLinks: [{ token: 'token1234', createdAt: 'x', revokedAt: null }],
            }))
            .mockResolvedValueOnce(jsonResponse(true, { accessLink: { createdAt: 'x', revokedAt: null } }));
        vi.stubGlobal('fetch', fetchMock);

        const { getByTestId, getByText } = render(
            <Harness enabled showError={vi.fn()} showSuccess={vi.fn()} />,
        );

        await waitFor(() => expect(getByTestId('linksCount').textContent).toBe('1'));
        fireEvent.click(getByText('create'));
        await waitFor(() => expect(getByTestId('linksCount').textContent).toBe('1'));
    });
});
