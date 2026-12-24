import { ArrowUpRight } from "lucide-react";
import { actions, type StudyAction } from "./data";

export function QuickActions({ onSelect }: { onSelect: (action: StudyAction) => void }) {
  return (
    <section aria-labelledby="actions-heading">
      <div className="section-heading">
        <div><h2 id="actions-heading">Quick actions</h2><p>Choose a way to study your documents.</p></div>
      </div>
      <div className="action-grid">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button key={action.title} className={`action-card accent-${action.color}`} onClick={() => onSelect(action)}>
              <span className="action-icon"><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></span>
              <ArrowUpRight className="action-arrow" size={16} aria-hidden="true" />
              <strong>{action.title}</strong>
              <span className="action-description">{action.description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
