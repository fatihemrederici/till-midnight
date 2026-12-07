// Tipler.
import type { Card, Condition, Language } from "../game/types";
// Televizyon paraziti.
import { TvStatic } from "./TvStatic";
// Parazitin tipi.
import type { StaticBurst } from "../hooks/useMeterEffects";
// Motor.
import { cardText } from "../game/engine";
// Dil yardımcısı.
import { say } from "../i18n/languages";
// Kaydırma davranışının tipi.
import type { useSwipe } from "../hooks/useSwipe";

// Kartın ihtiyacı olan kaydırma bilgileri.
type Swipe = Pick<
  ReturnType<typeof useSwipe>,
  "dx" | "side" | "moving" | "leaving" | "pull" | "transform" | "handlers"
>;

// Parmakla kaydırılan kart ve arkasındaki kart.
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
  // Bölümün fotoğraf klasörünün adresi.
  images: string;
  // The photo of the place, used when the card has no photo of its own.
  scene: string;
  // What the last choice did.
  after: string | null;
  // Akıl düşünce kart metninin yerine bir anlığına geçen cümle.
  hallucination: string | null;
  // Yazının üstündeki parazit.
  burst: StaticBurst | null;
  flags: Condition;
  language: Language;
  swipe: Swipe;
}) {
  // Kaydırma miktarı.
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
        {/* Fotoğraf varsa bantla tutturulmuş bir baskı, yoksa emoji. */}
        <div className="face" aria-hidden="true" data-photo={Boolean(card.image)}>
          {card.image ? (
            <div className="photo">
              <img src={`${images}/${card.image}`} alt="" draggable={false} />
            </div>
          ) : (
            card.emoji
          )}
        </div>
        {/* Yazı bir anlığına parazitlenir ve başka bir cümleye dönüşür. */}
        <div className="text-box">
          {/* Kartın metni yerini korur, böylece kart boyu değişmez. Cümle onun üstüne yazılır. */}
          <p className="text" data-hidden={hallucination !== null}>
            {say(cardText(card, flags), language)}
          </p>
          {hallucination !== null && <p className="text omen">{hallucination}</p>}
          {burst && <TvStatic key={burst.id} sound={burst.sound} />}
        </div>
        {/* Sürüklerken seçimin yazısı. Kart sola kayarken sağ kenarı ekranda kalır, bu yüzden yazı ters kenarda. */}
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
