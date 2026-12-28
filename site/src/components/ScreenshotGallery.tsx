import { useState } from "react";

export type Screenshot = {
  src: string;
  caption: string;
};

export default function ScreenshotGallery({
  screenshots,
}: {
  screenshots: Screenshot[];
}) {
  const [index, setIndex] = useState(0);
  const count = screenshots.length;
  const current = screenshots[index];

  const step = (direction: number) =>
    setIndex((i) => (i + direction + count) % count);

  return (
    <div className="w3-display-container pt-3">
      <div className="w3-display-container screenshots">
        <img
          src={current.src}
          alt={current.caption}
          style={{ width: "100%" }}
        />
        <div className="w3-display-bottomleft w3-medium w3-container w3-padding-16 w3-black">
          {current.caption}
        </div>
      </div>
      <button
        className="w3-button w3-black w3-display-left"
        onClick={() => step(-1)}
      >
        &#10094;
      </button>
      <button
        className="w3-button w3-black w3-display-right"
        onClick={() => step(1)}
      >
        &#10095;
      </button>
    </div>
  );
}
