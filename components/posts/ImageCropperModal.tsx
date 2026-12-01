"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";

export type AspectPreset = "original" | "1:1" | "16:9" | "4:3" | "4:5";

const ASPECT_RATIOS: Record<AspectPreset, number | null> = {
  original: null,
  "1:1": 1,
  "16:9": 16 / 9,
  "4:3": 4 / 3,
  "4:5": 4 / 5,
};

interface ImageCropperModalProps {
  file: File | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (croppedFile: File, aspect: AspectPreset) => void;
}

export function ImageCropperModal({
  file,
  isOpen,
  onClose,
  onConfirm,
}: ImageCropperModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [aspect, setAspect] = useState<AspectPreset>("16:9");
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    if (!file) {
      setImgEl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      // Suggest a clean aspect if image is unusually tall or wide
      if (ratio < 0.7) setAspect("4:5");
      else if (ratio > 1.9) setAspect("16:9");
      else setAspect("original");
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const targetRatio =
      ASPECT_RATIOS[aspect] ?? imgEl.naturalWidth / Math.max(1, imgEl.naturalHeight);

    const previewW = 480;
    const previewH = Math.round(previewW / targetRatio);
    canvas.width = previewW;
    canvas.height = previewH;

    ctx.clearRect(0, 0, previewW, previewH);

    // Compute cover dimensions
    const imgRatio = imgEl.naturalWidth / Math.max(1, imgEl.naturalHeight);
    let drawW = previewW;
    let drawH = previewH;
    if (imgRatio > targetRatio) {
      drawH = previewH * zoom;
      drawW = drawH * imgRatio;
    } else {
      drawW = previewW * zoom;
      drawH = drawW / imgRatio;
    }

    const maxShiftX = Math.max(0, (drawW - previewW) / 2);
    const maxShiftY = Math.max(0, (drawH - previewH) / 2);
    const dx = (previewW - drawW) / 2 + (offsetX / 100) * maxShiftX;
    const dy = (previewH - drawH) / 2 + (offsetY / 100) * maxShiftY;

    ctx.drawImage(imgEl, dx, dy, drawW, drawH);
  }, [imgEl, aspect, zoom, offsetX, offsetY]);

  const handleApply = () => {
    if (!imgEl || !file) return;
    if (aspect === "original" && zoom === 1 && offsetX === 0 && offsetY === 0) {
      onConfirm(file, "original");
      return;
    }

    const targetRatio =
      ASPECT_RATIOS[aspect] ?? imgEl.naturalWidth / Math.max(1, imgEl.naturalHeight);
    const outW = Math.min(1600, imgEl.naturalWidth);
    const outH = Math.round(outW / targetRatio);

    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext("2d");
    if (!ctx) return;

    const imgRatio = imgEl.naturalWidth / Math.max(1, imgEl.naturalHeight);
    let drawW = outW;
    let drawH = outH;
    if (imgRatio > targetRatio) {
      drawH = outH * zoom;
      drawW = drawH * imgRatio;
    } else {
      drawW = outW * zoom;
      drawH = drawW / imgRatio;
    }
    const maxShiftX = Math.max(0, (drawW - outW) / 2);
    const maxShiftY = Math.max(0, (drawH - outH) / 2);
    const dx = (outW - drawW) / 2 + (offsetX / 100) * maxShiftX;
    const dy = (outH - drawH) / 2 + (offsetY / 100) * maxShiftY;

    ctx.drawImage(imgEl, dx, dy, drawW, drawH);
    outCanvas.toBlob(
      (blob) => {
        if (!blob) return;
        const cropped = new File(
          [blob],
          file.name.replace(/\.[^.]+$/, "") + "-cropped.jpg",
          { type: "image/jpeg" }
        );
        onConfirm(cropped, aspect);
      },
      "image/jpeg",
      0.92
    );
  };

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title="Crop & Fit Image" />
      <VStack gap={4} padding={4}>
        <HStack justify="between" align="center" wrap="wrap" gap={2}>
          <Text color="secondary" size="sm">
            Ensure your image fits cleanly in the feed before uploading.
          </Text>
          {naturalSize.w > 0 && (
            <Badge
              variant="neutral"
              label={`${naturalSize.w}×${naturalSize.h}`}
            />
          )}
        </HStack>

        <SegmentedControl
          label="Aspect ratio"
          value={aspect}
          onChange={(v) => setAspect(v as AspectPreset)}
        >
          <SegmentedControlItem value="original" label="Original" />
          <SegmentedControlItem value="16:9" label="16:9" />
          <SegmentedControlItem value="4:3" label="4:3" />
          <SegmentedControlItem value="1:1" label="1:1" />
          <SegmentedControlItem value="4:5" label="4:5" />
        </SegmentedControl>

        <canvas
          ref={canvasRef}
          style={{
            width: "100%",
            maxHeight: 340,
            objectFit: "contain",
            borderRadius: "var(--radius-md)",
            background: "var(--color-bg-muted)",
          }}
        />

        <VStack gap={2}>
          <HStack justify="between">
            <Text size="2xs" color="secondary">
              Zoom ({zoom.toFixed(1)}x)
            </Text>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </HStack>
          <HStack justify="between">
            <Text size="2xs" color="secondary">
              Pan X
            </Text>
            <input
              type="range"
              min={-100}
              max={100}
              step={5}
              value={offsetX}
              onChange={(e) => setOffsetX(Number(e.target.value))}
            />
          </HStack>
          <HStack justify="between">
            <Text size="2xs" color="secondary">
              Pan Y
            </Text>
            <input
              type="range"
              min={-100}
              max={100}
              step={5}
              value={offsetY}
              onChange={(e) => setOffsetY(Number(e.target.value))}
            />
          </HStack>
        </VStack>

        <HStack justify="end" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button label="Use Cropped Image" variant="primary" onClick={handleApply} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
