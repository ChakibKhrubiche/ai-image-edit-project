"use client";

import {
  RedirectToSignIn,
  SecuritySettingsCards,
  SignedIn,
} from "@daveyplate/better-auth-ui";
import { AccountSettingsCards } from "@daveyplate/better-auth-ui";
import { Loader2, Shield, User } from "lucide-react";
import { authClient } from "~/lib/auth-client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function SettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    const checkSession = async () => {
      try {
        await authClient.getSession();
      } catch (error) {
        console.error("Session check failed:", error);
      } finally {
        setIsLoading(false);
      }
    };

    void checkSession();
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-caramel" />
          <p className="text-chocolate/80 text-sm">
            Loading your settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <RedirectToSignIn />
      <SignedIn>
        <div className="space-y-8">
          {/* Header Section */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-chocolate font-heading">
              Account Settings
            </h1>
            <p className="text-chocolate/80 text-lg">
              Manage your account preferences, security settings, and personal information
            </p>
          </div>

          {/* Settings Sections */}
          <div className="space-y-8">
            {/* Account Settings Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sand/70 bg-cream/60">
                  <User className="h-5 w-5 text-caramel" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-chocolate">
                    Account Information
                  </h2>
                  <p className="text-sm text-chocolate/80">
                    Update your personal information
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-sand/70 bg-white/70 backdrop-blur overflow-hidden">
                <AccountSettingsCards className="w-full [&_*]:border-sand/70 [&_button]:bg-gradient-to-r [&_ [&_ [&_ [&_ [&_button]:text-ivory [&_button]:shadow-md [&_button]:hover:shadow-lg bg-chocolate hover:bg-chocolate-dark" />
              </div>
            </div>

            {/* Security Settings Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sand/70 bg-cream/60">
                  <Shield className="h-5 w-5 text-caramel" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-chocolate">
                    Security & Privacy
                  </h2>
                  <p className="text-sm text-chocolate/80">
                    Manage your password, sessions, and privacy settings
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-sand/70 bg-white/70 backdrop-blur overflow-hidden">
                <SecuritySettingsCards className="w-full [&_*]:border-sand/70 [&_button]:bg-gradient-to-r [&_ [&_ [&_ [&_ [&_button]:text-ivory [&_button]:shadow-md [&_button]:hover:shadow-lg bg-chocolate hover:bg-chocolate-dark" />
              </div>
            </div>

            {/* Privacy Notice Card */}
            <Card className="border-sand/70 bg-cream/60">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-chocolate">
                  <Shield className="h-5 w-5 text-caramel" />
                  Your Privacy Matters
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-chocolate/80">
                    At Hijab TryOn, we take your privacy seriously. Here&apos;s what you should know:
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">✓</span>
                      <span className="text-chocolate/80">
                        <strong>Your photos are never shared</strong> - Used only for your try-on previews
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">✓</span>
                      <span className="text-chocolate/80">
                        <strong>Secure processing</strong> - End-to-end encryption for all images
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">✓</span>
                      <span className="text-chocolate/80">
                        <strong>You stay in control</strong> - Delete your data anytime with one click
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">✓</span>
                      <span className="text-chocolate/80">
                        <strong>No marketing</strong> - Your photos are never used for training or marketing
                      </span>
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Safety Tips Card */}
            <Card className="border-sand/70 bg-cream/60">
              <CardHeader>
                <CardTitle className="text-chocolate">
                  Keep Your Account Secure
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-chocolate/80">
                    Follow these best practices to keep your Hijab TryOn account safe:
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">1</span>
                      <span className="text-chocolate/80">
                        Use a <strong>strong, unique password</strong> (mix of letters, numbers, symbols)
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">2</span>
                      <span className="text-chocolate/80">
                        Enable <strong>two-factor authentication</strong> for extra security
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">3</span>
                      <span className="text-chocolate/80">
                        Never share your password or verification codes with anyone
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">4</span>
                      <span className="text-chocolate/80">
                        Log out of old sessions if you don&apos;t recognize them
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-caramel font-bold mt-1">5</span>
                      <span className="text-chocolate/80">
                        Update your password <strong>regularly</strong> (every 3-6 months recommended)
                      </span>
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </SignedIn>
    </>
  );
}