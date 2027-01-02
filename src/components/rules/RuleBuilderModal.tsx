import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AlertCircle, Check, X, RefreshCw, Lock,
  Plus, Trash2, ExternalLink, Languages
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createRule, getInstagramMedia, updateRule } from '../../lib/api';
import type { InstagramMediaItem, Rule, RuleCreatePayload, TriggerType, RuleButton } from '../../lib/types';
import { Modal } from '../ui/Modal';
import { useAuth } from '../../App';
import '../../styles/rules.css';
import { fetchPlanFlags, saveRuleWithMatchMode } from '../automations/featureApi';

export type RuleSeed = Partial<RuleCreatePayload> & { name?: string };

interface RuleBuilderModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (rule: Rule) => void;
  onUpdated?: (rule: Rule) => void;
  initialRule?: Rule | null;
  seed?: RuleSeed | null;
}

const TRIGGER_OPTIONS: { value: TriggerType; label: string; desc: string }[] = [
  { value: 'comment',       label: 'comments on my post',   desc: 'They comment on your post or reel, then get your DM.' },
  { value: 'keyword',       label: 'sends me a DM',         desc: 'They DM you a word like “price” and get your reply.' },
  { value: 'story_mention', label: 'replies to my story',   desc: 'They reply to or mention your story, then get your DM.' },
  // new_dm runs on every new DM, not only the first one.
  { value: 'new_dm',        label: 'sends me any message',  desc: 'Every message you receive gets this reply.' },
];

const COMMENT_TARGET_OPTIONS = [
  { value: 'any',      label: 'Any post or reel',   desc: 'Works on all your posts and reels.' },
  { value: 'specific', label: 'One post or reel',   desc: 'Pick one of your posts or reels.' },
] as const;

const COMMENT_MEDIA_FILTERS = [
  { value: 'all',  label: 'All' },
  { value: 'post', label: 'Posts' },
  { value: 'reel', label: 'Reels' },
] as const;

// Storybook / design fixture only — must NEVER be used in active user rule builder flow
const _COMMENT_MEDIA_PREVIEW: InstagramMediaItem[] = [
  { id: 'preview-1', media_type: 'post', caption: 'Post' },
  { id: 'preview-2', media_type: 'reel', caption: 'Reel' },
  { id: 'preview-3', media_type: 'post', caption: 'Post' },
  { id: 'preview-4', media_type: 'reel', caption: 'Reel' },
];

const RULE_GUIDES: Record<TriggerType, {
  theme: 'keyword' | 'story' | 'comment' | 'newdm';
  subtitle: string;
  cards: Array<{ title: string; desc: string }>;
}> = {
  keyword: {
    theme: 'keyword',
    subtitle: 'Good for questions people ask again and again, like price or delivery.',
    cards: [
      { title: 'How to set it up', desc: 'Add the words people send you, then write the DM they get back.' },
      { title: 'How to use it', desc: 'Use it for common questions so replies are fast and always the same.' },
      { title: 'When to use it', desc: 'Use it when one clear answer works for everyone who asks.' },
    ],
  },
  story_mention: {
    theme: 'story',
    subtitle: 'Good for a quick reply when someone reacts to your story.',
    cards: [
      { title: 'How to set it up', desc: 'Write a short, friendly DM. No word is needed.' },
      { title: 'How to use it', desc: 'Move story replies into a real conversation with a clear next step.' },
      { title: 'When to use it', desc: 'Use it during launches, offers and busy story days.' },
    ],
  },
  comment: {
    theme: 'comment',
    subtitle: 'Good for turning post comments into private DM conversations.',
    cards: [
      { title: 'How to set it up', desc: 'Pick any post or one post, add your word, then write the DM.' },
      { title: 'How to use it', desc: 'Share links and details in DM instead of cluttering the comments.' },
      { title: 'When to use it', desc: 'Use it when your post asks people to comment LINK, PRICE or INFO.' },
    ],
  },
  new_dm: {
    theme: 'newdm',
    subtitle: 'Good for a fast first reply, so every message gets an answer straight away.',
    cards: [
      { title: 'How to set it up', desc: 'Write a warm first message and say what they should do next.' },
      { title: 'How to use it', desc: 'Use it as your welcome message before you reply yourself.' },
      { title: 'When to use it', desc: 'Use it when speed matters and every message should get a reply.' },
    ],
  },
};

const TEMPLATE_VARIABLES = [
  { label: 'Name', token: '{{name}}', hint: 'Customer name' },
  { label: 'Username', token: '{{username}}', hint: 'Instagram handle' },
  { label: 'Word', token: '{{keyword}}', hint: 'The word they said' },
] as const;

const PREVIEW_VALUES: Record<string, string> = {
  '{{name}}': 'Rahul',
  '{{username}}': 'rahul_dev',
  '{{keyword}}': 'price',
};

function normalizeTemplateVariables(input: string): string {
  const sentinels: Record<string, string> = {
    '{{name}}': '__PG_NAME__',
    '{{username}}': '__PG_USERNAME__',
    '{{keyword}}': '__PG_KEYWORD__',
  };
  let normalized = input;
  Object.entries(sentinels).forEach(([token, sentinel]) => {
    normalized = normalized.split(token).join(sentinel);
  });
  normalized = normalized
    .split('{name}').join('{{name}}')
    .split('{username}').join('{{username}}')
    .split('{keyword}').join('{{keyword}}');
  Object.entries(sentinels).forEach(([token, sentinel]) => {
    normalized = normalized.split(sentinel).join(token);
  });
  return normalized;
}

function renderTemplate(template: string): string {
  let result = normalizeTemplateVariables(template);
  Object.entries(PREVIEW_VALUES).forEach(([key, val]) => {
    result = result.split(key).join(val);
  });
  return result;
}

function getErrorText(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string') return err;
  try { return JSON.stringify(err); } catch { return 'Could not save this automation'; }
}

