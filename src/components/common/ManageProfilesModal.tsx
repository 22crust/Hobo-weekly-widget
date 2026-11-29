import React from "react";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  buildProfileCalendarFile,
  buildProfileDataFile,
} from "../../../shared/profiles";
import { useManageProfiles } from "../../../shared/useManageProfiles";
import {
  createDesktopProfile,
  deleteDesktopProfile,
  pullProfilesManifestFromGithub,
  renameDesktopProfile,
  switchDesktopProfile,
} from "../../services/githubSyncService";

interface ManageProfilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileChanged?: () => void;
}

export const ManageProfilesModal: React.FC<ManageProfilesModalProps> = ({
  isOpen,
  onClose,
  onProfileChanged,
}) => {
  const {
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
  } = useManageProfiles({
    isOpen,
    createProfile: createDesktopProfile,
    renameProfile: renameDesktopProfile,
    deleteProfile: deleteDesktopProfile,
    switchProfile: switchDesktopProfile,
    pullManifest: pullProfilesManifestFromGithub,
    onProfileChanged,
  });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/35 flex items-center justify-center p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] bg-hobo-paperSolid border border-hobo-lineDark shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-hobo-lineDark flex items-center justify-between">
          <h3 className="text-[11px] uppercase tracking-[0.16em] text-hobo-ink font-normal">
            Manage Profiles
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-0.5 text-hobo-muted hover:text-hobo-red bg-transparent border-0 outline-none"
          >
            <X className="w-3.5 h-3.5 stroke-[1.5]" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-2 border border-hobo-red bg-hobo-redSoft text-[10px] text-hobo-red">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            {profiles.map((p) => {
              const isActive = p.id === activeId;
              const isRenaming = renamingId === p.id;
              const isConfirmingDelete = confirmDeleteId === p.id;

              return (
                <div
                  key={p.id}
                  className={`border p-2 space-y-1.5 ${
                    isActive
                      ? "border-hobo-red bg-hobo-redSoft/40"
                      : "border-hobo-lineDark bg-white/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {isRenaming ? (
                      <div className="flex-1 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleCommitRename(p.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          autoFocus
                          className="flex-1 bg-white/80 border border-hobo-lineDark px-1.5 py-0.5 text-[11px] text-hobo-ink outline-none focus:border-hobo-red"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCommitRename(p.id)}
                          className="p-1 text-hobo-red hover:opacity-80 bg-transparent border-0"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[1.75]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="p-1 text-hobo-muted hover:text-hobo-ink bg-transparent border-0"
                        >
                          <X className="w-3.5 h-3.5 stroke-[1.5]" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleSwitch(p.id)}
                          className="flex-1 text-left bg-transparent border-0 p-0 min-w-0"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-hobo-ink font-normal truncate">
                              {p.name}
                            </span>
                            {isActive && (
                              <span className="text-[9px] uppercase tracking-[0.1em] text-hobo-red">
                                (Active)
                              </span>
                            )}
                          </div>
                          <div className="text-[9px] font-mono text-hobo-muted truncate">
                            {p.dataFile}
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setRenamingId(p.id);
                              setRenameDraft(p.name);
                              setConfirmDeleteId(null);
                            }}
                            title="Rename profile"
                            className="p-1 text-hobo-muted hover:text-hobo-ink bg-transparent border-0"
                          >
                            <Pencil className="w-3 h-3 stroke-[1.5]" />
                          </button>
                          {profiles.length > 1 && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setConfirmDeleteId(
                                  isConfirmingDelete ? null : p.id
                                );
                                setRenamingId(null);
                              }}
                              title="Delete profile"
                              className="p-1 text-hobo-muted hover:text-hobo-red bg-transparent border-0"
                            >
                              <Trash2 className="w-3 h-3 stroke-[1.5]" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {isConfirmingDelete && (
                    <div className="pt-1 flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-hobo-red">
                        Delete local data &amp; GitHub backup?
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleConfirmDelete(p.id)}
                          className="px-2 py-0.5 bg-hobo-red text-white text-[9px] uppercase tracking-[0.08em]"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-0.5 border border-hobo-lineDark text-hobo-ink text-[9px] uppercase tracking-[0.08em]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setIsAddOpen(true);
              setErrorMsg(null);
            }}
            className="w-full py-1.5 px-3 border border-hobo-lineDark text-hobo-ink hover:border-hobo-red hover:text-hobo-red text-[10px] uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-3 h-3 stroke-[1.75]" />
            <span>Add Profile</span>
          </button>
        </div>
      </div>

      {/* Add Profile Sub-Popup */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/40 flex items-center justify-center p-4"
          onClick={() => setIsAddOpen(false)}
        >
          <form
            onSubmit={(e) => void handleCreate(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[340px] bg-hobo-paperSolid border border-hobo-lineDark shadow-lg overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-hobo-lineDark flex items-center justify-between">
              <h4 className="text-[11px] uppercase tracking-[0.16em] text-hobo-ink font-normal">
                Add Profile
              </h4>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-0.5 text-hobo-muted hover:text-hobo-red bg-transparent border-0"
              >
                <X className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {errorMsg && (
                <div className="p-2 border border-hobo-red bg-hobo-redSoft text-[10px] text-hobo-red">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[9px] uppercase tracking-[0.12em] text-hobo-muted">
                  PROFILE NAME
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                  className="w-full bg-white/60 border border-hobo-lineDark px-2 py-1 text-[11px] text-hobo-ink outline-none focus:border-hobo-red font-light"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] uppercase tracking-[0.12em] text-hobo-muted">
                  DATA FILE NAME (CANNOT BE CHANGED)
                </label>
                <div className="flex items-center bg-white/60 border border-hobo-lineDark px-2 py-1 text-[11px] font-mono text-hobo-ink">
                  <span className="text-hobo-muted shrink-0">planner-data-</span>
                  <input
                    type="text"
                    value={newSuffix}
                    onChange={(e) => setNewSuffix(e.target.value)}
                    className="flex-1 min-w-0 bg-transparent border-0 outline-none text-hobo-ink px-0.5"
                  />
                  <span className="text-hobo-muted shrink-0">.json</span>
                </div>
                {cleanSuffix && (
                  <div className="text-[9px] font-mono text-hobo-muted">
                    {buildProfileDataFile(cleanSuffix)} ·{" "}
                    {buildProfileCalendarFile(cleanSuffix)}
                  </div>
                )}
              </div>

              <div className="pt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] border border-hobo-lineDark text-hobo-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBusy || !newName.trim() || !cleanSuffix}
                  className="px-3 py-1 bg-hobo-red text-white text-[10px] uppercase tracking-[0.1em] disabled:opacity-45 inline-flex items-center gap-1.5"
                >
                  {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>Create</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
