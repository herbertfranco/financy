import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  showCloseButton?: boolean;
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  showCloseButton = true,
}: ModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-[400px]",
    md: "max-w-[521px]",
    lg: "max-w-[640px]",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />

      {/* Modal */}
      <div
        className={`relative bg-[#171718] border border-white/5 rounded-[40px] w-full ${sizeClasses[size]} mx-4 max-h-[90vh] overflow-hidden`}
      >
        {/* Header */}
        <div className="relative px-[31px] pt-[31px]">
          {title && (
            <h2 className="text-2xl font-bold text-white pr-12">{title}</h2>
          )}

          {/* Close Button */}
          {showCloseButton && (
            <button
              onClick={onClose}
              className="absolute top-[31px] right-[31px] w-12 h-12 flex items-center justify-center bg-white/5 rounded-full hover:bg-white/10 transition-colors"
            >
              <X size={16} className="text-white" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="px-[31px] pb-[31px] pt-6 overflow-y-auto max-h-[calc(90vh-100px)]">
          {children}
        </div>
      </div>
    </div>
  );
}
