import { useState } from 'react';
import { formatTimeShort } from '../format';
import type { AuthUser, MatchSource, SavedPlayerProfile } from '../types';

interface MultiSyncSectionProps {
  savedPlayers: SavedPlayerProfile[];
  storePath: string;
  playersBusy: boolean;
  playersError: string | null;
  authenticated: boolean;
  authUser: AuthUser | null;
  jobRunning: boolean;
  multiSources: { official: boolean; perfectworld: boolean };
  syncMode: 'incremental' | 'full';
  includeRaw: boolean;
  onAddSingle: (steamId: string, note: string) => Promise<boolean>;
  onAddCurrentUser: () => void;
  onBulkAdd: (text: string) => Promise<boolean>;
  onUpdatePlayer: (
    steamId: string,
    patch: {
      note?: string;
      enabled?: boolean;
      resetWatermarks?: boolean;
      clearSource?: MatchSource;
    }
  ) => void;
  onRemovePlayer: (steamId: string) => void;
  onToggleSource: (source: MatchSource, checked: boolean) => void;
  onChangeSyncMode: (mode: 'incremental' | 'full') => void;
  onChangeIncludeRaw: (checked: boolean) => void;
  onStartExport: () => void;
}

export function MultiSyncSection({
  savedPlayers,
  storePath,
  playersBusy,
  playersError,
  authenticated,
  authUser,
  jobRunning,
  multiSources,
  syncMode,
  includeRaw,
  onAddSingle,
  onAddCurrentUser,
  onBulkAdd,
  onUpdatePlayer,
  onRemovePlayer,
  onToggleSource,
  onChangeSyncMode,
  onChangeIncludeRaw,
  onStartExport
}: MultiSyncSectionProps) {
  const [newSteamId, setNewSteamId] = useState('');
  const [newNote, setNewNote] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const enabledCount = savedPlayers.filter((p) => p.enabled).length;
  const authAlreadySaved = Boolean(
    authUser && savedPlayers.some((p) => p.steamId === authUser.steamId)
  );

  const submitSingle = async () => {
    const ok = await onAddSingle(newSteamId, newNote);
    if (ok) {
      setNewSteamId('');
      setNewNote('');
    }
  };

  const submitBulk = async () => {
    const ok = await onBulkAdd(bulkText);
    if (ok) {
      setBulkText('');
      setShowBulk(false);
    }
  };

  return (
    <div className="workspace-stack">
      <div className="toolbar-row">
        <input
          type="text"
          className="field-input mono w-steam"
          placeholder="17 位 SteamID64"
          value={newSteamId}
          onChange={(e) => setNewSteamId(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submitSingle();
          }}
        />
        <input
          type="text"
          className="field-input w-note"
          placeholder="备注（可选）"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submitSingle();
          }}
        />
        <button
          type="button"
          className="btn btn-primary"
          disabled={playersBusy}
          onClick={() => void submitSingle()}
        >
          添加
        </button>

        {authenticated && authUser && !authAlreadySaved && (
          <button
            type="button"
            className="btn btn-outline"
            disabled={playersBusy}
            onClick={onAddCurrentUser}
          >
            + 加入本人（{authUser.nickname || authUser.steamId.slice(-6)}）
          </button>
        )}

        <button
          type="button"
          className="btn btn-ghost"
          disabled={playersBusy}
          onClick={() => setShowBulk((v) => !v)}
        >
          {showBulk ? '收起粘贴' : '批量粘贴'}
        </button>
      </div>

      {showBulk && (
        <div className="surface-drawer">
          <textarea
            className="field-textarea mono"
            rows={4}
            placeholder={'每行一位玩家，例如：\n76561198000000001 队友A\n76561198000000002 # 队友B'}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
          />
          <div className="drawer-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={playersBusy}
              onClick={() => void submitBulk()}
            >
              解析添加
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={playersBusy}
              onClick={() => {
                setShowBulk(false);
                setBulkText('');
              }}
            >
              取消
            </button>
          </div>
        </div>
      )}

      {playersError && <p className="error-line">{playersError}</p>}

      {savedPlayers.length === 0 ? (
        <div className="empty-ledger">暂无玩家名单，请先添加 17 位 SteamID64</div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="col-check">启用</th>
                <th>玩家</th>
                <th>官匹水位</th>
                <th>完美水位</th>
                <th className="col-actions-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {savedPlayers.map((p) => {
                const offWm = p.watermarks.official;
                const pwWm = p.watermarks.perfectworld;
                return (
                  <tr key={p.steamId} className={p.enabled ? '' : 'is-dimmed'}>
                    <td>
                      <input
                        type="checkbox"
                        checked={p.enabled}
                        disabled={playersBusy || jobRunning}
                        aria-label={`启用玩家 ${p.note || p.steamId}`}
                        onChange={(e) => onUpdatePlayer(p.steamId, { enabled: e.target.checked })}
                      />
                    </td>
                    <td>
                      <div className="player-cell-name">{p.note || '未备注'}</div>
                      <div className="mono muted caption">{p.steamId}</div>
                    </td>
                    <td>
                      {offWm ? (
                        <div className="wm-inline">
                          <span className="mono caption">
                            {offWm.lastStartTime
                              ? formatTimeShort(offWm.lastStartTime)
                              : offWm.lastMatchId}
                          </span>
                          <button
                            type="button"
                            className="link-action"
                            disabled={playersBusy || jobRunning}
                            onClick={() => onUpdatePlayer(p.steamId, { clearSource: 'official' })}
                          >
                            清空
                          </button>
                        </div>
                      ) : (
                        <span className="muted caption">首次全量</span>
                      )}
                    </td>
                    <td>
                      {pwWm ? (
                        <div className="wm-inline">
                          <span className="mono caption">
                            {pwWm.lastStartTime
                              ? formatTimeShort(pwWm.lastStartTime)
                              : pwWm.lastMatchId}
                          </span>
                          <button
                            type="button"
                            className="link-action"
                            disabled={playersBusy || jobRunning}
                            onClick={() =>
                              onUpdatePlayer(p.steamId, { clearSource: 'perfectworld' })
                            }
                          >
                            清空
                          </button>
                        </div>
                      ) : (
                        <span className="muted caption">首次全量</span>
                      )}
                    </td>
                    <td className="col-actions-right">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="link-action"
                          disabled={playersBusy || jobRunning || (!offWm && !pwWm)}
                          onClick={() => onUpdatePlayer(p.steamId, { resetWatermarks: true })}
                        >
                          重置
                        </button>
                        <button
                          type="button"
                          className="link-action is-danger"
                          disabled={playersBusy || jobRunning}
                          onClick={() => onRemovePlayer(p.steamId)}
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="action-footer">
        <div className="footer-options">
          <div className="option-cluster">
            <span className="option-label">平台</span>
            <label className="check-item">
              <input
                type="checkbox"
                checked={multiSources.official}
                disabled={jobRunning}
                onChange={(e) => onToggleSource('official', e.target.checked)}
              />
              <span>国服官匹</span>
            </label>
            <label className="check-item">
              <input
                type="checkbox"
                checked={multiSources.perfectworld}
                disabled={jobRunning}
                onChange={(e) => onToggleSource('perfectworld', e.target.checked)}
              />
              <span>完美平台</span>
            </label>
          </div>

          <div className="option-cluster">
            <span className="option-label">模式</span>
            <div className="seg-control" role="group" aria-label="同步模式">
              <button
                type="button"
                disabled={jobRunning}
                className={syncMode === 'incremental' ? 'is-active' : ''}
                onClick={() => onChangeSyncMode('incremental')}
              >
                增量
              </button>
              <button
                type="button"
                disabled={jobRunning}
                className={syncMode === 'full' ? 'is-active' : ''}
                onClick={() => onChangeSyncMode('full')}
              >
                全量
              </button>
            </div>
          </div>

          <label className="check-item">
            <input
              type="checkbox"
              checked={includeRaw}
              disabled={jobRunning}
              onChange={(e) => onChangeIncludeRaw(e.target.checked)}
            />
            <span>附带 raw/</span>
          </label>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!authenticated || jobRunning || enabledCount === 0}
          onClick={onStartExport}
        >
          {syncMode === 'incremental'
            ? `增量导出（${enabledCount} 人）`
            : `全量导出（${enabledCount} 人）`}
        </button>
      </div>

      {storePath && <div className="store-caption mono muted">配置文件：{storePath}</div>}
    </div>
  );
}
