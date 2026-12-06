/**
 * The dice table as a detour from the brawler: /play/table. Roll dice at
 * ready opens it in the same frame; a straight visit opens it too.
 *
 * The table is the table (TableScreen.tsx), told one thing: where leaving
 * goes. Done on the count goes back to the lead who was standing ready, with
 * the count's payout already in the purse, which the table writes as it
 * counts. Play again stays at the table. Leaving a match from its pause goes
 * back as well, with nothing paid, since only a count pays. The start screen
 * carries one more quiet link, the plain way back for a visit that came
 * straight here.
 *
 * Going back steps off the table's history entry when Roll dice made it, so
 * the browser's Back and Done agree; a straight visit has no entry behind it
 * that is Play's, so it is replaced by ready.
 *
 * NEVER DIE GUY
 */

import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { canGoBack } from '../../utils/installed';
import { GAME_PATH } from '../table/arcade';
import { TableScreen } from '../table/TableScreen';
import { cameFromPlay } from './detour';

/** The start screen's way back to ready. The creator's to change. */
export const BACK_TO_READY = 'Back to the K-Crew';

export function PlayTable() {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPlay = cameFromPlay(location.state);
  const back = useCallback(() => {
    if (fromPlay && canGoBack(window.history.state)) navigate(-1);
    else navigate(GAME_PATH, { replace: true });
  }, [fromPlay, navigate]);
  const links = useMemo(() => [{ label: BACK_TO_READY, onClick: back }], [back]);
  return <TableScreen onDone={back} startLinks={links} />;
}
