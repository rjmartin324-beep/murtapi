import WaitlistFlow from "@/components/WaitlistFlow";
import MotionFooter from "@/components/MotionFooter";
import SparklesCore from "@/components/SparklesCore";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "MurtAPI",
  "description": "A safety layer between AI agents and commerce APIs. Prevents duplicate refunds, broken auth, and rate-limit crashes on Shopify, Stripe, Klaviyo, and more.",
  "url": "https://murtapi.com",
  "applicationCategory": "DeveloperApplication",
  "operatingSystem": "Any",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD",
    "description": "Free during beta"
  },
  "audience": {
    "@type": "Audience",
    "audienceType": "Developers building AI agents on e-commerce platforms"
  },
  "featureList": [
    "GraphQL rate limit management with automatic cost budgeting and queuing",
    "Auth vault with encrypted key storage and proactive OAuth token refresh",
    "Webhook HMAC validation at ingress to block spoofed events",
    "Idempotency envelope for webhook deduplication before agent processing",
    "Mutation safety registry to block unsafe retries and prevent double-execution",
    "Normalized errors — one consistent error format across all APIs"
  ],
  "creator": {
    "@type": "Organization",
    "name": "MurtAPI",
    "url": "https://murtapi.com"
  }
};

const BAD_DAYS = [
  {
    number: "01",
    title: "The Rate Limit Wall",
    scenario:
      "Agent fetches order history, customer segments, and inventory simultaneously. Shopify's GraphQL cost budget hits zero. Agent times out mid-decision — customer left hanging.",
    fix: "Automatic query cost budgeting, intelligent queuing, exponential backoff. Agent never thinks about it.",
  },
  {
    number: "05",
    title: "Auth Silent Decay",
    scenario:
      "One OAuth token in the Shopify → Klaviyo → Gorgias chain expires silently. Agent thinks it sent the tracking number. It didn't. Customer gets zero communication for days.",
    fix: "Monitor every token in the chain. Proactively refresh before expiry. Alert immediately on silent failures.",
  },
  {
    number: "21",
    title: "Duplicate Side-Effect Storm",
    scenario:
      "Platform delivers the same webhook twice — documented behavior on Shopify, Recharge, and Stripe. Agent acts on both. Customer gets double-refunded. Inventory double-adjusted.",
    fix: "Idempotency envelope on every inbound webhook. Deduplicate before the event reaches the agent.",
  },
  {
    number: "22",
    title: "The Double-Charge Trap",
    scenario:
      "Agent retries a failed mutation — network blip, not an error. The mutation didn't support idempotency. Order placed twice. Customer charged twice. Support nightmare.",
    fix: "Mutation safety registry — MurtAPI knows which mutations are retry-safe and which aren't. Unsafe retries are blocked automatically.",
  },
  {
    number: "07",
    title: "Infinite Loop Credit Burn",
    scenario:
      "Klaviyo fires → Shopify tag update → agent checks fraud → updates order → re-triggers Klaviyo. Merchant wakes up to a $400 LLM bill and 5,000 redundant API calls for a single order.",
    fix: "Loop detector breaks circular API trigger chains automatically before they burn credits.",
  },
  {
    number: "17",
    title: "Zombie Draft Orders",
    scenario:
      "Agent creates a draft order to reserve inventory. Customer gets distracted, never pays. No cleanup logic. After a week, 500 zombie orders have effectively delisted the best-selling product.",
    fix: "Automatic TTL on agent-created draft orders. Configurable expiry. Auto-cleanup runs without agent involvement.",
  },
];

const APIS = [
  { name: "Shopify Admin", status: "launch" },
  { name: "Shopify Storefront", status: "launch" },
  { name: "Klaviyo", status: "launch" },
  { name: "ShipStation", status: "launch" },
  { name: "ShipBob", status: "launch" },
  { name: "Gorgias", status: "launch" },
  { name: "Recharge", status: "launch" },
  { name: "Stripe", status: "launch" },
  { name: "Postscript", status: "launch" },
  { name: "Attentive", status: "launch" },
  { name: "Meta Ads", status: "soon" },
  { name: "Google / GA4", status: "soon" },
  { name: "TikTok Shop", status: "soon" },
  { name: "Amazon SP-API", status: "soon" },
  { name: "Loop Returns", status: "soon" },
  { name: "Yotpo", status: "soon" },
];

