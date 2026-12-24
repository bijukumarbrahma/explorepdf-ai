import { Menu, X, UserRound } from "lucide-react";
import Link from "next/link";
import { Brand } from "./brand";
import { navigation, type NavigationItem } from "./data";

type SidebarProps = {
  active: NavigationItem;
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
};

export function Sidebar({ active, open, onToggle, onNavigate }: SidebarProps) {
  return (
    <>
      <div className="mobile-bar">
        <Brand />
        <button className="icon-button" onClick={onToggle} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="workspace-navigation">
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand"><Brand /></div>
        <div className="sidebar-label">Workspace</div>
        <nav id="workspace-navigation" aria-label="Workspace navigation" className="sidebar-nav">
          {navigation.map(({ label, icon: Icon, href }) => (
            <Link key={label} href={href} className={`nav-item ${active === label ? "nav-active" : ""}`} aria-current={active === label ? "page" : undefined} onClick={onNavigate}>
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-profile">
          <span className="profile-icon"><UserRound size={19} aria-hidden="true" /></span>
          <span><strong>Personal workspace</strong><small>Local preview</small></span>
        </div>
      </aside>
    </>
  );
}
