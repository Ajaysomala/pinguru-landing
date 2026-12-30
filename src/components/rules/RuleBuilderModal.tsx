import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AlertCircle, ArrowLeft, Check, X, RefreshCw, Lock,
  Smartphone, Zap, MessageSquare, ArrowRight, Eye, EyeOff,
  Plus, Trash2, ExternalLink, Languages
} from 'lucide-react';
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

const TRIGGER_OPTIONS: { value: TriggerType; label: string; desc: string; icon: React.ReactNode }[] = [
  { value: 'keyword',       label: 'Keyword in DM',   desc: 'Someone DMs a word like “price” and gets your reply', icon: <MessageSquare size={16}/> },
  { value: 'story_mention', label: 'Story Reply',     desc: 'Someone replies to or mentions your story', icon: <Zap size={16}/> },
  { value: 'comment',       label: 'Comment on Post', desc: 'Someone comments on your post or reel, then gets a DM',   icon: <MessageSquare size={16}/> },
  { value: 'new_dm',        label: 'Any New DM',      desc: 'Every new DM gets an instant first reply',             icon: <MessageSquare size={16}/> },
];

const COMMENT_TARGET_OPTIONS = [
  { value: 'specific', label: 'Specific Post', desc: 'Select from existing posts and reels' },
  { value: 'any',      label: 'Any Post',      desc: 'Works on all posts and reels' },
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
    subtitle: 'Best for intent-based messages like pricing, delivery, or product questions.',
    cards: [
      { title: 'How to set', desc: 'Add the exact words your audience sends, then write a focused DM reply with variable inserts.' },
      { title: 'How to use', desc: 'Use this for recurring questions so replies are fast and consistent across all DMs.' },
      { title: 'When to use', desc: 'Use when users ask specific questions where one clear automated answer works well.' },
    ],
  },
  story_mention: {
    theme: 'story',
    subtitle: 'Ideal for fast follow-up when someone engages with your story content.',
    cards: [
      { title: 'How to set', desc: 'Choose Story Reply, then craft a short personalized DM that feels conversational and timely.' },
      { title: 'How to use', desc: 'Use it to move story interactions into direct conversations with a clear next step.' },
      { title: 'When to use', desc: 'Use during launches, offers, and content campaigns where story engagement is high.' },
    ],
  },
  comment: {
    theme: 'comment',
    subtitle: 'Perfect for converting post comments into private DM conversations.',
    cards: [
      { title: 'How to set', desc: 'Select Any Post or Specific Post, optionally add comment keywords, then create your DM response.' },
      { title: 'How to use', desc: 'Use comment-triggered DMs to share links, details, or offers without cluttering comment threads.' },
      { title: 'When to use', desc: 'Use when posts invite comments like LINK, PRICE, INFO, or giveaway participation.' },
    ],
  },
  new_dm: {
    theme: 'newdm',
    subtitle: 'Great for instant first response so every incoming DM gets acknowledged immediately.',
    cards: [
      { title: 'How to set', desc: 'Write a warm first-touch message and include what users should do next.' },
      { title: 'How to use', desc: 'Use as your default welcome flow before handing off to manual follow-up or another rule.' },
      { title: 'When to use', desc: 'Use when speed matters and you want every new message to receive a reliable first reply.' },
    ],
  },
};

const TEMPLATE_VARIABLES = [
  { label: 'Name', token: '{{name}}', hint: 'Customer name' },
  { label: 'Username', token: '{{username}}', hint: 'Instagram handle' },
  { label: 'Keyword', token: '{{keyword}}', hint: 'Matched phrase' },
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
  try { return JSON.stringify(err); } catch { return 'Failed to create rule'; }
}

// ── Step heading ──────────────────────────────────────────────────
const RbStepHeading: React.FC<{ step: number; title: string; desc: string }> = ({ step, title, desc }) => (
  <div className="rb-step-heading">
    <span className="rb-step-number" aria-hidden="true">{step}</span>
    <div>
      <h3 className="rb-step-title">{title}</h3>
      <p className="rb-step-desc">{desc}</p>
    </div>
  </div>
);

