import fs from 'fs';
import path from 'path';
import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import { app, BrowserWindow, dialog } from 'electron';
import { GitUpdateProgress, GitUpdateStatus } from '../shared/types';
import { ConfigStore } from './configStore';

const execFileAsync = promisify(execFile);

function findGitRepoRoot(startDir: string): string | null {
  if (!startDir || !startDir.trim()) return null;
  let current = path.resolve(startDir);
  for (let depth = 0; depth < 6; depth++) {
    try {
      const gitPath = path.join(current, '.git');
      if (fs.existsSync(gitPath)) {
        return current;
      }
    } catch {
      return null;
    }
    const parent = path.dirname(current);
    if (!parent || parent === current) break;
    current = parent;
  }
  return null;
}

export class GitUpdater {
  private lastCheckedAt: string | null = null;
  private isUpdating = false;

  constructor(private configStore: ConfigStore) {}

  private resolveRepoDir(explicitRepoPath?: string): string | null {
    const candidates: Array<string | undefined> = [
      explicitRepoPath,
      this.configStore.getSettings().gitRepoPath,
      app.getAppPath(),
      process.cwd(),
      path.dirname(app.getPath('exe')),
    ];

    for (const candidate of candidates) {
      if (!candidate || !candidate.trim()) continue;
      const found = findGitRepoRoot(candidate);
      if (found) return found;
    }
    return null;
  }

  private async checkGitBinary(): Promise<boolean> {
    try {
      await execFileAsync('git', ['--version'], {
        windowsHide: true,
        timeout: 4500,
      });
      return true;
    } catch {
      return false;
    }
  }

  private async runGitCapture(cwd: string, args: string[], timeout = 10000): Promise<string> {
    const { stdout } = await execFileAsync('git', args, {
      cwd,
      windowsHide: true,
      timeout,
      maxBuffer: 2 * 1024 * 1024,
    });
    return stdout.trim();
  }

  private runStreamingCommand(
    cmd: string,
    args: string[],
    cwd: string,
    useWindowsCmdWrapper: boolean,
    onLine: (line: string) => void
  ): Promise<{ code: number }> {
    return new Promise((resolve) => {
      const executable = useWindowsCmdWrapper && process.platform === 'win32' ? 'cmd.exe' : cmd;
      const finalArgs =
        useWindowsCmdWrapper && process.platform === 'win32'
          ? ['/d', '/s', '/c', cmd, ...args]
          : args;

      const child = spawn(executable, finalArgs, {
        cwd,
        windowsHide: true,
        shell: false,
        env: { ...process.env, CI: 'false' },
      });

      let remainderOut = '';
      let remainderErr = '';

      const flushChunk = (chunk: Buffer, isErr: boolean) => {
        const text = (isErr ? remainderErr : remainderOut) + chunk.toString('utf-8');
        const parts = text.split(/\r?\n/);
        const last = parts.pop() ?? '';
        if (isErr) remainderErr = last;
        else remainderOut = last;
        for (const line of parts) {
          const clean = line.trim();
          if (clean) onLine(clean);
        }
      };

      child.stdout?.on('data', (chunk: Buffer) => flushChunk(chunk, false));
      child.stderr?.on('data', (chunk: Buffer) => flushChunk(chunk, true));

      child.on('error', (err) => {
        onLine(`Command failed to start: ${err.message}`);
        resolve({ code: -1 });
      });

      child.on('close', (code) => {
        if (remainderOut.trim()) onLine(remainderOut.trim());
        if (remainderErr.trim()) onLine(remainderErr.trim());
        resolve({ code: typeof code === 'number' ? code : -1 });
      });
    });
  }

