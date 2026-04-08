'use client';

import { useCallback, useEffect, useState } from 'react';
import { API_ENDPOINTS, UI_STRINGS } from '@/lib/constants';
import type { StoreAccessLink } from '@/lib/types';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

export type StoreProfileForm = {
  storeName: string;
  displayName: string;
  description: string;
  logoUrl: string;
};

function emptyStoreProfileForm(): StoreProfileForm {
  return { storeName: '', displayName: '', description: '', logoUrl: '' };
}

export function useSellerStoreProfile(params: {
  enabled: boolean;
  showError: (text: string) => void;
  showSuccess: (text: string) => void;
}): {
  storeProfileForm: StoreProfileForm;
  setStoreProfileForm: React.Dispatch<React.SetStateAction<StoreProfileForm>>;
  accessLinks: StoreAccessLink[];
  savingStoreProfile: boolean;
  creatingAccessLink: boolean;
  uploadingShopPicture: boolean;
  handleShopPictureSelected: (files: FileList | null) => Promise<void>;
  saveStoreProfile: () => Promise<void>;
  createAccessLink: () => Promise<void>;
  revokeAccessLink: (token: string) => Promise<void>;
} {
  const [storeProfileForm, setStoreProfileForm] = useState<StoreProfileForm>(emptyStoreProfileForm());
  const [accessLinks, setAccessLinks] = useState<StoreAccessLink[]>([]);
  const [savingStoreProfile, setSavingStoreProfile] = useState(false);
  const [creatingAccessLink, setCreatingAccessLink] = useState(false);
  const [uploadingShopPicture, setUploadingShopPicture] = useState(false);

  useEffect(() => {
    async function load(): Promise<void> {
      if (!params.enabled) return;

      const res = await fetch(API_ENDPOINTS.resources.sellerStore);
      const data = await res.json();
      if (!res.ok || !data?.store) return;

      setStoreProfileForm({
        storeName: String(data.store.slug || ''),
        displayName: String(data.store.displayName || ''),
        description: String(data.store.description || ''),
        logoUrl: String(data.store.logoUrl || ''),
      });
      setAccessLinks(Array.isArray(data.accessLinks) ? data.accessLinks : []);
    }

    void load();
  }, [params.enabled]);

  const saveStoreProfile = useCallback(async (): Promise<void> => {
    try {
      setSavingStoreProfile(true);
      const res = await fetch(API_ENDPOINTS.resources.sellerStore, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName: storeProfileForm.storeName,
          displayName: storeProfileForm.displayName || undefined,
          description: storeProfileForm.description || undefined,
          logoUrl: storeProfileForm.logoUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || SELLER_DASHBOARD_UI.settings.fallbackProfileSaveError);
      }

      setStoreProfileForm((prev) => ({
        ...prev,
        storeName: String(data?.store?.slug || prev.storeName),
        logoUrl: String(data?.store?.logoUrl || prev.logoUrl || ''),
      }));
      params.showSuccess(SELLER_DASHBOARD_UI.settings.profileSaved);
    } catch (err: unknown) {
      const msg = err instanceof Error
        ? err.message
        : SELLER_DASHBOARD_UI.settings.fallbackProfileSaveError;
      params.showError(msg);
    } finally {
      setSavingStoreProfile(false);
    }
  }, [
    params,
    storeProfileForm.description,
    storeProfileForm.displayName,
    storeProfileForm.logoUrl,
    storeProfileForm.storeName,
  ]);

  const handleShopPictureSelected = useCallback(async (files: FileList | null): Promise<void> => {
    const file = files && files.length > 0 ? files[0] : null;
    if (!file) return;

    try {
      setUploadingShopPicture(true);
      const formData = new FormData();
      formData.set('file', file);
      const res = await fetch(API_ENDPOINTS.resources.upload, { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok || typeof data.url !== 'string' || !data.url.trim()) {
        throw new Error(data.error || SELLER_DASHBOARD_UI.settings.shopPictureUploadError);
      }

      setStoreProfileForm((prev) => ({ ...prev, logoUrl: data.url }));
    } catch (err: unknown) {
      const msg = err instanceof Error
        ? err.message
        : SELLER_DASHBOARD_UI.settings.shopPictureUploadError;
      params.showError(msg);
    } finally {
      setUploadingShopPicture(false);
    }
  }, [params]);

  const createAccessLink = useCallback(async (): Promise<void> => {
    try {
      setCreatingAccessLink(true);
      const res = await fetch(API_ENDPOINTS.resources.sellerStoreAccessLinks, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || SELLER_DASHBOARD_UI.settings.fallbackAccessLinkCreateError);
      }
      if (data?.accessLink?.token) {
        setAccessLinks((prev) => [data.accessLink, ...prev]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error
        ? err.message
        : SELLER_DASHBOARD_UI.settings.fallbackAccessLinkCreateError;
      params.showError(msg);
    } finally {
      setCreatingAccessLink(false);
    }
  }, [params]);

  const revokeAccessLink = useCallback(async (token: string): Promise<void> => {
    try {
      const qs = new URLSearchParams();
      qs.set('token', token);
      const res = await fetch(`${API_ENDPOINTS.resources.sellerStoreAccessLinks}?${qs}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || SELLER_DASHBOARD_UI.settings.fallbackAccessLinkRevokeError);
      }

      setAccessLinks((prev) => prev.map((l) => (
        l.token === token ? { ...l, revokedAt: new Date().toISOString() } : l
      )));
    } catch (err: unknown) {
      const msg = err instanceof Error
        ? err.message
        : SELLER_DASHBOARD_UI.settings.fallbackAccessLinkRevokeError;
      params.showError(msg);
    }
  }, [params]);

  return {
    storeProfileForm,
    setStoreProfileForm,
    accessLinks,
    savingStoreProfile,
    creatingAccessLink,
    uploadingShopPicture,
    handleShopPictureSelected,
    saveStoreProfile,
    createAccessLink,
    revokeAccessLink,
  };
}
