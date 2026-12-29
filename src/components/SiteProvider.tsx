"use client";

import { createContext, useContext } from "react";
import type { MenuItem } from "@/lib/site";

export interface Chrome { logo: string; phone: MenuItem[]; wide: MenuItem[]; footer: Record<string, string>; google: boolean }
const Context = createContext<Chrome | null>(null);

/** Logo, menus and footer texts from the admin panel, for the parts that stand on every page. */
export function SiteProvider({ value, children }: { value: Chrome; children: React.ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useSite = () => useContext(Context)!;
export const menuLink = (m: MenuItem) => (!m.category || m.category === "প্রচ্ছদ" ? "/" : `/category/${m.category}`);