const PHASE1_FIXES = [
  { fix: "GraphQL rate limit management", detail: "Cost budgeting + queuing" },
  { fix: "Auth vault", detail: "Encrypted key storage + proactive token refresh" },
  { fix: "Response filtering", detail: "Strip JSON bloat to agent-essential fields" },
  { fix: "ID translation", detail: "GID ↔ REST integer auto-convert" },
  { fix: "Webhook HMAC validation", detail: "Signature verification at ingress" },
  { fix: "Idempotency envelope", detail: "Deduplicate webhook delivery" },
  { fix: "Mutation safety registry", detail: "Block unsafe retries" },
  { fix: "Normalized errors", detail: "One error shape across all APIs" },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Nav */}
      <nav className="border-b border-zinc-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight text-white">MurtAPI</span>
          <div className="flex items-center gap-6">
            <a
              href="/blog"
              className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block"
            >
              Blog
            </a>
            <a
              href="#waitlist"
              className="text-sm bg-white text-black px-4 py-2 rounded-full font-medium hover:bg-zinc-200 transition-colors"
            >
              Join Waitlist
            </a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 pt-28 pb-24 text-center overflow-hidden">
        <SparklesCore
          className="absolute inset-0 w-full h-full pointer-events-none"
          particleColor="#ffffff"
          particleDensity={70}
          minSize={0.4}
          maxSize={1.2}
          speed={0.6}
        />
        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="inline-block mb-6 px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-full text-xs text-zinc-400 font-mono tracking-wide">
            FREE BETA — NOW OPEN
          </div>
          <h1 className="animate-fade-up text-5xl md:text-6xl font-bold tracking-tight text-white leading-tight mb-6">
            Your AI agent<br />
            <span className="text-zinc-400">shouldn&apos;t have bad days.</span>
          </h1>
          <p className="animate-fade-up-delay text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            MurtAPI prevents duplicate refunds, broken auth, and rate-limit crashes
            when AI agents operate your store. One safety layer. Every commerce API.
          </p>
          <div className="animate-fade-up-delay-2 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="#waitlist"
              className="bg-white text-black px-6 py-3 rounded-full font-semibold hover:bg-zinc-200 transition-colors text-sm"
            >
              Join the Waitlist
            </a>
            <a
              href="#bad-days"
              className="border border-zinc-700 text-zinc-300 px-6 py-3 rounded-full font-medium hover:border-zinc-500 hover:text-white transition-colors text-sm"
            >
              See the bad days →
            </a>
          </div>
        </div>
      </section>

      {/* API Catalog Strip */}
      <section className="border-y border-zinc-700 py-10 px-6 bg-zinc-900/40">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs text-zinc-400 text-center mb-6 uppercase tracking-widest font-mono font-semibold">
            APIs at launch
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {APIS.map((api) => (
              <span
                key={api.name}
                className={`text-sm border px-4 py-2 rounded-full font-medium ${
                  api.status === "soon"
                    ? "text-zinc-600 border-zinc-800"
                    : "text-zinc-200 border-zinc-600 bg-zinc-800/50"
                }`}
              >
                {api.name}
                {api.status === "soon" && (
                  <span className="ml-1.5 text-zinc-700">soon</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Bad Days */}
      <section id="bad-days" className="px-6 py-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">The problem</p>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              When an agent has a bad day,
            </h2>
            <p className="text-zinc-400 text-lg max-w-xl mx-auto">
              it doesn&apos;t just throw a 404. It loses a high-value customer
              or burns $5,000 in shipping labels.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {BAD_DAYS.map((day) => (
              <div
                key={day.number}
                className="border border-zinc-800 rounded-xl p-6 bg-zinc-900/40 hover:border-zinc-600 transition-colors"
              >
                <div className="flex items-start gap-4 mb-4">
                  <span className="text-xs font-mono text-zinc-600 mt-1 shrink-0">#{day.number}</span>
                  <h3 className="font-semibold text-white text-lg leading-tight">{day.title}</h3>
                </div>
                <p className="text-zinc-500 text-sm leading-relaxed mb-4 pl-7">{day.scenario}</p>
                <div className="pl-7 flex items-start gap-2">
                  <span className="text-green-500 text-xs mt-0.5 shrink-0">✓</span>
                  <p className="text-green-400 text-sm leading-relaxed">{day.fix}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-zinc-600 text-sm mt-8 font-mono">
            31 bad days documented. Every feature in MurtAPI fixes a real one.
          </p>
        </div>
      </section>

      {/* Code Comparison */}
      <section className="px-6 py-24 border-t border-zinc-800 bg-zinc-900/20">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">The difference</p>
            <h2 className="text-3xl md:text-4xl font-bold text-white">
              One call. Everything handled.
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Without MurtAPI */}
            <div className="rounded-xl border border-red-900/40 bg-zinc-950 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800 bg-red-950/20">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/60"></span>
                <span className="text-xs font-mono text-zinc-500">without MurtAPI</span>
              </div>
              <pre className="p-5 text-xs font-mono text-zinc-400 leading-relaxed overflow-x-auto">{`// Your agent today
const res = await fetch(
  \`https://\${shop}.myshopify.com/
    admin/api/2025-01/graphql.json\`,
  {
    headers: {
      'X-Shopify-Access-Token':
        process.env.TOKEN, // expires silently
    },
    body: JSON.stringify({ query }),
  }
);

// Hope the token isn't expired
// Hope you don't hit rate limits
// Hope this webhook wasn't already processed
// Hope this mutation is safe to retry
// Hope the error format matches what
//   you expected`}</pre>
            </div>

            {/* With MurtAPI */}
            <div className="rounded-xl border border-green-900/40 bg-zinc-950 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800 bg-green-950/20">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/60"></span>
                <span className="text-xs font-mono text-zinc-500">with MurtAPI</span>
              </div>
              <pre className="p-5 text-xs font-mono text-zinc-400 leading-relaxed overflow-x-auto">{`// With MurtAPI
const res = await fetch(
  'https://api.murtapi.com/proxy',
  {
    headers: {
      'Authorization': \`Bearer \${MURTAPI_KEY}\`,
      'X-Shop-Domain': shop,
    },
    body: JSON.stringify({
      api: 'shopify-admin',
      path: '/graphql.json',
      body: { query },
      idempotencyKey: webhookId,
    }),
  }
);

// Token refresh: handled
// Rate limits: handled
// Duplicate webhooks: handled
// Mutation safety: handled
// Error format: always the same`}</pre>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-6 py-24 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">How it works</p>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-16">
            One key. One interface. Every API.
          </h2>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4 mb-16">
            <div className="border border-zinc-700 rounded-xl px-6 py-4 bg-zinc-900 text-sm font-mono text-zinc-300 text-center min-w-[140px]">
              Your Agent
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="hidden md:block h-px w-16 bg-zinc-700"></div>
              <span className="text-xs text-zinc-600 font-mono">one call</span>
            </div>
            <div className="border-2 border-white/20 rounded-xl px-6 py-4 bg-white/5 text-sm font-bold text-white text-center min-w-[140px] relative">
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-white text-black text-xs px-2 py-0.5 rounded-full font-mono">MurtAPI</div>
              handles everything
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="hidden md:block h-px w-16 bg-zinc-700"></div>
              <span className="text-xs text-zinc-600 font-mono">real calls</span>
            </div>
            <div className="border border-zinc-700 rounded-xl px-6 py-4 bg-zinc-900 text-sm font-mono text-zinc-300 text-center min-w-[140px]">
              Shopify<br />Klaviyo<br />Stripe...
            </div>
          </div>

          {/* Phase 1 features */}
          <div className="grid sm:grid-cols-2 gap-3 text-left">
            {PHASE1_FIXES.map((item) => (
              <div key={item.fix} className="flex items-start gap-3 bg-zinc-900/60 border border-zinc-800 rounded-lg p-4">
                <span className="text-green-500 mt-0.5 shrink-0 text-sm">✓</span>
                <div>
                  <p className="text-white text-sm font-medium">{item.fix}</p>
                  <p className="text-zinc-500 text-xs mt-0.5">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For Who */}
      <section className="px-6 py-24 border-t border-zinc-800 bg-zinc-900/20">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">Built for</p>
          <h2 className="text-3xl font-bold text-white mb-12">
            Anyone building agents on Shopify
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { who: "Shopify Developers", what: "Building apps, automations, and agent workflows on the Shopify platform" },
              { who: "DTC Brands", what: "Running autonomous agents for support, fulfillment, and CX at scale" },
              { who: "Shopify Partners", what: "Building agent-powered tools for merchant clients" },
            ].map((item) => (
              <div key={item.who} className="border border-zinc-800 rounded-xl p-6 bg-zinc-900/40">
                <h3 className="font-semibold text-white mb-2 text-sm">{item.who}</h3>
                <p className="text-zinc-500 text-sm leading-relaxed">{item.what}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social proof */}
      <section className="px-6 py-16 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs text-zinc-600 uppercase tracking-widest font-mono mb-10">Built for developers who have hit these walls</p>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              {
                quote: "Shopify's leaky bucket rate limit is the most common reason AI agents fail silently in production.",
                source: "Shopify Developer Forums",
              },
              {
                quote: "I've built agents for 20+ e-commerce brands. The ones that survive are the ones with proper idempotency and retry logic.",
                source: "r/n8n",
              },
              {
                quote: "Duplicate webhook delivery is documented behavior. If your agent doesn't deduplicate, you will double-refund a customer eventually.",
                source: "Shopify Webhook Docs",
              },
            ].map((item) => (
              <div key={item.source} className="border border-zinc-800 rounded-xl p-5 bg-zinc-900/40 text-left">
                <p className="text-zinc-400 text-sm leading-relaxed mb-4">&ldquo;{item.quote}&rdquo;</p>
                <p className="text-zinc-600 text-xs font-mono">{item.source}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Waitlist */}
      <section id="waitlist" className="px-6 py-28 border-t border-zinc-800">
        <div className="max-w-lg mx-auto text-center">
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">Free beta</p>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Join the waitlist
          </h2>
          <p className="text-zinc-400 mb-10 leading-relaxed">
            Free during beta. Be first to know when MurtAPI is ready.
          </p>
          <WaitlistFlow />
        </div>
      </section>

      <MotionFooter />

    </div>
  );
}
