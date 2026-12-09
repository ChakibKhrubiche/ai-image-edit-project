'use client';

// src/app/(dashboard)/dashboard/create/page.tsx

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { GenerateImageResponse } from '~/types/wavespeed';

// Auth & UI Components
import { RedirectToSignIn, SignedIn } from "@daveyplate/better-auth-ui";
import { authClient } from "~/lib/auth-client";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";

// Anthropic Content Moderation
import { moderateImage } from "~/lib/content-moderation";
import { fraunces } from "~/lib/fonts";
import { CLOTHING_COLLECTION, CLOTHING_SAMPLE_RESULTS, CLOTHING_LABELS } from "~/lib/clothing-collection";
import { getUserCredits } from "~/actions/users";

// Icons
import {
  Loader2,
  Upload,
  X,
  Download,
  Save,
  RotateCcw,
  Image as ImageIcon,
  Sparkles,
  Eye,
  Wand2,
  Shield,
  CheckCircle2,
  ZoomIn,
  Shirt,
  Crown,
} from "lucide-react";

// External Services
import { toast } from "sonner";

// Server Actions
import {
  createProject,
  getUserProjects,
  deductCredits,
} from "~/actions/projects";

// Types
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

// Hijab Collection
const HIJAB_COLLECTION = [
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/20.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/2.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/9.jpg",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/14.jpg",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/32.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/26.png",
];

const HIJAB_COLLECTION_SAMPLE_RESULTS = [
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/TryOnSample_20.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/TryOnSample_2.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/TryOnSample_9.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/TryOnSample_14.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/TryOnSample_32.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/TryOnSample_26.png",
];

// Photo Models Collection
const PHOTO_MODELS = [
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/model_1.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/model_22.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/model_3.png",
  "https://ik.imagekit.io/u4odjerit/HijabAISaas/model_4.png",
];

type ViewMode = "upload" | "collection" | "models";

// Polar product of the 10-try-on pack ($1). Created in the Polar dashboard; the pack is only offered when set.
const STARTER_PRODUCT_ID = process.env.NEXT_PUBLIC_STARTER_PRODUCT_ID;

/**
 * Page de génération d'image avec WaveSpeed API
 */
