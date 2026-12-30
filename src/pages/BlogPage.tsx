import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight, Clock, Search, BookOpen, Tag, ChevronRight,
  Instagram, BarChart2, ShieldCheck, Sparkles, TrendingUp, Menu, X,
} from 'lucide-react';
import { SEO, SITE_NAME, SITE_URL } from '../components/SEO';
import { BuiltByCard } from '../components/BuiltByCard';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { SOCIAL_LINKS } from '../lib/links';
import '../styles/landing.css';

const CATEGORIES = ['All', 'Tutorial', 'Strategy', 'Compliance', 'Case Study', 'Product'];

const TAG_TONE: Record<string, string> = {
  Tutorial: 'blog-thumb-violet',
  Strategy: 'blog-thumb-cyan',
  Compliance: 'blog-thumb-amber',
  'Case Study': 'blog-thumb-pink',
  Product: 'blog-thumb-pink',
};

const PostIcon: React.FC<{ slug: string; size?: number }> = ({ slug, size = 34 }) => {
  const props = { size, 'aria-hidden': true } as const;
  switch (slug) {
    case 'first-automation': return <Instagram {...props} />;
    case 'dm-funnel-strategy': return <TrendingUp {...props} />;
    case 'meta-policy-guide': return <ShieldCheck {...props} />;
    case 'keyword-triggers-deep-dive': return <Sparkles {...props} />;
    case 'story-mention-automation': return <Sparkles {...props} />;
    case 'analytics-guide': return <BarChart2 {...props} />;
    default: return <BookOpen {...props} />;
  }
};