// ── Live preview: what they will see ─────────────────────────────
const PhonePreview: React.FC<{
  triggerType: TriggerType | null;
  template: string;
  keywords: string[];
  attachmentUrl?: string;
  attachmentType?: 'image' | 'video';
  dmButtons?: RuleButton[];
  captureEmailEnabled?: boolean;
  emailCapturePrompt?: string;
  emailCaptureSuccessMessage?: string;
  replyDelaySeconds?: number;
  publicCommentReplyEnabled?: boolean;
  publicCommentReplyTemplates?: string[];
  askFollowBeforeDm?: boolean;
  anyCommentKeyword?: boolean;
}> = ({
  triggerType,
  template,
  keywords,
  attachmentUrl,
  dmButtons = [],
  captureEmailEnabled = false,
  emailCapturePrompt = '',
  emailCaptureSuccessMessage = '',
  replyDelaySeconds = 0,
  publicCommentReplyEnabled = false,
  publicCommentReplyTemplates = [],
  askFollowBeforeDm = false,
  anyCommentKeyword = false,
}) => {
  const preview = renderTemplate(template);
  const where =
    triggerType === 'comment'
      ? 'On your post or reel'
      : triggerType === 'story_mention'
        ? 'On your story'
        : 'In your DMs';
  const said =
    triggerType === 'new_dm'
      ? 'Hi'
      : triggerType === 'comment' && anyCommentKeyword
        ? 'Any comment'
        : keywords[0] || '…';
  const visibleButtons = dmButtons.filter((b) => b.title && b.title.trim().length > 0);
  const publicReply = publicCommentReplyTemplates.map((t) => t.trim()).filter(Boolean)[0];

  return (
    <section className="rb-preview" aria-labelledby="rb-preview-title">
      <h2 id="rb-preview-title" className="rb-preview-title">What they will see</h2>

      <div className="rb-preview-inbound">
        <span className="rb-preview-where">{where}</span>
        <div className="rb-bubble is-inbound">{said}</div>
      </div>

      {triggerType === 'comment' && publicCommentReplyEnabled && (
        <div className="rb-preview-outbound">
          <span className="rb-preview-where">Public reply</span>
          <div className="rb-bubble is-public">
            {publicReply || 'Thanks for your comment! Check your DM for details.'}
            {publicCommentReplyTemplates.filter((t) => t.trim()).length > 1 && (
              <span className="rb-preview-note">
                {publicCommentReplyTemplates.filter((t) => t.trim()).length} versions take turns
              </span>
            )}
          </div>
        </div>
      )}

      {askFollowBeforeDm && (
        <div className="rb-preview-outbound">
          <span className="rb-preview-where">First, in the DM</span>
          <div className="rb-bubble is-step">Follow me first, then tap “Done”.</div>
        </div>
      )}

      {captureEmailEnabled && (
        <>
          <div className="rb-preview-outbound">
            <span className="rb-preview-where">First, in the DM</span>
            <div className="rb-bubble is-step">
              {emailCapturePrompt || "What's the best email address to send your link to?"}
            </div>
          </div>
          <div className="rb-preview-inbound">
            <div className="rb-bubble is-inbound">alex@example.com</div>
          </div>
          <div className="rb-preview-outbound">
            <div className="rb-bubble is-step">
              {emailCaptureSuccessMessage || "Thanks! We've sent it to your email."}
            </div>
          </div>
        </>
      )}

      <div className="rb-preview-outbound">
        <span className="rb-preview-where">
          Your DM{replyDelaySeconds > 0 ? ` · waits ${replyDelaySeconds}s` : ''}
        </span>
        {template ? (
          <div className="rb-bubble is-dm">
            <span className="rb-bubble-text">{preview}</span>
            {attachmentUrl && <span className="rb-bubble-image">Image attached</span>}
            {visibleButtons.map((btn, idx) => (
              <span key={idx} className="rb-bubble-button">
                {btn.title}
                <ExternalLink size={14} aria-hidden="true" />
              </span>
            ))}
          </div>
        ) : (
          <div className="rb-bubble is-empty">Your DM will appear here as you type.</div>
        )}
      </div>

      <div className="rb-preview-vars">
        <p>Inserts preview as:</p>
        <ul>
          {Object.entries(PREVIEW_VALUES).map(([key, val]) => (
            <li key={key}>
              <code>{key}</code> becomes “{val}”
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

// ── Main Modal ────────────────────────────────────────────────────
export const RuleBuilderModal: React.FC<RuleBuilderModalProps> = ({
  open,
  onClose,
  onCreated,
  onUpdated,
  initialRule = null,
  seed = null,
}) => {
  const { user } = useAuth();
  const [step, setStep] = useState<'choose'|'details'>('details');
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState<TriggerType|null>('comment');
  const [commentTarget, setCommentTarget] = useState<(typeof COMMENT_TARGET_OPTIONS)[number]['value']>('any');
  const [commentFilter, setCommentFilter] = useState<(typeof COMMENT_MEDIA_FILTERS)[number]['value']>('all');
  const [selectedMediaId, setSelectedMediaId] = useState<string>('');
  const [mediaItems, setMediaItems] = useState<InstagramMediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaSource, setMediaSource] = useState<string | null>(null);
  const [mediaLimit, setMediaLimit] = useState(24);
  const [anyCommentKeyword, setAnyCommentKeyword] = useState(false);
  const [publicCommentReplyEnabled, setPublicCommentReplyEnabled] = useState(false);
  const [publicCommentReplyTemplate, setPublicCommentReplyTemplate] = useState('Thanks for your comment! Check your DM for details.');
  const [publicCommentReplyTemplates, setPublicCommentReplyTemplates] = useState<string[]>([
    'Thanks for your comment! Check your DM for details.'
  ]);
  const [dmButtons, setDmButtons] = useState<RuleButton[]>([]);
  const [captureEmailEnabled, setCaptureEmailEnabled] = useState(false);
  const [emailCapturePrompt, setEmailCapturePrompt] = useState("What's the best email address to send your link to? 📩");
  const [emailCaptureSuccessMessage, setEmailCaptureSuccessMessage] = useState("Thanks! We've sent it to your email. 🎉");
  const [replyDelaySeconds, setReplyDelaySeconds] = useState(0);
  const [askFollowBeforeDm, setAskFollowBeforeDm] = useState(false);
  const [dmAttachmentUrl, setDmAttachmentUrl] = useState('');
  const [dmAttachmentType, setDmAttachmentType] = useState<'image' | 'video'>('image');
  const [showAttachmentInput, setShowAttachmentInput] = useState(false);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [kwInput, setKwInput] = useState('');
  const [template, setTemplate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [matchMode, setMatchMode] = useState<'standard' | 'hinglish' | 'multilingual'>('standard');
  const [multilingualFlag, setMultilingualFlag] = useState(false);

  const rawPlan = String(user?.plan ?? 'free').toLowerCase();
  const plan = rawPlan.includes('pro') ? 'pro' : rawPlan.includes('starter') ? 'starter' : 'free';
  const isStarterOrPro = plan === 'starter' || plan === 'pro';
  const isPro = plan === 'pro';
  const kwInputRef = useRef<HTMLInputElement>(null);
  const nameTouchedRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editing = Boolean(initialRule);
  // Keyword matching styles:
  // - Hinglish matching is supported by the current backend for Pro, so
  //   Pro users keep that option as before.
  // - Multilingual matching (Telugu/Tamil/Kannada/Malayalam, backend
  //   PR #9) is shown only when the /plans multilingual_matching flag
  //   is true for this user — never on plan alone. Until then it is
  //   hidden for new rules; a rule that already uses it shows the
  //   option disabled so its setting is visible and preserved on save.
  const showHinglishOption = isPro || matchMode === 'hinglish';
  const showMultilingualOption = multilingualFlag || matchMode === 'multilingual';
  const showMatchMode = showHinglishOption || showMultilingualOption;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetchPlanFlags(plan).then((flags) => {
      if (!cancelled) setMultilingualFlag(flags.multilingualMatching);
    });
    return () => { cancelled = true; };
  }, [open, plan]);

  useEffect(() => {
    if (!open) return;

    setAttempted(false);
    setError('');

    if (!initialRule) {
      if (seed?.trigger_type) {
        setStep('details');
        nameTouchedRef.current = Boolean(seed.name);
        setExtrasOpen(Boolean(
          seed.comment_target_type === 'specific' || seed.capture_email_enabled ||
          seed.ask_follow_before_dm || seed.dm_attachment_url ||
          seed.public_comment_reply_enabled || seed.reply_delay_seconds ||
          (seed.dm_buttons && seed.dm_buttons.length > 1) ||
          (seed.match_mode && seed.match_mode !== 'standard'),
        ));
        setName(seed.name || '');
        setTriggerType(seed.trigger_type);
        setCommentTarget(seed.comment_target_type ?? 'any');
        setCommentFilter(seed.comment_media_filter ?? 'all');
        setSelectedMediaId(seed.comment_media_id ?? '');
        setAnyCommentKeyword(seed.any_comment_keyword ?? !(seed.keywords && seed.keywords.length));
        setPublicCommentReplyEnabled(Boolean(seed.public_comment_reply_enabled));
        const seedCommentTemplates = Array.isArray(seed.public_comment_reply_templates) && seed.public_comment_reply_templates.length > 0
          ? seed.public_comment_reply_templates
          : [seed.public_comment_reply_template || 'Thanks for your comment! Check your DM for details.'];
        setPublicCommentReplyTemplates(seedCommentTemplates);
        setPublicCommentReplyTemplate(seedCommentTemplates[0] || 'Thanks for your comment! Check your DM for details.');
        setDmButtons(Array.isArray(seed.dm_buttons) ? seed.dm_buttons : []);
        setCaptureEmailEnabled(Boolean(seed.capture_email_enabled));
        setEmailCapturePrompt(seed.email_capture_prompt || "What's the best email address to send your link to? 📩");
        setEmailCaptureSuccessMessage(seed.email_capture_success_message || "Thanks! We've sent it to your email. 🎉");
        setReplyDelaySeconds(typeof seed.reply_delay_seconds === 'number' ? seed.reply_delay_seconds : 0);
        setAskFollowBeforeDm(Boolean(seed.ask_follow_before_dm));
        setDmAttachmentUrl(seed.dm_attachment_url || '');
        setDmAttachmentType((seed.dm_attachment_type as 'image' | 'video') || 'image');
        setShowAttachmentInput(Boolean(seed.dm_attachment_url));
        setMatchMode(seed.match_mode === 'multilingual' ? 'multilingual' : seed.match_mode === 'hinglish' ? 'hinglish' : 'standard');
        setKeywords(Array.isArray(seed.keywords) ? seed.keywords : []);
        setKwInput('');
        setTemplate(seed.response_template || '');
        return;
      }

      setStep('details');
      nameTouchedRef.current = false;
      setExtrasOpen(false);
      setName('');
      setTriggerType('comment');
      setCommentTarget('any');
      setCommentFilter('all');
      setSelectedMediaId('');
      setMediaItems([]);
      setMediaLimit(24);
      setAnyCommentKeyword(false);
      setPublicCommentReplyEnabled(false);
      setPublicCommentReplyTemplate('Thanks for your comment! Check your DM for details.');
      setPublicCommentReplyTemplates(['Thanks for your comment! Check your DM for details.']);
      setDmButtons([]);
      setCaptureEmailEnabled(false);
      setEmailCapturePrompt("What's the best email address to send your link to? 📩");
      setEmailCaptureSuccessMessage("Thanks! We've sent it to your email. 🎉");
      setReplyDelaySeconds(0);
      setAskFollowBeforeDm(false);
      setDmAttachmentUrl('');
      setDmAttachmentType('image');
      setShowAttachmentInput(false);
      setMatchMode('standard');
      setKeywords([]);
      setKwInput('');
      setTemplate('');
      return;
    }

    setStep('details');
    nameTouchedRef.current = true;
    setExtrasOpen(Boolean(
      initialRule.comment_target_type === 'specific' || initialRule.capture_email_enabled ||
      initialRule.ask_follow_before_dm || initialRule.dm_attachment_url ||
      initialRule.public_comment_reply_enabled || initialRule.reply_delay_seconds ||
      (initialRule.dm_buttons && initialRule.dm_buttons.length > 1) ||
      (initialRule.match_mode && initialRule.match_mode !== 'standard'),
    ));
    setName(initialRule.name || '');
    setTriggerType(initialRule.trigger_type);
    setCommentTarget(initialRule.comment_target_type ?? 'any');
    setCommentFilter(initialRule.comment_media_filter ?? 'all');
    setSelectedMediaId(initialRule.comment_media_id ?? '');
    setAnyCommentKeyword(initialRule.any_comment_keyword ?? !(initialRule.keywords && initialRule.keywords.length));
    setPublicCommentReplyEnabled(Boolean(initialRule.public_comment_reply_enabled));
    const initCommentTemplates = Array.isArray(initialRule.public_comment_reply_templates) && initialRule.public_comment_reply_templates.length > 0
      ? initialRule.public_comment_reply_templates
      : [initialRule.public_comment_reply_template || 'Thanks for your comment! Check your DM for details.'];
    setPublicCommentReplyTemplates(initCommentTemplates);
    setPublicCommentReplyTemplate(initCommentTemplates[0] || 'Thanks for your comment! Check your DM for details.');
    setDmButtons(Array.isArray(initialRule.dm_buttons) ? initialRule.dm_buttons : []);
    setCaptureEmailEnabled(Boolean(initialRule.capture_email_enabled));
    setEmailCapturePrompt(initialRule.email_capture_prompt || "What's the best email address to send your link to? 📩");
    setEmailCaptureSuccessMessage(initialRule.email_capture_success_message || "Thanks! We've sent it to your email. 🎉");
    setReplyDelaySeconds(typeof initialRule.reply_delay_seconds === 'number' ? initialRule.reply_delay_seconds : 0);
    setAskFollowBeforeDm(Boolean(initialRule.ask_follow_before_dm));
    setDmAttachmentUrl(initialRule.dm_attachment_url || '');
    setDmAttachmentType((initialRule.dm_attachment_type as 'image' | 'video') || 'image');
    setShowAttachmentInput(Boolean(initialRule.dm_attachment_url));
    setMatchMode(initialRule.match_mode === 'multilingual' ? 'multilingual' : initialRule.match_mode === 'hinglish' ? 'hinglish' : 'standard');
    setKeywords(Array.isArray(initialRule.keywords) ? initialRule.keywords : []);
    setKwInput('');
    setTemplate(initialRule.response_template || '');
  }, [open, initialRule, seed]);

  useEffect(()=>{
    if(!isStarterOrPro&&askFollowBeforeDm) setAskFollowBeforeDm(false);
    if(!isStarterOrPro&&captureEmailEnabled) setCaptureEmailEnabled(false);
    if(!isPro&&publicCommentReplyEnabled) setPublicCommentReplyEnabled(false);
    if(!isPro&&dmAttachmentUrl) setDmAttachmentUrl('');
    if(!isPro&&showAttachmentInput) setShowAttachmentInput(false);
  },[askFollowBeforeDm,captureEmailEnabled,dmAttachmentUrl,isPro,isStarterOrPro,publicCommentReplyEnabled,showAttachmentInput]);

  const reset=()=>{
    setStep('details');nameTouchedRef.current=false;setExtrasOpen(false);setAttempted(false);
    setName('');setTriggerType('comment');setCommentTarget('any');
    setCommentFilter('all');setSelectedMediaId('');setMediaItems([]);setMediaLimit(24);
    setAnyCommentKeyword(false);setPublicCommentReplyEnabled(false);
    setPublicCommentReplyTemplate('Thanks for your comment! Check your DM for details.');
    setPublicCommentReplyTemplates(['Thanks for your comment! Check your DM for details.']);
    setDmButtons([]);
    setCaptureEmailEnabled(false);
    setEmailCapturePrompt("What's the best email address to send your link to? 📩");
    setEmailCaptureSuccessMessage("Thanks! We've sent it to your email. 🎉");
    setReplyDelaySeconds(0);
    setAskFollowBeforeDm(false);
    setDmAttachmentUrl('');setDmAttachmentType('image');setShowAttachmentInput(false);
    setKeywords([]);setKwInput('');setTemplate('');setError('');setMatchMode('standard');
    setMediaError(null);setMediaSource(null);
  };

  useEffect(() => {
    if (editing || nameTouchedRef.current) return;
    setName(keywords[0] ? `${keywords[0]} automation` : '');
  }, [keywords, editing]);

  const fetchMedia = useCallback(async () => {
    setMediaLoading(true);
    setMediaError(null);
    try {
      const res = await getInstagramMedia(commentFilter, mediaLimit);
      setMediaSource(res.source);
      if (res.source !== 'instagram' || !res.media || res.media.length === 0) {
        setMediaItems([]);
        setSelectedMediaId('');
        setMediaError("Couldn't load your Instagram posts. Reconnect your Instagram account or try again.");
      } else {
        setMediaItems(res.media);
        setSelectedMediaId(prev => (prev && res.media.some(m => m.id === prev)) ? prev : res.media[0].id);
        setMediaError(null);
      }
    } catch {
      setMediaItems([]);
      setSelectedMediaId('');
      setMediaSource('unavailable');
      setMediaError("Couldn't load your Instagram posts. Reconnect your Instagram account or try again.");
    } finally {
      setMediaLoading(false);
    }
  }, [commentFilter, mediaLimit]);

  useEffect(() => {
    const shouldLoad = open && step === 'details' && triggerType === 'comment' && commentTarget === 'specific';
    if (!shouldLoad) return;
    fetchMedia();
  }, [open, step, triggerType, commentTarget, fetchMedia]);

  const addKeyword = useCallback(() => {
    const raw = kwInput.trim().toLowerCase();
    if (!raw) return;
    const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
    const newItems: string[] = [];
    parts.forEach(part => {
      if (part && !keywords.includes(part) && !newItems.includes(part)) {
        newItems.push(part);
      }
    });
    if (newItems.length > 0) {
      setKeywords(p => [...p, ...newItems]);
    }
    setKwInput('');
  }, [kwInput, keywords]);

  const removeKeyword = (kw: string) => setKeywords(p => p.filter(k => k !== kw));

  const handleKwChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.includes(',')) {
      const parts = val.split(',');
      const newItems: string[] = [];
      parts.forEach(part => {
        const clean = part.trim().toLowerCase();
        if (clean && !keywords.includes(clean) && !newItems.includes(clean)) {
          newItems.push(clean);
        }
      });
      if (newItems.length > 0) {
        setKeywords(p => [...p, ...newItems]);
      }
      setKwInput('');
    } else {
      setKwInput(val);
    }
  };

  const handleKwKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addKeyword();
    }
    if (e.key === 'Backspace' && !kwInput && keywords.length > 0) {
      setKeywords(p => p.slice(0, -1));
    }
  };

  const insertVar = (v: string) => {
    if (!textareaRef.current) return;
    const { selectionStart: s, selectionEnd: e } = textareaRef.current;
    setTemplate(template.substring(0, s) + v + template.substring(e));
    requestAnimationFrame(() => {
      textareaRef.current?.setSelectionRange(s + v.length, s + v.length);
      textareaRef.current?.focus();
    });
  };

  const lockBadge = (unlocked: boolean, tier: string) => {
    if (unlocked) return null;
    return (
      <span className="rb-lock-badge">
        <Lock size={13} aria-hidden="true" /> {tier} plan{' '}
        <Link to="/billing" target="_blank" rel="noopener noreferrer">See plans</Link>
      </span>
    );
  };

  const hasWord = keywords.length > 0 || kwInput.trim().length > 0;
  const canSubmit = (): boolean => {
    if (!triggerType || !template.trim()) return false;
    if (triggerType === 'keyword' && !hasWord) return false;
    if (triggerType === 'comment') {
      if (!anyCommentKeyword && !hasWord) return false;
      if (commentTarget === 'specific') {
        if (mediaLoading || Boolean(mediaError) || mediaSource !== 'instagram' || mediaItems.length === 0 || !selectedMediaId) {
          return false;
        }
      }
    }
    return true;
  };

  const missingRequirements = (): string[] => {
    const missing: string[] = [];
    if (!triggerType) missing.push('choose when this runs');
    if (triggerType === 'keyword' && !hasWord) missing.push('add at least one word');
    if (triggerType === 'comment' && !anyCommentKeyword && !hasWord) missing.push('add a word or turn on “Any word”');
    if (triggerType === 'comment' && commentTarget === 'specific' && !selectedMediaId) missing.push('pick a post or reel');
    if (!template.trim()) missing.push('write the DM they will receive');
    return missing;
  };

  const currentGuide = RULE_GUIDES[triggerType ?? 'keyword'];

  const handleSubmit=async()=>{
    if(loading||!triggerType) return;
    if(!canSubmit()){
      setAttempted(true);
      if(triggerType==='comment'&&commentTarget==='specific'&&!selectedMediaId) setExtrasOpen(true);
      requestAnimationFrame(()=>{
        if((triggerType==='keyword'||(triggerType==='comment'&&!anyCommentKeyword))&&keywords.length===0&&!kwInput.trim()) kwInputRef.current?.focus();
        else if(!template.trim()) textareaRef.current?.focus();
      });
      return;
    }
    setLoading(true); setError('');
    const cleanTemplates = publicCommentReplyTemplates.map(t => t.trim()).filter(Boolean);
    const validButtons = dmButtons
      .map(b => ({
        type: 'web_url' as const,
        title: b.title.trim().slice(0, 20),
        url: b.url?.trim() || undefined,
      }))
      .filter(b => b.title.length > 0);

    const selectedItem = mediaItems.find(m => m.id === selectedMediaId);
    const typedWords = kwInput.trim().toLowerCase().split(',').map(w => w.trim()).filter(Boolean);
    const effectiveKeywords = [...keywords, ...typedWords.filter(w => !keywords.includes(w))];

    const payload:RuleCreatePayload={
      name:name.trim()||(effectiveKeywords[0]?`${effectiveKeywords[0]} automation`:'New automation'),
      trigger_type:triggerType,
      keywords:triggerType==='keyword'||(triggerType==='comment'&&!anyCommentKeyword)?effectiveKeywords:[],
      response_template:normalizeTemplateVariables(template.trim()),
      ...(triggerType==='comment'&&{
        comment_target_type:commentTarget,
        comment_media_id:commentTarget==='specific'?selectedMediaId:undefined,
        comment_media_permalink:commentTarget==='specific'?(selectedItem?.permalink || initialRule?.comment_media_permalink):undefined,
        comment_media_caption:commentTarget==='specific'?(selectedItem?.caption || initialRule?.comment_media_caption):undefined,
        comment_media_type:commentTarget==='specific'?(selectedItem?.media_type || initialRule?.comment_media_type):undefined,
        comment_media_filter:commentTarget==='specific'?(commentFilter || initialRule?.comment_media_filter):undefined,
        any_comment_keyword:anyCommentKeyword,
        public_comment_reply_enabled:publicCommentReplyEnabled,
        public_comment_reply_template:publicCommentReplyEnabled ? (cleanTemplates[0] || normalizeTemplateVariables(publicCommentReplyTemplate)) : undefined,
        public_comment_reply_templates:publicCommentReplyEnabled ? cleanTemplates.map(normalizeTemplateVariables) : undefined,
      }),
      dm_buttons: validButtons.length > 0 ? validButtons : undefined,
      capture_email_enabled: isStarterOrPro && captureEmailEnabled,
      email_capture_prompt: isStarterOrPro && captureEmailEnabled ? (emailCapturePrompt.trim() || undefined) : undefined,
      email_capture_success_message: isStarterOrPro && captureEmailEnabled ? (emailCaptureSuccessMessage.trim() || undefined) : undefined,
      reply_delay_seconds: replyDelaySeconds,
      ask_follow_before_dm:askFollowBeforeDm,
      dm_attachment_url:(isPro&&showAttachmentInput&&dmAttachmentUrl.trim())?dmAttachmentUrl.trim():undefined,
      dm_attachment_type:(isPro&&showAttachmentInput&&dmAttachmentUrl.trim())?dmAttachmentType:undefined,
    };
    try {
      // Send match_mode only for a mode the backend is known to support
      // for this user right now. A preserved mode that is not currently
      // available (multilingual without the /plans flag, Hinglish after
      // a downgrade from Pro) is left out of the payload so saving other
      // edits does not silently downgrade the rule. Switching back to
      // standard is sent explicitly as the backend's 'contains'.
      const backendMatchMode =
        matchMode === 'multilingual' && multilingualFlag ? 'multilingual' as const
        : matchMode === 'hinglish' && isPro ? 'hinglish' as const
        : matchMode === 'standard' && editing
          && (initialRule?.match_mode === 'hinglish' || initialRule?.match_mode === 'multilingual')
          ? 'contains' as const
          : null;
      if (backendMatchMode) {
        // lib/api.ts does not forward match_mode yet; this sends the same
        // payload plus match_mode and surfaces any backend rejection.
        const rule = await saveRuleWithMatchMode(
          editing && initialRule ? initialRule.id : null,
          payload,
          backendMatchMode,
        );
        if (editing) onUpdated?.(rule); else onCreated(rule);
      } else if (editing && initialRule) {
        const rule = await updateRule(initialRule.id, payload);
        onUpdated?.(rule);
      } else {
        const rule = await createRule(payload);
        onCreated(rule);
      }
      onClose();
      reset();
    } catch(err) { setError(getErrorText(err)); }
    finally { setLoading(false); }
  };

  const handleModalClose = useCallback(() => {
    onClose();
    reset();
  }, [onClose]);

  const wordMissing =
    attempted &&
    !kwInput.trim() &&
    ((triggerType === 'keyword' && keywords.length === 0) ||
      (triggerType === 'comment' && !anyCommentKeyword && keywords.length === 0));
  const dmMissing = attempted && !template.trim();
  const mediaMissing =
    attempted &&
    triggerType === 'comment' &&
    commentTarget === 'specific' &&
    (!selectedMediaId || mediaLoading || Boolean(mediaError) || mediaSource !== 'instagram' || mediaItems.length === 0);

  const renderDmButtonFields = (btn: RuleButton, bIdx: number) => (
    <div key={bIdx} className="rb-button-card">
      <div className="rb-button-card-head">
        <span>Link button {bIdx + 1}</span>
        <button
          type="button"
          onClick={() => setDmButtons(dmButtons.filter((_, i) => i !== bIdx))}
          className="rb-icon-btn is-danger"
          aria-label={`Remove link button ${bIdx + 1}`}
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="rb-button-fields">
        <div>
          <label className="rb-mini-label" htmlFor={`rb-button-title-${bIdx}`}>
            Button words <span>{btn.title.length}/20</span>
          </label>
          <input
            id={`rb-button-title-${bIdx}`}
            type="text"
            className="rb-input"
            placeholder="e.g. Open link"
            maxLength={20}
            value={btn.title}
            onChange={(e) => {
              const updated = [...dmButtons];
              updated[bIdx] = { ...updated[bIdx], title: e.target.value.slice(0, 20) };
              setDmButtons(updated);
            }}
          />
        </div>
        <div>
          <label className="rb-mini-label" htmlFor={`rb-button-url-${bIdx}`}>Link (https)</label>
          <input
            id={`rb-button-url-${bIdx}`}
            type="url"
            className="rb-input"
            placeholder="https://yourshop.in/new"
            value={btn.url || ''}
            onChange={(e) => {
              const updated = [...dmButtons];
              updated[bIdx] = { ...updated[bIdx], url: e.target.value };
              setDmButtons(updated);
            }}
          />
        </div>
      </div>
    </div>
  );

  const switchRow = (
    label: React.ReactNode,
    ariaLabel: string,
    checked: boolean,
    onToggle: () => void,
    disabled = false,
  ) => (
    <div className="rb-switch-row">
      <span className="rb-switch-label">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={onToggle}
        className={`pg-switch ${checked ? 'is-on' : ''}`}
      >
        <span className="pg-switch-track" aria-hidden="true">
          <span className="pg-switch-knob" />
        </span>
      </button>
    </div>
  );

  return (
    <Modal
      id="rule-builder-modal"
      open={open}
      onClose={handleModalClose}
      title={editing ? 'Edit automation' : 'New automation'}
      maxWidth="max-w-6xl"
    >
      <div className="rb-root">
        <div className="rb-layout">
          <div className="rb-form-col">
            <fieldset className="rb-sentence">
              <legend>When someone</legend>
              <div className="rb-trigger-pills">
                {TRIGGER_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={triggerType === opt.value}
                    onClick={() => setTriggerType(opt.value)}
                    className={`rb-trigger-pill ${triggerType === opt.value ? 'is-active' : ''}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="rb-help">
                {TRIGGER_OPTIONS.find((t) => t.value === triggerType)?.desc}
              </p>
            </fieldset>

            {(triggerType === 'keyword' || triggerType === 'comment') && (
              <div className="rb-sentence">
                <label htmlFor="rb-word-input" className="rb-sentence-label">and says</label>
                <div className="rb-words-row">
                  <div
                    className={`rb-words ${wordMissing ? 'has-error' : ''}`}
                    onClick={() => kwInputRef.current?.focus()}
                  >
                    {keywords.map((kw) => (
                      <span key={kw} className="rb-word-chip">
                        {kw}
                        <button
                          type="button"
                          className="rb-word-remove"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeKeyword(kw);
                          }}
                          aria-label={`Remove word ${kw}`}
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                    <input
                      id="rb-word-input"
                      ref={kwInputRef}
                      type="text"
                      className="rb-words-input"
                      placeholder={
                        triggerType === 'comment' && anyCommentKeyword
                          ? 'Any word'
                          : keywords.length === 0
                            ? 'LINK'
                            : 'Add another word'
                      }
                      value={kwInput}
                      disabled={triggerType === 'comment' && anyCommentKeyword}
                      aria-describedby={wordMissing ? 'rb-word-error' : 'rb-word-help'}
                      onChange={handleKwChange}
                      onKeyDown={handleKwKeyDown}
                    />
                  </div>
                  <button
                    type="button"
                    className="rb-add-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      addKeyword();
                    }}
                    disabled={!kwInput.trim() || (triggerType === 'comment' && anyCommentKeyword)}
                  >
                    <Plus size={16} aria-hidden="true" /> Add word
                  </button>
                </div>
                {wordMissing ? (
                  <p id="rb-word-error" className="rb-field-error" role="alert">
                    Add at least one word{triggerType === 'comment' ? ', or turn on “Any word” in More options' : ''}.
                  </p>
                ) : (
                  <p id="rb-word-help" className="rb-help">
                    {triggerType === 'comment' && anyCommentKeyword
                      ? 'Any comment starts this automation. Turn off “Any word” in More options to pick words.'
                      : 'Type a word and tap Add word, or press Enter. You can add more than one.'}
                  </p>
                )}
              </div>
            )}

            {triggerType === 'story_mention' && (
              <p className="rb-sentence-note">
                No word needed. Every story reply or mention gets this DM.
              </p>
            )}
            {triggerType === 'new_dm' && (
              <p className="rb-sentence-note">
                No word needed. Every message you receive gets this reply.
              </p>
            )}

            <div className="rb-sentence">
              <label htmlFor="rb-dm-template" className="rb-sentence-label">send this DM</label>
              <div className="rb-var-chips">
                <span>Add to your DM:</span>
                {TEMPLATE_VARIABLES.map((variable) => (
                  <button
                    key={variable.token}
                    type="button"
                    onClick={() => insertVar(variable.token)}
                    className="rb-var-chip"
                    title={`Insert ${variable.token} (${variable.hint})`}
                  >
                    {variable.label}
                  </button>
                ))}
              </div>
              <textarea
                id="rb-dm-template"
                ref={textareaRef}
                className={`rb-textarea ${dmMissing ? 'has-error' : ''}`}
                placeholder="Hi {{name}}! Here is the link you asked for."
                value={template}
                aria-describedby={dmMissing ? 'rb-dm-error' : undefined}
                onChange={(e) => setTemplate(e.target.value.slice(0, 1000))}
                rows={4}
                maxLength={1000}
              />
              <div className="rb-dm-meta">
                {dmMissing ? (
                  <p id="rb-dm-error" className="rb-field-error" role="alert">
                    Write the DM they will receive.
                  </p>
                ) : (
                  <span />
                )}
                <span>{template.length} / 1000</span>
              </div>

              <div className="rb-main-link">
                {dmButtons.length === 0 ? (
                  <button
                    type="button"
                    className="rb-add-btn"
                    onClick={() => setDmButtons([{ type: 'web_url', title: 'Open link', url: 'https://' }])}
                  >
                    <Plus size={16} aria-hidden="true" /> Add a link button
                  </button>
                ) : (
                  renderDmButtonFields(dmButtons[0], 0)
                )}
              </div>
            </div>

            <details
              className="rb-extras"
              open={extrasOpen}
              onToggle={(e) => setExtrasOpen((e.target as HTMLDetailsElement).open)}
            >
              <summary>
                <span>More options</span>
                <span className="rb-extras-hint">Post, public reply, follow, email, delay and more</span>
              </summary>
              <div className="rb-extras-body">
                {triggerType === 'comment' && (
                  <section className="rb-extra" aria-labelledby="rb-extra-post">
                    <h3 id="rb-extra-post">Which post or reel?</h3>
                    <div className="rb-option-list">
                      {COMMENT_TARGET_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={commentTarget === opt.value}
                          onClick={() => setCommentTarget(opt.value)}
                          className={`rb-option ${commentTarget === opt.value ? 'is-active' : ''}`}
                        >
                          <span className="rb-option-title">{opt.label}</span>
                          <span className="rb-option-desc">{opt.desc}</span>
                        </button>
                      ))}
                    </div>
                    {commentTarget === 'specific' && (
                      <div className="rb-media">
                        <div className="rb-filter-pills" role="group" aria-label="Show posts or reels">
                          {COMMENT_MEDIA_FILTERS.map((f) => (
                            <button
                              key={f.value}
                              type="button"
                              aria-pressed={commentFilter === f.value}
                              className={`rb-filter-pill ${commentFilter === f.value ? 'is-active' : ''}`}
                              onClick={() => setCommentFilter(f.value)}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                        {mediaLoading ? (
                          <p className="rb-help" role="status">
                            <RefreshCw size={15} className="animate-spin" aria-hidden="true" /> Loading your Instagram posts…
                          </p>
                        ) : mediaError || mediaSource !== 'instagram' || mediaItems.length === 0 ? (
                          <div className="rb-media-error" role="alert">
                            <p>
                              <AlertCircle size={18} aria-hidden="true" />{' '}
                              {mediaError || "Couldn't load your Instagram posts. Reconnect your Instagram account or try again."}
                            </p>
                            <p className="rb-help">
                              A connected Instagram account is needed to pick one post or reel.
                              You can also choose “Any post or reel” above.
                            </p>
                            <div className="rb-media-error-actions">
                              <button type="button" className="rb-add-btn" onClick={fetchMedia}>
                                <RefreshCw size={15} aria-hidden="true" /> Try again
                              </button>
                              <a href="/connect" target="_blank" rel="noopener noreferrer">
                                Reconnect Instagram <ExternalLink size={14} aria-hidden="true" />
                              </a>
                            </div>
                          </div>
                        ) : (
                          <div className="rb-media-grid">
                            {mediaItems
                              .filter((item) => commentFilter === 'all' || item.media_type === commentFilter)
                              .map((item) => {
                                const thumbUrl = item.thumbnail_url || item.media_url;
                                const isReel = item.media_type === 'reel';
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    aria-pressed={selectedMediaId === item.id}
                                    onClick={() => setSelectedMediaId(item.id)}
                                    className={`rb-media-card ${selectedMediaId === item.id ? 'is-active' : ''}`}
                                    title={item.caption || (isReel ? 'Reel' : 'Post')}
                                  >
                                    <span className="rb-media-thumb">
                                      {thumbUrl ? (
                                        <img
                                          src={thumbUrl}
                                          alt=""
                                          referrerPolicy="no-referrer"
                                          loading="lazy"
                                          onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                            const fb = e.currentTarget.parentElement?.querySelector('.rb-media-fallback');
                                            if (fb) (fb as HTMLElement).style.display = 'grid';
                                          }}
                                        />
                                      ) : null}
                                      <span
                                        className="rb-media-fallback"
                                        style={{ display: thumbUrl ? 'none' : 'grid' }}
                                        aria-hidden="true"
                                      >
                                        {isReel ? 'Reel' : 'Post'}
                                      </span>
                                      <span className="rb-media-badge">{isReel ? 'Reel' : 'Post'}</span>
                                    </span>
                                    <span className="rb-media-label">
                                      {item.caption
                                        ? item.caption.trim().length > 18
                                          ? `${item.caption.trim().slice(0, 18)}…`
                                          : item.caption.trim()
                                        : isReel
                                          ? 'Reel'
                                          : 'Post'}
                                    </span>
                                  </button>
                                );
                              })}
                            {mediaItems.filter(
                              (item) => commentFilter === 'all' || item.media_type === commentFilter,
                            ).length === 0 && (
                              <p className="rb-help">
                                No {commentFilter === 'all' ? 'posts or reels' : `${commentFilter}s`} found.
                              </p>
                            )}
                          </div>
                        )}
                        {mediaMissing && (
                          <p className="rb-field-error" role="alert">
                            Pick a post or reel, or choose “Any post or reel”.
                          </p>
                        )}
                      </div>
                    )}
                    {switchRow(
                      'Any word',
                      'Any word in the comment starts this automation',
                      anyCommentKeyword,
                      () => setAnyCommentKeyword((p) => !p),
                    )}
                    <p className="rb-help">
                      On: every comment gets the DM. Off: only comments with your word.
                    </p>
                  </section>
                )}

                <section className="rb-extra" aria-labelledby="rb-extra-buttons">
                  <h3 id="rb-extra-buttons">More link buttons</h3>
                  <p className="rb-help">
                    Up to 3 link buttons can sit under your DM. You have {dmButtons.length} of 3.
                  </p>
                  {dmButtons.slice(1).map((btn, i) => renderDmButtonFields(btn, i + 1))}
                  {dmButtons.length > 0 && dmButtons.length < 3 && (
                    <button
                      type="button"
                      className="rb-add-btn"
                      onClick={() =>
                        setDmButtons([...dmButtons, { type: 'web_url', title: '', url: 'https://' }])
                      }
                    >
                      <Plus size={16} aria-hidden="true" /> Add another link button ({3 - dmButtons.length} left)
                    </button>
                  )}
                  {dmButtons.length === 0 && (
                    <p className="rb-help">Add the first link button under your DM above.</p>
                  )}
                </section>

                {triggerType === 'comment' && (
                  <section className="rb-extra" aria-labelledby="rb-extra-public">
                    <h3 id="rb-extra-public" className="sr-only">Public reply</h3>
                    {switchRow(
                      <>Also reply to the comment {lockBadge(isPro, 'Pro')}</>,
                      'Also reply to the comment',
                      publicCommentReplyEnabled && isPro,
                      () => isPro && setPublicCommentReplyEnabled((p) => !p),
                      !isPro,
                    )}
                    <p className="rb-help">
                      A public reply under their comment, as well as the DM.
                    </p>
                    {publicCommentReplyEnabled && isPro && (
                      <div className="rb-public-replies">
                        <p className="rb-help">
                          Add up to 5 versions. PinGuru takes turns using them, so replies
                          do not all look the same. ({publicCommentReplyTemplates.length}/5)
                        </p>
                        {publicCommentReplyTemplates.map((reply, idx) => (
                          <div key={idx} className="rb-public-row">
                            <label className="sr-only" htmlFor={`rb-public-reply-${idx}`}>
                              Public reply version {idx + 1}
                            </label>
                            <input
                              id={`rb-public-reply-${idx}`}
                              type="text"
                              className="rb-input"
                              placeholder="e.g. Sent you a DM! Check your requests"
                              value={reply}
                              onChange={(e) => {
                                const updated = [...publicCommentReplyTemplates];
                                updated[idx] = e.target.value;
                                setPublicCommentReplyTemplates(updated);
                              }}
                            />
                            {publicCommentReplyTemplates.length > 1 && (
                              <button
                                type="button"
                                className="rb-icon-btn"
                                aria-label={`Remove public reply version ${idx + 1}`}
                                onClick={() =>
                                  setPublicCommentReplyTemplates(
                                    publicCommentReplyTemplates.filter((_, i) => i !== idx),
                                  )
                                }
                              >
                                <X size={16} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        ))}
                        {publicCommentReplyTemplates.length < 5 && (
                          <button
                            type="button"
                            className="rb-add-btn"
                            onClick={() =>
                              setPublicCommentReplyTemplates([...publicCommentReplyTemplates, ''])
                            }
                          >
                            <Plus size={16} aria-hidden="true" /> Add another version
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                )}

                <section className="rb-extra" aria-labelledby="rb-extra-follow">
                  <h3 id="rb-extra-follow" className="sr-only">Ask to follow first</h3>
                  {switchRow(
                    <>Ask them to follow first {lockBadge(isStarterOrPro, 'Starter')}</>,
                    'Ask them to follow first',
                    askFollowBeforeDm && isStarterOrPro,
                    () => isStarterOrPro && setAskFollowBeforeDm((p) => !p),
                    !isStarterOrPro,
                  )}
                  <p className="rb-help">
                    People who do not follow you yet get a friendly “follow first”
                    message, and your DM unlocks once they follow.
                  </p>
                </section>

                <section className="rb-extra" aria-labelledby="rb-extra-email">
                  <h3 id="rb-extra-email" className="sr-only">Ask for their email</h3>
                  {switchRow(
                    <>Ask for their email {lockBadge(isStarterOrPro, 'Starter')}</>,
                    'Ask for their email',
                    captureEmailEnabled && isStarterOrPro,
                    () => isStarterOrPro && setCaptureEmailEnabled((p) => !p),
                    !isStarterOrPro,
                  )}
                  <p className="rb-help">
                    PinGuru asks for their email in the DM first, saves it to your
                    People, then sends your DM.
                  </p>
                  {captureEmailEnabled && isStarterOrPro && (
                    <div className="rb-capture-fields">
                      <div>
                        <label className="rb-mini-label" htmlFor="rb-email-prompt">
                          Message asking for their email
                        </label>
                        <input
                          id="rb-email-prompt"
                          type="text"
                          className="rb-input"
                          placeholder="What's the best email address to send your link to?"
                          value={emailCapturePrompt}
                          onChange={(e) => setEmailCapturePrompt(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="rb-mini-label" htmlFor="rb-email-thanks">
                          Message after they share it
                        </label>
                        <input
                          id="rb-email-thanks"
                          type="text"
                          className="rb-input"
                          placeholder="Thanks! We've sent it to your email."
                          value={emailCaptureSuccessMessage}
                          onChange={(e) => setEmailCaptureSuccessMessage(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </section>

                <section className="rb-extra" aria-labelledby="rb-extra-delay">
                  <h3 id="rb-extra-delay">Wait before replying</h3>
                  <p className="rb-help">
                    Now: {replyDelaySeconds === 0 ? 'straight away' : `wait ${replyDelaySeconds} seconds`}.
                    A short pause can look more natural.
                  </p>
                  <div className="rb-filter-pills" role="group" aria-label="Wait before replying">
                    {[
                      { sec: 0, label: 'Straight away' },
                      { sec: 3, label: '3 seconds' },
                      { sec: 5, label: '5 seconds' },
                      { sec: 10, label: '10 seconds' },
                      { sec: 15, label: '15 seconds' },
                    ].map((opt) => (
                      <button
                        key={opt.sec}
                        type="button"
                        aria-pressed={replyDelaySeconds === opt.sec}
                        onClick={() => setReplyDelaySeconds(opt.sec)}
                        className={`rb-filter-pill ${replyDelaySeconds === opt.sec ? 'is-active' : ''}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="rb-extra" aria-labelledby="rb-extra-image">
                  <h3 id="rb-extra-image" className="sr-only">Add an image</h3>
                  {switchRow(
                    <>Add an image to the DM {lockBadge(isPro, 'Pro')}</>,
                    'Add an image to the DM',
                    showAttachmentInput && isPro,
                    () => isPro && setShowAttachmentInput((p) => !p),
                    !isPro,
                  )}
                  {showAttachmentInput && isPro && (
                    <div>
                      <label className="rb-mini-label" htmlFor="rb-image-url">Image link (https)</label>
                      <input
                        id="rb-image-url"
                        type="url"
                        className="rb-input"
                        placeholder="https://example.com/image.jpg"
                        value={dmAttachmentUrl}
                        onChange={(e) => setDmAttachmentUrl(e.target.value)}
                      />
                      <p className="rb-help">
                        A direct https link to the image sent with your DM.
                      </p>
                    </div>
                  )}
                </section>

                {showMatchMode &&
                  (triggerType === 'keyword' || (triggerType === 'comment' && !anyCommentKeyword)) && (
                    <section className="rb-extra" aria-labelledby="rb-extra-match">
                      <h3 id="rb-extra-match">
                        <Languages size={17} aria-hidden="true" /> How the word matches
                      </h3>
                      <div className="rb-option-list" role="radiogroup" aria-label="How the word matches">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={matchMode === 'standard'}
                          onClick={() => setMatchMode('standard')}
                          className={`rb-option ${matchMode === 'standard' ? 'is-active' : ''}`}
                        >
                          <span className="rb-option-title">Exact word</span>
                          <span className="rb-option-desc">Only the words you added above.</span>
                        </button>
                        {showHinglishOption && (
                          <button
                            type="button"
                            role="radio"
                            aria-checked={matchMode === 'hinglish'}
                            disabled={!isPro}
                            onClick={() => setMatchMode('hinglish')}
                            className={`rb-option ${matchMode === 'hinglish' ? 'is-active' : ''}`}
                          >
                            <span className="rb-option-title">
                              Hinglish matching {lockBadge(isPro, 'Pro')}
                            </span>
                            <span className="rb-option-desc">
                              {isPro
                                ? 'Also matches messages like “bhai link bhejo” or “price kya hai”, not just your exact word.'
                                : 'This automation uses Hinglish matching, which needs Pro. It keeps this setting unless you choose another option.'}
                            </span>
                          </button>
                        )}
                        {showMultilingualOption && (
                          <button
                            type="button"
                            role="radio"
                            aria-checked={matchMode === 'multilingual'}
                            disabled={!multilingualFlag}
                            onClick={() => setMatchMode('multilingual')}
                            className={`rb-option ${matchMode === 'multilingual' ? 'is-active' : ''}`}
                          >
                            <span className="rb-option-title">
                              Multilingual matching {lockBadge(multilingualFlag, 'Pro')}
                            </span>
                            <span className="rb-option-desc">
                              Hinglish plus Telugu, Tamil, Kannada and Malayalam.{' '}
                              {multilingualFlag
                                ? 'Matches messages like “link pampu” or “bhai link bhejo” too, in native script or Roman typing.'
                                : 'This automation uses multilingual matching, which is not available right now. It keeps this setting unless you choose another option.'}
                            </span>
                          </button>
                        )}
                      </div>
                    </section>
                  )}

                <section className="rb-extra" aria-labelledby="rb-extra-name">
                  <h3 id="rb-extra-name">Name this automation</h3>
                  <label className="sr-only" htmlFor="rb-automation-name">
                    Name this automation
                  </label>
                  <input
                    id="rb-automation-name"
                    type="text"
                    className="rb-input"
                    placeholder="Filled in from your word"
                    value={name}
                    onChange={(e) => {
                      nameTouchedRef.current = true;
                      setName(e.target.value);
                    }}
                  />
                  <p className="rb-help">
                    Only you see this name. It fills in from your word until you change it.
                  </p>
                </section>

                <section className="rb-extra rb-guide" aria-labelledby="rb-extra-guide">
                  <h3 id="rb-extra-guide">How this automation works</h3>
                  <p className="rb-help">{currentGuide.subtitle}</p>
                  <div className="rb-guide-grid">
                    {currentGuide.cards.map((item) => (
                      <div key={item.title} className="rb-guide-card">
                        <h4>{item.title}</h4>
                        <p>{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </details>
          </div>

          <PhonePreview
            triggerType={triggerType}
            template={template}
            keywords={kwInput.trim() ? [...keywords, kwInput.trim()] : keywords}
            attachmentUrl={isPro && showAttachmentInput ? dmAttachmentUrl : ''}
            attachmentType={dmAttachmentType}
            dmButtons={dmButtons}
            captureEmailEnabled={captureEmailEnabled && isStarterOrPro}
            emailCapturePrompt={emailCapturePrompt}
            emailCaptureSuccessMessage={emailCaptureSuccessMessage}
            replyDelaySeconds={replyDelaySeconds}
            publicCommentReplyEnabled={publicCommentReplyEnabled && isPro}
            publicCommentReplyTemplates={publicCommentReplyTemplates}
            askFollowBeforeDm={askFollowBeforeDm && isStarterOrPro}
            anyCommentKeyword={anyCommentKeyword}
          />
        </div>

        <div className="rb-save-bar">
          {error && (
            <p className="rb-save-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" /> {error}
            </p>
          )}
          {attempted && !canSubmit() && missingRequirements().length > 0 && (
            <p className="rb-save-missing" role="status">
              Almost there: {missingRequirements().join(', ')}.
            </p>
          )}
          <div className="rb-save-actions">
            <button type="button" onClick={handleModalClose} className="rb-btn is-plain">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="rb-btn is-main"
            >
              {loading ? (
                <>
                  <RefreshCw size={17} className="animate-spin" aria-hidden="true" />{' '}
                  {editing ? 'Saving…' : 'Turning on…'}
                </>
              ) : (
                <>
                  <Check size={17} aria-hidden="true" /> {editing ? 'Save' : 'Turn on'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
