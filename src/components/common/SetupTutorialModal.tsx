import React from "react";
import { invoke } from "@tauri-apps/api/core";
import { X } from "lucide-react";
import tutorialData from "../../../shared/setupTutorial.json";
import { parseTextWithLinks } from "../../../shared/textLinks";

interface SetupTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SetupTutorialModal: React.FC<SetupTutorialModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const subtitle = (tutorialData as { subtitle?: string }).subtitle;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/35 flex items-center justify-center p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[85vh] flex flex-col bg-hobo-paperSolid border border-hobo-lineDark shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 border-b border-hobo-lineDark flex items-center justify-between">
          <div>
            <h3 className="text-[11px] uppercase tracking-[0.16em] text-hobo-ink font-normal">
              {tutorialData.title}
            </h3>
            {subtitle && (
              <p className="text-[10px] text-hobo-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-0.5 text-hobo-muted hover:text-hobo-red bg-transparent border-0 outline-none"
          >
            <X className="w-3.5 h-3.5 stroke-[1.5]" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs font-light select-text">
          {tutorialData.sections.map((section) => (
            <div key={section.heading} className="space-y-1.5">
              <h4 className="text-[10px] uppercase tracking-[0.14em] text-hobo-red font-normal">
                {section.heading}
              </h4>
              <ol className="list-decimal list-inside space-y-1 hobo-content-compact text-hobo-ink">
                {section.steps.map((step, idx) => (
                  <li key={idx}>
                    {parseTextWithLinks(step).map((seg, sIdx) =>
                      seg.type === "link" ? (
                        <a
                          key={sIdx}
                          href={seg.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.preventDefault();
                            void invoke("open_external_url", {
                              url: seg.href,
                            }).catch(() =>
                              window.open(
                                seg.href,
                                "_blank",
                                "noopener,noreferrer"
                              )
                            );
                          }}
                          className="text-hobo-red underline underline-offset-2 hover:opacity-80 transition-opacity break-all"
                        >
                          {seg.label}
                        </a>
                      ) : (
                        <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                      )
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
