// A photo of the place behind the cards: the street, home or work of the chapter.
// When the place changes, the new photo fades in over the old one.
import { useEffect, useState } from "react";

// How long the old photo stays while the new one fades in. Must match .scene-photo in play.css.
const FADE_MS = 1400;

type Layer = { src: string; id: number };

export function PlaceBackdrop({ src }: { src: string }) {
  const [layers, setLayers] = useState<Layer[]>([{ src, id: 0 }]);

  useEffect(() => {
    setLayers((current) =>
      current[current.length - 1].src === src
        ? current
        : [...current.slice(-1), { src, id: current[current.length - 1].id + 1 }],
    );
    const timer = window.setTimeout(() => setLayers((current) => current.slice(-1)), FADE_MS);
    return () => window.clearTimeout(timer);
  }, [src]);

  return (
    <div className="scene" aria-hidden="true">
      {layers.map((layer) => (
        <img
          key={layer.id}
          className="scene-photo"
          src={layer.src}
          alt=""
          // A chapter without place photos simply keeps the plain sky.
          onError={(event) => (event.currentTarget.style.display = "none")}
        />
      ))}
    </div>
  );
}