const POSTS = [
  {
    slug: 'first-automation',
    tag: 'Tutorial',
    tagColor: '#7C3AED',
    tagBg: '#EDE9FE',
    emoji: '📱',
    bg: 'linear-gradient(135deg, #EDE9FE, #DDD6FE)',
    title: 'How to set up your first Instagram DM automation in 5 minutes',
    excerpt: 'A step-by-step walkthrough for creators who want instant DM responses without any coding. We cover trigger types, template variables, and going live.',
    body: [
      'Your first automation should be simple enough to launch confidently and useful enough to prove the channel. Start with one clear intent, such as sending a product link when someone comments a keyword or replying with a lead magnet when a follower DMs "guide". This keeps testing focused and makes it easy to understand what happened after the rule goes live.',
      'Inside PinGuru, create a new rule, choose the trigger that matches the behavior you want, and write a response that sounds like your brand. The best first templates are short, friendly, and direct: greet the person, acknowledge the trigger, then deliver the promised next step. If you are using template variables, preview the message before activating so names, links, and fallback text read naturally.',
      'Before turning the rule on, test the exact keyword or comment path with a secondary Instagram account. Confirm that the Instagram connection is healthy, the rule is active, and the message respects Meta messaging windows. A few minutes of testing prevents duplicate rules, confusing replies, or missed leads once your audience starts interacting.',
      'After launch, watch the dashboard for message volume and early replies. You do not need a complicated funnel on day one. Once the first rule reliably delivers value, duplicate the pattern for your next offer and improve based on the questions people actually ask in DMs.',
    ],
    date: 'Apr 10, 2025',
    published: '2025-04-10',
    modified: '2025-04-10',
    readTime: '4 min read',
    featured: true,
  },
  {
    slug: 'dm-funnel-strategy',
    tag: 'Strategy',
    tagColor: '#0891B2',
    tagBg: '#CFFAFE',
    emoji: '📊',
    bg: 'linear-gradient(135deg, #CFFAFE, #A5F3FC)',
    title: 'The Instagram DM funnel: how top creators convert followers into customers',
    excerpt: 'How a clear comment prompt, an instant DM and one good next step turn followers into buyers.',
    body: [
      'A strong Instagram DM funnel starts before the automation fires. Top creators make a specific promise in a reel, story, or caption, then invite followers to reply with a precise keyword. That public prompt sets context, so the first automated message feels expected instead of random.',
      'The first DM should deliver the promised value immediately. From there, the funnel can ask one lightweight qualifying question, send a relevant link, or route the person to a human follow-up. The key is sequencing: every message should make the next step easier, not add friction.',
      'Creators who convert consistently also segment intent. Someone asking for a free checklist should not receive the same follow-up as someone asking for pricing. Use separate keywords or rules for each campaign so your reporting and message tone stay aligned with the user journey.',
      'Measure the funnel by outcomes, not just message count. Track which triggers generate replies, which templates earn clicks, and where people stop responding. Those signals help you refine the public call to action and the private DM path together.',
    ],
    date: 'Mar 28, 2025',
    published: '2025-03-28',
    modified: '2025-03-28',
    readTime: '7 min read',
    featured: false,
  },
  {
    slug: 'meta-policy-guide',
    tag: 'Compliance',
    tagColor: '#D97706',
    tagBg: '#FEF3C7',
    emoji: '🛡️',
    bg: 'linear-gradient(135deg, #FEF3C7, #FDE68A)',
    title: "Meta's Instagram Messaging Policy: what every creator needs to know",
    excerpt: "A plain-English breakdown of the 24-hour window rule, broadcast restrictions, and how PinGuru keeps your automations within Meta’s rules.",
    body: [
      'Meta messaging rules are designed to keep Instagram DMs conversational and user-initiated. For automation, the most important idea is that messages should respond to a real action from the user, such as a DM, comment, or story mention, instead of behaving like unsolicited broadcasts.',
      'The 24-hour messaging window matters because it defines when follow-up messages are appropriate. If someone interacts with your account, you can reply within the allowed window with relevant information. Outside of that context, avoid promotional sequences that the user did not request.',
      'PinGuru is built around compliant triggers, rate limits, and account controls so creators can automate useful replies without turning DMs into spam. You should still write messages that match the original user intent and avoid misleading keywords, surprise promotions, or excessive follow-ups.',
      'Compliance is also a trust strategy. When followers receive the link, answer, or resource they asked for, they are more likely to reply, buy, and keep engaging. Treat policy rules as guardrails for a better customer experience, not just a technical requirement.',
    ],
    date: 'Mar 14, 2025',
    published: '2025-03-14',
    modified: '2025-03-14',
    readTime: '5 min read',
    featured: false,
  },
  {
    slug: 'keyword-triggers-deep-dive',
    tag: 'Tutorial',
    tagColor: '#7C3AED',
    tagBg: '#EDE9FE',
    emoji: '🔑',
    bg: 'linear-gradient(135deg, #F3E8FF, #E9D5FF)',
    title: 'Keyword triggers deep dive: build flows that actually convert',
    excerpt: 'Learn how to pick the right keywords, use negative keywords, and structure responses that guide users toward purchase.',
    body: [
      'Keyword triggers work best when the keyword is memorable, campaign-specific, and unlikely to appear by accident. Words like "price", "guide", or "demo" are easy for followers to type, but you should connect each one to a clear public prompt so the automation has context.',
      'Avoid using too many keywords in one rule. A broad rule may catch more messages, but it can also send generic replies to people with different intentions. Separate your lead magnet, product, and support keywords so every automated response feels tailored.',
      'Your response should mirror the promise that created the trigger. If the caption says "comment GUIDE for the checklist", the first DM should send or link to that checklist before introducing anything else. Conversion improves when the user receives value before the ask.',
      'Review keyword performance after each campaign. If a keyword brings in volume but few replies, update the public call to action or simplify the DM. If a lower-volume keyword produces better buyers, build more content around that intent.',
    ],
    date: 'Feb 20, 2025',
    published: '2025-02-20',
    modified: '2025-02-20',
    readTime: '6 min read',
    featured: false,
  },
  {
    slug: 'story-mention-automation',
    tag: 'Strategy',
    tagColor: '#0891B2',
    tagBg: '#CFFAFE',
    emoji: '✨',
    bg: 'linear-gradient(135deg, #E0F2FE, #BAE6FD)',
    title: 'Story mention automation: the fastest way to grow your DM list',
    excerpt: 'When someone tags you in their story, it\'s a high-intent signal. Here\'s how to automate a follow-up DM that drives real results.',
    body: [
      'A story mention is one of the warmest signals on Instagram because the follower is publicly associating with your brand. Responding quickly helps you turn that moment into a conversation while the interaction is still fresh.',
      'The best automated story mention reply sounds personal even when it is structured. Thank the person for the tag, acknowledge the context, and offer a natural next step such as a discount link, a resource, or a question that invites a human reply.',
      'Use story mention automations for community flywheels. For launches, ask customers to tag you when they share results. For creator campaigns, reward mentions with a helpful follow-up. The automation makes sure no warm interaction disappears in the inbox.',
      'Keep the message concise and avoid over-selling. A story mention already signals interest; your job is to make the person feel seen and guide them toward the next useful action.',
    ],
    date: 'Feb 8, 2025',
    published: '2025-02-08',
    modified: '2025-02-08',
    readTime: '5 min read',
    featured: false,
  },
  {
    slug: 'analytics-guide',
    tag: 'Product',
    tagColor: '#DB2777',
    tagBg: '#FCE7F3',
    emoji: '📈',
    bg: 'linear-gradient(135deg, #FCE7F3, #FBCFE8)',
    title: 'Understanding your PinGuru analytics: a complete guide',
    excerpt: 'Success rate, peak hours, DM volume trends — here\'s how to read your analytics dashboard and actually improve your automations.',
    body: [
      'Analytics are most useful when they answer a specific operating question. Instead of checking charts passively, look for patterns: which campaigns create spikes, which days produce replies, and whether your active rules are driving the behavior you expected.',
      'DM volume shows demand, but success rate helps you understand quality. If messages are being sent but replies or completions are low, revisit the trigger promise and response template. The automation may be working technically while the offer needs clearer positioning.',
      'Peak-hour and best-day insights help you schedule content around when followers are most likely to engage. Pair those signals with campaign notes so you can distinguish normal audience behavior from one-off launches, collaborations, or viral posts.',
      'Use analytics as a weekly feedback loop. Keep the rules that create qualified conversations, pause the ones that no longer serve a campaign, and test one improvement at a time so you know what actually changed performance.',
    ],
    date: 'Jan 25, 2025',
    published: '2025-01-25',
    modified: '2025-01-25',
    readTime: '4 min read',
    featured: false,
  },
];

