import React, { useEffect, useState } from 'react';
import { getLeagueDef } from '../engine/data';
import { translateLeagueName, translateObjective } from '../engine/i18n';
import type { CareerState } from '../engine/types';
import type { LeagueSubTab } from './DashboardView';
import { FixturesView } from './FixturesView';
import { useLanguage } from './LanguageContext';
import { StandingsView } from './StandingsView';
import { TeamProfileView } from './TeamProfileView';

interface LeagueHubViewProps {
  career: CareerState;
  subTab: LeagueSubTab;
  resetSignal?: number;
  onChangeSubTab: (tab: LeagueSubTab) => void;
}

export const LeagueHubView: React.FC<LeagueHubViewProps> = ({
  career,
  subTab,
  resetSignal = 0,
  onChangeSubTab,
}) => {
  const { lang, t } = useLanguage();
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueName = translateLeagueName(leagueDef.id, leagueDef.name, lang);
  const userClub = career.clubs[career.userClubId];

  useEffect(() => {
    if (resetSignal > 0) {
      setSelectedClubId(null);
    }
  }, [resetSignal]);

  const handleOpenClub = (clubId: string) => {
    setSelectedClubId(clubId);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (selectedClubId && career.clubs[selectedClubId]) {
    return (
      <TeamProfileView
        career={career}
        clubId={selectedClubId}
        onBack={() => {
          setSelectedClubId(null);
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onSelectOpponentClub={handleOpenClub}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div>
          <h2 className="font-display text-2xl font-bold">{leagueName}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('league.seasonObjective', {
              season: career.season,
              objective: translateObjective(userClub.objective.label, lang),
            })}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800">
          {(
            [
              { id: 'table', label: t('league.tabTable') },
              { id: 'fixtures', label: t('league.tabFixtures') },
              { id: 'scorers', label: t('league.tabScorers') },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeSubTab(item.id)}
              className={`min-h-[44px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                subTab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'fixtures' ? (
        <FixturesView career={career} onSelectClub={handleOpenClub} />
      ) : (
        <StandingsView career={career} mode={subTab} onSelectClub={handleOpenClub} />
      )}
    </div>
  );
};
