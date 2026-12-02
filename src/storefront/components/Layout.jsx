"use client";

import { Suspense } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import SmoothScroll from "./experience/SmoothScroll";
import CustomCursor from "./experience/CustomCursor";
import ScrollProgress from "./experience/ScrollProgress";

function Layout({ children }) {
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <SmoothScroll />
      <ScrollProgress />
      <CustomCursor />
      <Suspense fallback={<div className="h-20" />}>
        <Navbar />
      </Suspense>
      <main className="w-full flex-1 pt-20">{children}</main>
      <Footer />
    </div>
  );
}

export default Layout;
