import { useEffect, useState } from 'react';

interface UserAvatarProps {
  steamId: string;
  nickname: string | null;
  avatarUrl: string | null;
}

export function UserAvatar({ steamId, nickname, avatarUrl }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [steamId, avatarUrl]);

  const initial = (nickname?.trim() || steamId).slice(0, 1).toUpperCase();
  const proxySrc = `/api/auth/avatar?u=${encodeURIComponent(steamId)}`;

  if (failed) {
    return (
      <span className="avatar-fallback" aria-hidden="true">
        {initial}
      </span>
    );
  }

  return (
    <img
      className="avatar"
      src={proxySrc}
      alt={nickname ? `${nickname} 的头像` : '玩家头像'}
      width={44}
      height={44}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