// ── Phone Preview ────────────────────────────────────────────────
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
}> = ({
  triggerType,
  template,
  keywords,
  attachmentUrl,
  attachmentType: _attachmentType = 'image',
  dmButtons = [],
  captureEmailEnabled = false,
  emailCapturePrompt = '',
  emailCaptureSuccessMessage = '',
  replyDelaySeconds = 0,
  publicCommentReplyEnabled = false,
  publicCommentReplyTemplates = [],
}) => {
  const preview = renderTemplate(template);
  const inboundMsg = triggerType === 'keyword'
    ? (keywords[0] ? `Hey! ${keywords[0]}` : 'Hey! price')
    : triggerType === 'comment' ? 'Commented on your post'
    : triggerType === 'story_mention' ? 'Mentioned you in their story'
    : 'Sent you a message';

  const visibleButtons = dmButtons.filter((b) => b.title && b.title.trim().length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div className="rb-preview-badge">
        <Smartphone size={11} aria-hidden="true"/> LIVE PREVIEW
      </div>
      <div style={{ width:250,background:'#0F172A',borderRadius:36,padding:'12px 10px',border:'4px solid #1E293B',boxShadow:'0 20px 50px -10px rgba(15,23,42,0.25), 0 0 0 1px rgba(15,23,42,0.1)' }}>
        <div style={{ width:56,height:5,background:'rgba(255,255,255,0.2)',borderRadius:3,margin:'0 auto 10px' }}/>
        <div style={{ background:'#F8FAFC',borderRadius:20,overflow:'hidden' }}>
          {/* Header */}
          <div style={{ background:'white',padding:'9px 12px',display:'flex',alignItems:'center',gap:8,borderBottom:'1px solid #e4e6ea' }}>
            <div style={{ width:26,height:26,borderRadius:'50%',background:'linear-gradient(135deg,#7C3AED,#DB2777)',flexShrink:0 }}/>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:'0.68rem',fontWeight:700,color:'#1c1e21',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>@yourbrand</div>
              <div style={{ fontSize:'0.58rem',color:'#10B981',fontWeight:600 }}>● PinGuru Automated</div>
            </div>
            {replyDelaySeconds > 0 && (
              <span style={{ fontSize:'0.55rem',background:'rgba(124,58,237,0.1)',color:'#7C3AED',padding:'2px 5px',borderRadius:4,fontWeight:700 }}>
                {replyDelaySeconds}s delay
              </span>
            )}
          </div>

          <div style={{ padding:'12px 10px',display:'flex',flexDirection:'column',gap:8,minHeight:240 }}>
            {/* Public Comment Reply Pill (if comment trigger) */}
            {triggerType === 'comment' && publicCommentReplyEnabled && (
              <div style={{ background:'#FFFFFF',border:'1px solid #E2E8F0',borderRadius:10,padding:'7px 9px',fontSize:'0.62rem',color:'#334155',boxShadow:'0 1px 2px rgba(0,0,0,0.04)' }}>
                <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',color:'#7C3AED',fontWeight:700,fontSize:'0.58rem',marginBottom:2 }}>
                  <span>💬 PUBLIC COMMENT REPLY</span>
                  {publicCommentReplyTemplates.length > 1 && (
                    <span style={{ color:'#059669',background:'#ECFDF5',padding:'1px 5px',borderRadius:4 }}>
                      {publicCommentReplyTemplates.length} variations
                    </span>
                  )}
                </div>
                <div style={{ fontStyle:'italic',color:'#1E293B',lineHeight:1.3 }}>
                  "{publicCommentReplyTemplates[0] || 'Thanks for your comment! Check your DM for details.'}"
                </div>
              </div>
            )}

            {/* Inbound user message */}
            <div style={{ background:'white',borderRadius:'12px 12px 12px 3px',padding:'8px 10px',fontSize:'0.68rem',color:'#1c1e21',boxShadow:'0 1px 3px rgba(0,0,0,0.08)',maxWidth:'80%',lineHeight:1.4 }}>
              {inboundMsg}
              <div style={{ fontSize:'0.55rem',color:'#65676B',marginTop:2 }}>{new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</div>
            </div>

            {triggerType && (
              <div style={{ display:'flex',alignItems:'center',gap:4,background:'rgba(124,58,237,0.08)',border:'1px solid rgba(124,58,237,0.15)',borderRadius:7,padding:'3px 8px',fontSize:'0.6rem',fontWeight:600,color:'#7C3AED',alignSelf:'center' }}>
                <Zap size={8}/> Rule triggered: {TRIGGER_OPTIONS.find(t=>t.value===triggerType)?.label}
              </div>
            )}

            {/* Lead / Email Capture Flow in DM */}
            {captureEmailEnabled && (
              <>
                <div style={{ background:'linear-gradient(135deg,#7C3AED,#DB2777)',borderRadius:'12px 12px 3px 12px',padding:'7px 9px',fontSize:'0.65rem',color:'white',maxWidth:'88%',marginLeft:'auto',lineHeight:1.35 }}>
                  {emailCapturePrompt || "What's the best email address to send your link to? 📩"}
                </div>
                <div style={{ background:'white',borderRadius:'12px 12px 12px 3px',padding:'6px 9px',fontSize:'0.65rem',color:'#1c1e21',boxShadow:'0 1px 3px rgba(0,0,0,0.08)',maxWidth:'75%',lineHeight:1.35 }}>
                  alex@example.com
                </div>
                <div style={{ background:'linear-gradient(135deg,#7C3AED,#DB2777)',borderRadius:'12px 12px 3px 12px',padding:'7px 9px',fontSize:'0.65rem',color:'white',maxWidth:'88%',marginLeft:'auto',lineHeight:1.35 }}>
                  {emailCaptureSuccessMessage || "Thanks! We've sent it to your email. 🎉"}
                </div>
              </>
            )}

            {/* Main Response DM */}
            {template ? (
              <div style={{ display:'flex',flexDirection:'column',maxWidth:'88%',marginLeft:'auto' }}>
                <div style={{ background:'linear-gradient(135deg,#7C3AED,#DB2777)',borderRadius:visibleButtons.length>0?'12px 12px 3px 3px':'12px 12px 3px 12px',padding:'8px 10px',fontSize:'0.68rem',color:'white',lineHeight:1.4,whiteSpace:'pre-wrap',wordBreak:'break-word' }}>
                  {preview}
                  {attachmentUrl && (
                    <div style={{ marginTop: 6, padding: '4px 6px', background: 'rgba(255,255,255,0.18)', borderRadius: 6, fontSize: '0.6rem', display: 'flex', alignItems: 'center', gap: 4, border: '1px solid rgba(255,255,255,0.25)' }}>
                      <span>📷</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 130 }}>Image Attachment</span>
                    </div>
                  )}
                  <div style={{ fontSize:'0.55rem',color:'rgba(255,255,255,0.6)',marginTop:2,textAlign:'right' }}>{new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})} ✓✓</div>
                </div>

                {/* Interactive DM Buttons Stack */}
                {visibleButtons.length > 0 && (
                  <div style={{ display:'flex',flexDirection:'column',gap:2,marginTop:2 }}>
                    {visibleButtons.map((btn, idx) => (
                      <div
                        key={idx}
                        style={{
                          background:'white',
                          color:'#2563EB',
                          fontWeight:700,
                          fontSize:'0.63rem',
                          padding:'6px 8px',
                          textAlign:'center',
                          borderRadius: idx === visibleButtons.length - 1 ? '3px 3px 12px 12px' : 3,
                          border:'1px solid #E2E8F0',
                          boxShadow:'0 1px 2px rgba(0,0,0,0.05)',
                          display:'flex',
                          alignItems:'center',
                          justifyContent:'center',
                          gap:4,
                          cursor:'pointer'
                        }}
                      >
                        <span style={{ overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:150 }}>{btn.title}</span>
                        <ExternalLink size={9} style={{ opacity:0.8,flexShrink:0 }}/>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ background:'rgba(0,0,0,0.04)',borderRadius:'12px 12px 3px 12px',padding:'8px 10px',fontSize:'0.67rem',color:'#94A3B8',maxWidth:'88%',marginLeft:'auto',lineHeight:1.4,fontStyle:'italic',border:'1.5px dashed #CBD5E1' }}>
                Your reply will appear here as you type...
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="rb-preview-vars">
        <div className="rb-preview-vars-title">Placeholders preview as</div>
        {Object.entries(PREVIEW_VALUES).map(([key,val])=>(
          <div key={key} className="rb-preview-var-row">
            <code>{key}</code>
            <span>→ "{val}"</span>
          </div>
        ))}
      </div>
    </div>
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
  const [step, setStep] = useState<'choose'|'details'>('choose');
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState<TriggerType|null>(null);
  const [commentTarget, setCommentTarget] = useState<(typeof COMMENT_TARGET_OPTIONS)[number]['value']>('specific');
  const [commentFilter, setCommentFilter] = useState<(typeof COMMENT_MEDIA_FILTERS)[number]['value']>('all');
  const [selectedMediaId, setSelectedMediaId] = useState<string>('');
  const [mediaItems, setMediaItems] = useState<InstagramMediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaSource, setMediaSource] = useState<string | null>(null);
  const [mediaLimit, setMediaLimit] = useState(24);
  const [anyCommentKeyword, setAnyCommentKeyword] = useState(true);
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
  const [showPreview, setShowPreview] = useState(false);
  const [matchMode, setMatchMode] = useState<'standard' | 'hinglish' | 'multilingual'>('standard');
  const [multilingualFlag, setMultilingualFlag] = useState(false);

  const rawPlan = String(user?.plan ?? 'free').toLowerCase();
  const plan = rawPlan.includes('pro') ? 'pro' : rawPlan.includes('starter') ? 'starter' : 'free';
  const isStarterOrPro = plan === 'starter' || plan === 'pro';
  const isPro = plan === 'pro';
  const kwInputRef = useRef<HTMLInputElement>(null);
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

    setShowPreview(false);
    setError('');

    if (!initialRule) {
      if (seed?.trigger_type) {
        setStep('details');
        setName(seed.name || '');
        setTriggerType(seed.trigger_type);
        setCommentTarget(seed.comment_target_type ?? 'specific');
        setCommentFilter(seed.comment_media_filter ?? 'all');
        setSelectedMediaId(seed.comment_media_id ?? '');
        setAnyCommentKeyword(seed.any_comment_keyword ?? true);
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

      setStep('choose');
      setName('');
      setTriggerType(null);
      setCommentTarget('specific');
      setCommentFilter('all');
      setSelectedMediaId('');
      setMediaItems([]);
      setMediaLimit(24);
      setAnyCommentKeyword(true);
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
    setName(initialRule.name || '');
    setTriggerType(initialRule.trigger_type);
    setCommentTarget(initialRule.comment_target_type ?? 'specific');
    setCommentFilter(initialRule.comment_media_filter ?? 'all');
    setSelectedMediaId(initialRule.comment_media_id ?? '');
    setAnyCommentKeyword(initialRule.any_comment_keyword ?? true);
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
    setStep('choose');setName('');setTriggerType(null);setCommentTarget('specific');
    setCommentFilter('all');setSelectedMediaId('');setMediaItems([]);setMediaLimit(24);
    setAnyCommentKeyword(true);setPublicCommentReplyEnabled(false);
    setPublicCommentReplyTemplate('Thanks for your comment! Check your DM for details.');
    setPublicCommentReplyTemplates(['Thanks for your comment! Check your DM for details.']);
    setDmButtons([]);
    setCaptureEmailEnabled(false);
    setEmailCapturePrompt("What's the best email address to send your link to? 📩");
    setEmailCaptureSuccessMessage("Thanks! We've sent it to your email. 🎉");
    setReplyDelaySeconds(0);
    setAskFollowBeforeDm(false);
    setDmAttachmentUrl('');setDmAttachmentType('image');setShowAttachmentInput(false);
    setKeywords([]);setKwInput('');setTemplate('');setError('');setShowPreview(false);setMatchMode('standard');
    setMediaError(null);setMediaSource(null);
  };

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
    return <span className="rb-lock-badge"><Lock size={9} aria-hidden="true" />{tier}</span>;
  };

  const canSubmit = (): boolean => {
    if (!triggerType || !template.trim()) return false;
    if (triggerType === 'keyword' && keywords.length === 0) return false;
    if (triggerType === 'comment') {
      if (!anyCommentKeyword && keywords.length === 0) return false;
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
    if (!triggerType) missing.push('choose a trigger');
    if (triggerType === 'keyword' && keywords.length === 0) missing.push('add at least one keyword');
    if (triggerType === 'comment' && !anyCommentKeyword && keywords.length === 0) missing.push('add a keyword or enable any-comment');
    if (triggerType === 'comment' && commentTarget === 'specific' && !selectedMediaId) missing.push('select a post or reel');
    if (!template.trim()) missing.push('write the DM reply message');
    return missing;
  };

  const currentGuide = RULE_GUIDES[triggerType ?? 'keyword'];

  const handleSubmit=async()=>{
    if(loading||!triggerType||!canSubmit()) return;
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

    const payload:RuleCreatePayload={
      name:name.trim()||`${TRIGGER_OPTIONS.find(t=>t.value===triggerType)?.label} Rule`,
      trigger_type:triggerType,
      keywords:triggerType==='keyword'||(triggerType==='comment'&&!anyCommentKeyword)?keywords:[],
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

  return (
    <Modal id="rule-builder-modal" open={open} onClose={handleModalClose} title={editing ? 'Edit Automation Rule' : (step==='choose'?'Create Automation Rule':'Configure Rule')} maxWidth={step==='details' ? 'max-w-5xl' : 'max-w-2xl'}>

      {/* STEP 1 */}
      {step==='choose'&&(
        <div className="rb-root rb-choose">
          <p className="rb-choose-intro">What should start this automation? Pick one — you can change it later.</p>
          <div className="rb-trigger-list">
            {TRIGGER_OPTIONS.map(opt=>(
              <button
                key={opt.value}
                type="button"
                onClick={()=>{setTriggerType(opt.value);setStep('details');}}
                className="glass glass-hover rb-trigger-option"
              >
                <div className="rb-trigger-option-icon">
                  {opt.icon}
                </div>
                <div className="rb-trigger-option-copy">
                  <div className="rb-trigger-option-title">
                    {opt.label}
                  </div>
                  <div className="rb-trigger-option-desc">
                    {opt.desc}
                  </div>
                </div>
                <ArrowRight size={16} className="rb-trigger-option-arrow" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step==='details'&&(
        <div className="rb-root">
          {/* Mobile preview toggle */}
          <div className="rb-preview-toggle-wrap">
            <button type="button" className="rb-preview-toggle-btn" onClick={()=>setShowPreview(p=>!p)}>
              {showPreview?<EyeOff size={14}/>:<Eye size={14}/>}
              {showPreview?'Hide Preview':'Show Live Preview'}
            </button>
          </div>

          {/* Mobile preview panel */}
          {showPreview&&(
            <div className="rb-preview-mobile">
              <PhonePreview
                triggerType={triggerType}
                template={template}
                keywords={keywords}
                attachmentUrl={isPro&&showAttachmentInput?dmAttachmentUrl:''}
                attachmentType={dmAttachmentType}
                dmButtons={dmButtons}
                captureEmailEnabled={captureEmailEnabled&&isStarterOrPro}
                emailCapturePrompt={emailCapturePrompt}
                emailCaptureSuccessMessage={emailCaptureSuccessMessage}
                replyDelaySeconds={replyDelaySeconds}
                publicCommentReplyEnabled={publicCommentReplyEnabled&&isPro}
                publicCommentReplyTemplates={publicCommentReplyTemplates}
              />
            </div>
          )}

          <div className="rb-layout">
            {/* Form */}
            <div className="rb-form-col">
              <button type="button" onClick={()=>setStep('choose')} className="rb-back-btn">
                <ArrowLeft size={15} aria-hidden="true"/> Change trigger
              </button>

              <div className="chip chip-active rb-trigger-pill">
                <Zap size={13} aria-hidden="true"/>{TRIGGER_OPTIONS.find(t=>t.value===triggerType)?.label}
              </div>

              <RbStepHeading step={1} title="When should this run?" desc="Name your flow and pick the keyword — the word people type to start it." />

              {/* Rule Name */}
              <div className="rb-field-shell">
                <label className="label-text rb-label" htmlFor="rb-rule-name">Name this flow</label>
                <input id="rb-rule-name" type="text" className="input-glass rb-input" placeholder="e.g. Reply to pricing inquiries" value={name} onChange={e=>setName(e.target.value)}/>
              </div>

              {/* Keywords */}
              {triggerType==='keyword'&&(
                <div className="rb-field-shell">
                  <label className="label-text rb-label">Keywords <span className="rb-label-hint">Words that start this flow. Type one and tap Add, or press Enter.</span></label>
                  <div className="keywords-input-wrapper">
                    <div className="keywords-container" onClick={()=>kwInputRef.current?.focus()}>
                      {keywords.map(kw=>(
                        <span key={kw} className="keyword-tag">
                          {kw}
                          <button
                            type="button"
                            className="keyword-tag-remove"
                            onClick={(e)=>{ e.stopPropagation(); removeKeyword(kw); }}
                            aria-label={`Remove keyword ${kw}`}
                          >
                            <X size={12}/>
                          </button>
                        </span>
                      ))}
                      <input
                        ref={kwInputRef}
                        type="text"
                        className="keywords-input"
                        placeholder={keywords.length===0?'price, buy, order...':'Add keyword...'}
                        value={kwInput}
                        onChange={handleKwChange}
                        onKeyDown={handleKwKeyDown}
                      />
                    </div>
                    <button
                      type="button"
                      className="keyword-add-btn"
                      onClick={(e)=>{ e.stopPropagation(); addKeyword(); }}
                      disabled={!kwInput.trim()}
                      aria-label="Add keyword"
                    >
                      <Plus size={15} />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Comment config */}
              {triggerType==='comment'&&(
                <div className="rb-field-shell">
                  <label className="label-text rb-label">Which posts?</label>
                  <div style={{ display:'flex',flexDirection:'column',gap:8,marginBottom:12 }}>
                    {COMMENT_TARGET_OPTIONS.map(opt=>(
                      <button key={opt.value} type="button" onClick={()=>setCommentTarget(opt.value)} className={`wizard-option ${commentTarget===opt.value?'active':''}`}>
                        <span className="wizard-option-radio"><span/></span>
                        <div><p className="wizard-option-title">{opt.label}</p><p className="wizard-option-desc">{opt.desc}</p></div>
                      </button>
                    ))}
                  </div>
                  {commentTarget==='specific'&&(
                    <div style={{ marginBottom:12 }}>
                      <div className="wizard-filter-row" style={{ marginBottom:10 }}>
                        {COMMENT_MEDIA_FILTERS.map(f=>(<button key={f.value} type="button" className={`wizard-filter-pill ${commentFilter===f.value?'active':''}`} onClick={()=>setCommentFilter(f.value)}>{f.label}</button>))}
                      </div>
                      {mediaLoading ? (
                        <div className="wizard-media-loading"><RefreshCw size={14} className="animate-spin"/> Loading Instagram posts...</div>
                      ) : (mediaError || mediaSource !== 'instagram' || mediaItems.length === 0) ? (
                        <div className="wizard-media-error-card">
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <AlertCircle size={18} className="rb-media-error-icon" aria-hidden="true" />
                            <div>
                              <p className="rb-media-error-title">
                                {mediaError || "Couldn't load your Instagram posts. Reconnect your Instagram account or try again."}
                              </p>
                              <p className="rb-media-error-sub">
                                A verified Instagram connection is required to target a specific post.
                              </p>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
                            <button
                              type="button"
                              className="wizard-media-retry-btn"
                              onClick={fetchMedia}
                            >
                              <RefreshCw size={13} />
                              <span>Retry</span>
                            </button>
                            <a
                              href="/connect"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="wizard-media-reconnect-link"
                            >
                              Reconnect Instagram <ExternalLink size={12} />
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="wizard-media-grid">
                          {mediaItems.filter(item=>commentFilter==='all'||item.media_type===commentFilter).map(item=>{
                            const thumbUrl = item.thumbnail_url || item.media_url;
                            const isReel = item.media_type === 'reel';
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={()=>setSelectedMediaId(item.id)}
                                className={`wizard-media-card ${selectedMediaId===item.id?'active':''}`}
                                title={item.caption || (isReel ? 'Reel' : 'Post')}
                              >
                                <div className="wizard-media-thumb-container">
                                  {thumbUrl ? (
                                    <img
                                      src={thumbUrl}
                                      alt={item.caption || (isReel ? 'Reel' : 'Post')}
                                      className="wizard-media-img"
                                      referrerPolicy="no-referrer"
                                      loading="lazy"
                                      onError={(e)=>{
                                        e.currentTarget.style.display = 'none';
                                        const fb = e.currentTarget.parentElement?.querySelector('.wizard-media-fallback');
                                        if (fb) (fb as HTMLElement).style.display = 'flex';
                                      }}
                                    />
                                  ) : null}
                                  <span
                                    className={`wizard-media-thumb ${item.media_type} wizard-media-fallback`}
                                    style={{ display: thumbUrl ? 'none' : 'flex' }}
                                  >
                                    {isReel ? '▶' : '▣'}
                                  </span>
                                  <span className="wizard-media-badge">
                                    {isReel ? 'Reel' : 'Post'}
                                  </span>
                                </div>
                                <span className="wizard-media-label" title={item.caption || (isReel ? 'Reel' : 'Post')}>
                                  {item.caption
                                    ? (item.caption.trim().length > 18 ? `${item.caption.trim().slice(0, 18)}...` : item.caption.trim())
                                    : (isReel ? 'Reel' : 'Post')}
                                </span>
                              </button>
                            );
                          })}
                          {mediaItems.filter(item=>commentFilter==='all'||item.media_type===commentFilter).length === 0 && (
                            <div className="rb-media-none">
                              No {commentFilter === 'all' ? 'posts or reels' : commentFilter + 's'} found.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="wizard-toggle-row compact">
                    <span>Any keyword</span>
                    <button type="button" onClick={()=>setAnyCommentKeyword(p=>!p)} className={`wizard-switch ${anyCommentKeyword?'on':''}`}><span/></button>
                  </div>
                  {!anyCommentKeyword&&(
                    <div className="keywords-input-wrapper" style={{ marginTop:10 }}>
                      <div className="keywords-container" onClick={()=>kwInputRef.current?.focus()}>
                        {keywords.map(kw=>(
                          <span key={kw} className="keyword-tag">
                            {kw}
                            <button
                              type="button"
                              className="keyword-tag-remove"
                              onClick={(e)=>{ e.stopPropagation(); removeKeyword(kw); }}
                              aria-label={`Remove keyword ${kw}`}
                            >
                              <X size={12}/>
                            </button>
                          </span>
                        ))}
                        <input
                          ref={kwInputRef}
                          type="text"
                          className="keywords-input"
                          placeholder={keywords.length===0?'Type keyword and tap Add...':'Add keyword...'}
                          value={kwInput}
                          onChange={handleKwChange}
                          onKeyDown={handleKwKeyDown}
                        />
                      </div>
                      <button
                        type="button"
                        className="keyword-add-btn"
                        onClick={(e)=>{ e.stopPropagation(); addKeyword(); }}
                        disabled={!kwInput.trim()}
                        aria-label="Add keyword"
                      >
                        <Plus size={15} />
                        <span>Add</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Keyword matching style: Hinglish (Pro, live on the
                  backend) and multilingual (only with the /plans flag) */}
              {showMatchMode && (triggerType==='keyword' || (triggerType==='comment' && !anyCommentKeyword)) && (
                <div className="rb-field-shell rb-match-mode" role="radiogroup" aria-label="Keyword matching style">
                  <p className="label-text rb-label">
                    <Languages size={14} aria-hidden="true" /> How should keywords match?
                  </p>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={matchMode==='standard'}
                    onClick={()=>setMatchMode('standard')}
                    className={`wizard-option ${matchMode==='standard'?'active':''}`}
                  >
                    <span className="wizard-option-radio"><span/></span>
                    <div>
                      <p className="wizard-option-title">Standard matching</p>
                      <p className="wizard-option-desc">Only the exact keywords you added above.</p>
                    </div>
                  </button>
                  {showHinglishOption && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={matchMode==='hinglish'}
                      disabled={!isPro}
                      onClick={()=>setMatchMode('hinglish')}
                      className={`wizard-option ${matchMode==='hinglish'?'active':''}`}
                    >
                      <span className="wizard-option-radio"><span/></span>
                      <div>
                        <p className="wizard-option-title">Hinglish matching</p>
                        <p className="wizard-option-desc">
                          {isPro
                            ? 'Also matches comments like “bhai link bhejo” or “price kya hai”, not just your exact keywords.'
                            : 'This rule uses Hinglish matching, which needs the Pro plan. It keeps this setting unless you choose another option.'}
                        </p>
                      </div>
                    </button>
                  )}
                  {showMultilingualOption && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={matchMode==='multilingual'}
                      disabled={!multilingualFlag}
                      onClick={()=>setMatchMode('multilingual')}
                      className={`wizard-option ${matchMode==='multilingual'?'active':''}`}
                    >
                      <span className="wizard-option-radio"><span/></span>
                      <div>
                        <p className="wizard-option-title">Multilingual (Hinglish + Telugu/Tamil/Kannada/Malayalam)</p>
                        <p className="wizard-option-desc">
                          {multilingualFlag
                            ? 'Matches comments like “link pampu” or “bhai link bhejo” too — in native script or Roman typing, the way your audience actually writes.'
                            : 'This rule uses multilingual matching, which is not available right now. It keeps this setting unless you choose another option.'}
                        </p>
                      </div>
                    </button>
                  )}
                </div>
              )}

              <RbStepHeading step={2} title="Your DM message" desc="This is what they receive. Watch it update live in the phone preview." />

              {/* Response Template & Interactive DM Buttons */}
              <div className="rb-field-shell rb-template-shell">
                <label className="label-text rb-label" htmlFor="rb-dm-template">DM message</label>
                <div className="rb-var-chips">
                  <span style={{ fontSize:'0.75rem',color:'var(--pgd-text2)',flexShrink:0 }}>Quick inserts</span>
                  {TEMPLATE_VARIABLES.map((variable)=>(
                    <button
                      key={variable.token}
                      type="button"
                      onClick={()=>insertVar(variable.token)}
                      className="rb-var-chip"
                      title={`Insert ${variable.token}`}
                    >
                      <span>{variable.label}</span>
                    </button>
                  ))}
                </div>
                <p style={{ fontSize:'0.75rem', color:'var(--pgd-text2)', marginBottom: 8 }}>
                  Tap a button to insert the full placeholder automatically.
                </p>
                <textarea id="rb-dm-template" ref={textareaRef} className="input-glass template-textarea" placeholder="Hi {{name}}! Thanks for reaching out. Here's what you need to know..." value={template} onChange={e=>setTemplate(e.target.value.slice(0, 1000))} rows={4} maxLength={1000}/>
                <p style={{ fontSize:'0.75rem',color:'var(--pgd-text2)',textAlign:'right',marginTop:4 }}>{template.length} / 1000</p>

                {/* Interactive DM Buttons Builder */}
                <div style={{ marginTop: 14, borderTop: '1px dashed rgba(226, 232, 240, 0.9)', paddingTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--pgd-text1)' }}>
                        Interactive DM Buttons
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--pgd-text2)' }}>
                        (Max 3 links)
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--pgd-text2)', fontWeight: 600 }}>
                      {dmButtons.length}/3 buttons
                    </span>
                  </div>
                  <p style={{ fontSize: '0.73rem', color: 'var(--pgd-text2)', marginBottom: 10 }}>
                    Add tappable link buttons under your DM — great for “Order now” or “See price”.
                  </p>

                  {dmButtons.map((btn, bIdx) => (
                    <div key={bIdx} className="rb-dm-button-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--pgd-accent-text)' }}>Button #{bIdx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setDmButtons(dmButtons.filter((_, i) => i !== bIdx))}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#DC2626', padding: '2px', minWidth: 44, minHeight: 44 }}
                          aria-label={`Delete button ${bIdx + 1}`}
                          title="Delete Button"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="rb-button-fields">
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                            <label className="rb-mini-label">Button Title</label>
                            <span style={{ fontSize: '0.65rem', color: btn.title.length >= 20 ? '#EF4444' : 'var(--pgd-text2)' }}>
                              {btn.title.length}/20
                            </span>
                          </div>
                          <input
                            type="text"
                            className="input-glass rb-input"
                            placeholder="e.g. Claim Discount"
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
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                            <label className="rb-mini-label">Website URL (HTTPS)</label>
                          </div>
                          <input
                            type="url"
                            className="input-glass rb-input"
                            placeholder="https://yourbrand.com/offer"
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
                  ))}

                  {dmButtons.length < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDmButtons([...dmButtons, { type: 'web_url', title: '', url: 'https://' }]);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: 'var(--pgd-accent-text)',
                        background: 'rgba(124, 58, 237, 0.06)',
                        border: '1px dashed rgba(124, 58, 237, 0.3)',
                        borderRadius: 8,
                        padding: '7px 14px',
                        cursor: 'pointer',
                        marginTop: 2
                      }}
                    >
                      <Plus size={14} /> Add Button ({3 - dmButtons.length} remaining)
                    </button>
                  )}
                </div>
              </div>

              {/* Multi-Comment Rotation Pool (Anti-Spam) */}
              {triggerType==='comment'&&(
                <div className="rb-field-shell" style={{ marginBottom:14 }}>
                  <div className="wizard-toggle-row compact">
                    <span className="wizard-toggle-label">Also reply publicly under the comment {lockBadge(isPro,'pro')}</span>
                    <button type="button" role="switch" aria-checked={publicCommentReplyEnabled} aria-label="Public comment reply" onClick={()=>isPro&&setPublicCommentReplyEnabled(p=>!p)} className={`wizard-switch ${publicCommentReplyEnabled?'on':''}`} disabled={!isPro}><span/></button>
                  </div>
                  {publicCommentReplyEnabled&&(
                    <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--pgd-text2)' }}>
                          Reply Variations (Anti-Spam Rotation Pool)
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--pgd-text2)' }}>
                          {publicCommentReplyTemplates.length}/5 variations
                        </span>
                      </div>
                      <p style={{ fontSize: '0.73rem', color: 'var(--pgd-text2)', margin: 0 }}>
                        PinGuru rotates through these versions so every commenter gets a slightly different reply — that keeps Instagram from flagging you as spam.
                      </p>

                      {publicCommentReplyTemplates.map((reply, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--pgd-accent-text)', width: 22, textAlign: 'center' }}>
                            #{idx + 1}
                          </span>
                          <input
                            type="text"
                            className="input-glass rb-input"
                            placeholder="e.g. Sent you a DM! Check your requests 📩"
                            value={reply}
                            onChange={(e) => {
                              const updated = [...publicCommentReplyTemplates];
                              updated[idx] = e.target.value;
                              setPublicCommentReplyTemplates(updated);
                            }}
                            style={{ flex: 1 }}
                          />
                          {publicCommentReplyTemplates.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPublicCommentReplyTemplates(publicCommentReplyTemplates.filter((_, i) => i !== idx));
                              }}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: '6px' }}
                              title="Remove variation"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}

                      {publicCommentReplyTemplates.length < 5 && (
                        <button
                          type="button"
                          onClick={() => {
                            setPublicCommentReplyTemplates([...publicCommentReplyTemplates, '']);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--pgd-accent-text)',
                            background: 'rgba(124, 58, 237, 0.06)',
                            border: '1px dashed rgba(124, 58, 237, 0.3)',
                            borderRadius: 8,
                            padding: '6px 12px',
                            cursor: 'pointer',
                            alignSelf: 'flex-start',
                            marginTop: 2,
                          }}
                        >
                          <Plus size={13} /> Add Reply Variation
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <RbStepHeading step={3} title="Options" desc="Optional extras. Everything here can stay off and the flow still works." />

              {/* Toggles */}
              <div className="rb-field-shell rb-options-shell">
                {/* Ask to follow */}
                <div>
                  <div className="wizard-toggle-row compact">
                    <span className="wizard-toggle-label">Ask to follow before sending the DM {lockBadge(isStarterOrPro,'starter')}</span>
                    <button type="button" onClick={()=>isStarterOrPro&&setAskFollowBeforeDm(p=>!p)} className={`wizard-switch ${askFollowBeforeDm?'on':''}`} disabled={!isStarterOrPro} role="switch" aria-checked={askFollowBeforeDm} aria-label="Ask to follow before sending the DM"><span/></button>
                  </div>
                  <p className="help-text rb-toggle-help">
                    People who don&apos;t follow you yet get a friendly “follow first” message,
                    and your DM unlocks once they follow. Great for growing followers from reels.
                  </p>
                </div>

                {/* In-DM Lead / Email Capture Toggle */}
                <div style={{ borderTop: '1px solid rgba(226,232,240,0.8)', paddingTop: 10 }}>
                  <div className="wizard-toggle-row compact">
                    <span className="wizard-toggle-label">Collect email before sending your link {lockBadge(isStarterOrPro,'starter')}</span>
                    <button
                      type="button"
                      onClick={() => isStarterOrPro && setCaptureEmailEnabled(p => !p)}
                      className={`wizard-switch ${captureEmailEnabled && isStarterOrPro ? 'on' : ''}`}
                      disabled={!isStarterOrPro}
                      role="switch" aria-checked={captureEmailEnabled} aria-label="Capture email before DM"
                    >
                      <span />
                    </button>
                  </div>
                  <p style={{ fontSize: '0.72rem', color: 'var(--pgd-text2)', marginTop: 3 }}>
                    PinGuru asks for their email inside the DM first, saves it to your Contacts, then sends your link or offer.
                  </p>

                  {captureEmailEnabled && isStarterOrPro && (
                    <div className="rb-capture-fields">
                      <div>
                        <label className="rb-mini-label">
                          Email Capture Prompt
                        </label>
                        <input
                          type="text"
                          className="input-glass rb-input"
                          placeholder="What's the best email address to send your link to? 📩"
                          value={emailCapturePrompt}
                          onChange={(e) => setEmailCapturePrompt(e.target.value)}
                          
                        />
                      </div>
                      <div>
                        <label className="rb-mini-label">
                          Thank You / Confirmation Message
                        </label>
                        <input
                          type="text"
                          className="input-glass rb-input"
                          placeholder="Thanks! We've sent it to your email. 🎉"
                          value={emailCaptureSuccessMessage}
                          onChange={(e) => setEmailCaptureSuccessMessage(e.target.value)}
                          
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Reply Delay Selector */}
                <div style={{ borderTop: '1px solid rgba(226,232,240,0.8)', paddingTop: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span className="wizard-toggle-label">Wait before replying</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--pgd-accent-text)' }}>
                      {replyDelaySeconds === 0 ? '0s (Instant)' : `${replyDelaySeconds}s delay`}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }} role="group" aria-label="Reply delay">
                    {[
                      { sec: 0, label: '0s (Instant)' },
                      { sec: 3, label: '3s (Safe)' },
                      { sec: 5, label: '5s (Natural)' },
                      { sec: 10, label: '10s (High Safety)' },
                      { sec: 15, label: '15s (Max)' },
                    ].map((opt) => (
                      <button
                        key={opt.sec}
                        type="button"
                        aria-pressed={replyDelaySeconds === opt.sec}
                        onClick={() => setReplyDelaySeconds(opt.sec)}
                        className={`chip rb-delay-btn ${replyDelaySeconds === opt.sec ? 'chip-active' : ''}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p style={{ fontSize: '0.72rem', color: 'var(--pgd-text2)', marginTop: 6 }}>
                    A short, human-like pause keeps Instagram from treating instant replies as spam.
                  </p>
                </div>

                {/* Media Attachment */}
                <div style={{ borderTop: '1px solid rgba(226,232,240,0.8)', paddingTop: 10 }}>
                  <div className="wizard-toggle-row compact">
                    <span className="wizard-toggle-label">Attach an image to the DM {lockBadge(isPro,'pro')}</span>
                    <button
                      type="button"
                      onClick={() => isPro && setShowAttachmentInput(p => !p)}
                      className={`wizard-switch ${showAttachmentInput && isPro ? 'on' : ''}`}
                      disabled={!isPro}
                      role="switch" aria-checked={showAttachmentInput && isPro} aria-label="Media attachment"
                    >
                      <span />
                    </button>
                  </div>

                  {showAttachmentInput && isPro && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div>
                        <label className="label-text rb-label" style={{ marginBottom: 6, fontSize: '0.78rem' }}>Image URL</label>
                        <input
                          type="url"
                          className="input-glass rb-input"
                          placeholder="https://example.com/assets/image.jpg"
                          value={dmAttachmentUrl}
                          onChange={(e) => setDmAttachmentUrl(e.target.value)}
                        />
                        <p style={{ fontSize: '0.72rem', color: 'var(--pgd-text2)', marginTop: 4 }}>
                          Direct HTTPS image link attached to the automated DM. Meta's Instagram API only supports image attachments for comment replies.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className={`rb-guide-shell rb-guide-${currentGuide.theme}`} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 12, background: 'linear-gradient(135deg, rgba(124,58,237,0.1), rgba(219,39,119,0.08))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pgd-accent-text)' }}>
                    <Zap size={15} />
                  </div>
                  <div>
                    <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--pgd-text1)' }}>How this rule works</p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--pgd-text2)' }}>{currentGuide.subtitle}</p>
                  </div>
                </div>
                <div className="rb-guide-grid">
                  {currentGuide.cards.map((item) => (
                    <div key={item.title} className="rb-guide-card">
                      <p className="rb-guide-card-title">{item.title}</p>
                      <p className="rb-guide-card-desc">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Desktop preview */}
            <div className="rb-preview-col">
              <PhonePreview
                triggerType={triggerType}
                template={template}
                keywords={keywords}
                attachmentUrl={isPro&&showAttachmentInput?dmAttachmentUrl:''}
                attachmentType={dmAttachmentType}
                dmButtons={dmButtons}
                captureEmailEnabled={captureEmailEnabled&&isStarterOrPro}
                emailCapturePrompt={emailCapturePrompt}
                emailCaptureSuccessMessage={emailCaptureSuccessMessage}
                replyDelaySeconds={replyDelaySeconds}
                publicCommentReplyEnabled={publicCommentReplyEnabled&&isPro}
                publicCommentReplyTemplates={publicCommentReplyTemplates}
              />
            </div>
          </div>
          {/* Sticky save bar */}
          <div className="glass-strong rb-save-bar">
            {error&&(
              <div className="rb-save-error">
                <AlertCircle size={16} aria-hidden="true"/>
                <p role="alert">{error}</p>
              </div>
            )}

            {!canSubmit() && missingRequirements().length > 0 && (
              <p className="rb-save-missing" role="status">
                Almost there — to {editing ? 'save' : 'create'} this flow: {missingRequirements().join(', ')}.
              </p>
            )}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || !canSubmit()}
              className={`neon-btn rb-submit-btn ${canSubmit() ? '' : 'is-disabled'}`}
            >
              {loading ? (
                <><RefreshCw size={16} className="animate-spin"/> {editing ? 'Saving...' : 'Creating rule...'}</>
              ) : (
                <><Check size={16} aria-hidden="true"/> {editing ? 'Save changes' : 'Create automation'}</>
              )}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

