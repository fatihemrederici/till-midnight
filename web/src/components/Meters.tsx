import { say } from "../i18n/languages";
import { MeterIcon } from "./MeterIcon";
import type { GameState, Language, Story } from "../game/types";

// Two meters: Mind and Body.
export function Meters({
  story,
  state,
  language,
  affected,
  hit,
}: {
  story: Story;
  state: GameState;
  language: Language;
  // Meters the swiped choice will affect.
  affected: string[];
  // Meters that just dropped.
  hit: string[];
}) {
  return (
    <div className="meters">
      {story.meters.map((meter) => {
        // The meter's value.
        const value = state.meters[meter.id];
        return (
          <div
            className="meter"
            key={meter.id}
            data-hint={affected.includes(meter.id)}
            data-low={value <= 1}
            data-hit={hit.includes(meter.id)}
          >
            <span className="meter-name">
              <MeterIcon id={meter.id} /> {say(meter.label, language)}
            </span>
            <span
              className="pips"
              role="img"
              aria-label={`${value} / ${story.maxMeter}`}
              style={{ gridTemplateColumns: `repeat(${story.maxMeter}, 1fr)` }}
            >
              {Array.from({ length: story.maxMeter }, (_, i) => (
                <i className="pip" key={i} data-on={i < value} />
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
