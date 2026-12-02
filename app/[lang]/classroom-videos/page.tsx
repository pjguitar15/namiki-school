import type { Metadata } from "next";

import AnnouncementBar from "../../components/AnnouncementBar";
import ClassroomGallery from "../../components/ClassroomGallery";
import Footer from "../../components/Footer";
import Navbar from "../../components/Navbar";
import type { LanguageCode } from "../../constants/content";
import { createPageMetadata } from "../../constants/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: LanguageCode }>;
}): Promise<Metadata> {
  const { lang } = await params;

  return createPageMetadata({
    title: lang === "ja" ? "教室の動画と写真" : "Classroom Videos and Photos",
    description: lang === "ja"
      ? "並木英会話スクールの教室の様子を動画と写真でご覧いただけます。"
      : "See classroom activities at Namiki English School in videos and photos.",
    path: "/classroom-videos",
    locale: lang,
  });
}

export default function ClassroomVideosPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        <ClassroomGallery />
      </main>
      <Footer />
    </div>
  );
}
