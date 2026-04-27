import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import PageWrapper from "@/components/PageWrapper";
import MeeetOracleEngine from "@/components/MeeetOracleEngine";
import { Button } from "@/components/ui/button";
import {
  ORACLE_CATEGORIES,
  ORACLE_TOTAL_AGENTS,
  decodeSlug,
  predict,
} from "@/lib/oracle-engine";

const OraclePrediction = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const decoded = useMemo(() => decodeSlug(slug), [slug]);

  if (!decoded) {
    return (
      <PageWrapper>
        <div className="min-h-screen bg-background">
          <SEOHead
            title="Prediction not found — MEEET Oracle"
            description="This MEEET Oracle prediction link is invalid or has expired."
            path={`/oracle/q/${slug}`}
          />
          <Navbar />
          <main className="pt-24 pb-12 px-4">
            <div className="max-w-xl mx-auto text-center space-y-4">
              <h1 className="text-2xl font-bold">Prediction not found</h1>
              <p className="text-muted-foreground">
                This link is malformed. Try asking a fresh question.
              </p>
              <Link to="/">
                <Button variant="outline" className="gap-2">
                  <ArrowLeft className="w-4 h-4" /> Back to MEEET Oracle
                </Button>
              </Link>
            </div>
          </main>
          <Footer />
        </div>
      </PageWrapper>
    );
  }

  const preview = predict(decoded.question, decoded.categoryId);
  const cat = ORACLE_CATEGORIES.find((c) => c.id === decoded.categoryId);
  const lean = preview.yesPct >= 50 ? "YES" : "NO";
  const winnerPct = Math.max(preview.yesPct, preview.noPct);
  const seoTitle = `${lean} ${winnerPct}% — "${decoded.question}" | MEEET Oracle`;
  const seoDesc = `${ORACLE_TOTAL_AGENTS.toLocaleString()} AI agents predict ${lean} (${winnerPct}%) with ${preview.confidence}% confidence. ${cat?.label ?? ""} category.`;

  return (
    <PageWrapper withOrbs>
      <div className="min-h-screen bg-background">
        <SEOHead
          title={seoTitle}
          description={seoDesc}
          path={`/oracle/q/${slug}`}
          ogType="article"
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "ClaimReview",
            datePublished: preview.generatedAt,
            url: `https://meeet.world/oracle/q/${slug}`,
            claimReviewed: decoded.question,
            itemReviewed: {
              "@type": "Claim",
              author: { "@type": "Organization", name: "MEEET World" },
              datePublished: preview.generatedAt,
            },
            reviewRating: {
              "@type": "Rating",
              ratingValue: lean === "YES" ? winnerPct : 100 - winnerPct,
              bestRating: 100,
              worstRating: 0,
              alternateName: `${lean} ${winnerPct}%`,
            },
            author: {
              "@type": "Organization",
              name: "MEEET Oracle",
              url: "https://meeet.world",
            },
          }}
        />
        <Navbar />
        <main className="pt-20 pb-10">
          <div className="max-w-3xl mx-auto px-4 mb-2">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Ask another question
            </Link>
          </div>
          <MeeetOracleEngine
            initialQuestion={decoded.question}
            initialCategory={decoded.categoryId}
            autoRun
            showInput={false}
            variant="page"
          />
        </main>
        <Footer />
      </div>
    </PageWrapper>
  );
};

export default OraclePrediction;
