import React from 'react';
import { PencilLine, Trash2, Zap } from 'lucide-react';
import type { Rule } from '../../lib/types';
import { TRIGGER_LABELS } from '../../lib/types';

interface RuleCardProps {
  rule: Rule;
  isToggling?: boolean;
  isDeleting?: boolean;
  confirmingDelete?: boolean;
  onToggle: (rule: Rule) => void;
  onEdit: (rule: Rule) => void;
  onRequestDelete: (ruleId: string) => void;
  onCancelDelete: () => void;
  onDelete: (ruleId: string) => void;
  style?: React.CSSProperties;
}

export const RuleCard: React.FC<RuleCardProps> = ({
  rule,
  isToggling = false,
  isDeleting = false,
  confirmingDelete = false,
  onToggle,
  onEdit,
  onRequestDelete,
  onCancelDelete,
  onDelete,
  style,
}) => {
  return (
    <div className={`glass glass-hover rule-card ${rule.is_active ? '' : 'inactive'}`} style={style}>
      <div className="rule-icon" aria-hidden="true">
        <Zap size={16} />
      </div>

      <div className="rule-info">
        <p className="rule-name">{rule.name}</p>
        <div className="rule-meta">
          <span className="chip">{TRIGGER_LABELS[rule.trigger_type]}</span>
          {rule.keywords?.length > 0 && (
            <span className="rule-keywords">
              {rule.keywords.slice(0, 3).join(', ')}
              {rule.keywords.length > 3 && ` +${rule.keywords.length - 3} more`}
            </span>
          )}
          {rule.dm_count !== undefined && (
            <span className="rule-dms">{rule.dm_count} DMs sent</span>
          )}
        </div>
      </div>

      <div className="rule-actions">
        <button
          type="button"
          onClick={() => onEdit(rule)}
          className="ghost-btn rule-card-icon-btn"
          aria-label={`Edit rule ${rule.name}`}
          title="Edit rule"
        >
          <PencilLine size={15} aria-hidden="true" />
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={rule.is_active}
          aria-label={`${rule.is_active ? 'Pause' : 'Activate'} rule ${rule.name}`}
          onClick={() => onToggle(rule)}
          disabled={isToggling}
          className={`rule-switch ${rule.is_active ? 'on' : ''}`}
        >
          <span />
        </button>

        {confirmingDelete ? (
          <div className="rule-delete-confirm">
            <button
              type="button"
              onClick={() => onDelete(rule.id)}
              disabled={isDeleting}
              className="ghost-btn rule-delete-btn"
            >
              {isDeleting ? 'Deleting…' : 'Delete'}
            </button>
            <button type="button" onClick={onCancelDelete} className="ghost-btn rule-cancel-btn">
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onRequestDelete(rule.id)}
            className="ghost-btn rule-card-icon-btn is-danger"
            aria-label={`Delete rule ${rule.name}`}
            title="Delete rule"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

export default RuleCard;
