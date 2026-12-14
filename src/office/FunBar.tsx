import { funNames, type FunEvent, type FunName } from "../pixel/animate";

const icons = ["♟", "△", "✦", "↗", "♨", "☾"];
export function FunBar({
  fun,
  onFun,
}: {
  fun?: FunEvent;
  onFun: (name: FunName) => void;
}) {
  return (
    <div className="fun-bar">
      {funNames.slice(0, 6).map((name, index) => (
        <button
          key={name}
          type="button"
          aria-pressed={fun?.name === name}
          onClick={() => onFun(name)}
        >
          <span aria-hidden="true">{icons[index]}</span>
          {name}
        </button>
      ))}
    </div>
  );
}
