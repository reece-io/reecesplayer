import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { app } from 'electron';
import { ProfileAvatarId, ProfilesSnapshot, UserProfile } from '../shared/types';

export const MAX_PROFILES = 3;

const VALID_AVATARS: readonly ProfileAvatarId[] = [
  'nebula-prism',
  'emerald-crest',
  'crimson-visor',
  'amber-spark',
  'violet-orbit',
  'arctic-wave',
];

interface ProfileRegistryFile {
  activeProfileId: string;
  profiles: UserProfile[];
}

function sanitizeProfileName(raw: string, fallback = 'Player'): string {
  const cleaned = raw.replace(/[\r\n\t<>:"/\\|?*]+/g, ' ').replace(/\s+/g, ' ').trim();
  return (cleaned || fallback).slice(0, 24);
}

function sanitizeAvatarId(raw: string | undefined): ProfileAvatarId {
  if (raw && (VALID_AVATARS as readonly string[]).includes(raw)) {
    return raw as ProfileAvatarId;
  }
  return 'nebula-prism';
}

export function isValidProfileId(id: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{1,39}$/i.test(id);
}

export class ProfileManager {
  private readonly userDataDir: string;
  private readonly profilesRootDir: string;
  private readonly registryPath: string;
  private registry: ProfileRegistryFile;

  constructor() {
    this.userDataDir = app.getPath('userData');
    this.profilesRootDir = path.join(this.userDataDir, 'profiles');
    this.registryPath = path.join(this.userDataDir, 'profiles.json');
    fs.mkdirSync(this.profilesRootDir, { recursive: true });
    this.registry = this.loadOrInitialize();
  }

  private getProfileDir(profileId: string): string {
    if (!isValidProfileId(profileId)) {
      throw new Error('Invalid profile ID.');
    }
    return path.join(this.profilesRootDir, profileId);
  }

  getProfileDataFile(profileId: string): string {
    const dir = this.getProfileDir(profileId);
    fs.mkdirSync(dir, { recursive: true });
    return path.join(dir, 'reeces-player-data.json');
  }

  getProfileSavesDir(profileId: string): string {
    const savesDir = path.join(this.getProfileDir(profileId), 'saves');
    fs.mkdirSync(savesDir, { recursive: true });
    return savesDir;
  }

  getProfilePartition(profileId: string): string {
    if (!isValidProfileId(profileId)) {
      return 'persist:profile_player-1';
    }
    return `persist:profile_${profileId}`;
  }

  getActiveProfileId(): string {
    return this.registry.activeProfileId;
  }

  getActiveDataFile(): string {
    return this.getProfileDataFile(this.registry.activeProfileId);
  }

  getActiveSavesDir(): string {
    return this.getProfileSavesDir(this.registry.activeProfileId);
  }

  getActivePartition(): string {
    return this.getProfilePartition(this.registry.activeProfileId);
  }

  getAllProfileAvatarPaths(): string[] {
    return this.registry.profiles
      .map((p) => p.customAvatarPath)
      .filter((p): p is string => Boolean(p && fs.existsSync(p)));
  }

  private loadOrInitialize(): ProfileRegistryFile {
    try {
      if (fs.existsSync(this.registryPath)) {
        const raw = fs.readFileSync(this.registryPath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<ProfileRegistryFile>;
        const validProfiles = Array.isArray(parsed.profiles)
          ? parsed.profiles
              .filter((p): p is UserProfile => Boolean(p && isValidProfileId(p.id)))
              .slice(0, MAX_PROFILES)
              .map((p) => ({
                id: p.id,
                name: sanitizeProfileName(p.name, 'Player'),
                avatarId: sanitizeAvatarId(p.avatarId),
                customAvatarPath:
                  p.customAvatarPath && fs.existsSync(p.customAvatarPath)
                    ? p.customAvatarPath
                    : null,
                createdAt: p.createdAt || new Date().toISOString(),
                lastUsedAt: p.lastUsedAt || new Date().toISOString(),
              }))
          : [];

        if (validProfiles.length > 0) {
          const activeId = validProfiles.some((p) => p.id === parsed.activeProfileId)
            ? (parsed.activeProfileId as string)
            : validProfiles[0].id;
          // Ensure isolated directories exist
          for (const p of validProfiles) {
            this.getProfileSavesDir(p.id);
          }
          return { activeProfileId: activeId, profiles: validProfiles };
        }
      }
    } catch (err) {
      console.error('Failed to read profiles.json, initializing default profile:', err);
    }

    // First run or migration from legacy single-profile userData/reeces-player-data.json
    const now = new Date().toISOString();
    const defaultProfile: UserProfile = {
      id: 'player-1',
      name: 'Player 1',
      avatarId: 'nebula-prism',
      customAvatarPath: null,
      createdAt: now,
      lastUsedAt: now,
    };

    const profileDataFile = this.getProfileDataFile(defaultProfile.id);
    this.getProfileSavesDir(defaultProfile.id);

    const legacyDataFile = path.join(this.userDataDir, 'reeces-player-data.json');
    if (fs.existsSync(legacyDataFile) && !fs.existsSync(profileDataFile)) {
      try {
        fs.copyFileSync(legacyDataFile, profileDataFile);
      } catch (err) {
        console.warn('Could not migrate legacy settings into default profile:', err);
      }
    }

    const initial: ProfileRegistryFile = {
      activeProfileId: defaultProfile.id,
      profiles: [defaultProfile],
    };
    this.registry = initial;
    this.saveRegistry();
    return initial;
  }

  private saveRegistry(): void {
    try {
      fs.writeFileSync(this.registryPath, JSON.stringify(this.registry, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist profiles.json:', err);
    }
  }

  getSnapshot(): ProfilesSnapshot {
    return {
      profiles: [...this.registry.profiles],
      activeProfileId: this.registry.activeProfileId,
      activePartition: this.getActivePartition(),
      activeSavesDir: this.getActiveSavesDir(),
      maxProfiles: MAX_PROFILES,
    };
  }

  selectProfile(profileId: string): ProfilesSnapshot {
    if (!isValidProfileId(profileId)) {
      throw new Error('Invalid profile ID.');
    }
    const found = this.registry.profiles.find((p) => p.id === profileId);
    if (!found) {
      throw new Error('Profile not found.');
    }
    found.lastUsedAt = new Date().toISOString();
    this.registry.activeProfileId = found.id;
    this.getProfileSavesDir(found.id);
    this.saveRegistry();
    return this.getSnapshot();
  }

  createProfile(input: { name: string; avatarId: ProfileAvatarId }): ProfilesSnapshot {
    if (this.registry.profiles.length >= MAX_PROFILES) {
      throw new Error(`Maximum of ${MAX_PROFILES} profiles reached.`);
    }
    const now = new Date().toISOString();
    const id = `p_${crypto.randomBytes(4).toString('hex')}`;
    const nextProfile: UserProfile = {
      id,
      name: sanitizeProfileName(input.name, `Player ${this.registry.profiles.length + 1}`),
      avatarId: sanitizeAvatarId(input.avatarId),
      customAvatarPath: null,
      createdAt: now,
      lastUsedAt: now,
    };
    this.getProfileDataFile(id);
    this.getProfileSavesDir(id);
    this.registry.profiles.push(nextProfile);
    this.saveRegistry();
    return this.getSnapshot();
  }

  updateProfile(
    profileId: string,
    patch: { name?: string; avatarId?: ProfileAvatarId; customAvatarPath?: string | null }
  ): ProfilesSnapshot {
    const target = this.registry.profiles.find((p) => p.id === profileId);
    if (!target) {
      throw new Error('Profile not found.');
    }
    if (typeof patch.name === 'string') {
      target.name = sanitizeProfileName(patch.name, target.name);
    }
    if (typeof patch.avatarId === 'string') {
      target.avatarId = sanitizeAvatarId(patch.avatarId);
    }
    if (patch.customAvatarPath === null) {
      target.customAvatarPath = null;
    } else if (typeof patch.customAvatarPath === 'string' && fs.existsSync(patch.customAvatarPath)) {
      target.customAvatarPath = patch.customAvatarPath;
    }
    this.saveRegistry();
    return this.getSnapshot();
  }

  importCustomAvatar(profileId: string, sourceFilePath: string): ProfilesSnapshot {
    const target = this.registry.profiles.find((p) => p.id === profileId);
    if (!target) {
      throw new Error('Profile not found.');
    }
    const ext = path.extname(sourceFilePath).toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
      throw new Error('Avatar must be a PNG, JPG, or WebP image.');
    }
    const profileDir = this.getProfileDir(profileId);
    fs.mkdirSync(profileDir, { recursive: true });
    const dest = path.join(profileDir, `avatar-${Date.now()}${ext}`);
    fs.copyFileSync(sourceFilePath, dest);
    target.customAvatarPath = dest;
    this.saveRegistry();
    return this.getSnapshot();
  }

  deleteProfile(profileId: string): { snapshot: ProfilesSnapshot; deletedPartition: string } {
    if (this.registry.profiles.length <= 1) {
      throw new Error('At least one profile must remain.');
    }
    const idx = this.registry.profiles.findIndex((p) => p.id === profileId);
    if (idx === -1) {
      throw new Error('Profile not found.');
    }
    const deletedPartition = this.getProfilePartition(profileId);
    const profileDir = this.getProfileDir(profileId);
    this.registry.profiles.splice(idx, 1);

    if (this.registry.activeProfileId === profileId) {
      this.registry.activeProfileId = this.registry.profiles[0].id;
    }
    this.saveRegistry();

    try {
      if (fs.existsSync(profileDir)) {
        fs.rmSync(profileDir, { recursive: true, force: true });
      }
    } catch (err) {
      console.warn('Could not clean deleted profile folder:', err);
    }

    return { snapshot: this.getSnapshot(), deletedPartition };
  }
}
