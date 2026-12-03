import React, { useState } from 'react';
import { Award, Briefcase, Calendar, Check, Edit3, Globe, Shield, Trophy, User } from 'lucide-react';
import {
  ensureManagerProfile,
  getManagerFullName,
  getManagerInitials,
  getManagerNationalityLabel,
  MANAGER_AVATARS,
  MANAGER_NATIONALITIES,
  type ManagerProfileInput,
} from '../engine/managerEngine';
import type { CareerState, ManagerAvatarId } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface ManagerProfileViewProps {
  career: CareerState;
  onUpdateManager: (patch: Partial<ManagerProfileInput>) => { ok: boolean; error?: string };
}

export const ManagerProfileView: React.FC<ManagerProfileViewProps> = ({
  career,
  onUpdateManager,
}) => {
  const { lang, t } = useLanguage();
  const manager = ensureManagerProfile(career);
  const userClub = career.clubs[career.userClubId];

  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(manager.firstName);
  const [lastName, setLastName] = useState(manager.lastName);
  const [nationality, setNationality] = useState(manager.nationality);
  const [dateOfBirth, setDateOfBirth] = useState(manager.dateOfBirth ?? '');
  const [avatarId, setAvatarId] = useState<ManagerAvatarId>(manager.avatarId);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeAvatar =
    MANAGER_AVATARS.find((a) => a.id === manager.avatarId) ?? MANAGER_AVATARS[0];
  const winRate =
    manager.stats.matchesManaged > 0
      ? Math.round((manager.stats.wins / manager.stats.matchesManaged) * 100)
      : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onUpdateManager({
      firstName,
      lastName,
      nationality,
      dateOfBirth,
      avatarId,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? t('mgr.nameRequired'));
      return;
    }
    setErrorMsg(null);
    setEditing(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="space-y-4">
      {savedNotice && (
        <div className="p-3 rounded-xl border border-orange-500/40 bg-orange-500/12 text-orange-600 dark:text-orange-300 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('mgr.savedNotice')}</span>
        </div>
      )}

      {/* Manager Identity Hero */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center border-2 border-orange-500 text-white font-display font-bold text-xl shrink-0"
              style={{ backgroundColor: activeAvatar.initialsBg }}
            >
              <span>{getManagerInitials(manager)}</span>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                {t('mgr.headCoachAt', { club: userClub.name })}
              </div>
              <h2 className="font-display text-2xl font-bold truncate">
                {getManagerFullName(manager)}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3 h-3 text-orange-500" aria-hidden="true" />
                  {getManagerNationalityLabel(manager.nationality, lang)}
                </span>
                <span>·</span>
                <span>{lang === 'fa' ? activeAvatar.labelFa : activeAvatar.labelEn}</span>
                {manager.dateOfBirth && (
                  <>
                    <span>·</span>
                    <span className="font-mono-num ltr-nums">{manager.dateOfBirth}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setFirstName(manager.firstName);
              setLastName(manager.lastName);
              setNationality(manager.nationality);
              setDateOfBirth(manager.dateOfBirth ?? '');
              setAvatarId(manager.avatarId);
              setErrorMsg(null);
              setEditing((prev) => !prev);
            }}
            className="min-h-[40px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer hover:border-orange-500/50"
          >
            <Edit3 className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
            <span>{editing ? t('mgr.cancelEdit') : t('mgr.editProfile')}</span>
          </button>
        </div>

        {/* Reputation Bar */}
        <div className="space-y-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">{t('mgr.reputation')}</span>
            <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400">
              {manager.reputation} / 100
            </span>
          </div>
          <div className="h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full bg-orange-500 transition-all duration-300"
              style={{ width: `${manager.reputation}%` }}
            />
          </div>
        </div>
      </section>

      {/* Edit Manager Identity Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="border border-orange-500/40 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5"
        >
          <div className="flex items-center gap-2 font-semibold text-sm">
            <User className="w-4 h-4 text-orange-500" aria-hidden="true" />
            <span>{t('mgr.editDetailsTitle')}</span>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-400/50 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {t('mgr.firstName')}
              </span>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="w-full h-11 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {t('mgr.lastName')}
              </span>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className="w-full h-11 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {t('mgr.nationality')}
              </span>
              <select
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {MANAGER_NATIONALITIES.map((nat) => (
                  <option key={nat.code} value={nat.code}>
                    {lang === 'fa' ? nat.labelFa : nat.labelEn}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {t('mgr.dobOptional')}
              </span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block">
              {t('mgr.appearance')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {MANAGER_AVATARS.map((av) => {
                const active = avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`min-h-[46px] p-2.5 rounded-xl border text-start cursor-pointer transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-500/15'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50'
                    }`}
                  >
                    <div className="text-xs font-semibold">
                      {lang === 'fa' ? av.labelFa : av.labelEn}
                    </div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                      {lang === 'fa' ? av.descFa : av.descEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
          >
            {t('mgr.saveChanges')}
          </button>
        </form>
      )}

      {/* Career Stats Grid */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Briefcase className="w-4 h-4 text-orange-500" aria-hidden="true" />
          <span>{t('mgr.careerStats')}</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5 text-center font-mono-num">
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-lg font-bold">{manager.stats.matchesManaged}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('mgr.matches')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-lg font-bold text-orange-600 dark:text-orange-400 ltr-nums">
              {winRate}%
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('mgr.winRate')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-lg font-bold text-amber-500">{manager.stats.trophies}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('club.trophies')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-sm font-bold ltr-nums">
              {manager.stats.wins}-{manager.stats.draws}-{manager.stats.losses}
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('seasonEnd.record')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-sm font-bold ltr-nums">
              {manager.stats.goalsFor}:{manager.stats.goalsAgainst}
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('mgr.goalsForAgainst')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-sm font-bold text-orange-600 dark:text-orange-400">
              {manager.stats.playerMajorAwards}
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('mgr.playerAwards')}
            </div>
          </div>
        </div>
      </section>

      {/* Managerial Career History */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
          <Calendar className="w-4 h-4 text-orange-500" aria-hidden="true" />
          <span>{t('mgr.careerHistory')}</span>
        </div>
        {manager.history.length === 0 ? (
          <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
            {t('mgr.noHistoryYet')}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {manager.history.map((h) => (
              <div key={`mh-${h.season}-${h.clubId}`} className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-orange-600 dark:text-orange-400">
                    {t('intl.seasonLabel', { season: h.season })} · {h.clubName}
                  </span>
                  <span className="font-mono-num font-semibold">#{h.finalRank}</span>
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-300">
                  {lang === 'fa' ? h.highlightFa : h.highlight}
                </div>
                {(h.trophies.length > 0 || h.internationalResult) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                    {h.trophies.map((tr, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 font-semibold text-amber-500"
                      >
                        <Trophy className="w-3 h-3" aria-hidden="true" />
                        {tr}
                      </span>
                    ))}
                    {h.internationalResult && (
                      <span className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                        <Shield className="w-3 h-3 text-orange-500" aria-hidden="true" />
                        {h.internationalResult}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
