import React, { useState, useEffect } from "react";
import { FileCheck, Wand2, ClipboardList, Heart, FolderKanban } from "lucide-react";
import { Pengaturan } from "../types";
import { GeneratorPerangkatAjarAIView } from "./GeneratorPerangkatAjarAIView";
import { ModulAjarAIView } from "./ModulAjarAIView";
import { AsesmenSumatifAIView } from "./AsesmenSumatifAIView";
import { GeneratorPerangkatKbcAIView } from "./GeneratorPerangkatKbcAIView";

export type AdministrasiSubTab = "perangkat_ai" | "modulai" | "asesmen_sumatif" | "perangkat_kbc";

interface AdministrasiGuruHubViewProps {
  config: Pengaturan;
  initialSubTab?: AdministrasiSubTab;
}

export const AdministrasiGuruHubView: React.FC<AdministrasiGuruHubViewProps> = ({
  config,
  initialSubTab = "perangkat_ai"
}) => {
  const [subTab, setSubTab] = useState<AdministrasiSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const tabs: Array<{
    id: AdministrasiSubTab;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "perangkat_ai",
      label: "Perangkat Ajar AI (6 Dok)",
      subtitle: "ADM-CP, TP, ATP, PROTA, PROSEM, KKTP",
      icon: FileCheck
    },
    {
      id: "modulai",
      label: "Modul Ajar Deep Learning",
      subtitle: "Mindful, Meaningful, Joyful (1 TP)",
      icon: Wand2
    },
    {
      id: "asesmen_sumatif",
      label: "Asesmen Sumatif AI",
      subtitle: "Kisi-Kisi, Bank Soal HOTS & Rubrik",
      icon: ClipboardList
    },
    {
      id: "perangkat_kbc",
      label: "Perangkat Ajar KBC (10 Dok)",
      subtitle: "Integrasi Panca Cinta & 10 Nilai PPRA",
      icon: Heart
    }
  ];

  return (
    <div className="space-y-5">
      {/* Unified Administrasi Guru Navigation Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 shadow-xs space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <FolderKanban className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                Menu Administrasi Guru AI
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kurikulum Merdeka, Deep Learning, Asesmen Sumatif, serta Kurikulum Berbasis Cinta (KBC &amp; PPRA)
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            const isKbc = tab.id === "perangkat_kbc";
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? isKbc
                      ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                      : "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    active ? "text-white" : isKbc ? "text-emerald-600 dark:text-emerald-400" : "text-blue-600 dark:text-blue-400"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{tab.label}</div>
                  <div className={`text-[10px] truncate ${active ? "text-white/85" : "text-slate-500 dark:text-slate-400"}`}>
                    {tab.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-View */}
      {subTab === "perangkat_ai" && <GeneratorPerangkatAjarAIView config={config} />}
      {subTab === "modulai" && <ModulAjarAIView config={config} />}
      {subTab === "asesmen_sumatif" && <AsesmenSumatifAIView config={config} />}
      {subTab === "perangkat_kbc" && <GeneratorPerangkatKbcAIView config={config} />}
    </div>
  );
};
