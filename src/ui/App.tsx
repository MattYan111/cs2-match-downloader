import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ApiError, apiGet, apiPost } from './api';
import { AuthSection } from './components/AuthSection';
import { IconPower } from './components/Icons';
import { JobProgressSection } from './components/JobProgressSection';
import { MultiSyncSection } from './components/MultiSyncSection';
import { SingleMatchSection } from './components/SingleMatchSection';
import type {
  AuthPublicState,
  JobPublicState,
  MatchSource,
  MatchSummary,
  SavedPlayerProfile
} from './types';

const INITIAL_AUTH: AuthPublicState = {
  authenticated: false,
  user: null,
  qr: {
    status: 'none',
    message: '准备生成登录二维码',
    qrHost: null,
    createdAt: null,
    expiresAt: null,
    hasQrImage: false
  }
};

const INITIAL_JOB: JobPublicState = {
  jobId: null,
  status: 'idle',
  source: null,
  sourceLabel: null,
  targetSteamId: null,
  includeRaw: false,
  requestedCount: 0,
  listedCount: 0,
  totalCount: 0,
  succeededCount: 0,
  failedCount: 0,
  remainingCount: 0,
  cancelledCount: 0,
  message: '暂无导出任务',
  failures: [],
  downloadReady: false,
  downloadFilename: null,
  downloadKind: null
};

