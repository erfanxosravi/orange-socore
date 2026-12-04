import React, { Suspense, lazy, useEffect, useState } from 'react';
import { getLeagueDef } from '../engine/data';
import { translateLeagueName, translateObjective } from '../engine/i18n';
import type { CareerState, Player } from '../engine/types';
import type { LeagueSubTab } from './DashboardView';
import { useLanguage } from './LanguageContext';
import { PlayerProfileSheet } from './PlayerProfileSheet';
import { StandingsView } from './StandingsView';

const AwardsHubView = lazy(() =>
  import('./AwardsHubView').then((m) => ({ default: m.AwardsHubView }))
);
const FixturesView = lazy(() =>
  import('./FixturesView').then((m) => ({ default: m.FixturesView }))
);
const InternationalCompetitionsView = lazy(() =>
  import('./InternationalCompetitionsView').then((m) => ({
    default: m.InternationalCompetitionsView,
  }))
);
const TeamProfileView = lazy(() =>
  import('./TeamProfileView').then((m) => ({ default: m.TeamProfileView }))
);

const SubTabFallback: React.FC = () => (
  <div className="h-40 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse" />
);

interface LeagueHubViewProps {
  career: CareerState;
  subTab: LeagueSubTab;
  resetSignal?: number;
  onChangeSubTab: (tab: LeagueSubTab) => void;
  onPlayIntlMatch?: (matchId: string) => void;
  onSimulateIntlMatch?: (matchId: string) => void;
  onPrepareSquad?: () => void;
}

const LeagueHubViewInner: React.FC<LeagueHubViewProps> = ({
  career,
  subTab,
  resetSignal = 0,
  onChangeSubTab,
  onPlayIntlMatch,
  onSimulateIntlMatch,
  onPrepareSquad,
}) => {
  const { lang, t } = useLanguage();
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<{ player: Player; clubName: string } | null>(
    null
  );
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueName = translateLeagueName(leagueDef.id, leagueDef.name, lang);
  const userClub = career.clubs[career.userClubId];

  useEffect(() => {
    if (resetSignal > 0) {
      setSelectedClubId(null);
      setInspectedPlayer(null);
    }
  }, [resetSignal]);

  const handleOpenClub = (clubId: string) => {
    if (!career.clubs[clubId]) return;
    setSelectedClubId(clubId);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (selectedClubId && career.clubs[selectedClubId]) {
    return (
      <Suspense fallback={<SubTabFallback />}>
        <TeamProfileView
          career={career}
          clubId={selectedClubId}
          onBack={() => {
            setSelectedClubId(null);
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
          onSelectOpponentClub={handleOpenClub}
        />
      </Suspense>
    );
  }

  const tabs: { id: LeagueSubTab; label: string }[] = [
    { id: 'table', label: t('league.tabTable') },
    { id: 'fixtures', label: t('league.tabFixtures') },
    { id: 'scorers', label: t('league.tabScorers') },
    { id: 'international', label: t('league.tabWorldCups') },
    { id: 'awards', label: t('league.tabAwards') },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div>
          <h2 className="font-display text-2xl font-bold">
            {subTab === 'international'
              ? t('league.worldCupsHeader')
              : subTab === 'awards'
                ? t('league.awardsHeader')
                : leagueName}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('league.seasonObjective', {
              season: career.season,
              objective: translateObjective(userClub.objective.label, lang),
            })}
          </p>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeSubTab(item.id)}
              className={`min-h-[40px] flex-1 min-w-[70px] px-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                subTab === item.id
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <Suspense fallback={<SubTabFallback />}>
        {subTab === 'fixtures' ? (
          <FixturesView career={career} onSelectClub={handleOpenClub} />
        ) : subTab === 'international' ? (
          <InternationalCompetitionsView
            career={career}
            onSelectClub={handleOpenClub}
            onPlayMatch={onPlayIntlMatch}
            onSimulateMatch={onSimulateIntlMatch}
            onPrepareSquad={onPrepareSquad}
          />
        ) : subTab === 'awards' ? (
          <AwardsHubView
            career={career}
            onInspectPlayer={(player, clubName) => setInspectedPlayer({ player, clubName })}
          />
        ) : (
          <StandingsView career={career} mode={subTab} onSelectClub={handleOpenClub} />
        )}
      </Suspense>

      <PlayerProfileSheet
        player={inspectedPlayer?.player ?? null}
        clubName={inspectedPlayer?.clubName ?? ''}
        onClose={() => setInspectedPlayer(null)}
      />
    </div>
  );
};

export const LeagueHubView = React.memo(LeagueHubViewInner);
