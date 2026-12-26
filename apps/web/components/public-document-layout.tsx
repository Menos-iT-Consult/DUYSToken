import Link from "next/link";
import type { ReactNode } from "react";
import { PageIntro } from "./page-ui";

const documents = [
  { id: "whitepaper", href: "/whitepaper", label: "Whitepaper" },
  { id: "roadmap", href: "/roadmap", label: "Roadmap" },
  { id: "tokenomics", href: "/tokenomics", label: "Tokenomics" }
] as const;

export function PublicDocumentLayout({
  active,
  title,
  description,
  children
}: {
  active: (typeof documents)[number]["id"];
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="page-stack public-document-page">
      <PageIntro eyebrow="Project document" title={title} description={description} />
      <nav className="public-document-nav" aria-label="Project documents">
        {documents.map((document) => (
          <Link
            key={document.id}
            href={document.href}
            aria-current={active === document.id ? "page" : undefined}
          >
            {document.label}
          </Link>
        ))}
      </nav>
      <aside className="public-document-notice">
        <strong>Draft only:</strong> proposals are not approved commitments or
        a guarantee of token value.
      </aside>
      <article className="public-document-body">{children}</article>
    </div>
  );
}