export function App() {
  const [auth, setAuth] = useState<AuthPublicState>(INITIAL_AUTH);
  const [qrVersion, setQrVersion] = useState(0);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [workMode, setWorkMode] = useState<'single' | 'multi'>('single');
  const workModeTouchedRef = useRef(false);

  const [playerMode, setPlayerMode] = useState<'self' | 'custom'>('self');
  const [customSteamId, setCustomSteamId] = useState('');
  const [source, setSource] = useState<MatchSource>('official');

  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | number | null>(null);
  const [nextPage, setNextPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [listLoadedOnce, setListLoadedOnce] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [includeRaw, setIncludeRaw] = useState(false);
  const [customRecentN, setCustomRecentN] = useState('20');

  const [savedPlayers, setSavedPlayers] = useState<SavedPlayerProfile[]>([]);
  const [storePath, setStorePath] = useState('');
  const [playersBusy, setPlayersBusy] = useState(false);
  const [playersError, setPlayersError] = useState<string | null>(null);
  const [multiSources, setMultiSources] = useState<{ official: boolean; perfectworld: boolean }>({
    official: true,
    perfectworld: true
  });
  const [syncMode, setSyncMode] = useState<'incremental' | 'full'>('incremental');

  const [job, setJob] = useState<JobPublicState>(INITIAL_JOB);
  const [jobError, setJobError] = useState<string | null>(null);
  const [exited, setExited] = useState(false);

  const qrAutoRequestedRef = useRef(false);
  const prevJobStatusRef = useRef<JobPublicState['status']>('idle');

  const activeTargetSteamId = useMemo(
    () => (playerMode === 'self' ? auth.user?.steamId ?? '' : customSteamId.trim()),
    [playerMode, auth.user?.steamId, customSteamId]
  );

  const refreshQr = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const state = await apiPost<AuthPublicState>('/api/auth/qr');
      setAuth(state);
      setQrVersion((v) => v + 1);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : '申请二维码失败');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const fetchAuthState = useCallback(async () => {
    try {
      const state = await apiGet<AuthPublicState>('/api/auth/state');
      setAuth(state);
      if (!state.authenticated && state.qr.status === 'none' && !qrAutoRequestedRef.current) {
        qrAutoRequestedRef.current = true;
        void refreshQr();
      }
    } catch {
      // Ignore transient poll errors
    }
  }, [refreshQr]);

  const fetchSavedPlayers = useCallback(async () => {
    try {
      const res = await apiGet<{ players: SavedPlayerProfile[]; storePath?: string }>('/api/players');
      setSavedPlayers(res.players);
      if (res.storePath) setStorePath(res.storePath);
      if (!workModeTouchedRef.current && res.players.length > 0) {
        setWorkMode('multi');
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  const fetchJobState = useCallback(async () => {
    try {
      const state = await apiGet<JobPublicState>('/api/jobs/state');
      const prevStatus = prevJobStatusRef.current;
      prevJobStatusRef.current = state.status;
      setJob(state);
      if (state.status === 'paused_auth') {
        void fetchAuthState();
      }
      if (
        prevStatus !== state.status &&
        (state.status === 'completed' || state.status === 'partial')
      ) {
        void fetchSavedPlayers();
      }
    } catch {
      // Ignore transient errors
    }
  }, [fetchAuthState, fetchSavedPlayers]);

  useEffect(() => {
    if (exited) return;
    void fetchAuthState();
    void fetchJobState();
    void fetchSavedPlayers();
  }, [exited, fetchAuthState, fetchJobState, fetchSavedPlayers]);

  useEffect(() => {
    if (exited) return;
    const shouldPollQr =
      !auth.authenticated && (auth.qr.status === 'waiting' || auth.qr.status === 'scanned');
    if (!shouldPollQr) return;
    const timer = window.setInterval(() => void fetchAuthState(), 2000);
    return () => window.clearInterval(timer);
  }, [exited, auth.authenticated, auth.qr.status, fetchAuthState]);

  useEffect(() => {
    if (exited) return;
    const running = job.status === 'listing' || job.status === 'downloading';
    if (!running) return;
    const timer = window.setInterval(() => void fetchJobState(), 650);
    return () => window.clearInterval(timer);
  }, [exited, job.status, fetchJobState]);

  const resetListView = () => {
    setMatches([]);
    setNextCursor(null);
    setNextPage(1);
    setHasMore(false);
    setListLoadedOnce(false);
    setSelectedIds(new Set());
    setListError(null);
  };

  const handleLogout = async () => {
    setAuthError(null);
    try {
      const state = await apiPost<AuthPublicState>('/api/auth/logout');
      setAuth(state);
      resetListView();
      qrAutoRequestedRef.current = false;
      void refreshQr();
      void fetchJobState();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : '退出登录失败');
    }
  };

  const loadMatchPage = async (reset: boolean) => {
    if (!auth.authenticated) {
      setListError('请先扫码登录');
      return;
    }
    if (playerMode === 'custom' && !/^\d{17}$/.test(customSteamId.trim())) {
      setListError('请输入 17 位 SteamID64');
      return;
    }

    setListLoading(true);
    setListError(null);

    const pageToFetch = reset ? 1 : nextPage;
    const cursorToSend = reset ? null : nextCursor;

    try {
      const res = await apiPost<{
        matches: MatchSummary[];
        nextCursor: string | number | null;
        hasMore: boolean;
      }>('/api/matches/list', {
        source,
        targetSteamId: activeTargetSteamId,
        page: pageToFetch,
        pageSize: 100,
        cursor: cursorToSend,
        reset
      });

      const knownIds = reset ? new Set<string>() : new Set(matches.map((m) => m.matchId));
      const uniqueNewCount = res.matches.reduce((count, item) => {
        if (knownIds.has(item.matchId)) return count;
        knownIds.add(item.matchId);
        return count + 1;
      }, 0);

      setMatches((prev) => {
        const base = reset ? [] : prev;
        const seen = new Set(base.map((m) => m.matchId));
        const merged = [...base];
        for (const item of res.matches) {
          if (!seen.has(item.matchId)) {
            seen.add(item.matchId);
            merged.push(item);
          }
        }
        return merged;
      });
      if (reset) setSelectedIds(new Set());
      setNextCursor(res.nextCursor);
      setNextPage(pageToFetch + 1);
      setHasMore(res.hasMore && (reset || uniqueNewCount > 0));
      setListLoadedOnce(true);
    } catch (error) {
      const err = error as ApiError;
      setListError(err.message);
      if (err.authExpired) void fetchAuthState();
    } finally {
      setListLoading(false);
    }
  };

  const toggleSelectAllLoaded = () => {
    if (matches.length === 0) return;
    setSelectedIds(
      selectedIds.size === matches.length ? new Set() : new Set(matches.map((m) => m.matchId))
    );
  };

  const toggleOneMatch = (matchId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(matchId)) next.delete(matchId);
      else next.add(matchId);
      return next;
    });
  };

  const startSelectedExport = async (ids: string[]) => {
    if (!auth.authenticated) {
      setJobError('请先扫码登录');
      return;
    }
    if (playerMode === 'custom' && !/^\d{17}$/.test(customSteamId.trim())) {
      setJobError('请输入 17 位 SteamID64');
      return;
    }
    setJobError(null);
    try {
      const state = await apiPost<JobPublicState>('/api/jobs/export-selected', {
        source,
        targetSteamId: activeTargetSteamId,
        matchIds: ids,
        includeRaw
      });
      prevJobStatusRef.current = state.status;
      setJob(state);
    } catch (error) {
      setJobError(error instanceof Error ? error.message : '启动导出失败');
    }
  };

  const startRecentExport = async (count: number) => {
    if (!auth.authenticated) {
      setJobError('请先扫码登录');
      return;
    }
    if (playerMode === 'custom' && !/^\d{17}$/.test(customSteamId.trim())) {
      setJobError('请输入 17 位 SteamID64');
      return;
    }
    if (!Number.isInteger(count) || count < 1 || count > 1000) {
      setJobError('最近场数需为 1 到 1000 的整数');
      return;
    }
    setJobError(null);
    try {
      const state = await apiPost<JobPublicState>('/api/jobs/export-recent', {
        source,
        targetSteamId: activeTargetSteamId,
        recentCount: count,
        includeRaw
      });
      prevJobStatusRef.current = state.status;
      setJob(state);
    } catch (error) {
      setJobError(error instanceof Error ? error.message : '启动导出失败');
    }
  };

  const handleJobAction = async (endpoint: string, fallbackMsg: string) => {
    setJobError(null);
    try {
      const state = await apiPost<JobPublicState>(endpoint);
      prevJobStatusRef.current = state.status;
      setJob(state);
    } catch (error) {
      setJobError(error instanceof Error ? error.message : fallbackMsg);
    }
  };

  const handleAddSinglePlayer = async (steamId: string, note: string): Promise<boolean> => {
    setPlayersError(null);
    setPlayersBusy(true);
    try {
      const res = await apiPost<{ players: SavedPlayerProfile[] }>('/api/players/add', {
        steamId: steamId.trim(),
        note: note.trim()
      });
      setSavedPlayers(res.players);
      return true;
    } catch (error) {
      setPlayersError(error instanceof Error ? error.message : '添加玩家失败');
      return false;
    } finally {
      setPlayersBusy(false);
    }
  };

  const handleAddCurrentAuthPlayer = async () => {
    if (!auth.user) return;
    await handleAddSinglePlayer(auth.user.steamId, auth.user.nickname ?? '');
  };

  const handleBulkAddPlayers = async (text: string): Promise<boolean> => {
    if (!text.trim()) {
      setPlayersError('请先粘贴包含 17 位 SteamID64 的文本');
      return false;
    }
    setPlayersError(null);
    setPlayersBusy(true);
    try {
      const res = await apiPost<{ players: SavedPlayerProfile[] }>('/api/players/add', { text });
      setSavedPlayers(res.players);
      return true;
    } catch (error) {
      setPlayersError(error instanceof Error ? error.message : '批量添加失败');
      return false;
    } finally {
      setPlayersBusy(false);
    }
  };

  const handleUpdateSavedPlayer = async (
    steamId: string,
    patch: {
      note?: string;
      enabled?: boolean;
      resetWatermarks?: boolean;
      clearSource?: MatchSource;
    }
  ) => {
    setPlayersError(null);
    setPlayersBusy(true);
    try {
      const res = await apiPost<{ players: SavedPlayerProfile[] }>('/api/players/update', {
        steamId,
        ...patch
      });
      setSavedPlayers(res.players);
    } catch (error) {
      setPlayersError(error instanceof Error ? error.message : '更新失败');
    } finally {
      setPlayersBusy(false);
    }
  };

  const handleRemoveSavedPlayer = async (steamId: string) => {
    setPlayersError(null);
    setPlayersBusy(true);
    try {
      const res = await apiPost<{ players: SavedPlayerProfile[] }>('/api/players/remove', {
        steamId
      });
      setSavedPlayers(res.players);
    } catch (error) {
      setPlayersError(error instanceof Error ? error.message : '删除失败');
    } finally {
      setPlayersBusy(false);
    }
  };

  const startMultiSyncExport = async () => {
    if (!auth.authenticated) {
      setJobError('请先扫码登录');
      return;
    }
    const targetIds = savedPlayers.filter((p) => p.enabled).map((p) => p.steamId);
    const chosenSources: MatchSource[] = [];
    if (multiSources.official) chosenSources.push('official');
    if (multiSources.perfectworld) chosenSources.push('perfectworld');

    if (targetIds.length === 0) {
      setJobError('请至少启用一位玩家');
      return;
    }
    if (chosenSources.length === 0) {
      setJobError('请至少选择一个平台');
      return;
    }

    setJobError(null);
    try {
      const state = await apiPost<JobPublicState>('/api/jobs/export-multi-sync', {
        steamIds: targetIds,
        sources: chosenSources,
        syncMode,
        includeRaw
      });
      prevJobStatusRef.current = state.status;
      setJob(state);
    } catch (error) {
      setJobError(error instanceof Error ? error.message : '启动多玩家导出失败');
    }
  };

  const handleExitTool = async () => {
    try {
      await apiPost('/api/system/exit');
    } catch {
      // Server may close socket immediately
    } finally {
      setExited(true);
    }
  };

  const jobRunning = job.status === 'listing' || job.status === 'downloading';

  if (exited) {
    return (
      <div className="app-shell">
        <div className="exit-stage">
          <h1>本地服务已停止</h1>
          <p className="muted">登录会话与临时导出目录已清理，现在可以直接关闭此标签页。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="site-topbar">
        <div className="brand-line">
          <h1>CS2 比赛数据下载器</h1>
          <span className="version-tag mono">v0.3.0</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleExitTool}>
          <IconPower />
          <span>退出服务</span>
        </button>
      </header>

      <main className="swiss-grid">
        <aside className="side-column">
          <AuthSection
            auth={auth}
            qrVersion={qrVersion}
            authLoading={authLoading}
            authError={authError}
            pausedForAuth={job.status === 'paused_auth'}
            onRefreshQr={refreshQr}
            onLogout={handleLogout}
          />

          <JobProgressSection
            job={job}
            jobError={jobError}
            authenticated={auth.authenticated}
            onCancel={() => void handleJobAction('/api/jobs/cancel', '取消失败')}
            onResume={() => void handleJobAction('/api/jobs/resume', '继续任务失败')}
            onRetryFailed={() => void handleJobAction('/api/jobs/retry-failed', '重试失败')}
          />
        </aside>

        <section className="main-column" aria-label="比赛查询与导出工作区">
          <div className="mode-header">
            <div className="mode-tabs" role="tablist" aria-label="导出工作模式">
              <button
                type="button"
                role="tab"
                aria-selected={workMode === 'multi'}
                className={`mode-tab ${workMode === 'multi' ? 'is-active' : ''}`}
                onClick={() => {
                  workModeTouchedRef.current = true;
                  setWorkMode('multi');
                }}
              >
                多玩家增量同步
                <span className="tab-count mono">{savedPlayers.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workMode === 'single'}
                className={`mode-tab ${workMode === 'single' ? 'is-active' : ''}`}
                onClick={() => {
                  workModeTouchedRef.current = true;
                  setWorkMode('single');
                }}
              >
                单人列表查询
              </button>
            </div>
          </div>

          {workMode === 'multi' ? (
            <MultiSyncSection
              savedPlayers={savedPlayers}
              storePath={storePath}
              playersBusy={playersBusy}
              playersError={playersError}
              authenticated={auth.authenticated}
              authUser={auth.user}
              jobRunning={jobRunning}
              multiSources={multiSources}
              syncMode={syncMode}
              includeRaw={includeRaw}
              onAddSingle={handleAddSinglePlayer}
              onAddCurrentUser={handleAddCurrentAuthPlayer}
              onBulkAdd={handleBulkAddPlayers}
              onUpdatePlayer={handleUpdateSavedPlayer}
              onRemovePlayer={handleRemoveSavedPlayer}
              onToggleSource={(src, checked) =>
                setMultiSources((prev) => ({ ...prev, [src]: checked }))
              }
              onChangeSyncMode={setSyncMode}
              onChangeIncludeRaw={setIncludeRaw}
              onStartExport={startMultiSyncExport}
            />
          ) : (
            <SingleMatchSection
              authenticated={auth.authenticated}
              jobRunning={jobRunning}
              playerMode={playerMode}
              customSteamId={customSteamId}
              source={source}
              matches={matches}
              selectedIds={selectedIds}
              hasMore={hasMore}
              listLoadedOnce={listLoadedOnce}
              listLoading={listLoading}
              listError={listError}
              includeRaw={includeRaw}
              customRecentN={customRecentN}
              onChangePlayerMode={(mode) => {
                setPlayerMode(mode);
                resetListView();
              }}
              onChangeCustomSteamId={(value) => {
                setCustomSteamId(value);
                resetListView();
              }}
              onChangeSource={(nextSource) => {
                setSource(nextSource);
                resetListView();
              }}
              onLoadList={(reset) => void loadMatchPage(reset)}
              onChangeIncludeRaw={setIncludeRaw}
              onChangeCustomRecentN={setCustomRecentN}
              onStartRecentExport={(n) => void startRecentExport(n)}
              onToggleOne={toggleOneMatch}
              onToggleAll={toggleSelectAllLoaded}
              onStartSelectedExport={(ids) => void startSelectedExport(ids)}
            />
          )}
        </section>
      </main>
    </div>
  );
}
