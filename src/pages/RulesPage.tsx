import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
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
    title: 'Send your link',
    desc: 'Someone comments “LINK”, they get your link in a DM automatically.',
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
    title: 'Answer the price',
    desc: 'Answer “price?” DMs straight away, even while you sleep.',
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
    title: 'Ask for an email',
    desc: 'Collect an email in the DM before sending your freebie or offer.',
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

const TINTS = ['is-blue', 'is-amber', 'is-pink'] as const;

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
  const [toggleError, setToggleError] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getRules();
      setRules(Array.isArray(res?.rules) ? res.rules : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not load your automations');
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

  // Home page "Edit" links land here as /rules?edit=<id>.
  useEffect(() => {
    const editId = searchParams.get('edit');
    if (!editId || isLoading) return;
    const rule = rules.find((r) => r.id === editId);
    if (rule) {
      setEditingRule(rule);
      setSeed(null);
      setIsModalOpen(true);
    }
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, rules, isLoading]);

  const handleToggle = async (rule: Rule) => {
    if (actionLoadingId === rule.id) return;
    const previous = rule.is_active;
    setToggleError(null);
    setActionLoadingId(rule.id);
    // Move the switch at once, then put it back if saving fails.
    setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: !previous } : r)));
    try {
      const res = await toggleRule(rule.id);
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, is_active: res.is_active } : r)),
      );
      showToast(`Automation "${rule.name}" is now ${res.is_active ? 'on' : 'paused'}.`);
    } catch {
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: previous } : r)));
      setToggleError(
        `Could not ${previous ? 'pause' : 'turn on'} "${rule.name}". It is still ${previous ? 'on' : 'paused'}. Please try again.`,
      );
      showToast('Could not change that automation. Please try again.', 'error');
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
      showToast(`Automation "${ruleName}" deleted.`);
    } catch {
      showToast('Could not delete that automation. Please try again.', 'error');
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
      (Array.isArray(rule.keywords) ? rule.keywords : []).some((k) =>
        String(k).toLowerCase().includes(query),
      ) ||
      String(rule.response_template || '').toLowerCase().includes(query);

    const matchesTrigger = triggerFilter === 'all' || rule.trigger_type === triggerFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && rule.is_active) ||
      (statusFilter === 'paused' && !rule.is_active);

    return matchesSearch && matchesTrigger && matchesStatus;
  });

  const activeCount = rules.filter((r) => r.is_active).length;
  const totalDms = rules.reduce(
    (sum, r) => sum + (r.analytics?.dms_sent ?? r.dm_count ?? 0),
    0,
  );
  const hasFilters = Boolean(searchQuery) || triggerFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="pg-autos">
      <div className="pg-autos-head">
        <div>
          <h1>Automations</h1>
          <p>
            Someone comments or messages your word, and PinGuru sends your DM
            automatically.
          </p>
        </div>
        <button type="button" onClick={() => openCreate()} className="pg-autos-btn is-large">
          <Plus size={18} aria-hidden="true" />
          <span>New automation</span>
        </button>
      </div>

      {toggleError && (
        <div className="pg-autos-alert" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{toggleError}</span>
        </div>
      )}

      {!isLoading && !error && rules.length > 0 && (
        <dl className="pg-autos-stats">
          <div>
            <dd>{rules.length}</dd>
            <dt>{rules.length === 1 ? 'Automation set up' : 'Automations set up'}</dt>
          </div>
          <div>
            <dd>{activeCount}</dd>
            <dt>On now</dt>
          </div>
          <div>
            <dd>{totalDms.toLocaleString('en-IN')}</dd>
            <dt>DMs sent by automations</dt>
          </div>
        </dl>
      )}

      <div className="pg-autos-filters">
        <div className="pg-autos-search">
          <Search size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="pg-autos-search">
            Search automations by name, word, or DM
          </label>
          <input
            id="pg-autos-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, word, or DM…"
          />
        </div>
        <div className="pg-autos-pills" role="group" aria-label="Show automations by what starts them">
          {[
            { id: 'all', label: 'All' },
            { id: 'comment', label: 'Comments' },
            { id: 'keyword', label: 'DMs with a word' },
            { id: 'story_mention', label: 'Story replies' },
            { id: 'new_dm', label: 'Any message' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={triggerFilter === f.id}
              onClick={() => setTriggerFilter(f.id)}
              className={`pg-autos-pill ${triggerFilter === f.id ? 'is-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="pg-autos-pills" role="group" aria-label="Show automations by on or paused">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active', label: 'On' },
              { id: 'paused', label: 'Paused' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={statusFilter === f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`pg-autos-pill ${statusFilter === f.id ? 'is-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="pg-autos-grid" role="status" aria-label="Loading your automations">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="pg-autos-skel" aria-hidden="true" />
          ))}
        </div>
      ) : error ? (
        <div className="pg-autos-error" role="alert">
          <AlertCircle size={36} aria-hidden="true" />
          <h2>We could not load your automations</h2>
          <p>{error}</p>
          <button type="button" onClick={fetchRules} className="pg-autos-btn">
            Try again
          </button>
        </div>
      ) : filteredRules.length === 0 ? (
        <div className="pg-autos-empty">
          <h2>{hasFilters ? 'No automations match' : 'No automations yet'}</h2>
          <p>
            {hasFilters
              ? 'Try a different search word, or clear the filters to see every automation.'
              : 'Start with a ready-made example. You can change every word before you turn it on.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              className="pg-autos-btn is-plain"
              onClick={() => {
                setSearchQuery('');
                setTriggerFilter('all');
                setStatusFilter('all');
              }}
            >
              Clear search and filters
            </button>
          ) : (
            <div className="pg-autos-starters">
              {TEMPLATE_STARTERS.map((starter, index) => (
                <button
                  key={starter.id}
                  type="button"
                  className={`pg-autos-starter ${TINTS[index % TINTS.length]}`}
                  onClick={() => openCreate(starter.seed)}
                >
                  <span className="pg-autos-starter-icon" aria-hidden="true">{starter.icon}</span>
                  <span className="pg-autos-starter-title">{starter.title}</span>
                  <span className="pg-autos-starter-desc">{starter.desc}</span>
                  <span className="pg-autos-starter-cta">
                    Use this example <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="pg-autos-grid">
          {filteredRules.map((rule, index) => {
            const triggers = rule.analytics?.triggers ?? (rule.dm_count || 0);
            const dmsSent = rule.analytics?.dms_sent ?? (rule.dm_count || 0);
            const followsUnlocked = rule.analytics?.follows_unlocked ?? 0;
            const emailsCaptured = rule.analytics?.emails_captured ?? 0;
            const conversionRate =
              rule.analytics?.conversion_rate !== undefined
                ? rule.analytics.conversion_rate
                : triggers > 0
                  ? Math.round(((emailsCaptured || followsUnlocked || dmsSent) / triggers) * 100)
                  : 0;
            const isMultilingual = rule.match_mode === 'multilingual';
            const isHinglish = rule.match_mode === 'hinglish';
            const words = Array.isArray(rule.keywords) ? rule.keywords.filter(Boolean) : [];

            return (
              <article
                key={rule.id}
                className={`pg-auto-card ${rule.is_active ? TINTS[index % TINTS.length] : 'is-paused'}`}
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
                    {words.length > 1 && (
                      <span className="pg-auto-word-more"> +{words.length - 1} more</span>
                    )}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.is_active}
                    aria-label={`Automation ${rule.name}`}
                    onClick={() => handleToggle(rule)}
                    disabled={actionLoadingId === rule.id}
                    className={`pg-switch ${rule.is_active ? 'is-on' : ''}`}
                  >
                    <span className="pg-switch-track" aria-hidden="true">
                      <span className="pg-switch-knob" />
                    </span>
                  </button>
                </div>

                <div className="pg-auto-copy">
                  <h2>{rule.name}</h2>
                  <p>
                    {triggerSentence(rule)}
                    {words.length > 0 && (
                      <>
                        {' '}and says{' '}
                        {words.slice(0, 4).map((kw) => `“${kw}”`).join(', ')}
                        {words.length > 4 && ` and ${words.length - 4} more`}
                      </>
                    )}
                    .
                  </p>
                  <p className="pg-auto-dm">
                    {rule.response_template || 'No DM message set yet.'}
                  </p>
                  <p className="pg-auto-state">
                    {rule.is_active ? 'On' : 'Paused'} · {dmsSent.toLocaleString('en-IN')} sent
                  </p>
                </div>

                {(isMultilingual ||
                  isHinglish ||
                  Boolean(rule.dm_buttons?.length) ||
                  Boolean(rule.capture_email_enabled) ||
                  Boolean(rule.ask_follow_before_dm) ||
                  Boolean(rule.reply_delay_seconds) ||
                  Boolean(
                    rule.public_comment_reply_templates &&
                      rule.public_comment_reply_templates.length > 1,
                  )) && (
                  <ul className="pg-auto-tags">
                    {(isMultilingual || isHinglish) && (
                      <li>
                        <Languages size={14} aria-hidden="true" />{' '}
                        {isMultilingual ? 'Multilingual matching' : 'Hinglish matching'}
                      </li>
                    )}
                    {rule.dm_buttons && rule.dm_buttons.length > 0 && (
                      <li>
                        {rule.dm_buttons.length}{' '}
                        {rule.dm_buttons.length === 1 ? 'link button' : 'link buttons'} in DM
                      </li>
                    )}
                    {rule.capture_email_enabled && <li>Asks for email first</li>}
                    {rule.ask_follow_before_dm && <li>Asks to follow first</li>}
                    {Boolean(rule.reply_delay_seconds) && (
                      <li>
                        <Clock size={14} aria-hidden="true" /> Waits {rule.reply_delay_seconds}s
                      </li>
                    )}
                    {rule.public_comment_reply_templates &&
                      rule.public_comment_reply_templates.length > 1 && (
                        <li>
                          {rule.public_comment_reply_templates.length} public replies taking turns
                        </li>
                      )}
                  </ul>
                )}

                <dl className="pg-auto-stats">
                  <div><dd>{triggers.toLocaleString('en-IN')}</dd><dt>Times started</dt></div>
                  <div><dd>{dmsSent.toLocaleString('en-IN')}</dd><dt>DMs sent</dt></div>
                  <div><dd>{followsUnlocked.toLocaleString('en-IN')}</dd><dt>Follows</dt></div>
                  <div><dd>{emailsCaptured.toLocaleString('en-IN')}</dd><dt>Emails</dt></div>
                  <div><dd>{conversionRate}%</dd><dt>Conversion</dt></div>
                </dl>

                <div className="pg-auto-actions">
                  <button
                    type="button"
                    onClick={() => handleEditClick(rule)}
                    className="pg-autos-btn is-plain"
                    aria-label={`Edit automation ${rule.name}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rule.id, rule.name)}
                    disabled={actionLoadingId === rule.id}
                    className="pg-autos-btn is-danger-plain"
                    aria-label={`Delete automation ${rule.name}`}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <RuleBuilderModal
        open={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRule(null);
          setSeed(null);
        }}
        onCreated={(newRule) => {
          setRules((prev) => [newRule, ...prev]);
          showToast(`Automation "${newRule.name}" is on.`);
        }}
        onUpdated={(updatedRule) => {
          setRules((prev) => prev.map((r) => (r.id === updatedRule.id ? updatedRule : r)));
          showToast(`Automation "${updatedRule.name}" saved.`);
        }}
        initialRule={editingRule}
        seed={seed}
      />
    </div>
  );
};

export default RulesPage;
