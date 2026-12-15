"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { FormMessage } from "../components/ui/field";
import { removePhoto, uploadPhoto } from "./actions";

const SIDE = 512;

/** Crops the middle square of the photo and shrinks it to a small JPEG, on the phone. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no blob"))), "image/jpeg", 0.85),
  );
}

export function PhotoPicker({ hasPhoto }: { hasPhoto: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<{ ok: boolean; message?: string } | null>(null);
  const [pending, start] = useTransition();

  function pick(file: File | undefined) {
    if (!file) return;
    start(async () => {
      try {
        const form = new FormData();
        form.append("photo", new File([await shrink(file)], "photo.jpg", { type: "image/jpeg" }));
        setState(await uploadPhoto(form));
      } catch {
        setState({ ok: false, message: "That photo didn't work. Try another one." });
      }
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => input.current?.click()} disabled={pending}>
          {pending ? "Saving photo…" : hasPhoto ? "Change photo" : "Add a photo"}
        </Button>
        {hasPhoto && (
          <Button variant="quiet" disabled={pending} onClick={() => start(async () => setState(await removePhoto()))}>
            Remove
          </Button>
        )}
      </div>
      <FormMessage state={state} />
    </div>
  );
}
