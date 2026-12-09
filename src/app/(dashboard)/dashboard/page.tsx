"use client";

import { RedirectToSignIn, SignedIn } from "@daveyplate/better-auth-ui";
import {
  Loader2,
  Image as ImageIcon,
  Sparkles,
  Zap,
  Calendar,
  TrendingUp,
  Camera,
  Star,
  ArrowRight,
  Plus,
  Eye,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { authClient } from "~/lib/auth-client";
import { useEffect, useState } from "react";
import { getUserProjects } from "~/actions/projects";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { useRouter } from "next/navigation";
//import { Image as ImageKitImage } from "@imagekit/next";
import { env } from "~/env";
import { X, Download } from "lucide-react"; //  for imae preview modal
import { toast } from "sonner"; 

interface Project {
  id: string;
  name: string | null;
  imageUrl: string;
  imageKitId: string;
  filePath: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

interface UserStats {
  totalProjects: number;
  thisMonth: number;
  thisWeek: number;
}

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [userProjects, setUserProjects] = useState<Project[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({
    totalProjects: 0,
    thisMonth: 0,
    thisWeek: 0,
  });
  const [user, setUser] = useState<{ name?: string; createdAt?: string | Date } | null>(null);
  const router = useRouter();
  const [selectedModal, setSelectedModal] = useState<string | null>(null);

  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        const session = await authClient.getSession();
        if (session?.data?.user) {
          setUser(session.data.user);
        }

        // Fetch user projects
        const projectsResult = await getUserProjects();
        if (projectsResult.success && projectsResult.projects) {
          const projects = projectsResult.projects;
          setUserProjects(projects);

          // Calculate stats
          const now = new Date();
          const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

          setUserStats({
            totalProjects: projects.length,
            thisMonth: projects.filter(
              (p) => new Date(p.createdAt) >= thisMonth,
            ).length,
            thisWeek: projects.filter((p) => new Date(p.createdAt) >= thisWeek)
              .length,
          });
        }
      } catch (error) {
        console.error("Dashboard initialization failed:", error);
      } finally {
        setIsLoading(false);
      }
    };

    void initializeDashboard();
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-caramel" />
          <p className="text-chocolate/80 text-sm">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <RedirectToSignIn />
      <SignedIn>
        <div className="space-y-6">
          {/* Header Section */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-chocolate font-heading">
              Welcome back{user?.name ? `, ${user.name}` : ""}!
            </h1>
            <p className="text-chocolate/80 text-base sm:text-lg">
              Manage your virtual try-ons and track your creations
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="relative overflow-hidden border-sand/70 bg-white/70 backdrop-blur hover:border-sand/70 hover:shadow-lg hover:shadow-chocolate/10 transition-all">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-chocolate/80">
                  Total Try-Ons
                </CardTitle>
                <Eye className="h-4 w-4 text-caramel" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-caramel">
                  {userStats.totalProjects}
                </div>
                <p className="text-chocolate/80 text-xs">
                  All your creations
                </p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-sand/70 bg-white/70 backdrop-blur hover:border-sand/70 hover:shadow-lg hover:shadow-chocolate/10 transition-all">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-chocolate/80">
                  This Month
                </CardTitle>
                <Calendar className="h-4 w-4 text-caramel" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-caramel">
                  {userStats.thisMonth}
                </div>
                <p className="text-chocolate/80 text-xs">
                  Try-ons created
                </p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-sand/70 bg-white/70 backdrop-blur hover:border-sand/70 hover:shadow-lg hover:shadow-chocolate/10 transition-all">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-chocolate/80">This Week</CardTitle>
                <TrendingUp className="h-4 w-4 text-caramel" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-caramel">
                  {userStats.thisWeek}
                </div>
                <p className="text-chocolate/80 text-xs">Recent activity</p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-sand/70 bg-white/70 backdrop-blur hover:border-sand/70 hover:shadow-lg hover:shadow-chocolate/10 transition-all">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-chocolate/80">
                  Member Since
                </CardTitle>
                <Lock className="h-4 w-4 text-caramel" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-chocolate">
                  {user?.createdAt
                    ? new Date(user.createdAt as string | number | Date).toLocaleDateString("en-US", {
                        month: "short",
                        year: "numeric",
                      })
                    : "N/A"}
                </div>
                <p className="text-chocolate/80 text-xs">Account created</p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card className="border-sand/70 bg-white/70 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-chocolate">
                <Zap className="h-5 w-5 text-caramel" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Button
                  onClick={() => router.push("/dashboard/create")}
                  className="group text-ivory h-auto flex-col gap-2 p-6 shadow-md hover:shadow-lg transition-all bg-chocolate hover:bg-chocolate-dark"
                >
                  <Camera className="h-8 w-8 transition-transform group-hover:scale-110" />
                  <div className="text-center">
                    <div className="font-semibold">Create New Try-On</div>
                    <div className="text-xs opacity-90">
                      Upload and try on hijabs
                    </div>
                  </div>
                </Button>

                <Button
                  onClick={() => router.push("/dashboard/projects")}
                  className="group border-sand/70 hover:border-sand/70 hover:shadow-md hover:bg-cream h-auto flex-col gap-2 p-6 transition-all"
                  variant="outline"
                >
                  <Eye className="h-8 w-8 text-caramel transition-transform group-hover:scale-110" />
                  <div className="text-center">
                    <div className="font-semibold text-chocolate">View All Try-Ons</div>
                    <div className="text-xs text-chocolate/80 opacity-70">
                      Browse your collection
                    </div>
                  </div>
                </Button>

                <Button
                  onClick={() => router.push("/dashboard/settings")}
                  className="group border-sand/70 hover:border-sand/70 hover:shadow-md hover:bg-cream h-auto flex-col gap-2 p-6 transition-all"
                  variant="outline"
                >
                  <Lock className="h-8 w-8 text-caramel transition-transform group-hover:scale-110" />
                  <div className="text-center">
                    <div className="font-semibold text-chocolate">Account Settings</div>
                    <div className="text-xs text-chocolate/80 opacity-70">
                      Manage your profile
                    </div>
                  </div>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Projects */}
          <Card className="border-sand/70 bg-white/70 backdrop-blur">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-chocolate">
                <ImageIcon className="h-5 w-5 text-caramel" />
                Recent Try-Ons
              </CardTitle>
              {userProjects.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push("/dashboard/projects")}
                  className="text-caramel hover:text-chocolate hover:bg-cream"
                >
                  View All <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {userProjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="relative mb-4">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-sand/70 bg-cream/40">
                      <Eye className="h-8 w-8 text-caramel" />
                    </div>

                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-chocolate">
                    No try-ons yet
                  </h3>
                  <p className="text-chocolate/80 mb-4 text-sm">
                    Start creating virtual try-ons with AI
                  </p>
                  <Button
                    onClick={() => router.push("/dashboard/create")}
                    className="gap-2 text-ivory bg-chocolate hover:bg-chocolate-dark"
                  >
                    <Plus className="h-4 w-4" />
                    Create Your First Try-On
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {userProjects.slice(0, 8).map((project) => (
                    <div
                      key={project.id}
                      className="group relative cursor-pointer overflow-hidden rounded-lg border border-sand/70 bg-white transition-all hover:border-sand/70 hover:shadow-lg hover:shadow-chocolate/10"
                      //onClick={() => router.push("/dashboard/create")}
                      onClick={() => setSelectedModal(project.imageUrl)}
                    >
                      {/*}
                      <div className="aspect-square overflow-hidden">
                        <ImageKitImage
                          urlEndpoint={env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT}
                          src={project.filePath}
                          alt={project.name ?? "Project"}
                          width={200}
                          height={200}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          transformation={[
                            {
                              width: 200,
                              height: 200,
                              crop: "maintain_ratio",
                              quality: 85,
                            },
                          ]}
                        />
                      </div>
                      */}
                      <div className="aspect-square flex items-center justify-center bg-cream/60">
                        <Eye className="h-8 w-8 text-caramel" />
                        <img
                                              src={project.imageUrl}
                                              alt={project.name ?? "Virtual try-on"}
                                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                                            />
                      </div>
                      <div className="p-3">
                        <h4 className="truncate text-sm font-semibold text-chocolate">
                          {project.name ?? "Untitled Try-On"}
                        </h4>
                        <p className="text-chocolate/80 text-xs">
                          {new Date(project.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-chocolate" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </SignedIn>
      {/* Modal - Image Preview */}
      {selectedModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="sticky top-0 flex items-center justify-between p-4 border-b border-sand/70 bg-white/95 backdrop-blur">
              <h2 className="text-lg font-bold text-chocolate">Image Preview</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedModal(null)}
                className="text-chocolate/80 hover:text-chocolate hover:bg-cream"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Image */}
            <div className="p-6">
              <div className="rounded-xl overflow-hidden flex items-center justify-center bg-cream">
                <img
                  src={selectedModal}
                  alt="Full size preview"
                  className="w-full h-auto max-h-[500px] object-contain"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 flex gap-3 p-4 border-t border-sand/70 bg-white/95 backdrop-blur">
              <Button
                onClick={async () => {
                  try {
                    const response = await fetch(selectedModal);
                    const blob = await response.blob();
                    const blobUrl = window.URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = blobUrl;
                    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, -5);
                    link.download = `hijab-tryon-${timestamp}.png`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    window.URL.revokeObjectURL(blobUrl);
                  } catch {
                    toast.error("Failed to download image");
                  }
                }}
                className="flex-1 gap-2 text-ivory bg-chocolate hover:bg-chocolate-dark"
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
              <Button
                onClick={() => setSelectedModal(null)}
                variant="outline"
                className="flex-1 border-sand/70 text-caramel hover:bg-cream"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

