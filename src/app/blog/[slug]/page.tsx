import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, getAllSlugs } from "@/lib/blog";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  return {
    title: `${post.title} — MurtAPI Blog`,
    description: post.description,
    alternates: { canonical: `https://murtapi.com/blog/${slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `https://murtapi.com/blog/${slug}`,
      siteName: "MurtAPI",
      type: "article",
      publishedTime: post.date,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: {
      "@type": "Organization",
      name: "MurtAPI",
      url: "https://murtapi.com",
    },
    publisher: {
      "@type": "Organization",
      name: "MurtAPI",
      url: "https://murtapi.com",
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://murtapi.com/blog/${slug}`,
    },
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <Link href="/" className="text-white font-semibold text-lg tracking-tight hover:opacity-80 transition-opacity">
          MurtAPI
        </Link>
        <Link
          href="/blog"
          className="text-sm text-white/60 hover:text-white transition-colors"
        >
          ← Blog
        </Link>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-16">
        <time className="text-sm text-white/40 font-mono">
          {new Date(post.date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </time>

        <h1 className="mt-3 text-3xl font-bold tracking-tight leading-snug">
          {post.title}
        </h1>
        <p className="mt-3 text-white/60 text-lg leading-relaxed">
          {post.description}
        </p>

        <div
          className="mt-10 blog-content"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        <div className="mt-16 pt-8 border-t border-white/10">
          <p className="text-white/50 text-sm mb-4">
            MurtAPI is the safety layer between AI agents and commerce APIs. Free beta.
          </p>
          <Link
            href="/"
            className="inline-block bg-white text-black text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-white/90 transition-colors"
          >
            Get started free →
          </Link>
        </div>
      </main>

      <footer className="border-t border-white/10 px-6 py-8 text-center text-white/40 text-sm">
        <Link href="/" className="hover:text-white transition-colors">murtapi.com</Link>
        {" · "}
        <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
        {" · "}
        <Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
        {" · "}
        <a href="https://murtapi.com/openapi.yaml" className="hover:text-white transition-colors">OpenAPI</a>
      </footer>
    </div>
  );
}
