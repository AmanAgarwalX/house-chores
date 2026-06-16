import { APP_NAME } from "../config";

interface Props {
  meName: string;
  onSwitchUser: () => void;
}

export function Header({ meName, onSwitchUser }: Props) {
  return (
    <header className="header">
      <div className="header-title">
        <span className="header-logo" aria-hidden>
          🧹
        </span>
        <h1>{APP_NAME}</h1>
      </div>
      <button className="link-btn" onClick={onSwitchUser} title="Switch user">
        {meName} · switch
      </button>
    </header>
  );
}
