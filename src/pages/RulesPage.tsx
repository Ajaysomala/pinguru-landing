import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Zap,
  Plus,
  Search,
  MessageSquare,
  AtSign,
  Instagram,
  Sparkles,
  Edit3,
  Trash2,
  AlertCircle,
  Clock,
  ArrowRight,
  Link2,
  IndianRupee,
  MailPlus,
  Languages,
} from 'lucide-react';
import { getRules, deleteRule, toggleRule } from '../lib/api';
import type { Rule } from '../lib/types';
import { RuleBuilderModal } from '../components/rules/RuleBuilderModal';
import type { RuleSeed } from '../components/rules/RuleBuilderModal';
import { useToast } from '../context/ToastContext';
import '../styles/rules.css';

const TEMPLATE_STARTERS: Array<{
  id: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  seed: RuleSeed;
}> = [
  {
    id: 'link-delivery',
    title: 'Link delivery',
    desc: 'Someone comments “LINK”, they get your link in DM automatically.',
    icon: <Link2 size={18} aria-hidden="true" />,
    seed: {
      name: 'Link delivery',
      trigger_type: 'comment',
      comment_target_type: 'any',
      any_comment_keyword: false,
      keywords: ['link'],
      response_template:
        'Hi {{name}}! Here is the link you asked for: [paste your link here]\n\nAny questions, just reply here.',
      public_comment_reply_enabled: false,
    },
  },
  {
    id: 'price-reply',
    title: 'Price reply',
    desc: 'Answer “price?” DMs instantly, even while you sleep.',
    icon: <IndianRupee size={18} aria-hidden="true" />,
    seed: {
      name: 'Price reply',
      trigger_type: 'keyword',
      keywords: ['price', 'rate', 'cost'],
      response_template:
        'Hi {{name}}! Thanks for asking. The price is ₹[your price].\n\nWant me to share full details or book your slot?',
    },
  },
  {
    id: 'lead-capture',
    title: 'Lead capture',
    desc: 'Collect an email in DM before sending your freebie or offer.',
    icon: <MailPlus size={18} aria-hidden="true" />,
    seed: {
      name: 'Lead capture',
      trigger_type: 'comment',
      comment_target_type: 'any',
      any_comment_keyword: false,
      keywords: ['free', 'guide'],
      capture_email_enabled: true,
      email_capture_prompt: "What's the best email address to send your free guide to? 📩",
      email_capture_success_message: "Thanks! We've sent it to your email. 🎉",
      response_template:
        'Hi {{name}}! Your free guide is on its way. Check your email inbox in a minute.',
    },
  },
];

