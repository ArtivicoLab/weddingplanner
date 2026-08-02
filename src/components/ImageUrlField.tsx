// A "photo URL" field used across Moodboard/Decor/Flowers/Attire/Shot List/
// Venue Comparison — paste an external link OR upload a photo straight from
// this device to the couple's own Google Drive (see lib/google/drive.ts for
// why Drive, not our own backend or the Sheet cell itself, is where the
// bytes actually live). Either path ends up as the same plain URL string, so
// callers keep treating this exactly like a text field.
import { useState } from "react";
import { IconUpload } from "./icons";
import { useSync } from "../stores/useSync";
import { useToast } from "../stores/useToast";
import { hasClientId } from "../lib/google/auth";
import { ImageTooLargeError, uploadImageToDrive } from "../lib/google/drive";

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function ImageUrlField({ id, label, value, onChange, placeholder = "https://…", autoFocus }: Props) {
  const connected = useSync((s) => s.connected);
  const { show } = useToast();
  const [uploading, setUploading] = useState(false);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      show({ message: "That's not an image file." });
      return;
    }
    setUploading(true);
    try {
      // A direct result of the user's own file-picker tap, so the popup
      // consent path (allowInteractive=true) is safe to take here.
      const url = await uploadImageToDrive(file, true);
      onChange(url);
      show({ message: "Photo uploaded" });
    } catch (err) {
      const message = err instanceof ImageTooLargeError ? err.message : "Couldn't upload that photo. Try again, or paste a link instead.";
      show({ message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="input"
        type="url"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {connected ? (
        <label className="btn btn--ghost btn--auto" style={{ cursor: uploading ? "default" : "pointer", marginTop: 8 }}>
          <IconUpload size={14} /> {uploading ? "Uploading…" : "Choose from device"}
          <input
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleFile(file);
            }}
          />
        </label>
      ) : (
        hasClientId && (
          <p className="muted fs-13" style={{ marginTop: 6 }}>
            Connect Google in Settings to upload photos straight from your device.
          </p>
        )
      )}
    </div>
  );
}
