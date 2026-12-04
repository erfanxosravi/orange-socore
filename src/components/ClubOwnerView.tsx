import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Coins,
  Crown,
  Handshake,
  Sliders,
  UserCheck,
  UserMinus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { formatCompactMoney, formatMoney } from '../engine/season';
import {
  OWNER_SPONSOR_PACKAGES,
  STOCK_MARKET_COACH_POOL,
  STOCK_MARKET_DIRECTOR_POOLS,
  computePersonalCapitalInjectionAmount,
  createDefaultOwnerControl,
  ensureStockMarketState,
  getOwnedClubInfraCost,
  getOwnedMajorityClubs,
} from '../engine/stockMarketEngine';
import type {
  CareerState,
  ClubDirectorRole,
  ClubStrategicDirection,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface ClubOwnerViewProps {
  career: CareerState;
  onBack: () => void;
  onOpenStockMarket: () => void;
  onAppointCoach: (clubId: string, candidateIndex: number) => { error?: string };
  onToggleCoachRole: (clubId: string, actAsHeadCoach: boolean) => { error?: string };
  onDismissCoach: (clubId: string) => { error?: string };
  onHireDirector: (clubId: string, role: ClubDirectorRole, candidateIndex: number) => { error?: string };
  onDismissDirector: (clubId: string, role: ClubDirectorRole) => { error?: string };
  onSetStrategy: (clubId: string, direction: ClubStrategicDirection, approvedPct: number) => { error?: string };
  onInjectCapital: (clubId: string, amount: number) => { error?: string };
  onRepayDebt: (clubId: string, amount: number) => { error?: string };
  onInvestInfra: (clubId: string, kind: 'stadium' | 'training' | 'academy') => { error?: string };
  onApproveSponsor: (clubId: string, packageId: string) => { error?: string };
}

const DIRECTIONS: { id: ClubStrategicDirection; labelEn: string; labelFa: string }[] = [
  { id: 'win-now', labelEn: 'Win Now & Trophies', labelFa: 'قهرمانی فوری و جام' },
  { id: 'sustainable-growth', labelEn: 'Sustainable Growth', labelFa: 'رشد پایدار مالی و فنی' },
  { id: 'youth-first', labelEn: 'Youth Academy Pipeline', labelFa: 'سرمایه‌گذاری روی آکادمی' },
  { id: 'global-brand', labelEn: 'Global Commercial Brand', labelFa: 'برندینگ و درآمد جهانی' },
];

export const ClubOwnerView: React.FC<ClubOwnerViewProps> = ({
  career,
  onBack,
  onOpenStockMarket,
  onAppointCoach,
  onToggleCoachRole,
  onDismissCoach,
  onHireDirector,
  onDismissDirector,
  onSetStrategy,
  onInjectCapital,
  onRepayDebt,
  onInvestInfra,
  onApproveSponsor,
}) => {
  const { lang, isRtl, t } = useLanguage();
  const market = useMemo(() => ensureStockMarketState(career), [career]);
  const ownedClubs = useMemo(() => getOwnedMajorityClubs(career), [career]);
  const [selectedClubId, setSelectedClubId] = useState<string>(ownedClubs[0]?.id ?? '');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeClub = ownedClubs.find((c) => c.id === selectedClubId) ?? ownedClubs[0] ?? null;
  const stockProf = activeClub ? market.stocks[activeClub.id] : undefined;
  const ownerCtrl = activeClub
    ? market.ownerControls[activeClub.id] ?? createDefaultOwnerControl(activeClub, career.userClubId, career)
    : undefined;

  const [directionDraft, setDirectionDraft] = useState<ClubStrategicDirection>(
    ownerCtrl?.strategicDirection ?? 'sustainable-growth'
  );
  const [budgetPctDraft, setBudgetPctDraft] = useState<number>(
    ownerCtrl?.approvedTransferBudgetPct ?? 100
  );

  useEffect(() => {
    if (ownerCtrl) {
      setDirectionDraft(ownerCtrl.strategicDirection);
      setBudgetPctDraft(ownerCtrl.approvedTransferBudgetPct);
    }
  }, [activeClub?.id, ownerCtrl?.strategicDirection, ownerCtrl?.approvedTransferBudgetPct]);

  const runAction = (res: { error?: string }, okMsg: string) => {
    if (res.error) setFeedback({ type: 'err', text: res.error });
    else setFeedback({ type: 'ok', text: okMsg });
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3 -ms-1 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
          <span>{t('club.hub')}</span>
        </button>
        <div className="text-end min-w-0">
          <h2 className="font-display text-lg font-bold truncate">{t('owner.title')}</h2>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {t('owner.subtitle')}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!activeClub || !stockProf || !ownerCtrl ? (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 text-center space-y-3">
          <Crown className="w-10 h-10 text-amber-500 mx-auto" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold">{t('owner.noOwnedTitle')}</h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto leading-relaxed">
            {t('owner.noOwnedBody')}
          </p>
          <button
            type="button"
            onClick={onOpenStockMarket}
            className="min-h-[44px] px-5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
          >
            {t('owner.goMarket')}
          </button>
        </section>
      ) : (
        <>
          {ownedClubs.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {ownedClubs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedClubId(c.id);
                    const oc = market.ownerControls[c.id];
                    if (oc) {
                      setDirectionDraft(oc.strategicDirection);
                      setBudgetPctDraft(oc.approvedTransferBudgetPct);
                    }
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 shrink-0 cursor-pointer ${
                    c.id === activeClub.id
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
                  }`}
                >
                  <span>{c.shortName}</span>
                  <span className="font-mono-num">{market.stocks[c.id]?.userPct.toFixed(1)}%</span>
                </button>
              ))}
            </div>
          )}

          {/* Owned Club Governance Header */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ClubCrest
                  shortName={activeClub.shortName}
                  primaryColor={activeClub.primaryColor}
                  secondaryColor={activeClub.secondaryColor}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="font-display text-lg font-bold truncate">{activeClub.name}</div>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold font-mono-num">
                    {stockProf.userPct.toFixed(1)}% · {t('stock.valuation')} {formatMoney(stockProf.valuation)}
                  </div>
                </div>
              </div>
              <div className="text-end shrink-0 font-mono-num">
                <div className="text-[10px] text-neutral-400">{t('club.budget')}</div>
                <div className="text-sm font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                  {formatMoney(activeClub.budget)}
                </div>
              </div>
            </div>
          </section>

          {/* Owner vs Head Coach Role Separation */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-orange-500" />
                <span>{t('owner.roleControlTitle')}</span>
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800">
                {ownerCtrl.userIsHeadCoach ? t('owner.roleDual') : t('owner.roleOwnerOnly')}
              </span>
            </div>

            <div className="text-xs text-neutral-600 dark:text-neutral-300 flex items-center justify-between">
              <span>
                {t('owner.currentCoach', {
                  name: ownerCtrl.aiManagerName,
                  rating: ownerCtrl.aiManagerRating,
                })}
              </span>
              <span className="font-mono-num text-[11px] text-neutral-400 ltr-nums">
                {formatMoney(ownerCtrl.aiManagerSalary)}/wk
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  runAction(
                    onToggleCoachRole(activeClub.id, !ownerCtrl.userIsHeadCoach),
                    ownerCtrl.userIsHeadCoach ? t('owner.roleOwnerOnly') : t('owner.roleDual')
                  )
                }
                className="min-h-[40px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
              >
                {ownerCtrl.userIsHeadCoach ? t('owner.switchOwnerOnly') : t('owner.switchDual')}
              </button>
              <button
                type="button"
                onClick={() => runAction(onDismissCoach(activeClub.id), t('owner.dismissCoach'))}
                className="min-h-[40px] px-3 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <UserMinus className="w-3.5 h-3.5" />
                <span>{t('owner.dismissCoach')}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
              <div className="text-[11px] font-semibold text-neutral-500">{t('owner.appointCoach')}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {STOCK_MARKET_COACH_POOL.map((coach, idx) => (
                  <button
                    key={coach.name}
                    type="button"
                    onClick={() =>
                      runAction(onAppointCoach(activeClub.id, idx), `${coach.name}`)
                    }
                    className={`p-2 rounded-xl border text-start text-[11px] cursor-pointer ${
                      ownerCtrl.aiManagerName === coach.name && !ownerCtrl.userIsHeadCoach
                        ? 'border-orange-500 bg-orange-500/10'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-orange-400'
                    }`}
                  >
                    <div className="font-bold truncate">{coach.name}</div>
                    <div className="text-neutral-400 font-mono-num">
                      OVR {coach.rating} · {formatMoney(coach.salary)}/wk
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Capital Injection & Debt Repayment */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-emerald-500" />
                <span>{t('owner.capitalTitle')}</span>
              </span>
              <span className="font-mono-num ltr-nums text-emerald-600 dark:text-emerald-400">
                {formatMoney(market.personalBalance)}
              </span>
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num ltr-nums">
              {t('stock.debtLabel', { amount: formatMoney(stockProf.debt) })}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([10, 25, 50] as const).map((pct) => {
                const amt = computePersonalCapitalInjectionAmount(market.personalBalance, pct);
                const label = t('owner.injectPctBtn', {
                  pct,
                  amount: formatCompactMoney(amt),
                });
                return (
                  <button
                    key={pct}
                    type="button"
                    disabled={amt <= 0 || market.personalBalance < amt}
                    onClick={() => runAction(onInjectCapital(activeClub.id, amt), label)}
                    data-testid={`owner-inject-${pct}pct`}
                    className="min-h-[42px] px-2 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-[11px] font-semibold font-mono-num leading-tight cursor-pointer"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={stockProf.debt <= 0 || market.personalBalance <= 0}
                onClick={() =>
                  runAction(
                    onRepayDebt(activeClub.id, Math.min(stockProf.debt, 5_000_000)),
                    t('owner.repayDebtBtn', { amount: formatCompactMoney(Math.min(stockProf.debt, 5_000_000)) })
                  )
                }
                className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 disabled:opacity-45 text-xs font-semibold cursor-pointer"
              >
                {t('owner.repayDebtBtn', { amount: formatCompactMoney(Math.min(stockProf.debt, 5_000_000)) })}
              </button>
              <button
                type="button"
                disabled={stockProf.debt <= 0 || market.personalBalance < stockProf.debt}
                onClick={() =>
                  runAction(
                    onRepayDebt(activeClub.id, stockProf.debt),
                    t('owner.repayAll')
                  )
                }
                className="min-h-[40px] px-3 rounded-xl border border-emerald-400/60 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 disabled:opacity-45 text-xs font-semibold cursor-pointer"
              >
                {t('owner.repayAll')} ({formatCompactMoney(stockProf.debt)})
              </button>
            </div>
          </section>

          {/* Strategic Direction & Approved Budget Allocation */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-sky-500" />
              <span>{t('owner.strategyTitle')}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DIRECTIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDirectionDraft(d.id)}
                  className={`p-2 rounded-xl border text-[11px] font-semibold text-start cursor-pointer ${
                    directionDraft === d.id
                      ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  {lang === 'fa' ? d.labelFa : d.labelEn}
                </button>
              ))}
            </div>
            <div className="space-y-1">
              <div className="text-xs font-medium">
                {t('owner.budgetSlider', { pct: budgetPctDraft })}
              </div>
              <input
                type="range"
                min={50}
                max={160}
                step={5}
                value={budgetPctDraft}
                onChange={(e) => setBudgetPctDraft(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                runAction(
                  onSetStrategy(activeClub.id, directionDraft, budgetPctDraft),
                  t('owner.saveStrategy')
                )
              }
              className="w-full min-h-[42px] rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold cursor-pointer"
            >
              {t('owner.saveStrategy')}
            </button>
          </section>

          {/* Board Directors */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-violet-500" />
              <span>{t('owner.directorsTitle')}</span>
            </div>
            <div className="space-y-2.5">
              {(['sporting', 'commercial', 'academy'] as ClubDirectorRole[]).map((role) => {
                const current = ownerCtrl.directors[role];
                const candidates = STOCK_MARKET_DIRECTOR_POOLS[role];
                return (
                  <div
                    key={role}
                    className="p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold uppercase text-neutral-500">{role}</div>
                        {current && (
                          <div className="text-xs font-semibold truncate">
                            {current.name} · {current.rating} ({lang === 'fa' ? current.specialtyFa : current.specialtyEn})
                          </div>
                        )}
                      </div>
                      {current && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(onDismissDirector(activeClub.id, role), t('owner.dismissDirector'))
                          }
                          className="px-2.5 h-8 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-semibold shrink-0 cursor-pointer"
                        >
                          {t('owner.dismissDirector')}
                        </button>
                      )}
                    </div>
                    {!current && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {candidates.map((cand, cIdx) => (
                          <button
                            key={cand.name}
                            type="button"
                            onClick={() =>
                              runAction(onHireDirector(activeClub.id, role, cIdx), cand.name)
                            }
                            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:border-orange-400 text-start text-[11px] cursor-pointer"
                          >
                            <div className="font-bold truncate">
                              {cand.name} · {cand.rating}
                            </div>
                            <div className="text-neutral-500 dark:text-neutral-400 truncate">
                              {lang === 'fa' ? cand.specialtyFa : cand.specialtyEn} · {formatMoney(cand.weeklySalary)}/wk
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Infrastructure & Facility Approvals */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-orange-500" />
              <span>{t('owner.infraTitle')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    kind: 'stadium',
                    label: t('owner.stadiumFacility'),
                    lv: ownerCtrl.stadiumLevel ?? 1,
                  },
                  {
                    kind: 'training',
                    label: t('owner.trainingFacility'),
                    lv: ownerCtrl.trainingLevel ?? 1,
                  },
                  {
                    kind: 'academy',
                    label: t('owner.academyFacility'),
                    lv: ownerCtrl.academyLevel ?? 1,
                  },
                ] as const
              ).map((fac) => {
                const isMax = fac.lv >= 5;
                const cost = getOwnedClubInfraCost(activeClub, fac.lv, fac.kind);
                return (
                  <div
                    key={fac.kind}
                    className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold truncate">{fac.label}</div>
                      <div className="text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Lv. {fac.lv} / 5
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isMax || activeClub.budget < cost}
                      onClick={() =>
                        runAction(
                          onInvestInfra(activeClub.id, fac.kind),
                          `${fac.label} Lv.${fac.lv + 1}`
                        )
                      }
                      className="w-full min-h-[36px] px-2 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-45 text-white text-[11px] font-semibold font-mono-num cursor-pointer"
                    >
                      {isMax ? t('owner.maxLevel') : `${t('owner.approveUpgrade')} (${formatCompactMoney(cost)})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Executive Sponsorship Approvals */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Handshake className="w-4 h-4 text-emerald-500" />
                <span>{t('owner.sponsorsTitle')}</span>
              </span>
              {ownerCtrl.sponsorName && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                  {t('owner.activePartnerLabel', { name: ownerCtrl.sponsorName })}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {OWNER_SPONSOR_PACKAGES.map((pkg) => {
                const isActive = ownerCtrl.sponsorName === pkg.name;
                const locked = activeClub.baseOvr < pkg.minOvr;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    disabled={isActive || locked}
                    onClick={() =>
                      runAction(
                        onApproveSponsor(activeClub.id, pkg.id),
                        lang === 'fa' ? pkg.nameFa : pkg.name
                      )
                    }
                    className={`p-3 rounded-xl border text-start space-y-1 cursor-pointer disabled:opacity-50 ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-orange-400'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">
                      {lang === 'fa' ? pkg.nameFa : pkg.name}
                    </div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400 font-mono-num ltr-nums">
                      +{formatCompactMoney(pkg.signingBonusBase)} · +{formatCompactMoney(pkg.weeklyBonusBase)}/wk · OVR {pkg.minOvr}+
                    </div>
                    <div className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                      {isActive ? '✓' : t('owner.signPartner')}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <button
            type="button"
            onClick={onOpenStockMarket}
            className="w-full min-h-[42px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            <span>{t('owner.goMarket')}</span>
          </button>
        </>
      )}
    </div>
  );
};
