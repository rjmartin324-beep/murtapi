import type { Metadata } from "next";
import Link from "next/link";
import { posts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog — MurtAPI",
  description: "Technical guides on building AI agents with Shopify, Stripe, Klaviyo and other commerce APIs. Idempotency, rate limits, auth, and more.",
  alternates: { canonical: "https://murtapi.com/blog" },
  openGraph: {
    title: "Blog — MurtAPI",
    description: "Technical guides on building AI agents with Shopify, Stripe, Klaviyo and other commerce APIs.",
    url: "https://murtapi.com/blog",
    siteName: "MurtAPI",
    type: "website",
  },
};

export default function BlogIndex() {
  const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <Link href="/" className="text-white font-semibold text-lg tracking-tight hover:opacity-80 transition-opacity">
          MurtAPI
        </Link>
        <Link
          href="/dashboard"
          className="text-sm text-white/60 hover:text-white transition-colors"
        >
          Dashboard →
        </Link>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold tracking-tight mb-3">Blog</h1>
        <p className="text-white/60 text-lg mb-12">
          Technical guides on AI agents and commerce APIs.
        </p>

        <div className="space-y-8">
          {sorted.map((post) => (
            <article key={post.slug} className="border-b border-white/10 pb-8">
              <time className="text-sm text-white/40 font-mono">
                {new Date(post.date).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <h2 className="mt-2 text-xl font-semibold leading-snug">
                <Link
                  href={`/blog/${post.slug}`}
                  className="hover:text-white/80 transition-colors"
                >
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-white/60 leading-relaxed">{post.description}</p>
              <Link
                href={`/blog/${post.slug}`}
                className="inline-block mt-3 text-sm text-white/50 hover:text-white transition-colors"
              >
                Read →
              </Link>
            </article>
          ))}
        </div>
      </main>

      <footer className="border-t border-white/10 px-6 py-8 text-center text-white/40 text-sm">
        <Link href="/" className="hover:text-white transition-colors">murtapi.com</Link>
        {" · "}
        <Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
        {" · "}
        <a href="https://murtapi.com/openapi.yaml" className="hover:text-white transition-colors">OpenAPI</a>
      </footer>
    </div>
  );
}
