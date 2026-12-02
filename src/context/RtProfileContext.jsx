import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { settingService } from "../services/settingService";

const DEFAULT_RT_PROFILE = {
  portal_name: "SUARASPI",
  rt_label: "RT 14 RW 13",
  kelurahan: "Kelurahan Sidotopo Wetan",
  kecamatan: "Kecamatan Kenjeran",
  kota: "Kota Surabaya",
  ketua_rt_name: "Bapak Moh Hassan",
  sekretariat_address: "Sekretariat RT 14 RW 13, Kel. Sidotopo Wetan, Kec. Kenjeran, Surabaya",
  contact_phone: "0813-0011-2233",
  contact_email: "rt14rw13@sidotopowetan.id",
  whatsapp_group_name: "Grup Info Warga RT 14 RW 13",
  meeting_schedule_note:
    "Rapat Terbuka Warga rutin dilaksanakan 2 kali setiap bulan serta rapat darurat bila terdapat permasalahan mendesak."
};

const RtProfileContext = createContext(null);

export function RtProfileProvider({ children }) {
  const [profile, setProfile] = useState(DEFAULT_RT_PROFILE);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await settingService.getProfile();
      if (res?.data) {
        setProfile({ ...DEFAULT_RT_PROFILE, ...res.data });
      }
    } catch {
      // Gunakan fallback default bila backend sementara belum terjangkau
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (profile?.portal_name) {
      document.title = `${profile.portal_name} – ${profile.rt_label}, ${profile.kelurahan}`;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute(
          "content",
          `${profile.portal_name} — Layanan aspirasi warga, pelacakan tindak lanjut transparan, informasi rapat & kegiatan, serta administrasi keluarga ${profile.rt_label}, ${profile.kelurahan}, ${profile.kecamatan}, ${profile.kota}.`
        );
      }
    }
  }, [profile]);

  return (
    <RtProfileContext.Provider value={{ profile, loadingProfile, refreshProfile }}>
      {children}
    </RtProfileContext.Provider>
  );
}

export const useRtProfile = () => {
  const context = useContext(RtProfileContext);
  if (!context) {
    throw new Error("useRtProfile harus digunakan di dalam RtProfileProvider.");
  }
  return context;
};
