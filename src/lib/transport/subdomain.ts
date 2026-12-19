"use client";

import { useEffect, useState } from "react";

export const TRANSPORT_SUBDOMAIN_URL = "https://transportes.gwdigitalcompany.com";
export const TRANSPORT_PATH_PREFIX = "/app/gw-transport";

export function detectTransportSubdomain(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return host === "transportes.localhost" || host.startsWith("transportes.");
}

/**
 * Resolve o caminho interno do GW Transport de acordo com o host atual:
 * - Em `transportes.gwdigitalcompany.com`: `/bilhetes`, `/login`, `/admin`, `/`
 * - Em `gwdigitalcompany.com`: `/app/gw-transport/bilhetes`, `/app/gw-transport/login`, etc.
 */
export function useTransportPath() {
  const [isSubdomain, setIsSubdomain] = useState(false);

  useEffect(() => {
    setIsSubdomain(detectTransportSubdomain());
  }, []);

  const to = (subpath = "") => {
    const normalized = !subpath || subpath === "/" ? "" : subpath.startsWith("/") ? subpath : `/${subpath}`;
    const activeSubdomain = isSubdomain || detectTransportSubdomain();
    if (activeSubdomain) {
      return normalized || "/";
    }
    return `${TRANSPORT_PATH_PREFIX}${normalized}`;
  };

  const stripPrefix = (pathname: string) => {
    if (pathname.startsWith(TRANSPORT_PATH_PREFIX)) {
      const stripped = pathname.slice(TRANSPORT_PATH_PREFIX.length);
      return stripped || "/";
    }
    return pathname || "/";
  };

  return { isSubdomain, to, stripPrefix };
}
