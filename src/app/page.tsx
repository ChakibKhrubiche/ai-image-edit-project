'use client';

import { authClient } from "~/lib/auth-client";
import { useState, useEffect } from 'react';
import {
  Shield,
  ArrowRight,
  Eye,
  Wand2,
  Heart,
  Shirt,
  User,
  LayoutDashboard,
  ChevronDown,
  Download,
} from "lucide-react";
import Link from "next/link";
import { fraunces } from "~/lib/fonts";
import { CLOTHING_SAMPLE_RESULTS, CLOTHING_COLLECTION, HERO_IMAGE } from "~/lib/clothing-collection";

const LOGO = "https://ik.imagekit.io/u4odjerit/HijabAISaas/1769806122.png?updatedAt=1769860375771";
const HIJAB_SAMPLE = "https://ik.imagekit.io/u4odjerit/HijabAISaas/TryOnSample_20.png";
const HIJAB_ITEM = "https://ik.imagekit.io/u4odjerit/HijabAISaas/20.png";

const pill =
  "inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-medium transition-colors";
const pillPrimary = `${pill} bg-chocolate text-ivory hover:bg-chocolate-dark`;
const pillOutline = `${pill} border border-chocolate/30 text-chocolate hover:bg-cream`;
const kicker = "text-xs font-medium uppercase tracking-[0.28em] text-caramel";

