import type { Card, Condition, Language } from "../game/types";
import { TvStatic } from "./TvStatic";
import type { StaticBurst } from "../hooks/useMeterEffects";
import { cardText } from "../game/engine";
import { say } from "../i18n/languages";
import type { useSwipe } from "../hooks/useSwipe";

// Swipe details the card needs.
type Swipe = Pick<
  ReturnType<typeof useSwipe>,
  "dx" | "side" | "moving" | "leaving" | "pull" | "transform" | "handlers"
>;

// The card swiped with a finger, and the card behind it.
export function SwipeCard({
  card,
  images,
  scene,
  after,
  hallucination,
  burst,
  flags,
  language,
  swipe,
}: {
  card: Card;
  // Address of the chapter's photo folder.
  images: string;
  // The photo of the place, used when the card has no photo of its own.
  scene: string;
  // What the last choice did.
  after: string | null;
  // The line that briefly replaces the card text when Mind drops.
  hallucination: string | null;
  // Static over the text.
  burst: StaticBurst | null;
  flags: Condition;
  language: Language;
  swipe: Swipe;
}) {
  // Swipe amount.
  const { dx } = swipe;
  // How strongly a choice is stamped on the card: by dragging, or by pointing at it on a computer.
  const stamp = (side: "left" | "right") => {
    const pulled = side === "left" ? -dx : dx;
    if (pulled > 0) return Math.min(1, pulled / 60);
    return !swipe.moving && swipe.side === side ? 0.9 : 0;
  };
  return (
    // --pull lets the card behind rise as the top card is pulled away.
    <div className="table" style={{ "--pull": swipe.pull } as React.CSSProperties}>
      <div className="card back" aria-hidden="true" />
      <div
        className="card live"
        key={card.id}
        data-moving={swipe.moving}
        data-leaving={swipe.leaving !== null}
        data-place={card.place}
        style={{ transform: swipe.transform }}
        {...swipe.handlers}
      >
        {/* On phones the card is the whole screen: its photo fills it and the text sits on top.
            The second copy is the double vision of a mind at its limit. */}
        <div className="fill" aria-hidden="true">
          <img src={card.image ? `${images}/${card.image}` : scene} alt="" draggable={false} />
          <img
            className="ghost"
            src={card.image ? `${images}/${card.image}` : scene}
            alt=""
            draggable={false}
          />
        </div>
        {/* What the last choice did, just above the new card's text. */}
        {after && <p className="recap">{after}</p>}
        <div className="who">{say(card.who, language)}</div>
        {/* With a photo, a print taped on; without one, an emoji. */}
        <div className="face" aria-hidden="true" data-photo={Boolean(card.image)}>
          {card.image ? (
            <div className="photo">
              <img src={`${images}/${card.image}`} alt="" draggable={false} />
            </div>
          ) : (
            card.emoji
          )}
        </div>
        {/* The text briefly breaks into static and turns into another line. */}
        <div className="text-box">
          {/* The card text keeps its space so the card does not change height. The line is written over it. */}
          <p className="text" data-hidden={hallucination !== null}>
            {say(cardText(card, flags), language)}
          </p>
          {hallucination !== null && <p className="text omen">{hallucination}</p>}
          {burst && <TvStatic key={burst.id} sound={burst.sound} />}
        </div>
        {/* The choice label while dragging. As the card slides left its right edge stays on screen, so the label sits on the opposite edge. */}
        <div className="tag left" style={{ opacity: stamp("left") }}>
          {say(card.left.label, language)}
        </div>
        <div className="tag right" style={{ opacity: stamp("right") }}>
          {say(card.right.label, language)}
        </div>
      </div>
    </div>
  );
}