  async getStatus(explicitRepoPath?: string): Promise<GitUpdateStatus> {
    const gitAvailable = await this.checkGitBinary();
    const repoPath = this.resolveRepoDir(explicitRepoPath);

    if (!gitAvailable) {
      return {
        isGitRepo: Boolean(repoPath),
        repoPath,
        branch: null,
        currentCommit: null,
        currentCommitMessage: null,
        remoteUrl: null,
        behindCount: 0,
        aheadCount: 0,
        hasLocalChanges: false,
        gitAvailable: false,
        lastCheckedAt: this.lastCheckedAt,
        error: 'Git CLI was not found on PATH. Install Git for Windows to enable repository updates.',
      };
    }

    if (!repoPath) {
      return {
        isGitRepo: false,
        repoPath: null,
        branch: null,
        currentCommit: null,
        currentCommitMessage: null,
        remoteUrl: null,
        behindCount: 0,
        aheadCount: 0,
        hasLocalChanges: false,
        gitAvailable: true,
        lastCheckedAt: this.lastCheckedAt,
        error: 'No .git repository detected. Use Browse Repo Folder to point to your local clone.',
      };
    }

    try {
      const [branchRaw, logRaw, porcelainRaw] = await Promise.all([
        this.runGitCapture(repoPath, ['rev-parse', '--abbrev-ref', 'HEAD']).catch(() => 'HEAD'),
        this.runGitCapture(repoPath, ['log', '-1', '--pretty=format:%h%n%s']).catch(() => ''),
        this.runGitCapture(repoPath, ['status', '--porcelain']).catch(() => ''),
      ]);

      const [currentCommit = null, ...msgLines] = logRaw.split(/\r?\n/);
      const currentCommitMessage = msgLines.join(' ').trim() || null;

      let remoteUrl: string | null = null;
      try {
        remoteUrl = await this.runGitCapture(repoPath, ['remote', 'get-url', 'origin']);
      } catch {
        const remotes = await this.runGitCapture(repoPath, ['remote']).catch(() => '');
        const firstRemote = remotes.split(/\r?\n/).find((r) => r.trim().length > 0);
        if (firstRemote) {
          remoteUrl = await this.runGitCapture(repoPath, ['remote', 'get-url', firstRemote]).catch(
            () => null
          );
        }
      }

      let aheadCount = 0;
      let behindCount = 0;
      try {
        const counts = await this.runGitCapture(repoPath, [
          'rev-list',
          '--left-right',
          '--count',
          'HEAD...@{u}',
        ]);
        const [aheadStr, behindStr] = counts.split(/\s+/);
        aheadCount = Math.max(0, parseInt(aheadStr || '0', 10) || 0);
        behindCount = Math.max(0, parseInt(behindStr || '0', 10) || 0);
      } catch {
        // Upstream tracking branch not configured
      }

      return {
        isGitRepo: true,
        repoPath,
        branch: branchRaw || null,
        currentCommit: currentCommit || null,
        currentCommitMessage,
        remoteUrl,
        behindCount,
        aheadCount,
        hasLocalChanges: porcelainRaw.length > 0,
        gitAvailable: true,
        lastCheckedAt: this.lastCheckedAt,
      };
    } catch (err) {
      return {
        isGitRepo: true,
        repoPath,
        branch: null,
        currentCommit: null,
        currentCommitMessage: null,
        remoteUrl: null,
        behindCount: 0,
        aheadCount: 0,
        hasLocalChanges: false,
        gitAvailable: true,
        lastCheckedAt: this.lastCheckedAt,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async checkForUpdates(
    explicitRepoPath?: string,
    emitProgress?: (progress: GitUpdateProgress) => void
  ): Promise<GitUpdateStatus> {
    emitProgress?.({
      stage: 'checking',
      message: 'Inspecting local repository state…',
    });
    const initial = await this.getStatus(explicitRepoPath);
    if (!initial.gitAvailable || !initial.isGitRepo || !initial.repoPath) {
      emitProgress?.({
        stage: 'error',
        message: initial.error || 'Repository check could not complete.',
      });
      return initial;
    }

    emitProgress?.({
      stage: 'fetching',
      message: `Fetching remote updates in ${path.basename(initial.repoPath)}…`,
      logLine: '$ git fetch --prune',
    });

    const fetchRes = await this.runStreamingCommand(
      'git',
      ['fetch', '--prune'],
      initial.repoPath,
      false,
      (line) => {
        emitProgress?.({
          stage: 'fetching',
          message: 'Fetching upstream commits…',
          logLine: line,
        });
      }
    );

    this.lastCheckedAt = new Date().toISOString();
    const updated = await this.getStatus(initial.repoPath);

    if (fetchRes.code !== 0) {
      const msg = 'git fetch failed. Check network access, credentials, or configured upstream.';
      emitProgress?.({
        stage: 'error',
        message: msg,
      });
      return { ...updated, error: msg };
    }

    emitProgress?.({
      stage: 'done',
      message:
        updated.behindCount > 0
          ? `${updated.behindCount} new commit${updated.behindCount === 1 ? '' : 's'} available on ${updated.branch || 'upstream'}.`
          : `Already up to date (${updated.currentCommit || 'HEAD'}).`,
    });
    return updated;
  }

  async selectRepoFolder(mainWindow: BrowserWindow | null): Promise<string | null> {
    const pickerOptions: Electron.OpenDialogOptions = {
      title: "Select Reece's Player Git Repository Folder",
      properties: ['openDirectory'],
    };
    const res = mainWindow
      ? await dialog.showOpenDialog(mainWindow, pickerOptions)
      : await dialog.showOpenDialog(pickerOptions);
    if (res.canceled || res.filePaths.length === 0) return null;

    const chosen = res.filePaths[0];
    const resolved = findGitRepoRoot(chosen) ?? path.resolve(chosen);
    this.configStore.updateSettings({ gitRepoPath: resolved });
    return resolved;
  }

  async pullAndBuild(
    explicitRepoPath: string | undefined,
    options: { installDeps?: boolean; rebuild?: boolean; relaunch?: boolean } | undefined,
    emitProgress: (progress: GitUpdateProgress) => void
  ): Promise<{ success: boolean; message: string; status: GitUpdateStatus }> {
    if (this.isUpdating) {
      const currentStatus = await this.getStatus(explicitRepoPath);
      return {
        success: false,
        message: 'A Git update is already in progress.',
        status: currentStatus,
      };
    }

    this.isUpdating = true;
    try {
      emitProgress({
        stage: 'checking',
        message: 'Checking repository cleanliness & upstream status…',
      });

      const statusBefore = await this.getStatus(explicitRepoPath);
      if (!statusBefore.gitAvailable || !statusBefore.isGitRepo || !statusBefore.repoPath) {
        const msg = statusBefore.error || 'No valid Git repository configured.';
        emitProgress({ stage: 'error', message: msg });
        return { success: false, message: msg, status: statusBefore };
      }

      if (statusBefore.hasLocalChanges) {
        const msg =
          'Local uncommitted changes detected. Commit, stash, or discard local edits before updating from Git so your work is preserved.';
        emitProgress({ stage: 'error', message: msg });
        return { success: false, message: msg, status: statusBefore };
      }

      const repoPath = statusBefore.repoPath;
      const headBefore = await this.runGitCapture(repoPath, ['rev-parse', 'HEAD']).catch(() => '');

      emitProgress({
        stage: 'pulling',
        message: 'Pulling latest commits (fast-forward only)…',
        logLine: '$ git pull --ff-only',
      });

      const pullRes = await this.runStreamingCommand(
        'git',
        ['pull', '--ff-only'],
        repoPath,
        false,
        (line) => {
          emitProgress({
            stage: 'pulling',
            message: 'Pulling latest changes…',
            logLine: line,
          });
        }
      );

      if (pullRes.code !== 0) {
        const statusErr = await this.getStatus(repoPath);
        const msg =
          'git pull --ff-only failed. Branch may have diverged or require authentication.';
        emitProgress({ stage: 'error', message: msg });
        return { success: false, message: msg, status: statusErr };
      }

      const headAfter = await this.runGitCapture(repoPath, ['rev-parse', 'HEAD']).catch(() => '');
      let lockOrPkgChanged = false;
      if (headBefore && headAfter && headBefore !== headAfter) {
        const changedFiles = await this.runGitCapture(repoPath, [
          'diff',
          '--name-only',
          headBefore,
          headAfter,
        ]).catch(() => '');
        lockOrPkgChanged = /(^|\r?\n)(package-lock\.json|package\.json)(\r?\n|$)/.test(
          changedFiles
        );
      }

      if (options?.installDeps !== false && lockOrPkgChanged) {
        const hasLock = fs.existsSync(path.join(repoPath, 'package-lock.json'));
        const npmArgs = hasLock ? ['ci', '--no-audit', '--no-fund'] : ['install', '--no-audit', '--no-fund'];
        emitProgress({
          stage: 'installing',
          message: 'package.json / lockfile changed — installing dependencies…',
          logLine: `$ npm.cmd ${npmArgs.join(' ')}`,
        });

        const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        const installRes = await this.runStreamingCommand(
          npmCmd,
          npmArgs,
          repoPath,
          true,
          (line) => {
            emitProgress({
              stage: 'installing',
              message: 'Installing dependencies…',
              logLine: line,
            });
          }
        );

        if (installRes.code !== 0) {
          const statusErr = await this.getStatus(repoPath);
          const msg = 'Dependency installation failed. See live log output for details.';
          emitProgress({ stage: 'error', message: msg });
          return { success: false, message: msg, status: statusErr };
        }
      }

      const shouldRebuild = options?.rebuild !== false;
      if (shouldRebuild) {
        emitProgress({
          stage: 'building',
          message: 'Building TypeScript, Main, and Renderer bundles…',
          logLine: '$ npm.cmd run build',
        });

        const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        const buildRes = await this.runStreamingCommand(
          npmCmd,
          ['run', 'build'],
          repoPath,
          true,
          (line) => {
            emitProgress({
              stage: 'building',
              message: 'Building updated bundle…',
              logLine: line,
            });
          }
        );

        if (buildRes.code !== 0) {
          const statusErr = await this.getStatus(repoPath);
          const msg = 'Build step failed after git pull. Inspect the build log.';
          emitProgress({ stage: 'error', message: msg });
          return { success: false, message: msg, status: statusErr };
        }
      }

      this.lastCheckedAt = new Date().toISOString();
      const statusAfter = await this.getStatus(repoPath);
      const relaunching = Boolean(options?.relaunch);
      const doneMsg = relaunching
        ? `Updated to ${statusAfter.currentCommit || 'latest'} & rebuilt. Relaunching Reece's Player…`
        : `Updated to ${statusAfter.currentCommit || 'latest'}${shouldRebuild ? ' and rebuilt' : ''}.`;

      emitProgress({
        stage: 'done',
        message: doneMsg,
      });

      if (relaunching) {
        setTimeout(() => {
          app.relaunch();
          app.exit(0);
        }, 1150);
      }

      return {
        success: true,
        message: doneMsg,
        status: statusAfter,
      };
    } finally {
      this.isUpdating = false;
    }
  }
}
