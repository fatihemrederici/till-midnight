// One-line screens such as loading and errors.
export function MessageScreen({ message }: { message: string }) {
  return (
    <div className="app">
      <div className="screen">
        <p className="lede">{message}</p>
      </div>
    </div>
  );
}
