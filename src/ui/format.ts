import type { JobStatus } from './types';

interface MapDisplay {
  primary: string;
  secondary: string | null;
}

const MAP_CATALOG: Record<string, MapDisplay> = {
  炙热沙城Ⅱ: { primary: 'Dust2', secondary: '炙热沙城Ⅱ' },
  de_dust2: { primary: 'Dust2', secondary: null },
  荒漠迷城: { primary: 'Mirage', secondary: '荒漠迷城' },
  de_mirage: { primary: 'Mirage', secondary: null },
  炼狱小镇: { primary: 'Inferno', secondary: '炼狱小镇' },
  de_inferno: { primary: 'Inferno', secondary: null },
  核子危机: { primary: 'Nuke', secondary: '核子危机' },
  de_nuke: { primary: 'Nuke', secondary: null },
  死亡游乐园: { primary: 'Overpass', secondary: '死亡游乐园' },
  de_overpass: { primary: 'Overpass', secondary: null },
  远古遗迹: { primary: 'Ancient', secondary: '远古遗迹' },
  de_ancient: { primary: 'Ancient', secondary: null },
  阿努比斯: { primary: 'Anubis', secondary: '阿努比斯' },
  de_anubis: { primary: 'Anubis', secondary: null },
  殒命大厦: { primary: 'Vertigo', secondary: '殒命大厦' },
  de_vertigo: { primary: 'Vertigo', secondary: null },
  列车停放站: { primary: 'Train', secondary: '列车停放站' },
  de_train: { primary: 'Train', secondary: null }
};

export function parseMapDisplay(raw: string | null): MapDisplay {
  if (!raw) return { primary: '—', secondary: null };
  return MAP_CATALOG[raw] ?? { primary: raw, secondary: null };
}

export function formatTimeShort(raw: string | null): string {
  if (!raw) return '—';
  return raw.replace(/:\d{2}$/, '');
}

export function shortSteamTail(steamId: string | null): string {
  if (!steamId) return '—';
  return /^\d{17}$/.test(steamId) ? `...${steamId.slice(-6)}` : steamId;
}

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  idle: '待命',
  listing: '扫描中',
  downloading: '下载中',
  paused_auth: '待重登',
  completed: '已完成',
  partial: '部分完成',
  cancelled: '已取消',
  failed: '失败'
};
