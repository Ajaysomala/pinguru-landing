import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, AlertTriangle, Save, User, BriefcaseBusiness, Sparkles, Camera, RefreshCw } from 'lucide-react';
import { getProfile, updateProfile } from '../lib/api';
import { BUSINESS_CATEGORIES } from '../lib/types';
import type { User as UserType } from '../lib/types';
import { useAuth } from '../App';
import '../styles/settings.css';
import { storage } from '../lib/storage';

const SettingsProfileEditPage: React.FC = () => {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();

  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [category, setCategory] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(() => {
    return authUser?.avatar_url || storage.get('pinguru_user_avatar') || null;
  });

  const splitDisplayName = (name?: string) => {
    if (!name) return { first: '', last: '' };
    const parts = name.trim().split(/\s+/);
    return {
      first: parts[0] ?? '',
      last: parts.slice(1).join(' '),
    };
  };

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      try {
        const profile = await getProfile();
        if (!mounted || !profile) return;
        setUser(profile);
        const displayNameParts = splitDisplayName(profile.display_name);
        setFirstName(profile.first_name ?? displayNameParts.first);
        setLastName(profile.last_name ?? displayNameParts.last);
        setCategory(profile.business_category ?? '');
      } catch {
        if (!mounted) return;
        if (authUser) {
          setUser(authUser);
          const displayNameParts = splitDisplayName(authUser.display_name);
          setFirstName(authUser.first_name ?? displayNameParts.first);
          setLastName(authUser.last_name ?? displayNameParts.last);
          setCategory(authUser.business_category ?? '');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      mounted = false;
    };
  }, [authUser]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile image must be less than 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setAvatarPreview(result);
      const saved = storage.set('pinguru_user_avatar', result);
      window.dispatchEvent(new Event('pinguru_avatar_updated'));
      if (saved) {
        setSuccess('Profile photo saved on this device. It is not synced to your account yet.');
      } else {
        setError('Photo is too large to save in this browser. Try a smaller image.');
      }
    };
    reader.onerror = () => setError('Could not read that image. Please try another file.');
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview(null);
    storage.remove('pinguru_user_avatar');
    window.dispatchEvent(new Event('pinguru_avatar_updated'));
    setSuccess('Profile photo removed.');
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const updated = await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        business_category: category,
      });
      setUser(updated);
      setSuccess('Profile updated successfully. Redirecting to settings...');
      setTimeout(() => navigate('/settings'), 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="settings-edit-page" role="status" aria-label="Loading your profile">
        <div className="skeleton settings-edit-skeleton" />
        <div className="skeleton settings-edit-skeleton tall" />
      </div>
    );
  }

  const initialFirst = firstName?.[0] || (user?.display_name ? user.display_name[0] : 'P');
  const initialLast = lastName?.[0] || 'G';

  return (
    <div className="settings-edit-page">
      <section className="glass settings-edit-hero">
        <Link to="/settings" className="settings-back-link">
          <ArrowLeft size={14} />
          Back to Settings
        </Link>
        <p className="settings-edit-kicker"><Sparkles size={12} aria-hidden="true" /> Profile</p>
        <h1 className="page-title settings-edit-title">Edit profile</h1>
        <p className="page-subtitle">Update your name and business category so your account stays accurate.</p>
      </section>

      {error && (
        <div className="settings-edit-alert is-error" role="alert">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="settings-edit-alert is-success" role="status">
          <CheckCircle size={15} aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <div className="glass settings-edit-shell">
        <div className="settings-card-head">
          <div className="flex items-center gap-2">
            <User size={16} aria-hidden="true" />
            <h2 className="settings-edit-section-title">Profile details</h2>
          </div>
          <p>This information appears throughout your dashboard.</p>
        </div>

        <div className="settings-edit-body">
          {/* Profile Photo Upload & Preview Section */}
          <div className="settings-edit-avatar-row">
            <div className="settings-edit-avatar-wrap">
              <div className="settings-edit-avatar">
                {avatarPreview ? (
                  <img src={avatarPreview} alt={user?.display_name || 'Your profile photo'} />
                ) : (
                  <span aria-hidden="true">
                    {initialFirst}{initialLast}
                  </span>
                )}
              </div>
            </div>

            <div className="settings-edit-avatar-copy">
              <h3 className="settings-edit-avatar-title">Profile photo</h3>
              <p className="help-text">Upload a JPG, PNG or WebP photo under 2MB. Heads up: the photo is saved on this device only for now — it is not synced to your account yet.</p>
              <div className="settings-edit-avatar-actions">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleAvatarChange} 
                  accept="image/*" 
                  className="hidden" 
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="neon-btn settings-small-btn is-primary"
                >
                  <Camera size={14} aria-hidden="true" />
                  <span>Upload new photo</span>
                </button>
                {avatarPreview && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="ghost-btn settings-small-btn"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="settings-summary-grid">
            <div className="settings-summary-card">
              <div>
                <p className="settings-summary-label">Email address</p>
                <p className="settings-summary-value">{user?.email}</p>
              </div>
            </div>
            <div className="settings-summary-card">
              <div>
                <p className="settings-summary-label">Instagram</p>
                <p className="settings-summary-value is-accent">
                  {user?.instagram_connected ? (user.instagram_username ? `@${user.instagram_username}` : 'Connected') : 'Not connected'}
                </p>
              </div>
            </div>
          </div>

          <div className="settings-edit-grid">
            <div>
              <label className="label-text settings-field-label" htmlFor="profile-first-name">First name</label>
              <input
                type="text"
                className="input-glass settings-field-input"
                id="profile-first-name" autoComplete="given-name" value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
              />
            </div>
            <div>
              <label className="label-text settings-field-label" htmlFor="profile-last-name">Last name</label>
              <input
                type="text"
                className="input-glass settings-field-input"
                id="profile-last-name" autoComplete="family-name" value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
              />
            </div>
          </div>

          <div>
            <label className="label-text settings-field-label" htmlFor="profile-category">
              <BriefcaseBusiness size={14} aria-hidden="true" />
              Business category
            </label>
            <select id="profile-category" aria-label="Business category" className="input-glass settings-field-input settings-field-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Select category...</option>
              {BUSINESS_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="glass-strong settings-edit-actions">
            <button type="button" className="ghost-btn settings-edit-cancel" onClick={() => navigate('/settings')} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="neon-btn settings-edit-save" onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <RefreshCw size={15} className="animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                <>
                  <Save size={15} aria-hidden="true" />
                  Save profile
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsProfileEditPage;
