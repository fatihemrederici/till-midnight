// A clock like an airport board: every digit that changes flips in from above.
export function Clock({ value, lie }: { value: string; lie: boolean }) {
  return (
    <div className="time" data-lie={lie} aria-label={value}>
      {[...value].map((char, i) =>
        char === ":" ? (
          <span className="colon" key={i} aria-hidden="true">
            :
          </span>
        ) : (
          // key holds the digit too: only the changed digit is drawn again and flipped.
          <span className="digit" key={`${i}-${char}`} aria-hidden="true">
            {char}
          </span>
        ),
      )}
    </div>
  );
}
