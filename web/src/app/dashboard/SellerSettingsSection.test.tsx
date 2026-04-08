import { fireEvent, render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SellerSettingsSection } from './SellerSettingsSection';
import { UI_STRINGS } from '@/lib/constants';

const UI = UI_STRINGS.dashboardSeller.settings;

describe('SellerSettingsSection', () => {
    it('renders base store URL, allows updates, and handles active/revoked links', async () => {
        const onSetStorePublic = vi.fn();
        const onSaveSettings = vi.fn();
        const onSaveStoreProfile = vi.fn();
        const onCreateAccessLink = vi.fn();
        const onRevokeAccessLink = vi.fn();

        let form = { storeName: 'my-store', displayName: '', description: '', logoUrl: '' };
        const onSetStoreProfileForm = vi.fn((updater: (prev: typeof form) => typeof form) => {
            form = updater(form);
            return form;
        });

        const { getByTestId, getByText, getByPlaceholderText, getAllByDisplayValue } = render(
            <SellerSettingsSection
                storePublic={false}
                savingSettings={false}
                onSetStorePublic={onSetStorePublic}
                onSaveSettings={onSaveSettings}
                storeProfileForm={form}
                accessLinks={[
                    { token: 'token1234', createdAt: 'x', revokedAt: null },
                    { token: 'token5678', createdAt: 'x', revokedAt: '2026-01-01T00:00:00.000Z' },
                ]}
                savingStoreProfile={false}
                creatingAccessLink={false}
                uploadingShopPicture={false}
                onSetStoreProfileForm={onSetStoreProfileForm}
                onShopPictureSelected={vi.fn()}
                onSaveStoreProfile={onSaveStoreProfile}
                onCreateAccessLink={onCreateAccessLink}
                onRevokeAccessLink={onRevokeAccessLink}
            />,
        );

        fireEvent.change(getByTestId('shop-picture-input'), {
            target: { files: [new File(['x'], 'shop.png', { type: 'image/png' })] },
        });

        fireEvent.click(getByText(UI.privateMode));
        fireEvent.click(getByText(UI.publicMode));
        fireEvent.click(getByText(UI.saveSettings));
        expect(onSetStorePublic).toHaveBeenCalledWith(false);
        expect(onSetStorePublic).toHaveBeenCalledWith(true);
        expect(onSaveSettings).toHaveBeenCalled();

        fireEvent.change(getByPlaceholderText(UI.storeNamePlaceholder), { target: { value: 'new-rai' } });
        expect(onSetStoreProfileForm).toHaveBeenCalled();

        fireEvent.change(getByPlaceholderText(UI.displayNamePlaceholder), { target: { value: 'New Rai Shop' } });
        fireEvent.change(getByPlaceholderText(UI.descriptionPlaceholder), { target: { value: 'Desc' } });

        fireEvent.click(getByText(UI.saveProfile));
        expect(onSaveStoreProfile).toHaveBeenCalled();

        fireEvent.click(getByText(UI.createAccessLink));
        expect(onCreateAccessLink).toHaveBeenCalled();

        fireEvent.click(getByText(UI.revokeAccessLink));
        expect(onRevokeAccessLink).toHaveBeenCalledWith('token1234');

        const hrefInputs = getAllByDisplayValue(/\/store\/my-store\?token=/);
        expect(hrefInputs.length).toBe(2);
    });

    it('falls back to token-only href when store URL is not available', async () => {
        const { getByDisplayValue } = render(
            <SellerSettingsSection
                storePublic={false}
                savingSettings={false}
                onSetStorePublic={vi.fn()}
                onSaveSettings={vi.fn()}
                storeProfileForm={{ storeName: '', displayName: '', description: '', logoUrl: '' }}
                accessLinks={[{ token: 'token1234', createdAt: 'x', revokedAt: null }]}
                savingStoreProfile={false}
                creatingAccessLink={false}
                uploadingShopPicture={false}
                onSetStoreProfileForm={vi.fn()}
                onShopPictureSelected={vi.fn()}
                onSaveStoreProfile={vi.fn()}
                onCreateAccessLink={vi.fn()}
                onRevokeAccessLink={vi.fn()}
            />,
        );

        expect(getByDisplayValue('token1234')).toBeTruthy();
    });

    it('renders saving state labels and revoked-only link state', async () => {
        const { getByText, queryByText } = render(
            <SellerSettingsSection
                storePublic
                savingSettings
                onSetStorePublic={vi.fn()}
                onSaveSettings={vi.fn()}
                storeProfileForm={{ storeName: 'new-rai', displayName: '', description: '', logoUrl: '' }}
                accessLinks={[{ token: 'token5678', createdAt: 'x', revokedAt: '2026-01-01T00:00:00.000Z' }]}
                savingStoreProfile
                creatingAccessLink
                uploadingShopPicture
                onSetStoreProfileForm={vi.fn()}
                onShopPictureSelected={vi.fn()}
                onSaveStoreProfile={vi.fn()}
                onCreateAccessLink={vi.fn()}
                onRevokeAccessLink={vi.fn()}
            />,
        );

        expect(getByText(UI.saving)).toBeTruthy();
        expect(getByText(UI.savingProfile)).toBeTruthy();
        expect(getByText(UI.creatingAccessLink)).toBeTruthy();
        expect(getByText(UI.uploadingShopPicture)).toBeTruthy();
        expect(getByText(UI.accessLinkRevokedBadge)).toBeTruthy();
        expect(queryByText(UI.revokeAccessLink)).toBeNull();
    });
});
