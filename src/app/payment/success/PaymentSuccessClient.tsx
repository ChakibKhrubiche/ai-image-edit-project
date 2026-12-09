"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fraunces } from "~/lib/fonts";

export default function PaymentSuccessClient({
  credits,
  source,
  userName,
}: {
  credits: number;
  source: string;
  userName: string | null;
}) {
  const isMobile = source === "mobile";
  const [countdown, setCountdown] = useState(isMobile ? 3 : null);

  useEffect(() => {
    if (!isMobile) return;

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          window.location.href = "hijabtryon://payment-success";
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isMobile]);

  return (
    <div className={`${fraunces.variable} min-h-screen flex items-center justify-center p-6 bg-ivory`}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 text-center">

        {/* Icône succès */}
        <div className="w-20 h-20 bg-cream rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-caramel" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        {/* Titre */}
        <h1 className="text-2xl font-bold text-chocolate mb-2">
          {userName ? `Merci, ${userName.split(" ")[0]} !` : "Merci pour votre achat !"}
        </h1>
        <p className="text-chocolate/60 text-sm mb-6">Votre paiement a bien été reçu</p>

        {/* Credits ajoutés */}
        <div className="bg-cream border border-sand rounded-2xl px-6 py-4 mb-4">
          <p className="text-sm text-caramel font-medium mb-1">Crédits ajoutés</p>
          <p className="text-4xl font-bold text-chocolate">+{credits}</p>
          <p className="text-xs text-caramel mt-1">disponibles immédiatement</p>
        </div>

        {/* Facture */}
        <div className="flex items-center gap-3 bg-cream rounded-xl px-4 py-3 mb-8 text-left">
          <div className="w-8 h-8 bg-cream rounded-full flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-chocolate/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-sm text-chocolate/80">
            Une <span className="font-semibold text-chocolate">facture</span> a été envoyée à votre adresse email
          </p>
        </div>

        {/* CTA */}
        {isMobile ? (
          <div className="space-y-3">
            <a
              href="hijabtryon://payment-success"
              className="block w-full text-ivory font-semibold py-3.5 rounded-xl text-sm hover:opacity-90 transition-opacity bg-chocolate hover:bg-chocolate-dark"
            >
              Retourner à HijabTryOn
            </a>
            {countdown !== null && countdown > 0 && (
              <p className="text-xs text-chocolate/60">
                Retour automatique dans {countdown}s...
              </p>
            )}
          </div>
        ) : (
          <Link
            href="/dashboard"
            className="block w-full text-ivory font-semibold py-3.5 rounded-xl text-sm hover:opacity-90 transition-opacity bg-chocolate hover:bg-chocolate-dark"
          >
            Accéder à mon dashboard
          </Link>
        )}
      </div>
    </div>
  );
}
