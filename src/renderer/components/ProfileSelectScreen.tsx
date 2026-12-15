import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Image, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { ProfileAvatarId, ProfilesSnapshot, UserProfile } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';
import { AppLogo } from './AppLogo';
import { PROFILE_AVATARS, ProfileAvatar } from './ProfileAvatar';
import { XboxButtonGlyph } from './XboxButtonGlyph';

interface ProfileSelectScreenProps {
  visible: boolean;
  profilesState: ProfilesSnapshot;
  reduceMotion: boolean;
  allowCancel?: boolean;
  onSelectProfile: (profile: UserProfile) => Promise<void>;
  onCreateProfile: (input: { name: string; avatarId: ProfileAvatarId }) => Promise<void>;
  onUpdateProfile: (
    profileId: string,
    patch: { name?: string; avatarId?: ProfileAvatarId; customAvatarPath?: string | null }
  ) => Promise<void>;
  onPickAvatar: (profileId: string) => Promise<void>;
  onDeleteProfile: (profileId: string) => Promise<void>;
  onCancel?: () => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export const ProfileSelectScreen: React.FC<ProfileSelectScreenProps> = ({
  visible,
  profilesState,
  reduceMotion,
  allowCancel = false,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onPickAvatar,
  onDeleteProfile,
  onCancel,
  registerBackHandler,
}) => {
  const [manageMode, setManageMode] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<ProfileAvatarId>('emerald-crest');

  const [editingProfile, setEditingProfile] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState<ProfileAvatarId>('nebula-prism');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible || !registerBackHandler) return;
    registerBackHandler(() => {
      if (confirmDeleteId) {
        setConfirmDeleteId(null);
        return true;
      }
      if (creating) {
        setCreating(false);
        return true;
      }
      if (editingProfile) {
        setEditingProfile(null);
        return true;
      }
      if (manageMode) {
        setManageMode(false);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [confirmDeleteId, creating, editingProfile, manageMode, registerBackHandler, visible]);

  if (!visible) return null;

  const { profiles, maxProfiles } = profilesState;
  const canAddMore = profiles.length < maxProfiles;

  const openEditor = (p: UserProfile) => {
    uiAudio.playConfirm();
    setCreating(false);
    setConfirmDeleteId(null);
    setEditingProfile(p);
    setEditName(p.name);
    setEditAvatar(p.avatarId);
  };

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      uiAudio.playConfirm();
      await onCreateProfile({
        name: newName.trim() || `Player ${profiles.length + 1}`,
        avatarId: newAvatar,
      });
      setCreating(false);
      setNewName('');
      const nextAvatarIdx = (profiles.length + 1) % PROFILE_AVATARS.length;
      setNewAvatar(PROFILE_AVATARS[nextAvatarIdx].id);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile || busy) return;
    setBusy(true);
    try {
      uiAudio.playConfirm();
      await onUpdateProfile(editingProfile.id, {
        name: editName.trim() || editingProfile.name,
        avatarId: editAvatar,
      });
      setEditingProfile(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async (profileId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      uiAudio.playBack();
      await onDeleteProfile(profileId);
      setConfirmDeleteId(null);
      setEditingProfile(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      data-nav-overlay="true"
      role="dialog"
      aria-label="Choose Profile"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT }}
      className="fixed inset-0 z-[110] flex flex-col items-center justify-between p-8 lg:p-12 overflow-y-auto bg-[#05070d]/95 select-none"
    >
      {/* Subtle Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 24%, rgba(56,189,248,0.16), transparent 72%), radial-gradient(ellipse 52% 40% at 50% 85%, rgba(99,102,241,0.12), transparent 74%)',
        }}
      />

      {/* Top Brand Header */}
      <div className="relative z-10 w-full max-w-5xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AppLogo size={38} />
          <div>
            <div className="text-sm font-extrabold tracking-tight text-[#F8FAFC]">
              Reece&apos;s Player
            </div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
              Isolated Profiles ({profiles.length}/{maxProfiles})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {!creating && !editingProfile && (
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playTabSwitch();
                setManageMode((v) => !v);
                setConfirmDeleteId(null);
              }}
              className={`console-btn px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                manageMode
                  ? 'bg-[#F8FAFC] border-white text-slate-950'
                  : 'glass-pill text-[#F8FAFC] hover:border-white/30'
              }`}
            >
              <Pencil className="h-4 w-4" />
              <span>{manageMode ? 'Done Managing' : 'Manage Profiles'}</span>
            </button>
          )}

          {allowCancel && onCancel && !creating && !editingProfile && (
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playBack();
                onCancel();
              }}
              className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-slate-200 hover:text-white flex items-center gap-2"
            >
              <X className="h-4 w-4" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Center Stage: Either Who's Playing Grid, Add Form, or Edit Form */}
      <div className="relative z-10 w-full max-w-4xl my-auto py-8 flex flex-col items-center gap-8">
        {creating ? (
          <form
            onSubmit={handleSaveCreate}
            data-nav-sequential="true"
            className="glass-panel glass-overlay-surface w-full max-w-xl p-7 space-y-6 border border-white/18"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-slate-200" />
                <h2 className="text-2xl font-extrabold text-[#F8FAFC]">Add New Profile</h2>
              </div>
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playBack();
                  setCreating(false);
                }}
                aria-label="Close Add Profile"
                className="console-btn glass-pill h-10 w-10 rounded-xl flex items-center justify-center text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <ProfileAvatar avatarId={newAvatar} name={newName || 'New'} size="lg" />
              <div className="flex-1 w-full space-y-2">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Profile Name
                </label>
                <input
                  type="text"
                  data-nav-item
                  maxLength={24}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={`Player ${profiles.length + 1}`}
                  className="console-btn w-full px-4 py-3 rounded-2xl bg-[#05070c]/85 border border-white/18 text-base font-bold text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none"
                />
                <p className="text-xs text-slate-400">
                  Gets its own private settings, themes, streaming logins, browser saves, and game
                  save folder.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Choose Avatar Style
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {PROFILE_AVATARS.map((av) => {
                  const selected = newAvatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playNavHorizontal();
                        setNewAvatar(av.id);
                      }}
                      className={`console-btn p-2 rounded-2xl border flex flex-col items-center gap-1.5 ${
                        selected
                          ? 'bg-white/[0.16] border-white/50'
                          : 'bg-black/30 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <ProfileAvatar
                        avatarId={av.id}
                        name={newName || av.label}
                        size="sm"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playBack();
                  setCreating(false);
                }}
                className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-sm font-bold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-nav-item
                disabled={busy}
                className="console-btn px-6 py-2.5 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-sm font-extrabold flex items-center gap-2 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>Create Profile</span>
              </button>
            </div>
          </form>
        ) : editingProfile ? (
          <form
            onSubmit={handleSaveEdit}
            data-nav-sequential="true"
            className="glass-panel glass-overlay-surface w-full max-w-xl p-7 space-y-6 border border-white/18"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold text-[#F8FAFC]">Edit Profile</h2>
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playBack();
                  setEditingProfile(null);
                  setConfirmDeleteId(null);
                }}
                aria-label="Close Edit Profile"
                className="console-btn glass-pill h-10 w-10 rounded-xl flex items-center justify-center text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <ProfileAvatar
                avatarId={editAvatar}
                name={editName || editingProfile.name}
                customAvatarPath={
                  profiles.find((p) => p.id === editingProfile.id)?.customAvatarPath ??
                  editingProfile.customAvatarPath
                }
                size="lg"
              />
              <div className="flex-1 w-full space-y-2.5">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Profile Name
                </label>
                <input
                  type="text"
                  data-nav-item
                  maxLength={24}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="console-btn w-full px-4 py-3 rounded-2xl bg-[#05070c]/85 border border-white/18 text-base font-bold text-[#F8FAFC] focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      void onPickAvatar(editingProfile.id);
                    }}
                    className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5"
                  >
                    <Image className="h-3.5 w-3.5" />
                    <span>Upload Photo</span>
                  </button>
                  {(profiles.find((p) => p.id === editingProfile.id)?.customAvatarPath ||
                    editingProfile.customAvatarPath) && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playBack();
                        void onUpdateProfile(editingProfile.id, { customAvatarPath: null });
                      }}
                      className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-slate-300"
                    >
                      Use Default Avatar
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Avatar Color Style
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {PROFILE_AVATARS.map((av) => {
                  const selected = editAvatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playNavHorizontal();
                        setEditAvatar(av.id);
                      }}
                      className={`console-btn p-2 rounded-2xl border flex flex-col items-center gap-1.5 ${
                        selected
                          ? 'bg-white/[0.16] border-white/50'
                          : 'bg-black/30 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <ProfileAvatar
                        avatarId={av.id}
                        name={editName || av.label}
                        size="sm"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              {profiles.length > 1 ? (
                confirmDeleteId === editingProfile.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-nav-item
                      disabled={busy}
                      onClick={() => void handleConfirmDelete(editingProfile.id)}
                      className="console-btn px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold flex items-center gap-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Confirm Delete</span>
                    </button>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => setConfirmDeleteId(null)}
                      className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playBack();
                      setConfirmDeleteId(editingProfile.id);
                    }}
                    className="console-btn px-4 py-2 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Profile</span>
                  </button>
                )
              ) : (
                <span className="text-xs text-slate-500">At least 1 profile required</span>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playBack();
                    setEditingProfile(null);
                  }}
                  className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-sm font-bold text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-nav-item
                  disabled={busy}
                  className="console-btn px-6 py-2.5 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-sm font-extrabold flex items-center gap-2 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <>
            <div className="text-center space-y-2">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC]">
                {manageMode ? 'Manage Profiles' : "Who's Playing?"}
              </h1>
              <p className="text-sm lg:text-base text-slate-400">
                {manageMode
                  ? 'Select any profile below to rename, change its avatar, or remove it.'
                  : 'Every profile keeps its own private settings, themes, streaming logins, and saves.'}
              </p>
            </div>

            <div className="flex flex-wrap items-stretch justify-center gap-6 lg:gap-8 w-full">
              {profiles.map((profile, idx) => {
                const isLastActive = profile.id === profilesState.activeProfileId;
                return (
                  <motion.button
                    key={profile.id}
                    type="button"
                    data-nav-item
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, transform: 'translate3d(0, 14px, 0) scale(0.96)' }
                    }
                    animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.24, delay: idx * 0.06, ease: EASE_OUT }
                    }
                    onClick={() => {
                      if (manageMode) {
                        openEditor(profile);
                      } else {
                        uiAudio.playConfirm();
                        void onSelectProfile(profile);
                      }
                    }}
                    className="console-tile console-btn group glass-panel w-52 sm:w-56 p-6 rounded-[28px] border border-white/14 hover:border-white/40 flex flex-col items-center gap-4 text-center"
                  >
                    <div className="relative">
                      <ProfileAvatar
                        avatarId={profile.avatarId}
                        name={profile.name}
                        customAvatarPath={profile.customAvatarPath}
                        size="xl"
                      />
                      {manageMode && (
                        <span className="absolute inset-0 rounded-[32px] bg-black/55 flex items-center justify-center">
                          <Pencil className="h-7 w-7 text-white" />
                        </span>
                      )}
                      {!manageMode && isLastActive && (
                        <span
                          title="Last used profile"
                          className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-400 border-2 border-[#080c16] shadow"
                        />
                      )}
                    </div>

                    <div className="space-y-1 min-w-0 w-full">
                      <div className="text-xl font-extrabold text-[#F8FAFC] truncate">
                        {profile.name}
                      </div>
                      <div className="text-xs font-mono text-slate-400">
                        {manageMode ? 'Click to Edit' : isLastActive ? 'Continue' : 'Sign In'}
                      </div>
                    </div>
                  </motion.button>
                );
              })}

              {canAddMore && (
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playConfirm();
                    setManageMode(false);
                    setCreating(true);
                  }}
                  className="console-tile console-btn glass-panel w-52 sm:w-56 p-6 rounded-[28px] border border-dashed border-white/22 hover:border-white/45 flex flex-col items-center justify-center gap-4 text-center text-slate-300 hover:text-white"
                >
                  <div className="h-28 w-28 lg:h-32 lg:w-32 rounded-[32px] bg-white/[0.05] border border-white/14 flex items-center justify-center">
                    <Plus className="h-10 w-10 text-slate-200" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xl font-extrabold text-[#F8FAFC]">Add Profile</div>
                    <div className="text-xs font-mono text-slate-400">
                      {maxProfiles - profiles.length} slot
                      {maxProfiles - profiles.length === 1 ? '' : 's'} left
                    </div>
                  </div>
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Bottom Controller Legend */}
      <div className="relative z-10 flex items-center gap-6 text-xs lg:text-sm text-slate-300">
        <span className="inline-flex items-center gap-2">
          <XboxButtonGlyph button="A" size="xs" />
          <span>{manageMode ? 'Edit Profile' : 'Select Profile'}</span>
        </span>
        {(allowCancel || creating || editingProfile || manageMode) && (
          <span className="inline-flex items-center gap-2">
            <XboxButtonGlyph button="B" size="xs" />
            <span>Back</span>
          </span>
        )}
      </div>
    </motion.div>
  );
};
