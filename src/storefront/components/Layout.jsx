"use client";

import { Suspense } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import SmoothScroll from "./experience/SmoothScroll";
import CustomCursor from "./experience/CustomCursor";
import ScrollProgress from "./experience/ScrollProgress";
import ShimmerPause from "./experience/ShimmerPause";
import { useAnnouncement } from "./AnnouncementBar";

function Layout({ children }) {
  // The announcement bar sits inside the fixed navbar; --bar-h pushes the page down by its height.
  const hasBar = Boolean(useAnnouncement());
  return (
    <div
      className="bg-background text-foreground flex min-h-screen flex-col"
      style={{ "--bar-h": hasBar ? "2.25rem" : "0px" }}
    >
      <SmoothScroll />
      <ScrollProgress />
      <CustomCursor />
      <ShimmerPause />
      <Suspense fallback={<div className="h-20" />}>
        <Navbar />
      </Suspense>
      <main className="w-full flex-1 pt-[calc(5rem+var(--bar-h,0px))]">{children}</main>
      <Footer />
    </div>
  );
}

export default Layout;
