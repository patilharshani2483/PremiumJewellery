import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/manrope/wght.css";
import "./styles/base.css";
import "./styles/gallery.css";
import "./styles/chrome.css";
import "./styles/pages.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { lazy, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Home from "./home/Home";
import { Shell } from "./layout/Shell";
import { ApiError } from "./lib/api";
import { boot } from "./lib/store";
import { Crash, NotFound } from "./pages/NotFound";

const Shop = lazy(() => import("./pages/Shop"));
const Product = lazy(() => import("./pages/Product"));
const Collections = lazy(() => import("./pages/Collections"));
const Gallery = lazy(() => import("./pages/Gallery"));
const PartyWear = lazy(() => import("./pages/PartyWear"));
const Bag = lazy(() => import("./pages/Bag"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Account = lazy(() => import("./pages/Account"));
const page = (name: "Login" | "Register" | "Forgot" | "Reset") => lazy(() => import("./pages/Auth").then((m) => ({ default: m[name] })));
const info = (name: "About" | "Help" | "Contact" | "Privacy" | "Terms" | "Track") => lazy(() => import("./pages/Info").then((m) => ({ default: m[name] })));
const [Login, Register, Forgot, Reset] = (["Login", "Register", "Forgot", "Reset"] as const).map(page);
const [About, Help, Contact, Privacy, Terms, Track] = (["About", "Help", "Contact", "Privacy", "Terms", "Track"] as const).map(info);
const Admin = lazy(() => import("./admin/Admin"));

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 20000, refetchOnWindowFocus: (q) => q.state.status === "error", retry: (n, e) => n < 5 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } } });
const router = createBrowserRouter([
  {
    element: <Shell />, errorElement: <Crash />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/shop/:slug?", element: <Shop /> },
      { path: "/collections", element: <Collections /> },
      { path: "/gallery", element: <Gallery /> },
      { path: "/collections/party-wear", element: <PartyWear /> },
      { path: "/collections/:collection", element: <Shop /> },
      { path: "/product/:slug", element: <Product /> },
      { path: "/bag", element: <Bag /> }, { path: "/checkout", element: <Checkout /> }, { path: "/wishlist", element: <Wishlist /> },
      { path: "/login", element: <Login /> }, { path: "/register", element: <Register /> }, { path: "/forgot-password", element: <Forgot /> }, { path: "/reset-password", element: <Reset /> },
      { path: "/account/*", element: <Account /> },
      { path: "/track", element: <Track /> }, { path: "/about", element: <About /> }, { path: "/help", element: <Help /> }, { path: "/contact", element: <Contact /> }, { path: "/privacy", element: <Privacy /> }, { path: "/terms", element: <Terms /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  { path: "/admin/*", element: <Admin />, errorElement: <Crash /> },
]);
void boot();
createRoot(document.getElementById("root")!).render(<StrictMode><QueryClientProvider client={client}><MotionConfig reducedMotion="user"><RouterProvider router={router} /></MotionConfig></QueryClientProvider></StrictMode>);