type Post = (typeof POSTS)[number];

function articleJsonLd(post: Post): Record<string, unknown> {
  const url = `${SITE_URL}/blog/${post.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.published,
    dateModified: post.modified,
    mainEntityOfPage: url,
    url,
    image: `${SITE_URL}/og-image.png`,
    author: { '@type': 'Person', name: 'Somala Ajay', url: SOCIAL_LINKS.portfolio },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
  };
}

const BlogNav: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <nav className="landing-nav" aria-label="Main">
      <div className="landing-nav-inner glass lp-nav-glass">
        <Link to="/" className="landing-nav-logo" aria-label="PinGuru home">
          <span className="landing-nav-logo-mark" aria-hidden="true">PG</span>
          <span className="landing-nav-logo-text">PinGuru</span>
        </Link>
        <div className="landing-nav-links">
          <Link to="/" className="landing-nav-link">Home</Link>
          <Link to="/blog" className="landing-nav-link" aria-current="page">Blog</Link>
          <Link to="/support" className="landing-nav-link">Support</Link>
        </div>
        <div className="landing-nav-ctas">
          <ThemeToggle />
          <Link to="/login" className="landing-nav-link">Log in</Link>
          <Link to="/register" className="neon-btn lp-btn-primary lp-btn-sm">
            Get started free <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <button
          type="button"
          className="landing-hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="blog-mobile-menu"
        >
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>
      <div id="blog-mobile-menu" className={`landing-mobile-menu glass lp-nav-glass ${menuOpen ? 'open' : ''}`}>
        <Link to="/" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>Home</Link>
        <Link to="/blog" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>Blog</Link>
        <Link to="/support" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>Support</Link>
        <div className="mobile-nav-divider" />
        <div className="lp-mobile-theme"><span>Theme</span><ThemeToggle /></div>
        <Link to="/login" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>Log in</Link>
        <Link to="/register" className="neon-btn lp-btn-primary lp-btn-block" onClick={() => setMenuOpen(false)}>
          Get started free
        </Link>
      </div>
    </nav>
  );
};

const BlogFooter: React.FC = () => (
  <footer className="blog-footer">
    <span>© {new Date().getFullYear()} PinGuru</span>
    <Link to="/">Home</Link>
    <Link to="/blog">Blog</Link>
    <Link to="/support">Support</Link>
    <Link to="/contact">Contact</Link>
    <Link to="/privacy">Privacy</Link>
    <Link to="/terms">Terms</Link>
    <Link to="/cookies">Cookies</Link>
    <Link to="/refund-policy">Refunds</Link>
    <Link to="/data-deletion">Data deletion</Link>
  </footer>
);

const PostCard: React.FC<{ post: Post }> = ({ post }) => (
  <Link to={`/blog/${post.slug}`} className="glass glass-hover lp-card blog-card">
    <span className={`blog-card-thumb ${TAG_TONE[post.tag] ?? 'blog-thumb-violet'}`} aria-hidden="true">
      <PostIcon slug={post.slug} />
    </span>
    <span className="blog-card-body">
      <span className="chip lp-chip blog-card-tag">{post.tag}</span>
      <span className="blog-card-title">{post.title}</span>
      <span className="blog-card-excerpt">{post.excerpt}</span>
      <span className="blog-card-meta">
        <Clock size={12} aria-hidden="true" /> {post.readTime} · {post.date}
      </span>
    </span>
  </Link>
);

const BlogPage: React.FC = () => {
  const { slug } = useParams();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const featuredPost = POSTS.find((p) => p.featured);
  const articlePost = slug ? POSTS.find((p) => p.slug === slug) : undefined;
  const showFeatured = Boolean(featuredPost) && activeCategory === 'All' && !search.trim();
  const filteredPosts = POSTS.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q
      || p.title.toLowerCase().includes(q)
      || p.excerpt.toLowerCase().includes(q);
    const matchesCategory = activeCategory === 'All' || p.tag === activeCategory;
    // The featured post has its own card only in the default view; when
    // searching/filtering it must still be findable in the grid.
    return matchesSearch && matchesCategory && !(showFeatured && p.featured);
  });

  if (slug) {
    if (!articlePost) {
      return (
        <div className="landing-page lp blog-detail-page">
          <BlogNav />
          <SEO title="Article not found · PinGuru" description="This PinGuru blog article could not be found." path={`/blog/${slug}`} noindex />
          <main className="blog-detail-hero">
            <div className="blog-detail-hero-inner">
              <span className="chip lp-chip blog-detail-kicker"><BookOpen size={13} aria-hidden="true" /> Article not found</span>
              <h1>We could not find that guide.</h1>
              <p>The article may have moved. Return to the blog to browse the latest Instagram automation resources.</p>
              <Link to="/blog" className="neon-btn lp-btn-primary">
                Back to blog <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <BlogFooter />
            </div>
          </main>
        </div>
      );
    }

    return (
      <div className="landing-page lp blog-detail-page">
        <BlogNav />
        <SEO
          title={`${articlePost.title} · PinGuru Blog`}
          description={articlePost.excerpt}
          path={`/blog/${articlePost.slug}`}
          type="article"
          jsonLd={articleJsonLd(articlePost)}
        />
        <header className="blog-detail-hero">
          <div className="blog-detail-hero-inner">
            <Link to="/blog" className="blog-detail-back">
              <ChevronRight size={15} aria-hidden="true" /> Back to blog
            </Link>
            <div>
              <span className="chip lp-chip blog-detail-kicker">
                <Tag size={13} aria-hidden="true" /> {articlePost.tag}
              </span>
            </div>
            <h1>{articlePost.title}</h1>
            <p>{articlePost.excerpt}</p>
            <div className="blog-detail-meta">
              <Clock size={14} aria-hidden="true" /> {articlePost.readTime}
              <span aria-hidden="true">·</span>
              <time dateTime={articlePost.published}>{articlePost.date}</time>
            </div>
          </div>
        </header>

        <main className="blog-detail-shell">
          <div className={`blog-detail-cover ${TAG_TONE[articlePost.tag] ?? 'blog-thumb-violet'}`} aria-hidden="true">
            <PostIcon slug={articlePost.slug} size={64} />
          </div>
          <article className="glass lp-card blog-detail-article">
            {articlePost.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </article>
          <div className="glass lp-card blog-detail-cta">
            <div>
              <h2>Ready to turn this into a live workflow?</h2>
              <p>Start with a free PinGuru account and launch your first Instagram DM automation within Meta’s rules.</p>
            </div>
            <Link to="/register" className="neon-btn lp-btn-primary">
              Get started free <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <BuiltByCard />
          <BlogFooter />
        </main>
      </div>
    );
  }

  return (
    <div className="landing-page lp">
      <BlogNav />
      <header className="blog-hero">
        <div className="page-shell lp-shell">
          <p className="lp-eyebrow"><BookOpen size={13} aria-hidden="true" /> PinGuru Blog</p>
          <h1 className="lp-section-title">Tips, guides &amp; <span className="gradient-text lp-gradient">strategies</span></h1>
          <p className="lp-section-desc">
            Learn how to grow your Instagram business with smart DM automation —
            in plain language, for Indian creators and brands.
          </p>
        </div>
      </header>

      <main className="page-shell lp-shell blog-main">
        <div className="blog-tools">
          <div className="blog-search-wrap">
            <Search size={17} className="blog-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search articles"
              className="input-glass lp-input blog-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles…"
            />
          </div>
          <div className="blog-categories" role="group" aria-label="Filter by category">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`chip lp-chip ${activeCategory === cat ? 'chip-active lp-chip-active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {showFeatured && featuredPost && (
          <Link to={`/blog/${featuredPost.slug}`} className="glass glass-hover lp-card blog-featured">
            <span className={`blog-card-thumb blog-featured-thumb ${TAG_TONE[featuredPost.tag] ?? 'blog-thumb-violet'}`} aria-hidden="true">
              <PostIcon slug={featuredPost.slug} size={72} />
            </span>
            <span className="blog-featured-body">
              <span className="blog-tags">
                <span className="chip lp-chip blog-card-tag">{featuredPost.tag}</span>
                <span className="chip lp-chip lp-chip-active blog-card-tag">
                  <Sparkles size={12} aria-hidden="true" /> Featured
                </span>
              </span>
              <h2>{featuredPost.title}</h2>
              <p>{featuredPost.excerpt}</p>
              <span className="blog-card-meta">
                <Clock size={13} aria-hidden="true" /> {featuredPost.readTime} · {featuredPost.date}
              </span>
            </span>
          </Link>
        )}

        {filteredPosts.length > 0 ? (
          <div className="blog-posts-grid">
            {filteredPosts.map((post) => <PostCard key={post.slug} post={post} />)}
          </div>
        ) : (
          <div className="glass lp-card empty-state blog-empty">
            <BookOpen size={36} aria-hidden="true" />
            <h2>No articles found</h2>
            <p>Nothing matches “{search}”{activeCategory !== 'All' ? ` in ${activeCategory}` : ''}. Try a different search or category.</p>
            <button
              type="button"
              className="ghost-btn lp-btn-ghost"
              onClick={() => { setSearch(''); setActiveCategory('All'); }}
            >
              Clear search &amp; filters
            </button>
          </div>
        )}

        <div className="glass lp-card blog-cta-strip">
          <div>
            <h2>Ready to automate your DMs?</h2>
            <p>Join PinGuru free — no credit card required.</p>
          </div>
          <Link to="/register" className="neon-btn lp-btn-primary">
            Get started free <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <BuiltByCard />
        <BlogFooter />
      </main>
    </div>
  );
};

export default BlogPage;
