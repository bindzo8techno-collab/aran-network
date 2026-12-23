import { Share2 } from "lucide-react";

export default function BlogShareButtons({
  title,
  url,
}: {
  title: string;
  url: string;
}) {
  const shareLinks = [
    {
      label: "Facebook",
      url: `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({
        u: url,
      }).toString()}`,
    },
    {
      label: "X",
      url: `https://twitter.com/intent/tweet?${new URLSearchParams({
        text: title,
        url,
      }).toString()}`,
    },
    {
      label: "LinkedIn",
      url: `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({
        url,
      }).toString()}`,
    },
    {
      label: "WhatsApp",
      url: `https://api.whatsapp.com/send?${new URLSearchParams({
        text: `${title} ${url}`,
      }).toString()}`,
    },
  ];

  return (
    <section
      aria-labelledby="blog-share-heading"
      className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center gap-2">
        <Share2 aria-hidden="true" className="size-5 text-primary" />
        <h2
          id="blog-share-heading"
          className="text-lg font-semibold text-dark"
        >
          Share this article
        </h2>
      </div>
      <nav
        aria-label="Share article"
        className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap"
      >
        {shareLinks.map((link) => (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${link.label}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </section>
  );
}
