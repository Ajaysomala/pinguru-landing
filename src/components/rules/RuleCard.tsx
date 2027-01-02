import React from 'react';
import type { Rule } from '../../lib/types';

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

function triggerSentence(rule: Rule): string {
  switch (rule.trigger_type) {
    case 'comment':
      return rule.any_comment_keyword
        ? 'When someone comments any word on your post'
        : 'When someone comments on your post';
    case 'story_mention':
      return 'When someone replies to your story';
    case 'new_dm':
      return 'When someone sends you any message';
    default:
      return 'When someone sends you a DM';
  }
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
  const words = Array.isArray(rule.keywords) ? rule.keywords.filter(Boolean) : [];
  return (
    <article
      className={`pg-auto-card pg-auto-card-compact ${rule.is_active ? 'is-blue' : 'is-paused'}`}
      style={style}
    >
      <div className="pg-auto-top">
        <span className="pg-auto-word">
          {words.length > 0
            ? words[0]
            : rule.trigger_type === 'comment' && rule.any_comment_keyword
              ? 'Any word'
              : rule.trigger_type === 'new_dm'
                ? 'Any message'
                : rule.trigger_type === 'story_mention'
                  ? 'Story reply'
                  : 'No word yet'}
          {words.length > 1 && <span className="pg-auto-word-more"> +{words.length - 1} more</span>}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={rule.is_active}
          aria-label={`Automation ${rule.name}`}
          onClick={() => onToggle(rule)}
          disabled={isToggling}
          className={`pg-switch ${rule.is_active ? 'is-on' : ''}`}
        >
          <span className="pg-switch-track" aria-hidden="true">
            <span className="pg-switch-knob" />
          </span>
        </button>
      </div>

      <div className="pg-auto-copy">
        <h3>{rule.name}</h3>
        <p>
          {triggerSentence(rule)}
          {words.length > 0 && <> and says {words.slice(0, 3).map((kw) => `“${kw}”`).join(', ')}</>}.
        </p>
        <p className="pg-auto-state">
          {rule.is_active ? 'On' : 'Paused'}
          {rule.dm_count !== undefined && ` · ${rule.dm_count.toLocaleString('en-IN')} sent`}
        </p>
      </div>

      <div className="pg-auto-actions">
        <button
          type="button"
          onClick={() => onEdit(rule)}
          className="pg-autos-btn is-plain"
          aria-label={`Edit automation ${rule.name}`}
        >
          Edit
        </button>
        {confirmingDelete ? (
          <>
            <button
              type="button"
              onClick={() => onDelete(rule.id)}
              disabled={isDeleting}
              className="pg-autos-btn is-danger"
            >
              {isDeleting ? 'Deleting…' : 'Delete'}
            </button>
            <button type="button" onClick={onCancelDelete} className="pg-autos-btn is-plain">
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onRequestDelete(rule.id)}
            className="pg-autos-btn is-danger-plain"
            aria-label={`Delete automation ${rule.name}`}
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
};

export default RuleCard;
