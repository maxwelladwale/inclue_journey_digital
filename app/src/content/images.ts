import data from "./data.json";
import giftPdf from "../assets/gift-card.pdf?url";

const cardUrls = import.meta.glob("../assets/cards/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
/** Card artwork by key (file name without extension). */
export const IMG: Record<string, string> = {};
for (const [p, url] of Object.entries(cardUrls)) IMG[p.split("/").pop()!.replace(".webp", "")] = url;
export const GIFTPDF: string = giftPdf;
export const DATA = data;
