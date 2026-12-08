import { useState } from "react";
import { ChevronDown, MapPin, Phone, Clock, Navigation } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { useRtProfile } from "../../context/RtProfileContext";

const FAQ = [
  {
    q: "Bagaimana cara melapor masalah lingkungan?",
    a: "Masuk ke akun warga, pilih Lapor, lalu isi kategori, lokasi, dan uraian. Foto membantu pengurus menindaklanjuti. Anda akan mendapat kode tiket untuk dilacak."
  },
  {
    q: "Bagaimana melacak status laporan saya?",
    a: "Buka menu Lacak lalu masukkan kode tiket. Pelapor yang masuk dengan akun juga bisa melihat semua pengajuan di Portal Warga."
  },
  {
    q: "Mengapa pengajuan surat butuh akun tertaut KK?",
    a: "Surat pengantar bersifat privat dan memuat data keluarga. Tautkan akun Anda ke Data KK lewat Portal Warga, lalu tunggu verifikasi Pengurus RT."
  },
  {
    q: "Saya lupa kata sandi. Apa yang harus dilakukan?",
    a: "Di halaman Masuk pilih Lupa kata sandi, lalu isi Nomor WhatsApp akun Anda. Bila tautan belum diterima, hubungi Pengurus RT."
  },
  {
    q: "Bagaimana konfirmasi hadir rapat warga?",
    a: "Buka menu Info & Rapat RT, pilih agenda rapat, lalu tekan Hadir atau Berhalangan. Anda bisa mengubah pilihan selama agenda belum selesai."
  },
  {
    q: "Apakah data pribadi saya aman?",
    a: "No. KK dan NIK ditampilkan tersamar. Laporan surat bersifat privat dan hanya dapat dilihat pelapor dan Pengurus RT."
  }
];

function FaqItem({ item, open, onToggle }) {
  return (
    <div className="border-b border-light-outline-variant/60 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full min-h-14 py-3 flex items-center justify-between gap-gutter-md text-left font-label text-label-lg text-light-on-surface cursor-pointer"
      >
        <span>{item.q}</span>
        <ChevronDown
          className={`w-5 h-5 shrink-0 text-light-outline transition-transform duration-180 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && <p className="pb-gutter-md text-body-md text-light-on-surface-variant">{item.a}</p>}
    </div>
  );
}

export function HelpPage({ navigate }) {
  const { profile } = useRtProfile();
  const [openIndex, setOpenIndex] = useState(0);
  const mapsQuery = encodeURIComponent(profile.sekretariat_address || profile.rt_label || "");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
  const embedUrl = `https://www.google.com/maps?q=${mapsQuery}&output=embed`;

  return (
    <section className="app-container py-gutter-xl md:py-12 space-y-gutter-xl">
      <header className="max-w-2xl space-y-2">
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          Bantuan & Peta Layanan
        </h1>
        <p className="text-body-lg text-light-on-surface-variant">
          Jawaban cepat untuk pertanyaan umum dan lokasi layanan {profile.rt_label}.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <Card className="p-gutter-lg">
          <h2 className="font-title text-title-lg text-light-on-surface mb-gutter-sm">Pertanyaan umum</h2>
          {FAQ.map((item, i) => (
            <FaqItem
              key={item.q}
              item={item}
              open={openIndex === i}
              onToggle={() => setOpenIndex(openIndex === i ? -1 : i)}
            />
          ))}
        </Card>

        <Card className="p-gutter-lg space-y-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface">Peta layanan</h2>
          <div className="rounded-lg overflow-hidden border border-light-outline-variant/60 bg-light-surface-container-low aspect-[4/3]">
            <iframe
              title="Peta lokasi sekretariat RT"
              src={embedUrl}
              className="w-full h-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <ul className="space-y-gutter-sm text-body-md text-light-on-surface">
            <li className="flex items-start gap-gutter-sm">
              <MapPin className="w-5 h-5 mt-0.5 text-light-primary shrink-0" aria-hidden="true" />
              <span>{profile.sekretariat_address}</span>
            </li>
            {profile.contact_phone && (
              <li className="flex items-start gap-gutter-sm">
                <Phone className="w-5 h-5 mt-0.5 text-light-primary shrink-0" aria-hidden="true" />
                <a href={`tel:${String(profile.contact_phone).replace(/[^+\d]/g, "")}`} className="underline underline-offset-4">
                  {profile.contact_phone}
                </a>
              </li>
            )}
            {profile.meeting_schedule_note && (
              <li className="flex items-start gap-gutter-sm">
                <Clock className="w-5 h-5 mt-0.5 text-light-primary shrink-0" aria-hidden="true" />
                <span>{profile.meeting_schedule_note}</span>
              </li>
            )}
          </ul>
          <div className="flex flex-col sm:flex-row gap-gutter-sm">
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="sm:flex-1">
              <Button variant="secondary" className="w-full">
                <Navigation className="w-4 h-4" aria-hidden="true" />
                Buka di Google Maps
              </Button>
            </a>
            <Button variant="outline" className="sm:flex-1" onClick={() => navigate("activities")}>
              Lihat agenda RT
            </Button>
          </div>
        </Card>
      </div>
    </section>
  );
}
