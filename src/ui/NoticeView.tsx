import type { Game } from '../game';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

/** The notice on the map, placed next to its tile and following the camera every frame. */
export function NoticeView({ game }: { game: Game }) {
  // Position and text as one string, so it re-renders only when something visible changes.
  const key = useGame(game, (g) => {
    const pos = g.noticeScreenPos();
    return g.notice && pos ? `${Math.round(pos.x)}|${Math.round(pos.y)}|${g.notice.text}|${g.notice.action?.label ?? ''}` : '';
  });
  const notice = game.notice;
  if (!key || !notice) return null;
  const [x, y] = key.split('|');

  return (
    <div
      class="notice"
      role="status"
      style={{ left: `${x}px`, top: `${y}px` }}
      onMouseEnter={() => (game.noticeHovered = true)}
      onMouseLeave={() => (game.noticeHovered = false)}
    >
      <span class="text" title="Click to dismiss" onClick={() => game.clearNotice()}>
        {notice.text}
      </span>
      {notice.action && (
        <button
          class="action"
          onMouseDown={noFocus}
          onClick={() => {
            game.send(notice.action!.command);
            game.clearNotice();
          }}
        >
          {notice.action.label}
        </button>
      )}
    </div>
  );
}
