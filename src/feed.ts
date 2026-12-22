import { createContext, useContext } from "react";
import { Post } from "./content";
export type Site = Record<string, string>;
export const Context = createContext<{ posts: Post[]; site: Site }>({ posts: [], site: {} });
export const useFeed = () => useContext(Context);
export async function api(url: string, data?: unknown) {
  const res = await fetch(
    import.meta.env.STATIC_EDITION && url === "feed" ? "/edition.json" : "/api/" + url,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Please try again");
  return result;
}
export const photo = (file: File) =>
  new Promise<string>((resolve, reject) => {
    if (file.size > 3000000) return reject(Error("Choose an image smaller than 3 MB"));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(Error("File unavailable"));
    r.readAsDataURL(file);
  });
