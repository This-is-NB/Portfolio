import { lazy, Suspense } from "react";

const Page = import.meta.env.DEV && new URLSearchParams(location.search).get("mode") === "realm"
  ? lazy(() => import("./pages/realm/Realm"))
  : lazy(() => import("./pages/home/HomePage"));

export default function App() {
  return <Suspense fallback={null}><Page /></Suspense>;
}
