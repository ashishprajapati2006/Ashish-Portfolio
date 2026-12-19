"use client";
import Link from "next/link";
import { lazy, Suspense } from "react";
const ObjectView = lazy(() => import("../components/3d/ObjectView"));
export default function Missing() {
  return (
    <div className="site">
      <div className="wrap inner split">
        <div>
          <h1>
            404<span>.</span>
          </h1>
          <p>This page could not be found.</p>
          <Link href="/" className="btn primary">
            Back home
          </Link>
        </div>
        <Suspense>
          <ObjectView kind="knot" simple={false} />
        </Suspense>
      </div>
    </div>
  );
}