export const RulesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [rules, setRules] = useState<Rule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [triggerFilter, setTriggerFilter] = useState<'all' | string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [seed, setSeed] = useState<RuleSeed | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getRules();
      setRules(Array.isArray(res?.rules) ? res.rules : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load automation rules');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearchQuery(q);
    if (searchParams.get('create') === '1') {
      setEditingRule(null);
      setSeed(null);
      setIsModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleToggle = async (ruleId: string) => {
    if (actionLoadingId === ruleId) return;
    setActionLoadingId(ruleId);
    try {
      const res = await toggleRule(ruleId);
      setRules((prev) =>
        prev.map((r) => (r.id === ruleId ? { ...r, is_active: res.is_active } : r))
      );
      showToast(`Rule is now ${res.is_active ? 'Active' : 'Paused'}.`);
    } catch {
      showToast('Failed to toggle rule state.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (ruleId: string, ruleName: string) => {
    if (actionLoadingId === ruleId) return;
    if (!window.confirm(`Are you sure you want to delete the automation "${ruleName}"?`)) {
      return;
    }
    setActionLoadingId(ruleId);
    try {
      await deleteRule(ruleId);
      setRules((prev) => prev.filter((r) => r.id !== ruleId));
      showToast(`Rule "${ruleName}" deleted successfully.`);
    } catch {
      showToast('Failed to delete rule.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleEditClick = (rule: Rule) => {
    setEditingRule(rule);
    setSeed(null);
    setIsModalOpen(true);
  };

  const openCreate = (starterSeed: RuleSeed | null = null) => {
    setEditingRule(null);
    setSeed(starterSeed);
    setIsModalOpen(true);
  };

  const filteredRules = rules.filter((rule) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      String(rule.name || '').toLowerCase().includes(query) ||
      (Array.isArray(rule.keywords) ? rule.keywords : []).some((k) => String(k).toLowerCase().includes(query)) ||
      String(rule.response_template || '').toLowerCase().includes(query);

    const matchesTrigger = triggerFilter === 'all' || rule.trigger_type === triggerFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && rule.is_active) ||
      (statusFilter === 'paused' && !rule.is_active);

    return matchesSearch && matchesTrigger && matchesStatus;
  });

  const getTriggerIcon = (type: string) => {
    switch (type) {
      case 'comment':
      case 'post_comment':
        return <AtSign size={17} aria-hidden="true" />;
      case 'story_mention':
        return <Instagram size={17} aria-hidden="true" />;
      case 'new_dm':
        return <Sparkles size={17} aria-hidden="true" />;
      default:
        return <MessageSquare size={17} aria-hidden="true" />;
    }
  };

  const triggerPlainLabel = (type: string) => {
    switch (type) {
      case 'comment': return 'Comment on a post';
      case 'story_mention': return 'Story reply / mention';
      case 'new_dm': return 'Any new DM';
      default: return 'Keyword in DM';
    }
  };

  const activeCount = rules.filter((r) => r.is_active).length;
  const totalDms = rules.reduce(
    (sum, r) => sum + (r.analytics?.dms_sent ?? r.dm_count ?? 0),
    0,
  );
  const hasFilters = Boolean(searchQuery) || triggerFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="rules-page">
      {/* Page header */}
      <div className="rules-header">
        <div>
          <h1 className="page-title rules-title">
            <span className="rules-title-icon"><Zap size={20} aria-hidden="true" /></span>
            Automations
          </h1>
          <p className="page-subtitle">
            A flow is simple: someone comments or DMs a keyword (the word they type),
            and PinGuru sends your reply automatically.
          </p>
        </div>
        <button type="button" onClick={() => openCreate()} className="neon-btn rules-create-btn">
          <Plus size={16} aria-hidden="true" />
          <span>New automation</span>
        </button>
      </div>

      {/* Summary stats (real, from your rules) */}
      {!isLoading && !error && rules.length > 0 && (
        <div className="rules-stats">
          <div className="stat-card rules-stat">
            <p className="rules-stat-value">{rules.length}</p>
            <p className="rules-stat-label">{rules.length === 1 ? 'Flow' : 'Flows'} set up</p>
          </div>
          <div className="stat-card rules-stat">
            <p className="rules-stat-value">{activeCount}</p>
            <p className="rules-stat-label">Active now</p>
          </div>
          <div className="stat-card rules-stat">
            <p className="rules-stat-value">{totalDms}</p>
            <p className="rules-stat-label">DMs sent by flows</p>
          </div>
        </div>
      )}

      {/* Search + filters */}
      <div className="glass rules-filter-bar">
        <div className="rules-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="input-glass rules-search-input"
            aria-label="Search rules by name, keyword, or response"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, keyword, or reply…"
          />
        </div>
        <div className="rules-filter-pills" role="group" aria-label="Filter by trigger">
          {[
            { id: 'all', label: 'All triggers' },
            { id: 'keyword', label: 'Keyword DM' },
            { id: 'comment', label: 'Comments' },
            { id: 'story_mention', label: 'Story' },
            { id: 'new_dm', label: 'New DM' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={triggerFilter === f.id}
              onClick={() => setTriggerFilter(f.id)}
              className={`chip rules-filter-chip ${triggerFilter === f.id ? 'chip-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="rules-filter-pills" role="group" aria-label="Filter by status">
          {([
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'paused', label: 'Paused' },
          ] as const).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={statusFilter === f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`chip rules-filter-chip ${statusFilter === f.id ? 'chip-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rules-grid" role="status" aria-label="Loading your automations">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton rules-skeleton-card" />
          ))}
        </div>
      ) : error ? (
        <div className="glass rules-error-card" role="alert">
          <AlertCircle size={36} aria-hidden="true" />
          <h2>Couldn&apos;t load your automations</h2>
          <p>{error}</p>
          <button type="button" onClick={fetchRules} className="neon-btn rules-retry-btn">
            Try again
          </button>
        </div>
      ) : filteredRules.length === 0 ? (
        <div className="glass empty-state rules-empty">
          <div className="rules-empty-icon"><Zap size={26} aria-hidden="true" /></div>
          <h2>{hasFilters ? 'No flows match your filters' : 'No automations yet'}</h2>
          <p>
            {hasFilters
              ? 'Try a different search word, or clear the filters to see every flow.'
              : 'Start with a ready-made template below — you can change every word before saving.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              className="ghost-btn rules-clear-btn"
              onClick={() => { setSearchQuery(''); setTriggerFilter('all'); setStatusFilter('all'); }}
            >
              Clear search &amp; filters
            </button>
          ) : (
            <div className="rules-starters">
              {TEMPLATE_STARTERS.map((starter) => (
                <button
                  key={starter.id}
                  type="button"
                  className="glass glass-hover rules-starter-card"
                  onClick={() => openCreate(starter.seed)}
                >
                  <span className="rules-starter-icon">{starter.icon}</span>
                  <span className="rules-starter-title">{starter.title}</span>
                  <span className="rules-starter-desc">{starter.desc}</span>
                  <span className="rules-starter-cta">
                    Use this template <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rules-grid">
          {filteredRules.map((rule) => {
            const triggers = rule.analytics?.triggers ?? (rule.dm_count || 0);
            const dmsSent = rule.analytics?.dms_sent ?? (rule.dm_count || 0);
            const followsUnlocked = rule.analytics?.follows_unlocked ?? 0;
            const emailsCaptured = rule.analytics?.emails_captured ?? 0;
            const conversionRate = rule.analytics?.conversion_rate !== undefined
              ? rule.analytics.conversion_rate
              : (triggers > 0 ? Math.round(((emailsCaptured || followsUnlocked || dmsSent) / triggers) * 100) : 0);
            const isMultilingual = rule.match_mode === 'multilingual';
            const isHinglish = rule.match_mode === 'hinglish';

            return (
              <article
                key={rule.id}
                className={`glass glass-hover rule-flow-card ${rule.is_active ? '' : 'is-paused'}`}
              >
                <div className="rule-flow-head">
                  <div className="rule-flow-icon">{getTriggerIcon(rule.trigger_type)}</div>
                  <div className="rule-flow-heading">
                    <h3 className="rule-flow-name">{rule.name}</h3>
                    <p className="rule-flow-trigger">{triggerPlainLabel(rule.trigger_type)}</p>
                  </div>
                  <span className={`chip rule-status-chip ${rule.is_active ? 'is-active' : ''}`}>
                    {rule.is_active ? 'Active' : 'Paused'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.is_active}
                    aria-label={`${rule.is_active ? 'Pause' : 'Activate'} rule ${rule.name}`}
                    onClick={() => handleToggle(rule.id)}
                    disabled={actionLoadingId === rule.id}
                    className={`rule-switch ${rule.is_active ? 'on' : ''}`}
                    title={rule.is_active ? 'Pause this flow' : 'Activate this flow'}
                  >
                    <span />
                  </button>
                </div>

                {/* Flow visual: keyword → DM */}
                <div className="rule-flow-visual" aria-label="How this flow works">
                  <div className="rule-flow-keywords">
                    {(rule.keywords || []).length > 0 ? (
                      (rule.keywords || []).slice(0, 4).map((kw) => (
                        <span key={kw} className="chip rule-keyword-chip">“{kw}”</span>
                      ))
                    ) : (
                      <span className="chip rule-keyword-chip">
                        {rule.trigger_type === 'comment' && rule.any_comment_keyword
                          ? 'Any comment'
                          : triggerPlainLabel(rule.trigger_type)}
                      </span>
                    )}
                    {(rule.keywords || []).length > 4 && (
                      <span className="chip rule-keyword-chip">+{(rule.keywords || []).length - 4} more</span>
                    )}
                  </div>
                  <ArrowRight size={16} className="rule-flow-arrow" aria-hidden="true" />
                  <div className="rule-flow-dm">
                    {rule.response_template || 'No DM message set yet.'}
                  </div>
                </div>

                {(isMultilingual
                  || isHinglish
                  || Boolean(rule.dm_buttons?.length)
                  || Boolean(rule.capture_email_enabled)
                  || Boolean(rule.ask_follow_before_dm)
                  || Boolean(rule.reply_delay_seconds)
                  || Boolean(rule.public_comment_reply_templates && rule.public_comment_reply_templates.length > 1)) && (
                  <div className="rule-flow-tags">
                    {(isMultilingual || isHinglish) && (
                      <span className="chip rule-tag">
                        <Languages size={12} aria-hidden="true" /> {isMultilingual ? 'Multilingual matching' : 'Hinglish matching'}
                      </span>
                    )}
                    {rule.dm_buttons && rule.dm_buttons.length > 0 && (
                      <span className="chip rule-tag">
                        {rule.dm_buttons.length} {rule.dm_buttons.length === 1 ? 'button' : 'buttons'} in DM
                      </span>
                    )}
                    {rule.capture_email_enabled && (
                      <span className="chip rule-tag">Collects email first</span>
                    )}
                    {rule.ask_follow_before_dm && (
                      <span className="chip rule-tag">Asks to follow first</span>
                    )}
                    {Boolean(rule.reply_delay_seconds) && (
                      <span className="chip rule-tag">
                        <Clock size={12} aria-hidden="true" /> {rule.reply_delay_seconds}s delay
                      </span>
                    )}
                    {rule.public_comment_reply_templates && rule.public_comment_reply_templates.length > 1 && (
                      <span className="chip rule-tag">
                        {rule.public_comment_reply_templates.length} comment replies rotating
                      </span>
                    )}
                  </div>
                )}

                {/* Results */}
                <div className="rule-flow-stats">
                  <div className="rule-flow-stat">
                    <span className="rule-flow-stat-value">{triggers}</span>
                    <span className="rule-flow-stat-label">Triggered</span>
                  </div>
                  <div className="rule-flow-stat">
                    <span className="rule-flow-stat-value">{dmsSent}</span>
                    <span className="rule-flow-stat-label">DMs sent</span>
                  </div>
                  <div className="rule-flow-stat">
                    <span className="rule-flow-stat-value">{followsUnlocked}</span>
                    <span className="rule-flow-stat-label">Follows</span>
                  </div>
                  <div className="rule-flow-stat">
                    <span className="rule-flow-stat-value">{emailsCaptured}</span>
                    <span className="rule-flow-stat-label">Emails</span>
                  </div>
                  <div className="rule-flow-stat">
                    <span className="rule-flow-stat-value gradient-text">{conversionRate}%</span>
                    <span className="rule-flow-stat-label">Conversion</span>
                  </div>
                </div>

                <div className="rule-flow-footer">
                  <span className="rule-flow-dms">
                    <MessageSquare size={14} aria-hidden="true" /> {dmsSent} DMs sent
                  </span>
                  <div className="rule-flow-actions">
                    <button
                      type="button"
                      aria-label={`Edit rule ${rule.name}`}
                      onClick={() => handleEditClick(rule)}
                      className="ghost-btn rule-icon-btn"
                      title="Edit rule"
                    >
                      <Edit3 size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete rule ${rule.name}`}
                      onClick={() => handleDelete(rule.id, rule.name)}
                      disabled={actionLoadingId === rule.id}
                      className="ghost-btn rule-icon-btn is-danger"
                      title="Delete rule"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create & edit modal */}
      <RuleBuilderModal
        open={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRule(null);
          setSeed(null);
        }}
        onCreated={(newRule) => {
          setRules((prev) => [newRule, ...prev]);
          showToast(`Rule "${newRule.name}" created successfully!`);
        }}
        onUpdated={(updatedRule) => {
          setRules((prev) => prev.map((r) => (r.id === updatedRule.id ? updatedRule : r)));
          showToast(`Rule "${updatedRule.name}" updated successfully.`);
        }}
        initialRule={editingRule}
        seed={seed}
      />
    </div>
  );
};

export default RulesPage;
