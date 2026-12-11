// Ink drawings for the two meters, in place of emojis.
export function MeterIcon({ id }: { id: string }) {
  return (
    <svg
      className="meter-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {id === "mind" ? (
        <>
          {/* A head in profile with a thought curling inside. */}
          <path d="M8.5 21.2C8.3 19 8 17.6 6.6 16.4C4.6 14.7 3.9 12.3 4.3 9.8C4.9 5.8 8.4 3 12.4 3.2C16.2 3.4 19.1 6.2 19.4 9.6C19.5 10.6 20.6 12.2 21 13.1C21.2 13.6 20.8 13.9 20.2 14L19.6 14.1C19.8 15.2 19.7 16.4 19.2 17C18.7 17.6 17.4 17.4 16.4 17.6C15.8 17.8 15.6 18.6 15.5 21.1" />
          <path d="M12.6 11.4c.6.4 1.6 0 1.6-.9 0-1.2-1.4-1.9-2.6-1.4-1.6.6-1.9 2.7-.8 3.9 1.3 1.4 3.9 1.2 4.9-.6" />
        </>
      ) : (
        <>
          {/* A heart drawn twice over, with a little shading. */}
          <path d="M12 20.3C9.2 17.9 3.8 14.4 3.4 9.6 3.1 6.4 5.2 4.1 7.8 4.1c1.9 0 3.3 1.2 4.2 2.9.9-1.8 2.4-3 4.4-2.9 2.7.1 4.5 2.5 4.2 5.5-.4 4.6-5.6 8.2-8.6 10.7Z" />
          <path d="M5.4 8.4c.3-1.4 1.2-2.3 2.4-2.4" strokeWidth="1.1" />
          <path d="M13.4 17.4l3.6-3.9M15.6 15.6l2.4-2.7" strokeWidth="1.1" />
        </>
      )}
    </svg>
  );
}
