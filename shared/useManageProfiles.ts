import { useEffect, useState } from "react";
import {
  getActiveProfileId,
  getProfiles,
  PlannerProfile,
  sanitizeProfileSuffix,
  subscribeProfiles,
} from "./profiles";

interface UseManageProfilesOptions {
  isOpen: boolean;
  createProfile: (
    name: string,
    suffix: string
  ) => Promise<{ profile: PlannerProfile } | { error: string }>;
  renameProfile: (profileId: string, newName: string) => Promise<PlannerProfile[]>;
  deleteProfile: (profileId: string) => Promise<void>;
  switchProfile: (profileId: string) => Promise<void>;
  pullManifest: () => Promise<PlannerProfile[]>;
  onProfileChanged?: () => void;
}

export function useManageProfiles({
  isOpen,
  createProfile,
  renameProfile,
  deleteProfile,
  switchProfile,
  pullManifest,
  onProfileChanged,
}: UseManageProfilesOptions) {
  const [profiles, setProfiles] = useState<PlannerProfile[]>(() => getProfiles());
  const [activeId, setActiveId] = useState<string>(() => getActiveProfileId());
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSuffix, setNewSuffix] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    return subscribeProfiles((list, active) => {
      setProfiles(list);
      setActiveId(active);
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setRenamingId(null);
    setConfirmDeleteId(null);
    setIsAddOpen(false);
    setProfiles(getProfiles());
    setActiveId(getActiveProfileId());
    void pullManifest();
  }, [isOpen, pullManifest]);

  const cleanSuffix = sanitizeProfileSuffix(newSuffix);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const res = await createProfile(newName, newSuffix);
      if ("error" in res) {
        setErrorMsg(res.error);
        return;
      }
      await switchProfile(res.profile.id);
      setNewName("");
      setNewSuffix("");
      setIsAddOpen(false);
      onProfileChanged?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleCommitRename = async (profileId: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    setIsBusy(true);
    setErrorMsg(null);
    try {
      await renameProfile(profileId, trimmed);
      setRenamingId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmDelete = async (profileId: string) => {
    setIsBusy(true);
    setErrorMsg(null);
    try {
      await deleteProfile(profileId);
      setConfirmDeleteId(null);
      onProfileChanged?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleSwitch = async (profileId: string) => {
    if (profileId === activeId || isBusy) return;
    setIsBusy(true);
    setErrorMsg(null);
    try {
      await switchProfile(profileId);
      onProfileChanged?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsBusy(false);
    }
  };

  return {
    profiles,
    activeId,
    isAddOpen,
    setIsAddOpen,
    newName,
    setNewName,
    newSuffix,
    setNewSuffix,
    cleanSuffix,
    isBusy,
    errorMsg,
    setErrorMsg,
    renamingId,
    setRenamingId,
    renameDraft,
    setRenameDraft,
    confirmDeleteId,
    setConfirmDeleteId,
    handleCreate,
    handleCommitRename,
    handleConfirmDelete,
    handleSwitch,
  };
}
