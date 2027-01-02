import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, AlertTriangle, Upload, X, Home } from 'lucide-react';
import { submitRefundRequest } from '../lib/api';
import { SUPPORT_EMAIL } from '../lib/links';
import '../styles/landing.css';
import '../styles/legal.css';

const RefundPage: React.FC = () => {
  const [reason, setReason]       = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [loading, setLoading]     = useState(false);
  const [success, setSuccess]     = useState('');
  const [error, setError]         = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (incoming: File[]) => {
    const valid = incoming.filter((f) => f.type.startsWith('image/') && f.size <= 10 * 1024 * 1024);
    if (valid.length !== incoming.length) {
      setError('Only image files up to 10MB each can be attached.');
    }
    setScreenshots((prev) => [...prev, ...valid].slice(0, 5));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files || []));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    addFiles(Array.from(e.dataTransfer.files || []));
  };

  const removeScreenshot = (index: number) => {
    setScreenshots(screenshots.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (loading) return;
    if (!reason.trim()) { setError('Please describe your reason for refund.'); return; }
    setLoading(true); setError(''); setSuccess('');
    try {
      const formData = new FormData();
      formData.append('reason', reason.trim());
      if (paymentId.trim()) formData.append('payment_id', paymentId.trim());
      screenshots.forEach((file, idx) => formData.append(`screenshot_${idx}`, file));

      const data = await submitRefundRequest(formData);
      setSuccess(data.message);
      setReason(''); setPaymentId(''); setScreenshots([]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="refund-page">
      <div className="refund-shell">
        <Link to="/billing" className="refund-back">
          <ArrowLeft size={15} aria-hidden="true" /> Back to plan and billing
        </Link>

        <div className="glass refund-card">
          <div className="refund-head">
            <span className="refund-head-icon" aria-hidden="true"><Home size={19} /></span>
            <div>
              <h1>Ask for a refund</h1>
              <p>We review every request within 5 business days.</p>
            </div>
          </div>

          <div className="refund-body">
            <div className="refund-policy-note">
              <p><AlertTriangle size={15} aria-hidden="true" /> Refund policy</p>
              <ul>
                <li>Refunds eligible within <strong>7 days</strong> of payment if service was not used.</li>
                <li>No refunds for partial months or after automation rules have been triggered.</li>
                <li>Refunds processed back to original payment method within 5–7 business days after approval.</li>
              </ul>
            </div>

            {success && (
              <div className="refund-alert refund-alert-success" role="status">
                <CheckCircle size={17} aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            {error && (
              <div className="refund-alert refund-alert-error" role="alert">
                <AlertTriangle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="refund-field">
              <label htmlFor="refund-payment-id">
                Razorpay payment ID <span>(optional)</span>
              </label>
              <input
                id="refund-payment-id"
                type="text"
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                placeholder="pay_xxxxx (find in your email receipt)"
                className="input-glass refund-input"
                autoComplete="off"
              />
            </div>

            <div className="refund-field">
              <label htmlFor="refund-reason">
                Reason for refund <span className="refund-required" aria-hidden="true">*</span>
              </label>
              <textarea
                id="refund-reason"
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Please describe why you are requesting a refund..."
                rows={4}
                className="input-glass refund-input"
                aria-describedby="refund-reason-count"
                required
              />
              <p className="refund-count" id="refund-reason-count">{reason.length}/500</p>
            </div>

            <div className="refund-field">
              <label id="refund-screenshots-label">
                Payment screenshots <span>(optional)</span>
              </label>
              <button
                type="button"
                aria-labelledby="refund-screenshots-label"
                className="refund-upload"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                <Upload size={26} aria-hidden="true" />
                <strong>Click to upload</strong>
                <span>or drag and drop PNG, JPG up to 10MB each (max 5)</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                className="lp-sr-only"
                aria-label="Choose payment screenshots"
                tabIndex={-1}
              />
              {screenshots.length > 0 && (
                <div className="refund-files">
                  <p>{screenshots.length} file(s) selected</p>
                  <div className="refund-file-list">
                    {screenshots.map((file, idx) => (
                      <span key={`${file.name}-${idx}`} className="refund-file">
                        <span>{file.name}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => removeScreenshot(idx)}
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || !reason.trim()}
              className="neon-btn lp-btn-primary refund-submit"
            >
              {loading ? 'Submitting…' : 'Submit refund request'}
            </button>

            <p className="refund-questions">
              Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            </p>
          </div>
        </div>

        <div className="glass refund-card refund-detail">
          <h2>Full refund policy</h2>
          <p><strong>Eligibility:</strong> You may request a refund within 7 calendar days of your subscription payment if you have not used any DM automation features (no rules triggered, no DMs sent).</p>
          <p><strong>Non-refundable cases:</strong> Refunds will not be issued if automation rules have been active and DMs have been sent during the billing period, or if the request is made after 7 days from payment.</p>
          <p><strong>Process:</strong> Submit this form with your payment ID. Our team reviews within 5 business days. Approved refunds are returned to your original Razorpay/UPI/card within 5–7 additional business days.</p>
          <p><strong>Cancellation:</strong> You can cancel your subscription anytime from Billing settings. Cancellation stops future charges but does not automatically trigger a refund for the current period.</p>
          <p><strong>Contact:</strong> For urgent billing issues email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with subject &quot;Refund Request&quot;.</p>
          <p>Read the public <Link to="/refund-policy">Refund Policy</Link> for the full terms.</p>
        </div>
      </div>
    </div>
  );
};

export default RefundPage;
