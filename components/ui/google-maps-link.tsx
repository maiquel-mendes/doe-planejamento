"use client";

import * as React from "react";
import { Button } from "@/components/ui/button"; // Import Button

interface GoogleMapsLinkProps {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  label?: string;
}

const generateGoogleMapsUrl = (lat: number | null | undefined, lon: number | null | undefined) => {
  if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  }
  return null;
};

export function GoogleMapsLink({ latitude, longitude, label = "Ver no Google Maps" }: GoogleMapsLinkProps) {
  const url = React.useMemo(() => generateGoogleMapsUrl(parseFloat(latitude as any), parseFloat(longitude as any)), [latitude, longitude]);

  const isDisabled = !url;
  const titleText = isDisabled ? 'Insira Latitude e Longitude válidas para ver no Google Maps' : '';

  return (
    <Button
      type="button" // Added type="button" to prevent form submission
      variant="default" // Changed to default variant for better contrast
      size="sm" // Small size
      disabled={isDisabled}
      onClick={() => {
        if (url) {
          window.open(url, "_blank", "noopener noreferrer");
        }
      }}
      title={titleText}
      className="px-2 py-1 justify-self-start" // Reduced padding and justified left
    >
      {label}
    </Button>
  );
}
