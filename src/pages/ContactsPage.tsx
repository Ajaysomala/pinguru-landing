import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Mail,
  Users,
  AlertCircle,
} from 'lucide-react';
import { getContacts, getContactStats, exportContactsCsv } from '../lib/api';
import { useAuth } from '../App';
import { fetchPlanFlags } from '../components/automations/featureApi';
import { WhatsAppLeads } from '../components/automations/WhatsAppLeads';
import '../styles/contacts.css';

interface Contact {
  id: string;
  ig_user_id: string;
  ig_username?: string;
  display_name?: string;
  trigger_type?: string;
  dm_count: number;
  first_seen_at: string;
  last_seen_at: string;
  captured_email?: string | null;
  email?: string | null;
}

interface ContactStats {
  total: number;
  limit: number | null;
}

const TRIGGER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'keyword', label: 'Keyword DM' },
  { id: 'comment', label: 'Comment' },
  { id: 'story_mention', label: 'Story reply' },
  { id: 'new_dm', label: 'New DM' },
];

const ContactsPage: React.FC = () => {
  const { user: authUser } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [stats, setStats] = useState<ContactStats | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [triggerFilter, setTriggerFilter] = useState('all');
  const [isExporting, setIsExporting] = useState(false);
  const [whatsappAvailable, setWhatsappAvailable] = useState(false);

  const LIMIT = 20;

  const [loadError, setLoadError] = useState<string | null>(null);
  const loadSeq = React.useRef(0);
  const load = useCallback(async (p: number) => {
    const seq = ++loadSeq.current;
    setLoading(true);
    setLoadError(null);
    try {
      const [data, s] = await Promise.all([getContacts(p), getContactStats()]);
      if (seq !== loadSeq.current) return; // stale page response
      setContacts(Array.isArray(data.contacts) ? data.contacts : []);
      setTotal(data.total);
      setStats(s);
    } catch (err: unknown) {
      if (seq !== loadSeq.current) return;
      setLoadError(err instanceof Error ? err.message : 'Failed to load contacts. Please try again.');
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  // WhatsApp handoff (backend PR #9): show only when /plans says the
  // user's plan includes it. No flag = no section, no errors.
  const plan = authUser?.plan ?? 'free';
  useEffect(() => {
    let cancelled = false;
    fetchPlanFlags(plan).then((flags) => {
      if (!cancelled) setWhatsappAvailable(flags.whatsappHandoff);
    });
    return () => { cancelled = true; };
  }, [plan]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await exportContactsCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pinguru_contacts.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Failed to export contacts CSV');
    } finally {
      setIsExporting(false);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  const handlePage = (p: number) => {
    setPage(p);
    load(p);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const triggerLabel = (t?: string) => {
    if (!t) return '—';
    const known: Record<string, string> = {
      keyword: 'Keyword DM',
      comment: 'Comment',
      post_comment: 'Comment',
      story_mention: 'Story reply',
      story_reply: 'Story reply',
      new_dm: 'New DM',
    };
    return known[t] ?? t.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const recentCutoff = Date.now() - (7 * 24 * 60 * 60 * 1000);
  const newThisWeek = contacts.filter((c) => new Date(c.first_seen_at).getTime() >= recentCutoff).length;
  const totalDmsToContacts = contacts.reduce((sum, c) => sum + (c.dm_count ?? 0), 0);
  const emailsOnPage = contacts.filter((c) => c.captured_email || c.email).length;

  const filteredContacts = contacts.filter((contact) => {
    const searchText = `${contact.ig_username ?? ''} ${contact.ig_user_id ?? ''} ${contact.display_name ?? ''} ${contact.captured_email ?? ''} ${contact.email ?? ''}`.toLowerCase();
    const matchesSearch = !search || searchText.includes(search.toLowerCase());
    const matchesTrigger = triggerFilter === 'all' || (contact.trigger_type ?? '') === triggerFilter;
    return matchesSearch && matchesTrigger;
  });

  const initialsFrom = (c: Contact) => {
    const seed = c.ig_username || c.display_name || c.ig_user_id || 'C';
    return seed.slice(0, 2).toUpperCase();
  };

  const hasFilters = Boolean(search) || triggerFilter !== 'all';

  return (
    <div className="contacts-page">
      <div className="contacts-header">
        <div>
          <h1 className="page-title contacts-title">
            <span className="contacts-title-icon"><Users size={20} aria-hidden="true" /></span>
            Contacts
          </h1>
          <p className="page-subtitle">
            Everyone your automations have talked to — your leads, in one place.
          </p>
        </div>
        <span className="chip contacts-plan-chip">
          {stats
            ? `${stats.total} total · ${stats.limit ?? 'unlimited'} on ${plan} plan`
            : 'Loading totals…'}
        </span>
      </div>

      {/* Stats — page-level numbers are labelled as such */}
      <div className="contacts-stats">
        <div className="stat-card contacts-stat">
          <p className="contacts-stat-value">{stats ? stats.total : '—'}</p>
          <p className="contacts-stat-label">Total contacts</p>
        </div>
        <div className="stat-card contacts-stat">
          <p className="contacts-stat-value">{newThisWeek}</p>
          <p className="contacts-stat-label">New in last 7 days (this page)</p>
        </div>
        <div className="stat-card contacts-stat">
          <p className="contacts-stat-value">{totalDmsToContacts}</p>
          <p className="contacts-stat-label">DMs received (this page)</p>
        </div>
        <div className="stat-card contacts-stat">
          <p className="contacts-stat-value">{emailsOnPage}</p>
          <p className="contacts-stat-label">Emails collected (this page)</p>
        </div>
      </div>

      {whatsappAvailable && (
        <WhatsAppLeads onUnavailable={() => setWhatsappAvailable(false)} />
      )}

      {/* Search / filter / export */}
      <div className="glass contacts-filter-bar">
        <div className="contacts-search">
          <Search size={16} aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass contacts-search-input"
            aria-label="Filter contacts on this page"
            placeholder="Filter this page by username or email…"
            type="search"
          />
        </div>
        <div className="contacts-filter-pills" role="group" aria-label="Filter by how they found you">
          {TRIGGER_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={triggerFilter === f.id}
              onClick={() => setTriggerFilter(f.id)}
              className={`chip contacts-filter-chip ${triggerFilter === f.id ? 'chip-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={isExporting}
          className="ghost-btn contacts-export-btn"
          title="Download all contacts as a CSV file"
        >
          {isExporting
            ? <RefreshCw size={15} className="animate-spin" aria-hidden="true" />
            : <Download size={15} aria-hidden="true" />}
          <span>{isExporting ? 'Exporting…' : 'Export CSV'}</span>
        </button>
      </div>
      <p className="help-text contacts-filter-note">
        Search and filters apply to the {LIMIT} contacts on this page. Export downloads everyone.
      </p>

      {/* Table (cards on mobile) */}
      <section className="glass contacts-table-wrap" aria-label="Your contacts">
        <table className="contacts-table">
          <thead>
            <tr>
              <th scope="col">Contact</th>
              <th scope="col">Email collected</th>
              <th scope="col">Found you via</th>
              <th scope="col">DMs</th>
              <th scope="col">Last seen</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <tr key={i} className="contacts-skeleton-row" aria-hidden="true">
                  <td colSpan={5}><div className="skeleton contacts-skeleton-line" /></td>
                </tr>
              ))
            ) : loadError ? (
              <tr>
                <td colSpan={5}>
                  <div className="contacts-empty" role="alert">
                    <AlertCircle size={28} aria-hidden="true" />
                    <p>{loadError}</p>
                    <button type="button" onClick={() => load(page)} className="neon-btn contacts-retry-btn">
                      Try again
                    </button>
                  </div>
                </td>
              </tr>
            ) : filteredContacts.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="empty-state contacts-empty">
                    <p><strong>{hasFilters ? 'No contacts match on this page' : 'No contacts yet'}</strong></p>
                    <p>
                      {hasFilters
                        ? 'Try a different search, or clear the filters.'
                        : 'When someone comments your keyword or DMs you, they will appear here automatically.'}
                    </p>
                    {hasFilters && (
                      <button
                        type="button"
                        className="ghost-btn contacts-clear-btn"
                        onClick={() => { setSearch(''); setTriggerFilter('all'); }}
                      >
                        Clear search &amp; filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filteredContacts.map((contact) => (
                <tr key={contact.id}>
                  <td data-label="Contact">
                    <div className="contacts-contact-cell">
                      <div className="contacts-avatar" aria-hidden="true">{initialsFrom(contact)}</div>
                      <div className="contacts-contact-copy">
                        <p className="contacts-name">@{contact.ig_username || contact.ig_user_id}</p>
                        {contact.display_name && <p className="contacts-id">{contact.display_name}</p>}
                      </div>
                    </div>
                  </td>
                  <td data-label="Email collected">
                    {contact.captured_email || contact.email ? (
                      <span className="chip contacts-email-chip">
                        <Mail size={12} aria-hidden="true" />
                        {contact.captured_email || contact.email}
                      </span>
                    ) : (
                      <span className="contacts-none">Not collected</span>
                    )}
                  </td>
                  <td data-label="Found you via">
                    <span className="chip">{triggerLabel(contact.trigger_type)}</span>
                  </td>
                  <td data-label="DMs" className="contacts-num">{contact.dm_count}</td>
                  <td data-label="Last seen">{formatDate(contact.last_seen_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {loading && <p className="sr-only" role="status">Loading contacts…</p>}
      </section>

      {totalPages > 1 && (
        <div className="contacts-pagination">
          <p>Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}</p>
          <div className="contacts-pagination-btns">
            <button
              type="button"
              aria-label="Previous page"
              className="ghost-btn contacts-page-btn"
              onClick={() => handlePage(page - 1)}
              disabled={page === 1 || loading}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span className="contacts-page-indicator">Page {page} of {totalPages}</span>
            <button
              type="button"
              aria-label="Next page"
              className="ghost-btn contacts-page-btn"
              onClick={() => handlePage(page + 1)}
              disabled={page === totalPages || loading}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactsPage;
