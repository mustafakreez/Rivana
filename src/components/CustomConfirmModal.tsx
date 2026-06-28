import React from "react";
import { AlertTriangle, Trash2, HelpCircle, X } from "lucide-react";

interface CustomConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: "danger" | "warning" | "info";
}

export default function CustomConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = "تأكيد الحذف",
  cancelLabel = "إلغاء",
  onConfirm,
  onCancel,
  variant = "danger"
}: CustomConfirmModalProps) {
  if (!isOpen) return null;

  const getThemeClasses = () => {
    switch (variant) {
      case "danger":
        return {
          bg: "bg-rose-950/20 border-rose-500/30",
          iconBg: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
          icon: Trash2,
          btnConfirm: "bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-950/50"
        };
      case "warning":
        return {
          bg: "bg-amber-950/20 border-amber-500/30",
          iconBg: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
          icon: AlertTriangle,
          btnConfirm: "bg-amber-600 hover:bg-amber-500 text-slate-900 shadow-lg shadow-amber-950/50"
        };
      case "info":
      default:
        return {
          bg: "bg-emerald-950/20 border-emerald-500/30",
          iconBg: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
          icon: HelpCircle,
          btnConfirm: "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50"
        };
    }
  };

  const theme = getThemeClasses();
  const IconComponent = theme.icon;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" dir="rtl">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" 
        onClick={onCancel}
      />
      
      {/* Modal Card */}
      <div 
        className="relative w-full max-w-md bg-[#121824] border border-slate-800 rounded-2xl p-6 shadow-2xl shadow-black/80 transform transition-all animate-fadeIn"
        id="confirm-modal-card"
      >
        {/* Close Button */}
        <button 
          onClick={onCancel}
          className="absolute top-4 left-4 p-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Content */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className={`p-3.5 rounded-2xl ${theme.iconBg}`}>
            <IconComponent className="h-7 w-7" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-md font-bold text-white tracking-tight">{title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">{message}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 ${theme.btnConfirm}`}
          >
            {confirmLabel}
          </button>
          
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-300 rounded-xl text-xs font-bold border border-slate-800 hover:border-slate-750 transition-all duration-150"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
