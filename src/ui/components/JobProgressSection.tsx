import { JOB_STATUS_LABELS, shortSteamTail } from '../format';
import type { JobPublicState } from '../types';
import { IconDownload } from './Icons';

interface JobProgressSectionProps {
  job: JobPublicState;
  jobError: string | null;
  authenticated: boolean;
  onCancel: () => void;
  onResume: () => void;
  onRetryFailed: () => void;
}

export function JobProgressSection({
  job,
  jobError,
  authenticated,
  onCancel,
  onResume,
  onRetryFailed
}: JobProgressSectionProps) {
  const running = job.status === 'listing' || job.status === 'downloading';
  const progressPercent =
    job.totalCount > 0
      ? Math.round(((job.succeededCount + job.failedCount + job.cancelledCount) / job.totalCount) * 100)
      : 0;

  const statusTone =
    job.status === 'completed'
      ? 'is-ok'
      : job.status === 'listing' || job.status === 'downloading'
        ? 'is-active'
        : job.status === 'paused_auth' || job.status === 'partial'
          ? 'is-warn'
          : job.status === 'failed' || job.status === 'cancelled'
            ? 'is-danger'
            : '';

  return (
    <section className="side-panel" aria-labelledby="job-heading">
      <div className="panel-head">
        <h2 id="job-heading">导出任务</h2>
        <span className={`status-tag ${statusTone}`}>{JOB_STATUS_LABELS[job.status]}</span>
      </div>

      <p className="job-summary">{job.jobId ? job.message : '暂无导出任务'}</p>
      {jobError && <p className="error-line">{jobError}</p>}

      {job.jobId && (
        <div className="job-body">
          <div className="progress-track" aria-label="导出进度">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>

          <div className="metrics-grid">
            <div>
              <span className="metric-label">成功</span>
              <strong className="metric-value is-ok">{job.succeededCount}</strong>
            </div>
            <div>
              <span className="metric-label">失败</span>
              <strong className={`metric-value ${job.failedCount > 0 ? 'is-danger' : ''}`}>
                {job.failedCount}
              </strong>
            </div>
            <div>
              <span className="metric-label">剩余</span>
              <strong className="metric-value">{job.remainingCount}</strong>
            </div>
          </div>

          {(job.sourceLabel || job.targetSteamId) && (
            <div className="job-meta caption muted">
              <span>{job.sourceLabel || '—'}</span>
              <span className="mono">{shortSteamTail(job.targetSteamId)}</span>
            </div>
          )}

          <div className="job-actions">
            {job.downloadReady && job.downloadFilename && (
              <a
                className="btn btn-primary btn-full"
                href="/api/jobs/download"
                download={job.downloadFilename}
              >
                <IconDownload />
                <span className="truncate">下载 {job.downloadFilename}</span>
              </a>
            )}

            {job.status === 'paused_auth' && (
              <button
                type="button"
                className="btn btn-primary btn-full"
                disabled={!authenticated}
                onClick={onResume}
              >
                继续任务
              </button>
            )}

            {!running && job.failedCount > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-full"
                disabled={!authenticated}
                onClick={onRetryFailed}
              >
                重试失败项（{job.failedCount}）
              </button>
            )}

            {running && (
              <button type="button" className="btn btn-danger-ghost btn-full" onClick={onCancel}>
                取消任务
              </button>
            )}
          </div>

          {job.failures.length > 0 && (
            <div className="failures-list">
              <div className="caption is-danger font-semibold">失败记录（{job.failures.length}）</div>
              <ul>
                {job.failures.map((item) => (
                  <li key={item.matchId}>
                    <span className="mono">{item.matchId}</span>
                    <span>{item.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
