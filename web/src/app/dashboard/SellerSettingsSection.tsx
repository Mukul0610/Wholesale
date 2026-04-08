import { UI_STRINGS } from '@/lib/constants';
import type { StoreAccessLink } from '@/lib/types';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

export type StoreProfileForm = {
    storeName: string;
    displayName: string;
    description: string;
    logoUrl: string;
};

export type SellerSettingsSectionProps = {
    storePublic: boolean;
    savingSettings: boolean;
    onSetStorePublic: (value: boolean) => void;
    onSaveSettings: () => void;

    storeProfileForm: StoreProfileForm;
    accessLinks: StoreAccessLink[];
    savingStoreProfile: boolean;
    creatingAccessLink: boolean;
    uploadingShopPicture: boolean;
    onSetStoreProfileForm: (updater: (prev: StoreProfileForm) => StoreProfileForm) => void;
    onShopPictureSelected: (files: FileList | null) => void;
    onSaveStoreProfile: () => void;
    onCreateAccessLink: () => void;
    onRevokeAccessLink: (token: string) => void;
};

export function SellerSettingsSection(props: SellerSettingsSectionProps): React.JSX.Element {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const slug = props.storeProfileForm.storeName.trim();
    const baseStoreUrl = origin && slug ? `${origin}/store/${encodeURIComponent(slug)}` : '';

    return (
        <div className="card" style={{ padding: '1rem' }}>
            <h2>{SELLER_DASHBOARD_UI.settings.storeSettings}</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                    className="btn btn-secondary"
                    onClick={() => props.onSetStorePublic(false)}
                >
                    {SELLER_DASHBOARD_UI.settings.privateMode}
                </button>
                <button
                    className="btn btn-secondary"
                    onClick={() => props.onSetStorePublic(true)}
                >
                    {SELLER_DASHBOARD_UI.settings.publicMode}
                </button>
            </div>
            <button
                className="btn btn-primary"
                style={{ marginTop: '0.75rem' }}
                onClick={props.onSaveSettings}
                disabled={props.savingSettings}
            >
                {props.savingSettings
                    ? SELLER_DASHBOARD_UI.settings.saving
                    : SELLER_DASHBOARD_UI.settings.saveSettings}
            </button>

            <div style={{ marginTop: '1.25rem' }}>
                <h2>{SELLER_DASHBOARD_UI.settings.storeProfileTitle}</h2>
                <div className="form-group">
                    <label className="form-label">{SELLER_DASHBOARD_UI.settings.shopPictureLabel}</label>
                    {props.storeProfileForm.logoUrl ? (
                        <img
                            src={props.storeProfileForm.logoUrl}
                            alt={SELLER_DASHBOARD_UI.settings.shopPictureAlt}
                            style={{ width: '96px', height: '96px', borderRadius: '12px', objectFit: 'cover', marginBottom: '0.5rem' }}
                        />
                    ) : null}
                    <input
                        data-testid="shop-picture-input"
                        type="file"
                        accept="image/*"
                        aria-label={SELLER_DASHBOARD_UI.settings.uploadShopPicture}
                        onChange={(e) => props.onShopPictureSelected(e.target.files)}
                    />
                    {props.uploadingShopPicture ? (
                        <p style={{ marginTop: '0.4rem', opacity: 0.85 }}>
                            {SELLER_DASHBOARD_UI.settings.uploadingShopPicture}
                        </p>
                    ) : null}
                </div>
                <div className="form-group">
                    <label className="form-label">{SELLER_DASHBOARD_UI.settings.storeNameLabel}</label>
                    <input
                        className="form-input"
                        placeholder={SELLER_DASHBOARD_UI.settings.storeNamePlaceholder}
                        value={props.storeProfileForm.storeName}
                        onChange={(e) =>
                            props.onSetStoreProfileForm((prev) => ({
                                ...prev,
                                storeName: e.target.value,
                            }))
                        }
                    />
                </div>
                <div className="form-group">
                    <label className="form-label">{SELLER_DASHBOARD_UI.settings.displayNameLabel}</label>
                    <input
                        className="form-input"
                        placeholder={SELLER_DASHBOARD_UI.settings.displayNamePlaceholder}
                        value={props.storeProfileForm.displayName}
                        onChange={(e) =>
                            props.onSetStoreProfileForm((prev) => ({
                                ...prev,
                                displayName: e.target.value,
                            }))
                        }
                    />
                </div>
                <div className="form-group">
                    <label className="form-label">{SELLER_DASHBOARD_UI.settings.descriptionLabel}</label>
                    <input
                        className="form-input"
                        placeholder={SELLER_DASHBOARD_UI.settings.descriptionPlaceholder}
                        value={props.storeProfileForm.description}
                        onChange={(e) =>
                            props.onSetStoreProfileForm((prev) => ({
                                ...prev,
                                description: e.target.value,
                            }))
                        }
                    />
                </div>
                <button
                    className="btn btn-primary"
                    onClick={props.onSaveStoreProfile}
                    disabled={props.savingStoreProfile}
                >
                    {props.savingStoreProfile
                        ? SELLER_DASHBOARD_UI.settings.savingProfile
                        : SELLER_DASHBOARD_UI.settings.saveProfile}
                </button>
                {baseStoreUrl && (
                    <div style={{ marginTop: '0.5rem', wordBreak: 'break-all', opacity: 0.9 }}>
                        {baseStoreUrl}
                    </div>
                )}
            </div>

            <div style={{ marginTop: '1.25rem' }}>
                <h2>{SELLER_DASHBOARD_UI.settings.accessLinksTitle}</h2>
                <button
                    className="btn btn-secondary"
                    onClick={props.onCreateAccessLink}
                    disabled={props.creatingAccessLink}
                >
                    {props.creatingAccessLink
                        ? SELLER_DASHBOARD_UI.settings.creatingAccessLink
                        : SELLER_DASHBOARD_UI.settings.createAccessLink}
                </button>

                <div
                    style={{
                        marginTop: '0.75rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                    }}
                >
                    {props.accessLinks.map((link) => {
                        const href = baseStoreUrl
                            ? `${baseStoreUrl}?token=${encodeURIComponent(link.token)}`
                            : link.token;

                        return (
                            <div
                                key={link.token}
                                style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
                            >
                                <input className="form-input" value={href} readOnly />
                                {link.revokedAt
                                    ? (
                                        <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                                            {SELLER_DASHBOARD_UI.settings.accessLinkRevokedBadge}
                                        </span>
                                    )
                                    : (
                                        <button
                                            className="btn btn-danger btn-sm"
                                            onClick={() => props.onRevokeAccessLink(link.token)}
                                        >
                                            {SELLER_DASHBOARD_UI.settings.revokeAccessLink}
                                        </button>
                                    )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
