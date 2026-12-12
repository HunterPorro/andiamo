"use client";

export function Photo({ src, label, alt }: { src: string; label?: string; alt: string }) {
  return (
    <div className="photo">
      <img
        src={src}
        alt={alt}
        width={1200}
        height={800}
        loading="lazy"
        decoding="async"
        onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
      />
      {label && <span>{label}</span>}
    </div>
  );
}
