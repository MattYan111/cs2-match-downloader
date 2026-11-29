import { formatTimeShort, parseMapDisplay } from '../format';
import type { MatchSource, MatchSummary } from '../types';

interface SingleMatchSectionProps {
  authenticated: boolean;
  jobRunning: boolean;
  playerMode: 'self' | 'custom';
  customSteamId: string;
  source: MatchSource;
  matches: MatchSummary[];
  selectedIds: Set<string>;
  hasMore: boolean;
  listLoadedOnce: boolean;
  listLoading: boolean;
  listError: string | null;
  includeRaw: boolean;
  customRecentN: string;
  onChangePlayerMode: (mode: 'self' | 'custom') => void;
  onChangeCustomSteamId: (value: string) => void;
  onChangeSource: (source: MatchSource) => void;
  onLoadList: (reset: boolean) => void;
  onChangeIncludeRaw: (checked: boolean) => void;
  onChangeCustomRecentN: (value: string) => void;
  onStartRecentExport: (count: number) => void;
  onToggleOne: (matchId: string) => void;
  onToggleAll: () => void;
  onStartSelectedExport: (matchIds: string[]) => void;
}

export function SingleMatchSection({
  authenticated,
  jobRunning,
  playerMode,
  customSteamId,
  source,
  matches,
  selectedIds,
  hasMore,
  listLoadedOnce,
  listLoading,
  listError,
  includeRaw,
  customRecentN,
  onChangePlayerMode,
  onChangeCustomSteamId,
  onChangeSource,
  onLoadList,
  onChangeIncludeRaw,
  onChangeCustomRecentN,
  onStartRecentExport,
  onToggleOne,
  onToggleAll,
  onStartSelectedExport
}: SingleMatchSectionProps) {
  const allSelected = matches.length > 0 && selectedIds.size === matches.length;

  return (
    <div className="workspace-stack">
      <div className="query-bar">
        <div className="option-cluster">
          <span className="option-label">玩家</span>
          <div className="seg-control" role="group" aria-label="查询玩家">
            <button
              type="button"
              className={playerMode === 'self' ? 'is-active' : ''}
              onClick={() => onChangePlayerMode('self')}
            >
              本人
            </button>
            <button
              type="button"
              className={playerMode === 'custom' ? 'is-active' : ''}
              onClick={() => onChangePlayerMode('custom')}
            >
              指定 ID
            </button>
          </div>
          {playerMode === 'custom' && (
            <input
              type="text"
              className="field-input mono w-steam"
              placeholder="17 位 SteamID64"
              value={customSteamId}
              onChange={(e) => onChangeCustomSteamId(e.target.value)}
            />
          )}
        </div>

        <div className="option-cluster">
          <span className="option-label">平台</span>
          <div className="seg-control" role="group" aria-label="比赛来源">
            <button
              type="button"
              className={source === 'official' ? 'is-active' : ''}
              onClick={() => onChangeSource('official')}
            >
              国服官匹
            </button>
            <button
              type="button"
              className={source === 'perfectworld' ? 'is-active' : ''}
              onClick={() => onChangeSource('perfectworld')}
            >
              完美平台
            </button>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary ml-auto"
          disabled={!authenticated || listLoading}
          onClick={() => onLoadList(true)}
        >
          {listLoading ? '加载中...' : '加载列表'}
        </button>
      </div>

      <div className="quick-bar">
        <div className="option-cluster">
          <span className="option-label">快捷导出</span>
          {[10, 50, 100].map((n) => (
            <button
              key={n}
              type="button"
              className="btn btn-outline btn-sm"
              disabled={!authenticated || jobRunning}
              onClick={() => onStartRecentExport(n)}
            >
              近 {n} 场
            </button>
          ))}
          <input
            type="number"
            min={1}
            max={1000}
            className="field-input mono w-num"
            value={customRecentN}
            onChange={(e) => onChangeCustomRecentN(e.target.value)}
            aria-label="自定义最近场数"
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={!authenticated || jobRunning}
            onClick={() => onStartRecentExport(Number(customRecentN))}
          >
            导出 N 场
          </button>
        </div>

        <label className="check-item">
          <input
            type="checkbox"
            checked={includeRaw}
            onChange={(e) => onChangeIncludeRaw(e.target.checked)}
          />
          <span>附带 raw/</span>
        </label>
      </div>

      {listError && <p className="error-line">{listError}</p>}

      {matches.length > 0 && (
        <div className="selection-strip">
          <div className="option-cluster">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onToggleAll}>
              {allSelected ? '取消全选' : '全选'}
            </button>
            <span className="caption muted mono">
              已选 {selectedIds.size} / {matches.length} 场
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!authenticated || jobRunning || selectedIds.size === 0}
            onClick={() => onStartSelectedExport([...selectedIds])}
          >
            导出已选（{selectedIds.size}）
          </button>
        </div>
      )}

      {matches.length === 0 ? (
        <div className="empty-ledger">
          {listLoadedOnce ? '暂无可查询的比赛记录' : '点击“加载列表”浏览比赛，或使用上方快捷导出'}
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="col-check">选</th>
                <th>时间</th>
                <th>地图</th>
                <th>比分</th>
                <th>K / D / A</th>
                <th>Rating</th>
                <th>比赛 ID</th>
                <th className="col-actions-right">单场</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => {
                const checked = selectedIds.has(m.matchId);
                const mapInfo = parseMapDisplay(m.mapName);
                const score =
                  m.score1 !== null && m.score2 !== null ? `${m.score1} : ${m.score2}` : '—';
                const isWin = m.team !== null && m.winTeam !== null && m.team === m.winTeam;
                const isLoss =
                  m.team !== null && m.winTeam !== null && m.winTeam !== 0 && m.team !== m.winTeam;
                const kda =
                  m.kill !== null && m.death !== null && m.assist !== null
                    ? `${m.kill} / ${m.death} / ${m.assist}`
                    : '—';

                return (
                  <tr key={m.matchId} className={checked ? 'is-selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleOne(m.matchId)}
                        aria-label={`选择比赛 ${m.matchId}`}
                      />
                    </td>
                    <td className="mono caption">{formatTimeShort(m.startTime || m.endTime)}</td>
                    <td>
                      <div className="map-cell">
                        <span className="font-semibold">{mapInfo.primary}</span>
                        {mapInfo.secondary && (
                          <span className="muted caption">{mapInfo.secondary}</span>
                        )}
                      </div>
                      {m.mode && <div className="muted caption">{m.mode}</div>}
                    </td>
                    <td>
                      <span
                        className={`score-text mono ${isWin ? 'is-ok' : isLoss ? 'is-danger' : ''}`}
                      >
                        {score}
                      </span>
                    </td>
                    <td className="mono caption">{kda}</td>
                    <td className="mono font-semibold">
                      {m.rating !== null ? m.rating.toFixed(2) : '—'}
                    </td>
                    <td className="mono muted caption">{m.matchId}</td>
                    <td className="col-actions-right">
                      <button
                        type="button"
                        className="link-action"
                        disabled={jobRunning}
                        onClick={() => onStartSelectedExport([m.matchId])}
                      >
                        导出
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {hasMore && (
        <div className="load-more-row">
          <button
            type="button"
            className="btn btn-outline"
            disabled={listLoading}
            onClick={() => onLoadList(false)}
          >
            {listLoading ? '加载中...' : '加载更多'}
          </button>
        </div>
      )}
    </div>
  );
}
