import type { AuthPublicState } from '../types';
import { IconLogOut, IconRefresh } from './Icons';
import { UserAvatar } from './UserAvatar';

interface AuthSectionProps {
  auth: AuthPublicState;
  qrVersion: number;
  authLoading: boolean;
  authError: string | null;
  pausedForAuth: boolean;
  onRefreshQr: () => void;
  onLogout: () => void;
}

function conciseQrPrompt(status: AuthPublicState['qr']['status'], fallback: string): string {
  switch (status) {
    case 'waiting':
      return '使用完美世界电竞 App 扫码登录';
    case 'scanned':
      return '已扫码，请在手机端确认';
    case 'expired':
      return '二维码已过期，请刷新';
    case 'none':
      return '准备生成登录二维码';
    default:
      return fallback;
  }
}

export function AuthSection({
  auth,
  qrVersion,
  authLoading,
  authError,
  pausedForAuth,
  onRefreshQr,
  onLogout
}: AuthSectionProps) {
  return (
    <section className="side-panel" aria-labelledby="auth-heading">
      <div className="panel-head">
        <h2 id="auth-heading">账号登录</h2>
        <span className={`status-tag ${auth.authenticated ? 'is-ok' : ''}`}>
          {auth.authenticated ? '已登录' : '未登录'}
        </span>
      </div>

      {auth.authenticated && auth.user ? (
        <div className="auth-account">
          <div className="user-row">
            <UserAvatar
              steamId={auth.user.steamId}
              nickname={auth.user.nickname}
              avatarUrl={auth.user.avatar}
            />
            <div className="user-detail">
              <div className="user-name">{auth.user.nickname || '已登录玩家'}</div>
              <div className="mono muted caption">{auth.user.steamId}</div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>
            <IconLogOut />
            <span>退出登录</span>
          </button>
        </div>
      ) : (
        <div className="auth-qr">
          {pausedForAuth && (
            <div className="notice notice-warn">登录已过期，重扫后可继续未完成任务</div>
          )}

          <div className="qr-frame">
            {auth.qr.hasQrImage ? (
              <img
                className="qr-image"
                src={`/api/auth/qr.png?v=${qrVersion}`}
                alt="完美世界电竞扫码登录二维码"
                width={188}
                height={188}
              />
            ) : (
              <div className="qr-empty">{authLoading ? '生成中...' : '等待生成'}</div>
            )}
          </div>

          <p className="qr-caption">{conciseQrPrompt(auth.qr.status, auth.qr.message)}</p>
          {authError && <p className="error-line">{authError}</p>}

          <button
            type="button"
            className="btn btn-outline btn-full"
            disabled={authLoading}
            onClick={onRefreshQr}
          >
            <IconRefresh />
            <span>{authLoading ? '生成中...' : '刷新二维码'}</span>
          </button>
        </div>
      )}
    </section>
  );
}