export default function HomePage() {
  const [user, setUser] = useState<{ name?: string | null } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const session = await authClient.getSession();
        if (session?.data?.user) {
          setUser(session.data.user);
        }
      } catch (error) {
        console.error("Auth check error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    void checkAuth();
  }, []);

  const features = [
    {
      icon: <Eye className="h-6 w-6" />,
      title: "Virtual Try-On",
      description:
        "A realistic AI try-on of hijabs and modest clothing. See how each piece looks on you, with your own outfit and proportions.",
    },
    {
      icon: <Shirt className="h-6 w-6" />,
      title: "Hijabs & Clothing",
      description:
        "Abayas, jilbabs, long dresses and sets: try a garment from our collection or upload any product photo you love.",
    },
    {
      icon: <Wand2 className="h-6 w-6" />,
      title: "AI Models",
      description:
        "No need to upload your photo. Explore looks privately on realistic AI-generated models.",
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: "Privacy First",
      description:
        "Your photos are processed securely and never shared. You stay in control of every image.",
    },
    {
      icon: <Download className="h-6 w-6" />,
      title: "Save & Share",
      description:
        "Download your previews in high quality or keep them in your personal gallery to compare looks later.",
    },
    {
      icon: <Heart className="h-6 w-6" />,
      title: "Shop with Confidence",
      description:
        "Preview before you order, reduce returns and make fashion decisions you will not regret.",
    },
  ];

  const faqs = [
    {
      question: "What is a virtual try-on?",
      answer:
        "A virtual try-on lets you upload your photo and see how a hijab or a modest garment looks on you, using artificial intelligence.",
    },
    {
      question: "Can I try clothes, not only hijabs?",
      answer:
        "Yes. Choose Hijab or Clothing in the studio, pick a piece from the collection or upload your own product photo, and generate your preview.",
    },
    {
      question: "What is a credit?",
      answer: "One credit equals one try-on. Every new account starts with 3 free try-ons.",
    },
    {
      question: "Is it safe to upload my photo?",
      answer:
        "Yes. Images are processed securely and your personal photos are not permanently stored.",
    },
    {
      question: "What happens when I run out of credits?",
      answer:
        "You can add more credits whenever you like. Nothing is ever charged automatically.",
    },
    {
      question: "Do credits expire?",
      answer: "Credits are valid for 12 months from the date you purchase them.",
    },
  ];

  const ctaHref = user ? "/dashboard/create" : "/auth/sign-up";

  return (
    <div className={`${fraunces.variable} min-h-screen bg-ivory text-chocolate antialiased`}>
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-sand/50 bg-ivory/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <img src={LOGO} alt="Hijab TryOn" className="h-8 w-8 object-contain" />
            <span className="font-heading text-xl tracking-tight">Hijab TryOn</span>
          </Link>

          <div className="hidden items-center gap-9 md:flex">
            {[
              ["Collection", "#collection"],
              ["Features", "#features"],
              ["How It Works", "#how-it-works"],
              ["FAQ", "#faq"],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href!}
                className="text-sm text-chocolate/80 transition-colors hover:text-chocolate"
              >
                {label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {isLoading ? (
              <div className="h-9 w-24 animate-pulse rounded-full bg-cream" />
            ) : user ? (
              <>
                <div className="hidden items-center gap-2 rounded-full border border-sand/60 px-3 py-2 sm:flex">
                  <User className="h-4 w-4 text-caramel" />
                  <span className="text-sm">{user.name ?? "User"}</span>
                </div>
                <Link href="/dashboard" className={`${pillPrimary} !px-5 !py-2`}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/auth/sign-in"
                  className="hidden text-sm text-chocolate/80 transition-colors hover:text-chocolate sm:block"
                >
                  Sign In
                </Link>
                <Link href="/auth/sign-up" className={`${pillPrimary} !px-5 !py-2`}>
                  Try Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden">
        <img
          src={HERO_IMAGE}
          alt="Folded silk hijabs and a draped abaya on a marble table"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-chocolate-dark/55" />
        <div className="mx-auto max-w-3xl px-4 py-24 text-center text-ivory">
          <p className="mb-6 text-xs font-medium uppercase tracking-[0.32em] text-gold-muted">
            AI virtual fitting room for modest fashion
          </p>
          <h1 className="font-heading text-5xl leading-[1.05] tracking-tight md:text-7xl">
            Try it on,
            <span className="mt-2 block text-3xl italic text-gold-muted md:text-5xl">
              before you choose.
            </span>
          </h1>
          <p className="mx-auto mt-8 max-w-xl text-base leading-relaxed text-ivory/90 md:text-lg">
            Upload your photo and instantly see how hijabs and modest clothing look on you: abayas,
            jilbabs, long dresses, scarves and more.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {isLoading ? (
              <span className={`${pill} bg-ivory/30 text-ivory`}>Loading…</span>
            ) : (
              <Link href={ctaHref} className={`${pill} bg-ivory text-chocolate hover:bg-cream`}>
                {user ? "Start Try-On" : "Try Free Now"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Link
              href="#collection"
              className={`${pill} border border-ivory/60 text-ivory hover:bg-ivory/10`}
            >
              Discover the collection
            </Link>
          </div>
          <p className="mt-6 text-xs tracking-wide text-ivory/80">
            3 free try-ons · Private & secure · No card required
          </p>
        </div>
        <Link
          href="#collection"
          aria-label="Scroll down"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-ivory/80"
        >
          <ChevronDown className="h-6 w-6" />
        </Link>
      </section>

      {/* Collection: hijabs and clothing */}
      <section id="collection" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <p className={kicker}>Two ways to try</p>
          <h2 className="mt-4 font-heading text-4xl tracking-tight md:text-5xl">
            Hijabs & clothing, on you.
          </h2>
          <p className="mt-5 text-chocolate/75">
            Pick a hijab or a garment from the collection, or upload any product photo.
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-2">
          {[
            {
              title: "Hijabs",
              text: "Silks, chiffons, jerseys: see every colour and fabric on your face and outfit.",
              item: HIJAB_ITEM,
              result: HIJAB_SAMPLE,
            },
            {
              title: "Clothing",
              text: "Abayas, jilbabs, long dresses and sets: preview the whole look before you buy.",
              item: CLOTHING_COLLECTION[2]!,
              result: CLOTHING_SAMPLE_RESULTS[2]!,
            },
          ].map((card) => (
            <div key={card.title} className="rounded-3xl border border-sand/60 bg-cream/50 p-6 sm:p-8">
              <div className="grid grid-cols-2 gap-3">
                <div className="overflow-hidden rounded-2xl bg-beige">
                  <img src={card.item} alt={`${card.title} item`} className="aspect-[3/4] w-full object-cover" />
                </div>
                <div className="overflow-hidden rounded-2xl bg-beige">
                  <img src={card.result} alt={`${card.title} try-on result`} className="aspect-[3/4] w-full object-cover object-top" />
                </div>
              </div>
              <h3 className="mt-6 font-heading text-2xl">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-chocolate/75">{card.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {CLOTHING_COLLECTION.map((src, i) => (
            <div key={src} className="overflow-hidden rounded-xl bg-beige">
              <img src={src} alt={`Garment ${i + 1}`} className="aspect-[3/4] w-full object-cover" loading="lazy" />
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href={ctaHref} className={pillPrimary}>
            {user ? "Open the studio" : "Try it free"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-cream/60 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <p className={kicker}>Why Hijab TryOn</p>
            <h2 className="mt-4 font-heading text-4xl tracking-tight md:text-5xl">
              Made for modest fashion.
            </h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-3xl border border-sand/60 bg-sand/60 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="bg-ivory p-8">
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-cream text-caramel">
                  {f.icon}
                </div>
                <h3 className="font-heading text-xl">{f.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-chocolate/75">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
        <div className="grid items-center gap-14 md:grid-cols-2">
          <div className="order-2 md:order-1">
            <div className="rounded-3xl border border-sand/60 bg-cream/50 p-6">
              <img
                src="https://ik.imagekit.io/u4odjerit/HijabAISaas/Outer%20Page.png"
                alt="Virtual try-on studio"
                className="h-auto w-full rounded-2xl"
              />
            </div>
          </div>
          <div className="order-1 md:order-2">
            <p className={kicker}>The studio</p>
            <h2 className="mt-4 font-heading text-4xl tracking-tight">
              A fitting room designed for realistic results.
            </h2>
            <p className="mt-6 leading-relaxed text-chocolate/75">
              Our AI adapts each piece to your face, skin tone and proportions, then delivers a
              high-quality preview in seconds.
            </p>
            <ul className="mt-8 space-y-5">
              {[
                ["AI-powered adaptation", "Previews tailored to your unique features."],
                ["Instant previews", "See the result in seconds, not hours."],
                ["Complete privacy", "Your images are never shared or stored permanently."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-4">
                  <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gold" />
                  <div>
                    <h3 className="font-medium">{t}</h3>
                    <p className="text-sm text-chocolate/70">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-cream/60 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <p className={kicker}>How it works</p>
            <h2 className="mt-4 font-heading text-4xl tracking-tight md:text-5xl">
              Three simple steps.
            </h2>
          </div>
          <div className="grid gap-12 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Your photo",
                description: "Upload a clear, front-facing photo, or choose one of our AI-generated models.",
              },
              {
                step: "02",
                title: "Your piece",
                description: "Choose a hijab or a garment from the collection, or upload any product photo.",
              },
              {
                step: "03",
                title: "Your preview",
                description: "Get a realistic preview in seconds. Download it or save it to your gallery.",
              },
            ].map((item) => (
              <div key={item.step} className="text-center md:text-left">
                <span className="font-heading text-5xl text-gold">{item.step}</span>
                <h3 className="mt-3 font-heading text-2xl">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-chocolate/75">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-24 sm:px-6 sm:py-32">
        <div className="mb-12 text-center">
          <p className={kicker}>FAQ</p>
          <h2 className="mt-4 font-heading text-4xl tracking-tight">Frequently asked questions</h2>
        </div>
        <div className="divide-y divide-sand/60 border-y border-sand/60">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {faq.question}
                <ChevronDown className="h-4 w-4 flex-shrink-0 text-caramel transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-chocolate/75">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-chocolate-dark py-24 text-center text-ivory sm:py-32">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="font-heading text-4xl tracking-tight md:text-5xl">
            Ready to see it on you?
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-ivory/80">
            Start with 3 free try-ons: hijabs or clothing, your choice.
          </p>
          <div className="mt-10">
            {isLoading ? null : (
              <Link href={ctaHref} className={`${pill} bg-ivory text-chocolate hover:bg-cream`}>
                {user ? "Start Your Try-On" : "Get 3 Free Try-Ons"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-sand/50 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="mb-4 flex items-center gap-3">
                <img src={LOGO} alt="Hijab TryOn" className="h-9 w-9 object-contain" />
                <span className="font-heading text-xl">Hijab TryOn</span>
              </div>
              <p className="max-w-md text-sm text-chocolate/75">
                Redefining modest fashion shopping with artificial intelligence. Try on virtually and
                shop with confidence.
              </p>
            </div>
            <div>
              <h3 className="mb-4 text-xs font-medium uppercase tracking-[0.2em] text-caramel">Explore</h3>
              <ul className="space-y-3 text-sm text-chocolate/80">
                <li><Link href="#collection" className="hover:text-chocolate">Collection</Link></li>
                <li><Link href="#features" className="hover:text-chocolate">Features</Link></li>
                <li><Link href="#how-it-works" className="hover:text-chocolate">How It Works</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 text-xs font-medium uppercase tracking-[0.2em] text-caramel">Support</h3>
              <ul className="space-y-3 text-sm text-chocolate/80">
                <li>
                  <a href="mailto:team@hijabtryon.com" className="hover:text-chocolate">team@hijabtryon.com</a>
                </li>
                <li><Link href="/policy" className="hover:text-chocolate">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t border-sand/50 pt-8 text-center text-xs text-chocolate/60">
            <p>&copy; 2026 Hijab TryOn. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
