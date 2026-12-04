import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Edit3,
  Globe,
  Handshake,
  Shield,
  Trophy,
  User,
} from 'lucide-react';
import {
  ensureManagerProfile,
  getManagerFullName,
  getManagerInitials,
  getManagerNationalityLabel,
  MANAGER_AVATARS,
  MANAGER_NATIONALITIES,
  type ManagerProfileInput,
} from '../engine/managerEngine';
import { formatMoney } from '../engine/season';
import type { CareerState, ManagerAvatarId, ManagerJobOffer } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface ManagerProfileViewProps {
  career: CareerState;
  onUpdateManager: (patch: Partial<ManagerProfileInput>) => { ok: boolean; error?: string };
  onExtendManagerContract?: () => { success: boolean; messageEn: string; messageFa: string };
  onAcceptManagerOffer?: (offerId: string) => { error?: string };
  onNegotiateManagerOffer?: (
    offerId: string,
    desiredSalary: number,
    desiredYears: number
  ) => { accepted: boolean; messageEn: string; messageFa: string };
  onRejectManagerOffer?: (offerId: string) => void;
}

export const ManagerProfileView: React.FC<ManagerProfileViewProps> = ({
  career,
  onUpdateManager,
  onExtendManagerContract,
  onAcceptManagerOffer,
  onNegotiateManagerOffer,
  onRejectManagerOffer,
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
  const [contractFeedback, setContractFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [negotiatingJobId, setNegotiatingJobId] = useState<string | null>(null);
  const [jobSalaryDraft, setJobSalaryDraft] = useState<number>(40_000);
  const [jobYearsDraft, setJobYearsDraft] = useState<number>(3);

  const activeAvatar =
    MANAGER_AVATARS.find((a) => a.id === manager.avatarId) ?? MANAGER_AVATARS[0];
  const winRate =
    manager.stats.matchesManaged > 0
      ? Math.round((manager.stats.wins / manager.stats.matchesManaged) * 100)
      : 0;
  const activeJobOffers = (career.managerOffers ?? []).filter(
    (o) => o.status === 'pending' || o.status === 'negotiated'
  );

  const handleOpenJobNegotiation = (offer: ManagerJobOffer) => {
    setNegotiatingJobId(offer.id);
    setJobSalaryDraft(Math.round((offer.proposedSalary * 1.1) / 1_000) * 1_000);
    setJobYearsDraft(offer.contractYears);
  };

  const handleExtendContract = () => {
    if (!onExtendManagerContract) return;
    const res = onExtendManagerContract();
    setContractFeedback({ ok: res.success, text: lang === 'fa' ? res.messageFa : res.messageEn });
  };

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
      {contractFeedback && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs font-semibold ${
            contractFeedback.ok
              ? 'border-orange-500/40 bg-orange-500/12 text-orange-700 dark:text-orange-300'
              : 'border-rose-400/50 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {contractFeedback.text}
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

      {/* Manager Contract & Job Security */}
      {manager.contract && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Handshake className="w-4 h-4 text-orange-500" aria-hidden="true" />
              <span>{t('mgr.contractTitle')}</span>
            </div>
            <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 ltr-nums">
              {manager.contract.jobSecurity}%
            </span>
          </div>

          <div className="h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                manager.contract.jobSecurity >= 65
                  ? 'bg-orange-500'
                  : manager.contract.jobSecurity >= 45
                    ? 'bg-amber-500'
                    : 'bg-rose-600'
              }`}
              style={{ width: `${manager.contract.jobSecurity}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('mgr.weeklySalary')}
              </div>
              <div className="font-mono-num font-bold text-orange-600 dark:text-orange-400 mt-0.5 ltr-nums">
                {formatMoney(manager.contract.weeklySalary)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('mgr.yearsLeft')}
              </div>
              <div className="font-mono-num font-bold mt-0.5">
                {t('mgr.yearsUnit', { years: manager.contract.yearsRemaining })}
              </div>
            </div>
          </div>

          <div className="text-xs text-neutral-600 dark:text-neutral-300">
            <span className="text-neutral-500 dark:text-neutral-400">{t('mgr.boardTarget')}: </span>
            <span className="font-semibold">
              {lang === 'fa'
                ? manager.contract.boardExpectationFa
                : manager.contract.boardExpectation}
            </span>
          </div>

          {onExtendManagerContract && (
            <button
              type="button"
              onClick={handleExtendContract}
              className="w-full h-11 rounded-xl border border-orange-500/40 bg-orange-500/10 hover:bg-orange-500/15 text-orange-600 dark:text-orange-400 text-xs font-semibold cursor-pointer"
            >
              {t('mgr.extendContract')}
            </button>
          )}
        </section>
      )}

      {/* AI Club Managerial Job Offers */}
      {activeJobOffers.length > 0 && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 font-semibold text-sm">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-orange-500" aria-hidden="true" />
              <span>{t('mgr.jobOffersSection')}</span>
            </div>
            <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
              {activeJobOffers.length}
            </span>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {activeJobOffers.map((offer) => (
              <div key={offer.id} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{offer.clubName}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {offer.leagueName} ·{' '}
                      {lang === 'fa' ? offer.boardExpectationFa : offer.boardExpectation}
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
                    {t('tr.jobSalaryYears', {
                      salary: formatMoney(offer.proposedSalary),
                      years: offer.contractYears,
                    })}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-[11px]">
                  <div className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60">
                    <div className="font-bold">{offer.clubReputation}/100</div>
                    <div className="text-[10px] text-neutral-400">{t('tr.jobRep')}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60">
                    <div className="font-bold">#{offer.leagueRank}</div>
                    <div className="text-[10px] text-neutral-400">{t('tr.jobRank')}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60">
                    <div className="font-bold">{offer.squadOvr}</div>
                    <div className="text-[10px] text-neutral-400">{t('tr.jobSquadOvr')}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60">
                    <div className="font-bold truncate">
                      {lang === 'fa' ? offer.financialStatusFa : offer.financialStatus}
                    </div>
                    <div className="text-[10px] text-neutral-400">{t('tr.jobFinances')}</div>
                  </div>
                </div>

                {negotiatingJobId === offer.id && onNegotiateManagerOffer ? (
                  <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span>{t('tr.desiredSalary')}</span>
                      <div className="flex items-center gap-1.5 font-mono-num">
                        <button
                          type="button"
                          onClick={() => setJobSalaryDraft((s) => Math.max(15_000, s - 5_000))}
                          className="w-8 h-8 rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-bold w-16 text-center ltr-nums">
                          {formatMoney(jobSalaryDraft)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setJobSalaryDraft((s) => s + 5_000)}
                          className="w-8 h-8 rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>{t('tr.desiredYears')}</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((y) => (
                          <button
                            key={y}
                            type="button"
                            onClick={() => setJobYearsDraft(y)}
                            className={`w-8 h-8 rounded-lg font-mono-num font-bold cursor-pointer ${
                              jobYearsDraft === y
                                ? 'bg-orange-500 text-white'
                                : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700'
                            }`}
                          >
                            {y}Y
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNegotiatingJobId(null)}
                        className="h-10 rounded-xl border border-neutral-300 dark:border-neutral-700 font-semibold cursor-pointer"
                      >
                        {t('tactics.cancel')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = onNegotiateManagerOffer(offer.id, jobSalaryDraft, jobYearsDraft);
                          setContractFeedback({
                            ok: res.accepted,
                            text: lang === 'fa' ? res.messageFa : res.messageEn,
                          });
                          setNegotiatingJobId(null);
                        }}
                        className="h-10 rounded-xl bg-orange-500 text-white font-semibold cursor-pointer"
                      >
                        {t('tr.sendTerms')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {onAcceptManagerOffer && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = onAcceptManagerOffer(offer.id);
                          if (res.error) setContractFeedback({ ok: false, text: res.error });
                        }}
                        className="min-h-[40px] px-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
                      >
                        {t('tr.acceptJob')}
                      </button>
                    )}
                    {onNegotiateManagerOffer && (
                      <button
                        type="button"
                        onClick={() => handleOpenJobNegotiation(offer)}
                        className="min-h-[40px] px-2 rounded-xl border border-orange-500/40 text-orange-600 dark:text-orange-400 text-xs font-semibold cursor-pointer"
                      >
                        {t('tr.negotiateJob')}
                      </button>
                    )}
                    {onRejectManagerOffer && (
                      <button
                        type="button"
                        onClick={() => onRejectManagerOffer(offer.id)}
                        className="min-h-[40px] px-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                      >
                        {t('tr.rejectJob')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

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