export default function CreatePage() {
  const router = useRouter();

  // États pour les 2 images sources
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [selectedModal, setSelectedModal] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>('');
  const [referenceFileName, setReferenceFileName] = useState<string>('');
  const [progress, setProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hijabViewMode, setHijabViewMode] = useState<ViewMode>("collection");
  const [photoViewMode, setPhotoViewMode] = useState<ViewMode>("upload");
  // What the shopper tries on: a hijab or a garment from the clothing collection
  const [itemType, setItemType] = useState<"hijab" | "clothing">("hijab");
  const [credits, setCredits] = useState<number | null>(null);

  // Projects management
  const [userProjects, setUserProjects] = useState<Project[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  // Image dimensions
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);

  const sourceInputRef = useRef<HTMLInputElement>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // Initialize data on mount
  useEffect(() => {
    const initializeData = async () => {
      try {
        await authClient.getSession();

        const userCredits = await getUserCredits();
        if (typeof userCredits === "number") setCredits(userCredits);

        const projectsResult = await getUserProjects();
        if (projectsResult.success && projectsResult.projects) {
          setUserProjects(projectsResult.projects);
        }
      } catch (error) {
        console.error("Initialization error:", error);
      } finally {
        setIsLoading(false);
        setIsLoadingProjects(false);
      }
    };

    void initializeData();
  }, []);

  // Simulation de progression pendant le chargement
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isGenerating) {
      setProgress(0);
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev < 95) {
            return prev + Math.random() * 3;
          }
          return prev;
        });
      }, 500);

      // Auto-scroll to progress bar
      setTimeout(() => {
        progressRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } else {
      setProgress(0);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isGenerating]);

  /**
   * Récupère les dimensions de l'image
   */
  const getImageDimensions = (base64: string): Promise<{ width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      img.onerror = reject;
      img.src = base64;
    });
  };

  /**
   * Gère l'upload de l'image source principale
   */
  const handleSourceFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file');
      toast.error('Please upload a valid image file');
      return;
    }

    setSourceFileName(file.name);
    setError(null);
    setGeneratedImage(null);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setSourceImage(base64);

      try {
        const dims = await getImageDimensions(base64);
        setImageDimensions(dims);
        toast.success(`Source image uploaded! (${dims.width}x${dims.height})`);
      } catch (err) {
        toast.error('Failed to read image dimensions');
      }
    };
    reader.onerror = () => {
      setError('Failed to read the source image file');
      toast.error('Failed to read the source image file');
    };
    reader.readAsDataURL(file);
  };

  /**
   * Gère l'upload de l'image de référence
   */
  const handleReferenceFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file');
      toast.error('Please upload a valid image file');
      return;
    }

    setReferenceFileName(file.name);
    setError(null);
    setGeneratedImage(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setReferenceImage(reader.result as string);
      toast.success('Image uploaded!');
    };
    reader.onerror = () => {
      setError('Failed to read the reference image file');
      toast.error('Failed to read the reference image file');
    };
    reader.readAsDataURL(file);
  };

  /**
   * Sélectionne une hijab de la collection
   */
  const handleSelectHijabFromCollection = (imageUrl: string) => {
    setReferenceImage(imageUrl);
    setReferenceFileName(`Collection ${itemLabel} - ${collection.indexOf(imageUrl) + 1}`);
    setError(null);
    setGeneratedImage(null);
    toast.success(`${itemLabel} selected from collection!`);
  };

  /**
   * Switch between hijabs and clothing; drops a collection pick that belongs to the other collection
   */
  const switchItemType = (type: "hijab" | "clothing") => {
    if (type === itemType) return;
    setItemType(type);
    if (referenceFileName.startsWith("Collection")) {
      setReferenceImage(null);
      setReferenceFileName('');
    }
    setGeneratedImage(null);
    setHijabViewMode("collection");
  };

  /**
   * Opens the checkout of the small credit pack (shown once the free try-ons are used)
   */
  const handleBuyCredits = async () => {
    if (!STARTER_PRODUCT_ID) return;
    await authClient.checkout({ products: [STARTER_PRODUCT_ID] });
  };

  /**
   * Sélectionne un modèle de photo
   */
  const handleSelectPhotoModel = (imageUrl: string) => {
    setSourceImage(imageUrl);
    setSourceFileName(`Model ${PHOTO_MODELS.indexOf(imageUrl) + 1}`);
    setError(null);
    setGeneratedImage(null);
    toast.success('Photo model selected!');
  };

  /**
   * Déclenche la sélection de fichier source
   */
  const handleSourceUploadClick = () => {
    sourceInputRef.current?.click();
  };

  /**
   * Déclenche la sélection de fichier référence
   */
  const handleReferenceUploadClick = () => {
    referenceInputRef.current?.click();
  };

  /**
   * Envoie les 2 images à l'API backend pour génération
   */
  const handleGenerate = async () => {
    if (!sourceImage || !referenceImage) {
      setError('Please upload both your photo and the piece to try on');
      toast.error('Please upload both images first');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGeneratedImage(null);
    setProgress(0);

    try {
      toast.info("Checking image content...");

      const [sourceCheck, referenceCheck] = await Promise.all([
        sourceFileName.startsWith("Model")
          ? Promise.resolve({ safe: true })
          : moderateImage(sourceImage),
        referenceFileName.startsWith("Collection")
          ? Promise.resolve({ safe: true })
          : moderateImage(referenceImage),
      ]);

      if (!sourceCheck.safe) {
        const msg = `❌ Your photo cannot be processed.
      To ensure accurate results, please upload a clear portrait of a fully clothed person (with or without a hijab). 
      Photos containing inappropriate content or unsuitable clothing cannot be processed by our AI system.`;
        setError(msg);
        toast.error(msg);
        setIsGenerating(false);
        return;
      }

      if (!referenceCheck.safe) {
        const msg = "❌ The image of the piece to try on cannot be used.";
        setError(msg);
        toast.error(msg);
        setIsGenerating(false);
        return;
      }

      const creditResult = await deductCredits(1, "Virtual try-on");
      if (!creditResult.success) {
        toast.error(creditResult.error ?? "Insufficient credits");
        setIsGenerating(false);
        return;
      }

      const response = await fetch('/api/wavespeed/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceImage,
          referenceImage,
        }),
      });

      const data = (await response.json()) as GenerateImageResponse;

      if (!data.success) throw new Error(data.error ?? 'Virtual try-on failed');

      const resultImage = data.imageUrl ?? data.imageBase64;
      if (!resultImage) throw new Error('No preview received from server');

      if (typeof creditResult.remainingCredits === "number") setCredits(creditResult.remainingCredits);
      setProgress(100);
      setTimeout(() => {
        setGeneratedImage(resultImage);
        toast.success(`Virtual try-on complete! ${creditResult.remainingCredits} credits remaining.`);
        router.refresh();
      }, 300);

    } catch (err) {
      console.error('Generation error:', err);
      const errorMsg = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setTimeout(() => setIsGenerating(false), 300);
    }
  };

  /**
   * Télécharge l'image générée en local
   */
  const handleDownloadImage = async () => {
    if (!generatedImage) return;

    setIsDownloading(true);

    try {
      const response = await fetch(generatedImage);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      link.download = `virtual-tryon-${timestamp}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      toast.success('Image downloaded successfully!');
    } catch (err) {
      console.error('Download error:', err);
      toast.error('Failed to download image');
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * Sauvegarde le projet en base de données
   */
  const handleSaveProject = async () => {
    if (!generatedImage) {
      toast.error('No image to save');
      return;
    }

    setIsSaving(true);

    try {
      const projectName = `Virtual Try-On ${new Date().toLocaleDateString()}`;

      const projectResult = await createProject({
        imageUrl: generatedImage,
        imageKitId: `hijab-tryon-${Date.now()}`,
        filePath: generatedImage,
        name: projectName,
      });

      if (projectResult.success) {
        const updatedProjects = await getUserProjects();
        if (updatedProjects.success && updatedProjects.projects) {
          setUserProjects(updatedProjects.projects);
        }
        toast.success('Virtual try-on saved to your collection!');
      } else {
        toast.error(projectResult.error ?? 'Failed to save');
      }
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Charge un projet existant
   */
  const loadProject = (project: Project) => {
    setSelectedModal(project.imageUrl);
  };

  /**
   * Réinitialise l'application
   */
  const handleReset = () => {
    setSourceImage(null);
    setReferenceImage(null);
    setGeneratedImage(null);
    setError(null);
    setSourceFileName('');
    setReferenceFileName('');
    setProgress(0);
    setImageDimensions(null);
    setSelectedModal(null);
    if (sourceInputRef.current) sourceInputRef.current.value = '';
    if (referenceInputRef.current) referenceInputRef.current.value = '';
    toast.success('All cleared!');
  };

  const isClothing = itemType === "clothing";
  const collection = isClothing ? CLOTHING_COLLECTION : HIJAB_COLLECTION;
  const sampleResults = isClothing ? CLOTHING_SAMPLE_RESULTS : HIJAB_COLLECTION_SAMPLE_RESULTS;
  const itemLabel = isClothing ? "Garment" : "Hijab";
  const outOfCredits = credits !== null && credits <= 0;

  if (isLoading) {
    return (
      <div className={`${fraunces.variable} flex min-h-screen items-center justify-center bg-ivory`}>
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-caramel mx-auto mb-4" />
          <p className="text-chocolate/70">Loading your virtual studio...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <RedirectToSignIn />
      <SignedIn>
        <div className={`${fraunces.variable} min-h-screen bg-ivory text-chocolate`}>

          {/* Header */}
          <div className="sticky top-0 z-50 border-b border-sand/70 bg-ivory/95 backdrop-blur">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="font-heading text-2xl tracking-tight text-chocolate">
                    Virtual Try-On Studio
                  </h1>
                </div>
                <div className="flex items-center gap-2 text-sm text-chocolate/70">
                  <Shield className="h-4 w-4 text-caramel" />
                  <span>100% Private & Secure</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">

            {/* Three Steps - Compact */}
            {!generatedImage && (
              <div className="mb-8 grid gap-4 md:grid-cols-3">
                {[
                  {
                    step: "01",
                    title: "Your Photo",
                    description: "Upload a clear, front-facing photo, or choose one of our AI-generated models",
                  },
                  {
                    step: "02",
                    title: "Hijab or Clothing",
                    description: "Upload your own photo or select a hijab or garment from our collection",
                  },
                  {
                    step: "03",
                    title: "Get Preview",
                    description: "AI generates your try-on",
                  },
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-chocolate text-sm font-bold text-ivory">
                      {item.step}
                    </div>
                    <div className="pt-1">
                      <h3 className="font-semibold text-chocolate">{item.title}</h3>
                      <p className="text-xs text-chocolate/70">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Main Layout: Upload or Results */}
            {!generatedImage ? (
              // Upload Section
              <div className="grid md:grid-cols-2 gap-6 mb-8">

                {/* Your Photo */}
                <Card className="border-2 border-sand/70 bg-ivory transition-all hover:border-caramel hover:shadow-lg">
                  <CardContent className="p-6">
                    <div className="mb-4 flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cream">
                        <Upload className="h-4 w-4 text-caramel" />
                      </div>
                      <h3 className="font-semibold text-chocolate">Your Photo</h3>
                    </div>

                    {/* View Mode Toggle */}
                    <div className="flex gap-2 mb-4">
                      <Button
                        variant={photoViewMode === "models" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setPhotoViewMode("models")}
                        className={`flex-1 text-xs h-8 ${
                          photoViewMode === "models"
                            ? "bg-chocolate hover:bg-chocolate-dark text-ivory"
                            : "border-sand text-chocolate hover:bg-cream"
                        }`}
                      >
                        AI-generated models
                      </Button>
                      <Button
                        variant={photoViewMode === "upload" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setPhotoViewMode("upload")}
                        className={`flex-1 text-xs h-8 ${
                          photoViewMode === "upload"
                            ? "bg-chocolate hover:bg-chocolate-dark text-ivory"
                            : "border-sand text-chocolate hover:bg-cream"
                        }`}
                      >
                        Upload
                      </Button>
                    </div>

                    {photoViewMode === "models" ? (
                      // Models View
                      <div>
                        <div className="grid grid-cols-2 gap-2 mb-4">
                          {PHOTO_MODELS.map((imageUrl, index) => (
                            <div
                              key={index}
                              className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-[border-color,box-shadow] duration-150 aspect-square flex items-center justify-center bg-cream ${
                                sourceImage === imageUrl
                                  ? "border-chocolate shadow-lg"
                                  : "border-sand/70 hover:border-caramel"
                              }`}
                              onClick={() => handleSelectPhotoModel(imageUrl)}
                            >
                              <img
                                src={imageUrl}
                                alt={`Model ${index + 1}`}
                                className="w-full h-full object-cover pointer-events-none"
                              />
                              {sourceImage === imageUrl && (
                                <div className="absolute inset-0 bg-chocolate/20 flex items-center justify-center pointer-events-none">
                                  <CheckCircle2 className="h-6 w-6 text-white" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPhotoViewMode("upload")}
                          className="w-full text-xs h-8 border-sand text-chocolate hover:bg-cream"
                        >
                          <Upload className="h-3 w-3 mr-1" />
                          Or Upload Your Own
                        </Button>
                      </div>
                    ) : (
                      // Upload View
                      <div
                        className="border-2 border-dashed border-sand rounded-xl p-6 text-center hover:border-caramel transition-all cursor-pointer bg-cream/60 min-h-[280px] flex items-center justify-center"
                        onClick={handleSourceUploadClick}
                      >
                        {sourceImage && !sourceFileName.startsWith("Model") ? (
                          <div className="space-y-3 w-full">
                            <div className="relative w-full rounded-lg overflow-hidden shadow-md">
                              <img
                                src={sourceImage}
                                alt="Your photo"
                                className="w-full h-auto max-h-[180px] object-contain mx-auto pointer-events-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-chocolate/80 font-medium truncate">{sourceFileName}</p>
                              <Button variant="outline" size="sm" className="w-full text-xs h-8">
                                <Upload className="h-3 w-3 mr-1" />
                                Change
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="w-12 h-12 mx-auto rounded-full bg-cream flex items-center justify-center">
                              <ImageIcon className="h-6 w-6 text-caramel" />
                            </div>
                            <p className="font-semibold text-chocolate text-sm">Upload Your Photo</p>
                            <p className="text-xs text-chocolate/70">JPG, PNG • Max 10MB</p>
                          </div>
                        )}
                        <input
                          ref={sourceInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleSourceFileChange}
                          className="hidden"
                        />
                      </div>
                    )}
                    <p className="mt-2 text-xs text-chocolate flex items-start gap-2">
                      <Shield className="h-3 w-3 mt-0.5 flex-shrink-0" />
                      <span>Processed securely, never shared</span>
                    </p>
                  </CardContent>
                </Card>

                {/* Hijab Design - With Collection & Upload */}
                <Card className="border-2 border-sand/70 bg-ivory transition-all hover:border-caramel hover:shadow-lg">
                  <CardContent className="p-6">
                    <div className="mb-4 flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cream">
                        <Wand2 className="h-4 w-4 text-chocolate" />
                      </div>
                      <h3 className="font-semibold text-chocolate">{isClothing ? "Garment" : "Hijab"} Design</h3>
                    </div>

                    {/* Hijab / Clothing switch */}
                    <div className="flex gap-1 mb-4 rounded-full bg-cream p-1">
                      {([["hijab", "Hijabs", Wand2], ["clothing", "Clothing", Shirt]] as const).map(([type, label, Icon]) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => switchItemType(type)}
                          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors ${
                            itemType === type ? "bg-chocolate text-ivory" : "text-chocolate/70 hover:text-chocolate"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* View Mode Toggle */}
                    <div className="flex gap-2 mb-4">
                      <Button
                        variant={hijabViewMode === "collection" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setHijabViewMode("collection")}
                        className={`flex-1 text-xs h-8 ${
                          hijabViewMode === "collection"
                            ? "bg-chocolate hover:bg-chocolate-dark text-ivory"
                            : "border-sand text-chocolate hover:bg-cream"
                        }`}
                      >
                        Collection
                      </Button>
                      <Button
                        variant={hijabViewMode === "upload" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setHijabViewMode("upload")}
                        className={`flex-1 text-xs h-8 ${
                          hijabViewMode === "upload"
                            ? "bg-chocolate hover:bg-chocolate-dark text-ivory"
                            : "border-sand text-chocolate hover:bg-cream"
                        }`}
                      >
                        Upload
                      </Button>
                    </div>

                    {hijabViewMode === "collection" ? (
                      <div>
                        {/* Split layout: grille à gauche, preview à droite */}
                        <div className="flex gap-3 mb-4">

                          {/* Grille des hijabs */}
                          <div className="grid grid-cols-2 gap-2 flex-shrink-0">
                            {collection.map((imageUrl, index) => (
                              <div
                                key={index}
                                className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-[border-color,box-shadow] duration-150 w-[72px] h-[72px] flex items-center justify-center bg-cream ${
                                  referenceImage === imageUrl
                                    ? "border-chocolate shadow-lg"
                                    : "border-sand/70"
                                }`}
                                onClick={() => handleSelectHijabFromCollection(imageUrl)}
                              >
                                {/* ✅ pointer-events-none sur l'image et l'overlay pour éviter le flicker */}
                                <img
                                  src={imageUrl}
                                  alt={`${itemLabel} ${index + 1}`}
                                  className="w-full h-full object-cover pointer-events-none"
                                />
                                {referenceImage === imageUrl && (
                                  <div className="absolute inset-0 bg-chocolate/20 flex items-center justify-center pointer-events-none">
                                    <CheckCircle2 className="h-4 w-4 text-white" />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>

                          {/* Preview du résultat exemple */}
                          <div className="flex-1 rounded-lg overflow-hidden border-2 border-sand/70 bg-cream relative min-h-[160px]">
                            {(() => {
                              const previewIndex =
                                referenceImage !== null && collection.includes(referenceImage)
                                  ? collection.indexOf(referenceImage)
                                  : null;

                              if (previewIndex !== null && sampleResults[previewIndex]) {
                                return (
                                  <>
                                    <img
                                      src={sampleResults[previewIndex]}
                                      alt="Result example"
                                      className="w-full h-full object-cover transition-all duration-300 pointer-events-none"
                                    />
                                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2 pointer-events-none">
                                      <p className="text-white text-xs font-medium text-center">
                                        ✨ Example result
                                      </p>
                                    </div>
                                  </>
                                );
                              }

                              return (
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3">
                                  <Eye className="h-6 w-6 text-caramel mb-2" />
                                  <p className="text-xs text-chocolate/60 font-medium">
                                    Select {isClothing ? "a garment" : "a hijab"} to preview result
                                  </p>
                                </div>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Hijab sélectionné - label */}
                        {referenceImage && collection.includes(referenceImage) && (
                          <p className="text-xs text-chocolate font-medium mb-3 text-center">
                            ✓ {isClothing ? CLOTHING_LABELS[collection.indexOf(referenceImage)] : `Hijab ${collection.indexOf(referenceImage) + 1}`} selected
                          </p>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setHijabViewMode("upload")}
                          className="w-full text-xs h-8 border-sand text-chocolate hover:bg-cream"
                        >
                          <Upload className="h-3 w-3 mr-1" />
                          Or Upload Your Own
                        </Button>
                      </div>
                    ) : (
                      // Upload View
                      <div
                        className="border-2 border-dashed border-sand rounded-xl p-6 text-center hover:border-caramel transition-all cursor-pointer bg-cream/60 min-h-[280px] flex items-center justify-center"
                        onClick={handleReferenceUploadClick}
                      >
                        {referenceImage && !referenceFileName.startsWith("Collection") ? (
                          <div className="space-y-3 w-full">
                            <div className="relative w-full rounded-lg overflow-hidden shadow-md">
                              <img
                                src={referenceImage}
                                alt={`${itemLabel} design`}
                                className="w-full h-auto max-h-[180px] object-contain mx-auto pointer-events-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-chocolate/80 font-medium truncate">{referenceFileName}</p>
                              <Button variant="outline" size="sm" className="w-full text-xs h-8">
                                <Upload className="h-3 w-3 mr-1" />
                                Change
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="w-12 h-12 mx-auto rounded-full bg-cream flex items-center justify-center">
                              <Wand2 className="h-6 w-6 text-chocolate" />
                            </div>
                            <p className="font-semibold text-chocolate text-sm">Upload {isClothing ? "Garment" : "Hijab"} Design</p>
                            <p className="text-xs text-chocolate/70">{isClothing ? "Any garment photo or design" : "Any hijab photo or design"}</p>
                          </div>
                        )}
                        <input
                          ref={referenceInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleReferenceFileChange}
                          className="hidden"
                        />
                      </div>
                    )}

                    <p className="mt-2 text-xs text-chocolate flex items-start gap-2">
                      <Sparkles className="h-3 w-3 mt-0.5 flex-shrink-0" />
                      <span>Choose from collection or upload</span>
                    </p>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {/* Credit pack: shown only once the free try-ons are used */}
            {outOfCredits && STARTER_PRODUCT_ID && !generatedImage && (
              <div className="mx-auto mb-8 max-w-md rounded-3xl border border-sand/70 bg-cream/60 p-8 text-center">
                <Crown className="mx-auto mb-3 h-6 w-6 text-caramel" />
                <h3 className="font-heading text-2xl text-chocolate">You have used your free try-ons</h3>
                <p className="mt-2 text-sm text-chocolate/70">Keep trying, with a small pack of 10 try-ons.</p>
                <p className="mt-5 font-heading text-4xl text-chocolate">$1 <span className="text-base text-chocolate/60">· 10 try-ons</span></p>
                <Button onClick={handleBuyCredits} className="mt-6 rounded-full bg-chocolate px-8 text-ivory hover:bg-chocolate-dark">
                  Get 10 try-ons
                </Button>
              </div>
            )}

            {/* Action Buttons - Center */}
            <div className="flex flex-col items-center gap-3 mb-8">
              {!generatedImage ? (
                <>
                  <Button
                    onClick={handleGenerate}
                    disabled={!sourceImage || !referenceImage || isGenerating}
                    size="lg"
                    className="bg-chocolate hover:bg-chocolate-dark text-ivory rounded-full px-8 shadow-lg disabled:opacity-60"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-2" />
                        Generate Try-On
                      </>
                    )}
                  </Button>

                  {(sourceImage ?? referenceImage) && (
                    <Button
                      onClick={handleReset}
                      disabled={isGenerating}
                      variant="outline"
                      size="sm"
                      className="border-sand text-chocolate hover:bg-cream"
                    >
                      <RotateCcw className="h-3 w-3 mr-2" />
                      Clear
                    </Button>
                  )}
                </>
              ) : null}
            </div>

            {/* Loading State - Compact */}
            {isGenerating && (
              <Card ref={progressRef} className="border-2 border-sand/70 bg-ivory mb-8 max-w-sm mx-auto">
                <CardContent className="p-8">
                  <div className="text-center">
                    <Loader2 className="h-10 w-10 animate-spin text-caramel mx-auto mb-4" />
                    <h3 className="font-bold text-chocolate mb-2">Creating Your Try-On</h3>
                    <p className="text-sm text-chocolate/70 mb-4">Adapting {isClothing ? "the garment" : "the hijab"} to you...</p>

                    <div className="w-full bg-gray-200 rounded-full h-2 mb-2 overflow-hidden">
                      <div
                        className="bg-gold h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-caramel font-semibold">{Math.round(progress)}%</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Result Section - Compact Horizontal Layout */}
            {generatedImage && !isGenerating && (
              <div className="space-y-6">
                <Card className="border-2 border-sand/70 bg-ivory">
                  <CardContent className="p-6">
                    <div className="grid md:grid-cols-3 gap-6">
                      {/* Left: Input Images */}
                      <div className="space-y-4">
                        <div>
                          <p className="text-xs font-semibold text-chocolate/70 mb-2">Your Photo</p>
                          {sourceImage ? (
                            <div className="rounded-lg overflow-hidden border border-sand/70 bg-cream cursor-pointer hover:shadow-md transition-all" onClick={() => setSelectedModal(sourceImage)}>
                              <img
                                src={sourceImage}
                                alt="Your photo"
                                className="w-full h-auto max-h-[200px] object-contain pointer-events-none"
                              />
                            </div>
                          ) : (
                            <div className="rounded-lg border-2 border-dashed border-gray-300 aspect-square flex items-center justify-center">
                              <ImageIcon className="h-6 w-6 text-gray-400" />
                            </div>
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-chocolate/70 mb-2">{itemLabel} Design</p>
                          {referenceImage ? (
                            <div className="rounded-lg overflow-hidden border border-sand/70 bg-cream cursor-pointer hover:shadow-md transition-all" onClick={() => setSelectedModal(referenceImage)}>
                              <img
                                src={referenceImage}
                                alt={`${itemLabel} design`}
                                className="w-full h-auto max-h-[200px] object-contain pointer-events-none"
                              />
                            </div>
                          ) : (
                            <div className="rounded-lg border-2 border-dashed border-gray-300 aspect-square flex items-center justify-center">
                              <Wand2 className="h-6 w-6 text-gray-400" />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Center/Right: Result */}
                      <div className="md:col-span-2">
                        <div className="flex items-center justify-between mb-3">
  <div className="flex items-center gap-2">
    <CheckCircle2 className="h-5 w-5 text-caramel" />
    <h3 className="font-bold text-chocolate">Your Virtual Try-On</h3>
  </div>
</div>

{/* Regenerate hint */}
<div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-cream border border-sand/70">
  <Sparkles className="h-3.5 w-3.5 text-caramel flex-shrink-0" />
  <p className="text-xs text-chocolate">
    Not quite right? AI results can vary —{" "}
    <button
      onClick={() => {
        setGeneratedImage(null);
        void handleGenerate();
      }}
      className="font-semibold underline underline-offset-2 hover:text-chocolate-dark transition-colors"
    >
      Regenerate
    </button>{" "}
    for a fresh attempt ✨
  </p>
</div>

                        <div className="relative rounded-xl overflow-hidden shadow-lg border border-sand/70 bg-white group cursor-pointer" onClick={() => setSelectedModal(generatedImage)}>
                          <img
                            src={generatedImage}
                            alt="Virtual try-on result"
                            className="w-full h-auto max-h-[400px] object-contain pointer-events-none"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                            <ZoomIn className="h-8 w-8 text-white" />
                          </div>
                        </div>
                        <p className="text-xs text-chocolate/60 mt-2 text-center">Click to view full size</p>

                        {/* Action Buttons */}
                        <div className="flex gap-2 mt-4">
                          <Button
                            onClick={handleDownloadImage}
                            disabled={isDownloading}
                            className="flex-1 bg-chocolate hover:bg-chocolate-dark text-ivory rounded-full text-sm h-9"
                          >
                            {isDownloading ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <>
                                <Download className="h-3 w-3 mr-2" />
                                Download
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={handleSaveProject}
                            disabled={isSaving}
                            variant="outline"
                            className="flex-1 border-sand text-chocolate hover:bg-cream text-sm h-9"
                          >
                            {isSaving ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <>
                                <Save className="h-3 w-3 mr-2" />
                                Save
                              </>
                            )}
                          </Button>
                        </div>

                        {/* Bouton Regenerate */}
                        <Button
                          onClick={() => {
                            setGeneratedImage(null);
                            void handleGenerate();
                          }}
                          disabled={isGenerating}
                          variant="outline"
                          className="w-full border-sand text-chocolate hover:bg-cream text-sm h-9 mt-2"
                        >
                          {isGenerating ? (
                            <>
                              <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                              Regenerating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3 w-3 mr-2" />
                              Regenerate
                            </>
                          )}
                        </Button>

                        <Button
                          onClick={handleReset}
                          variant="outline"
                          className="w-full border-sand text-chocolate hover:bg-cream text-sm h-9 mt-2"
                        >
                          <RotateCcw className="h-3 w-3 mr-2" />
                          Try Another
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <Card className="border-2 border-red-200/60 bg-red-50 mb-8 max-w-sm mx-auto">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <X className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-900 text-sm">Error</p>
                      <p className="text-xs text-red-700 mt-1">{error}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Previous Try-Ons Section */}
          {userProjects.length > 0 && (
            <div className="border-t border-sand/70 bg-ivory px-4 py-8">
              <div className="mx-auto max-w-7xl">
                <h2 className="text-xl font-bold text-chocolate mb-4">Your Try-Ons</h2>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {userProjects.slice(0, 12).map((project) => (
                    <div
                      key={project.id}
                      className="group relative cursor-pointer"
                      onClick={() => loadProject(project)}
                    >
                      <div className="relative aspect-square overflow-hidden rounded-lg border border-sand/70 bg-white shadow-sm transition-[border-color,box-shadow] duration-150 hover:shadow-lg hover:border-caramel">
                        <img
                          src={project.imageUrl}
                          alt={project.name ?? "Virtual try-on"}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 pointer-events-none"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                          <Eye className="h-5 w-5 text-white" />
                        </div>
                      </div>
                      <p className="text-xs text-chocolate/80 mt-2 truncate font-medium">
                        {project.name ?? "Untitled"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Trust Banner */}
          <div className="border-t border-sand/70 bg-ivory py-6">
            <div className="mx-auto max-w-7xl px-4">
              <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-chocolate/80">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-caramel" />
                  <span>100% Private</span>
                </div>
                <div className="h-4 w-px bg-gray-300" />
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-caramel" />
                  <span>AI-Powered</span>
                </div>
                <div className="h-4 w-px bg-gray-300" />
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-caramel" />
                  <span>Realistic Results</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal - View Image Full Size */}
        {selectedModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              {/* Close Button */}
              <div className="sticky top-0 flex items-center justify-between p-4 border-b border-sand/50 bg-ivory/95 backdrop-blur">
                <h2 className="text-lg font-bold text-chocolate">
                  Image Preview
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedModal(null)}
                  className="text-chocolate/70 hover:text-chocolate hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {/* Image Display */}
              <div className="p-6">
                <div className="rounded-xl overflow-hidden flex items-center justify-center bg-gray-50">
                  <img
                    src={selectedModal}
                    alt="Full size preview"
                    className="w-full h-auto max-h-[600px] object-contain"
                  />
                </div>
              </div>

              {/* Buttons at Bottom */}
              <div className="sticky bottom-0 flex gap-3 p-6 border-t border-sand/50 bg-ivory/95 backdrop-blur">
                {selectedModal && (
                  <Button
                    onClick={handleDownloadImage}
                    disabled={isDownloading}
                    className="flex-1 gap-2 bg-chocolate hover:bg-chocolate-dark text-ivory rounded-full"
                  >
                    {isDownloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Download
                      </>
                    )}
                  </Button>
                )}
                <Button
                  onClick={() => setSelectedModal(null)}
                  className="flex-1 border-sand text-chocolate hover:bg-cream"
                  variant="outline"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </SignedIn>
    </>
  );
}