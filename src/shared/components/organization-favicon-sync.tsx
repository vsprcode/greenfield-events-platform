"use client";

import { useEffect } from "react";
import { isImageLogoMarkSource } from "@/shared/lib/logo-mark";

export function OrganizationFaviconSync({
  faviconMark,
}: {
  faviconMark?: string;
}) {
  useEffect(() => {
    const href =
      faviconMark && isImageLogoMarkSource(faviconMark) ? faviconMark : "/favicon.ico";
    const applyFaviconHref = () => {
      const iconLinks = Array.from(
        document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'),
      );

      if (iconLinks.length === 0) {
        const fallbackLink = document.createElement("link");
        fallbackLink.setAttribute("rel", "icon");
        fallbackLink.setAttribute("href", href);
        fallbackLink.setAttribute("data-organization-favicon", "true");
        document.head.appendChild(fallbackLink);
        return;
      }

      iconLinks.forEach((link, index) => {
        if (link.getAttribute("href") !== href) {
          link.setAttribute("href", href);
        }

        if (link.getAttribute("data-organization-favicon") !== "true") {
          link.setAttribute("data-organization-favicon", "true");
        }

        if (index > 0) {
          if (link.getAttribute("media") !== "not all") {
            link.setAttribute("media", "not all");
          }
        } else if (link.hasAttribute("media")) {
          link.removeAttribute("media");
        }
      });
    };

    applyFaviconHref();

    const observer = new MutationObserver(() => {
      applyFaviconHref();
    });

    observer.observe(document.head, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["href", "rel"],
    });

    return () => {
      observer.disconnect();
    };
  }, [faviconMark]);

  return null;
}
