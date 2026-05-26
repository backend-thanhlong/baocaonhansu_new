import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/landing/navbar";
import { Hero } from "@/components/landing/hero";
import { Features } from "@/components/landing/features";
import { Footer } from "@/components/landing/footer";
import { getSiteSettings } from "@/actions/settings";

export default async function Home() {
  const session = await auth();
  const settings = await getSiteSettings();

  // If user is already logged in, redirect them to their dashboard
  if (session?.user) {
    if (session.user.role === "ADMIN") {
      redirect("/admin");
    } else {
      redirect("/facility");
    }
  }

  // Display the public landing page for unauthenticated users
  return (
    <div className="flex min-h-screen flex-col font-sans">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <Hero settings={settings} />
        <Features />
      </main>
      <Footer settings={settings} />
    </div>
  );
}
