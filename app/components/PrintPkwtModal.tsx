'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Printer, FileText, Pencil, Eye } from 'lucide-react';
import { Modal, Button, Input, Select, cn } from './ui';

export interface PrintablePkwtContract {
  id: string;
  contractNumber?: string | null;
  contractType: string;
  sequence: number;
  startDate: string;
  endDate: string;
  employee?: {
    id: string;
    nik: string;
    name: string;
    department: string;
    position: string;
    joinDate: string;
  };
}

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const BULAN_ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const ANGKA_TERBILANG: Record<number, string> = {
  1: 'Satu', 2: 'Dua', 3: 'Tiga', 4: 'Empat', 5: 'Lima', 6: 'Enam',
  7: 'Tujuh', 8: 'Delapan', 9: 'Sembilan', 10: 'Sepuluh', 11: 'Sebelas', 12: 'Dua Belas',
  18: 'Delapan Belas', 24: 'Dua Puluh Empat',
};

function toRoman(num: number): string {
  const romans: Array<[number, string]> = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.max(1, num);
  let res = '';
  for (const [val, sym] of romans) {
    while (n >= val) {
      res += sym;
      n -= val;
    }
  }
  return res;
}

function formatTanggalIndo(iso: string): { hari: string; tanggal: string; bulanRomawi: string; tahun: number } {
  const d = new Date(iso);
  if (isNaN(d.getTime())) {
    return { hari: '-', tanggal: '-', bulanRomawi: 'I', tahun: new Date().getFullYear() };
  }
  const day = String(d.getDate()).padStart(2, '0');
  const monthIdx = d.getMonth();
  const year = d.getFullYear();
  return {
    hari: HARI_ID[d.getDay()],
    tanggal: `${day} ${BULAN_ID[monthIdx]} ${year}`,
    bulanRomawi: BULAN_ROMAWI[monthIdx],
    tahun: year,
  };
}

function formatSlashDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function computeMonthsLabel(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return '6 (Enam)';
  // Add 2 days to end to handle inclusive end-of-month boundaries like 05 Apr - 04 Oct = 6 months
  const eAdj = new Date(e.getTime() + 2 * 86400000);
  const months = Math.max(1, (eAdj.getFullYear() - s.getFullYear()) * 12 + (eAdj.getMonth() - s.getMonth()));
  const terbilang = ANGKA_TERBILANG[months] || String(months);
  return `${months} (${terbilang})`;
}

interface PkwtFormFields {
  pkwtRoman: string;
  contractNumber: string;
  hari: string;
  startDateText: string;
  endDateText: string;
  durationText: string;
  hireDateText: string;
  employeeName: string;
  gender: string;
  birthPlace: string;
  birthDateText: string;
  address: string;
  position: string;
  department: string;
  placement: string;
  poh: string;
  roster: string;
  pjoName: string;
  pjoTitle: string;
  pjoSite: string;
}

export default function PrintPkwtModal({
  open,
  onClose,
  contract,
}: {
  open: boolean;
  onClose: () => void;
  contract: PrintablePkwtContract | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [templateType, setTemplateType] = useState<'SITE' | 'HO'>('SITE');
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');
  const [modalZoom, setModalZoom] = useState<'fit' | '100%' | '115%'>('fit');
  const [fields, setFields] = useState<PkwtFormFields>({
    pkwtRoman: 'I',
    contractNumber: '',
    hari: '',
    startDateText: '',
    endDateText: '',
    durationText: '6 (Enam)',
    hireDateText: '',
    employeeName: '',
    gender: 'Laki-laki',
    birthPlace: '',
    birthDateText: '',
    address: '',
    position: '',
    department: '',
    placement: 'SITE PT. Batara Dharma Persada',
    poh: 'LOKAL',
    roster: '10 (Sepuluh) minggu dengan cuti 14 (empat belas) hari termasuk dengan perjalanan',
    pjoName: 'Anggi Okta Yudha Perkasa',
    pjoTitle: 'Penanggung Jawab Operasional',
    pjoSite: 'site Senyiur',
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const applyTemplatePreset = (type: 'SITE' | 'HO') => {
    setTemplateType(type);
    if (type === 'HO') {
      setFields((prev) => ({
        ...prev,
        placement: 'HO PT. Batara Dharma Persada',
        poh: 'JAKARTA',
        roster: '- minggu dengan cuti 14 (empat belas) hari termasuk dengan perjalanan',
        pjoName: 'Eko Supriyanto',
        pjoTitle: 'Manager HRGA',
        pjoSite: '',
      }));
    } else {
      setFields((prev) => ({
        ...prev,
        placement: 'SITE PT. Batara Dharma Persada',
        poh: 'LOKAL',
        roster: '10 (Sepuluh) minggu dengan cuti 14 (empat belas) hari termasuk dengan perjalanan',
        pjoName: 'Anggi Okta Yudha Perkasa',
        pjoTitle: 'Penanggung Jawab Operasional',
        pjoSite: 'site Senyiur',
      }));
    }
  };

  useEffect(() => {
    if (!contract || !open) return;
    const startInfo = formatTanggalIndo(contract.startDate);
    const endInfo = formatTanggalIndo(contract.endDate);
    const defaultNo = contract.contractNumber && contract.contractNumber.trim() !== ''
      ? contract.contractNumber
      : `___/PKWT/BDP-TABANG/HR-HO/${startInfo.bulanRomawi}/${startInfo.tahun}`;

    setFields((prev) => ({
      ...prev,
      pkwtRoman: toRoman(contract.sequence || 1),
      contractNumber: defaultNo,
      hari: startInfo.hari,
      startDateText: startInfo.tanggal,
      endDateText: endInfo.tanggal,
      durationText: computeMonthsLabel(contract.startDate, contract.endDate),
      hireDateText: contract.employee?.joinDate ? formatSlashDate(contract.employee.joinDate) : formatSlashDate(contract.startDate),
      employeeName: contract.employee?.name || '-',
      position: contract.employee?.position || '-',
      department: contract.employee?.department || '-',
    }));
    setViewMode('preview');
  }, [contract, open]);

  const renderA4Page = (pageNum: number, totalPages: number, children: React.ReactNode, isLast = false) => (
    <div
      key={pageNum}
      className={cn(
        'bg-white text-black mx-auto relative overflow-hidden',
        'shadow-md print:shadow-none',
        !isLast && 'mb-5 print:mb-0'
      )}
      style={{
        width: '210mm',
        height: '297mm',
        padding: '28mm 20mm 32mm 20mm',
        backgroundImage: 'url(/img/form-batara-portrait.png)',
        backgroundSize: '210mm 297mm',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'top left',
        fontFamily: "'Times New Roman', Times, serif",
        fontSize: '9.5pt',
        lineHeight: 1.35,
        color: '#000000',
        boxSizing: 'border-box',
        pageBreakAfter: isLast ? 'auto' : 'always',
        breakAfter: isLast ? 'auto' : 'page',
      }}
    >
      {children}
    </div>
  );

  const PkwtPages = useMemo(() => {
    const valOrBlank = (v: string, placeholder: string) =>
      v && v.trim() !== '' ? v.trim() : placeholder;
    const totalPages = 4;

    return (
      <>
        {renderA4Page(
          1,
          totalPages,
          <>
        <div className="text-center mb-4">
          <div className="font-bold uppercase tracking-wide" style={{ fontSize: '12pt' }}>
            PERJANJIAN KERJA WAKTU TERTENTU (PKWT) {fields.pkwtRoman}
          </div>
          <div className="font-semibold" style={{ fontSize: '10.5pt' }}>
            Nomor : {fields.contractNumber}
          </div>
        </div>

        {/* Pembukaan */}
        <p className="text-justify mb-2.5">
          Pada hari ini <strong>{fields.hari}</strong> tanggal <strong>{fields.startDateText}</strong> bertempat di kantor PT. Batara Dharma Persada, telah diadakan Perjanjian Kerja untuk Waktu Tertentu (selanjutnya disebut Perjanjian Kerja), antara masing-masing :
        </p>

        <ol className="list-decimal pl-5 space-y-2 mb-3 text-justify">
          <li>
            <strong>PT. BATARA DHARMA PERSADA</strong>, suatu Perseroan Terbatas yang didirikan berdasarkan Hukum Negara Republik Indonesia, berkedudukan di Rukan Grand Orchard Jl. Terusan Klp Hybrida Blok D22, Kel. Sukapura, Kec. Cilincing Kota Jakarta Utara 14140, yang berdasarkan kuasa Direksi dalam hal ini diwakili oleh <strong>{fields.pjoName}</strong> selaku {fields.pjoTitle}
            {templateType === 'SITE' ? (
              <> (PJO) PT. Batara Dharma Persada {fields.pjoSite}</>
            ) : fields.pjoSite.trim() !== '' ? (
              <> {fields.pjoSite}</>
            ) : null}
            , oleh karenanya sah bertindak untuk &amp; atas nama PT. Batara Dharma Persada yang untuk selanjutnya disebut sebagai <strong>PERUSAHAAN</strong>.
          </li>
          <li>
            Nama : <strong>{fields.employeeName}</strong>, Jenis Kelamin : <strong>{fields.gender}</strong>, Tempat/Tanggal Lahir : <strong>{valOrBlank(fields.birthPlace, '.......................')}, {valOrBlank(fields.birthDateText, '.......................')}</strong>, Alamat : <strong>{valOrBlank(fields.address, '........................................................................')}</strong>, masuk PT Batara Dharma Persada Tanggal <strong>{fields.hireDateText}</strong> selanjutnya didalam perjanjian ini disebut <strong>PEKERJA</strong>.
          </li>
        </ol>

        <p className="text-justify mb-2">
          PEKERJA dan PERUSAHAAN secara bersama–sama untuk selanjutnya disebut &ldquo;PARA PIHAK&rdquo;.
        </p>
        <p className="text-justify mb-3">
          PARA PIHAK dengan penuh kesadaran dan itikad baik, dalam kondisi sehat jasmani dan rohani serta tanpa paksaan dari pihak manapun telah sepakat guna mengadakan perjanjian kerja untuk jangka waktu tertentu, berdasarkan ketentuan berikut ini :
        </p>

        {/* PASAL 1 */}
        <div className="text-center font-bold mt-3 mb-1" style={{ pageBreakAfter: 'avoid', breakAfter: 'avoid' }}>PASAL 1<br />JANGKA WAKTU PERJANJIAN</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-2">
          <li>
            Perjanjian Kerja ini dibuat untuk jangka waktu <strong>{fields.durationText}</strong> bulan terhitung mulai tanggal <strong>{fields.startDateText}</strong> sampai dengan tanggal <strong>{fields.endDateText}</strong>.
          </li>
          <li>
            Perjanjian Kerja ini akan berakhir demi hukum sesuai dengan berakhirnya waktu yang ditentukan/disepakati dan dapat diperpanjang hanya dengan kesepakatan PARA PIHAK. Jika salah satu Pihak bermaksud untuk Tidak memperpanjang Perjanjian, maka PIHAK tersebut wajib memberitahukan secara tertulis selambat-lambatnya 7 (tujuh) hari sebelum berakhirnya Perjanjian Kerja ini.
          </li>
        </ol>

        {/* PASAL 2 */}
        <div className="text-center font-bold mt-3 mb-1" style={{ pageBreakAfter: 'avoid', breakAfter: 'avoid' }}>PASAL 2<br />TUGAS DAN PENEMPATAN</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-2">
          <li>
            PERUSAHAAN menerima PEKERJA untuk bekerja pada PERUSAHAAN dalam jabatan sebagai <strong>{fields.position}</strong> di Departemen <strong>{fields.department}</strong>, di <strong>{fields.placement}</strong>.
          </li>
          <li>
            Lokasi penerimaan PEKERJA adalah di <strong>{fields.poh}</strong>.
          </li>
          <li>
            PEKERJA menyatakan bersedia pada setiap saat diperlukan untuk dialihtugaskan ke Departemen/Site yang telah ada dan atau yang akan diadakan kemudian sesuai dengan kebutuhan PERUSAHAAN.
          </li>
          <li>
            PEKERJA wajib melaksanakan tugas dan tanggung jawabnya serta kepercayaan yang diberikan oleh PERUSAHAAN secara profesional dan dengan sebaik-baiknya sesuai dengan uraian tugas (job description) yang diberikan oleh Perusahaan. Juga wajib menjaga dan memelihara setiap aset / fasilitas perusahaan.
          </li>
          <li>
            PEKERJA wajib menjaga integritas dan nama baik PERUSAHAAN, baik di lingkungan kerja maupun lingkungan tempat tinggal.
          </li>
        </ol>

          </>
        )}

        {renderA4Page(
          2,
          totalPages,
          <>
        {/* PASAL 3 */}
        <div className="text-center font-bold mb-1">PASAL 3<br />WAKTU KERJA</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-3">
          <li>Penetapan waktu kerja didasarkan pada kebutuhan Perusahaan dan aturan dari pelanggan.</li>
          <li>
            Setiap PEKERJA wajib masuk kerja pada waktu dan hari kerja yang telah ditentukan oleh PERUSAHAAN. Ketidakhadiran PEKERJA dianggap mangkir apabila tidak disertai dengan alasan pendukung dan surat keterangan yang sah yang disetujui oleh atasan langsung.
          </li>
          <li>
            Masa bekerja dalam satu periode PEKERJA di Job site adalah <strong>{fields.roster}</strong>. Lama bekerja dalam satu periode di Job site bisa berubah sesuai dengan kebutuhan PERUSAHAAN. Hal ini tidak berlaku bagi karyawan dengan penempatan di Kantor Pusat Jakarta.
          </li>
          <li>Ketentuan mengenai Waktu Kerja dan Istirahat PEKERJA di site sesuai dengan Peraturan Perusahaan.</li>
        </ol>

        {/* PASAL 4 */}
        <div className="text-center font-bold mb-1">PASAL 4<br />UPAH DAN FASILITAS</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-2">
          <li>
            PEKERJA akan memperoleh upah pokok sebagai imbalan jasanya yang akan dibayar pada setiap bulan berjalan dengan sistem perhitungan cut off setiap tanggal 21 sampai 20 setiap bulan berjalan.
          </li>
          <li>
            Upah PEKERJA dibayarkan secara Transfer Bank oleh PERUSAHAAN ke rekening pribadi atas nama PEKERJA dan pajak penghasilan PEKERJA (pph 21) ditanggung oleh PERUSAHAAN.
          </li>
          <li>
            PERUSAHAAN memberikan fasilitas kesehatan dan jaminan sosial dengan mengikutsertakan PEKERJA sebagai peserta program BPJS Ketenagakerjaan dan BPJS Kesehatan, yang meliputi Jaminan Hari Tua (JHT), Jaminan Kematian (JKM), Jaminan Kecelakaan Kerja (JKK) dan Jaminan Kesehatan (JKN) yang dilaksanakan sesuai dengan Peraturan Perundang-undangan yang berlaku;
            <div className="mt-1.5 pl-1" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
              <div className="font-semibold mb-0.5">BPJS Ketenagakerjaan :</div>
              <table className="w-full border-collapse text-[9.8pt]" style={{ border: 'none', background: 'transparent' }}>
                <tbody>
                  <tr>
                    <td style={{ width: '245px', padding: '1px 4px 1px 0', border: 'none' }}>- Jaminan Kecelakaan Kerja (JKK)</td>
                    <td style={{ width: '12px', padding: '1px 4px', border: 'none' }}>:</td>
                    <td style={{ padding: '1px 0', border: 'none' }}>1,74% dari PERUSAHAAN</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '1px 4px 1px 0', border: 'none' }}>- Jaminan Kematian (JKM)</td>
                    <td style={{ padding: '1px 4px', border: 'none' }}>:</td>
                    <td style={{ padding: '1px 0', border: 'none' }}>0,30% dari PERUSAHAAN</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '1px 4px 1px 0', border: 'none' }}>- Jaminan Hari Tua (JHT)</td>
                    <td style={{ padding: '1px 4px', border: 'none' }}>:</td>
                    <td style={{ padding: '1px 0', border: 'none' }}>3,70% dari PERUSAHAAN &amp; 2% dari PEKERJA</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '1px 4px 1px 0', border: 'none' }}>- Dana Pensiun (JPM)</td>
                    <td style={{ padding: '1px 4px', border: 'none' }}>:</td>
                    <td style={{ padding: '1px 0', border: 'none' }}>2% dari PERUSAHAAN &amp; 1% dari PEKERJA</td>
                  </tr>
                </tbody>
              </table>
              <div className="font-semibold mt-1.5 mb-0.5">BPJS Kesehatan :</div>
              <table className="w-full border-collapse text-[9.8pt]" style={{ border: 'none', background: 'transparent' }}>
                <tbody>
                  <tr>
                    <td style={{ width: '245px', padding: '1px 4px 1px 0', border: 'none' }}>- Jaminan Kesehatan (JKN)</td>
                    <td style={{ width: '12px', padding: '1px 4px', border: 'none' }}>:</td>
                    <td style={{ padding: '1px 0', border: 'none' }}>4% dari PERUSAHAAN &amp; 1% dari PEKERJA</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </li>
          <li>
            Tunjangan Hari Raya (THR) diberikan pada waktu yang ditentukan oleh PERUSAHAAN dan dilaksanakan sesuai dengan ketentuan Undang-Undang Ketenagakerjaan yang berlaku dengan besaran disesuaikan dengan masa kerja PEKERJA dalam tahun berjalan dengan syarat bahwa masa kerja PEKERJA minimal adalah 1 bulan.
          </li>
          <li>Hak Cuti tahunan diberikan mengikuti ketentuan yang berlaku di Perusahaan, setelah PEKERJA mencapai masa kerja 12 bulan.</li>
          <li>PERUSAHAAN memberikan AKOMODASI CUTI bagi PEKERJA yang ditempatkan di site, hal ini diatur dalam ketentuan terpisah.</li>
          <li>
            PERUSAHAAN menyediakan fasilitas Medical Check-Up (MCU) kepada PEKERJA yang ditempatkan di site, sebagai bagian dari pemenuhan persyaratan yang ditetapkan oleh Customer. Apabila diperlukan, PEKERJA wajib menjalani Follow-Up Medical Check-Up (FU MCU) sebagai syarat perpanjangan KIMPER/PERMIT, sesuai dengan ketentuan yang berlaku. FU MCU dilaksanakan pada saat cuti periodik. PEKERJA wajib menjaga kondisi kesehatannya agar senantiasa memenuhi standar kelayakan kerja. Seluruh biaya pelaksanaan FU MCU menjadi tanggung jawab PEKERJA. PERUSAHAAN memberikan bantuan pembiayaan FU MCU sesuai dengan kebijakan yang berlaku.
          </li>
          <li>
            Untuk pengembangan kompetensi PEKERJA, PERUSAHAAN akan memberikan pelatihan kepada pekerja, dimana pelatihan eksternal yang bersifat sertifikasi, terikat ikatan dinas sesuai peraturan yang berlaku.
          </li>
          <li>
            PEKERJA mengerti dan memahami bahwa dirinya tidak berhak atas segala bentuk tunjangan ataupun jaminan sosial lainnya selain yang telah ditetapkan dalam Pasal 4 dalam Perjanjian Kerja ini. Yang sewaktu-waktu dapat diubah sesuai dengan kebijakan PERUSAHAAN.
          </li>
        </ol>

          </>
        )}

        {renderA4Page(
          3,
          totalPages,
          <>
        {/* PASAL 5 */}
        <div className="text-center font-bold mb-2">PASAL 5<br />TATA TERTIB</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-2">
          <li>PEKERJA wajib mematuhi dan menjalankan ketentuan-ketentuan yang tercantum dalam Peraturan Perusahaan dan ketentuan-ketentuan lainnya yang diterbitkan oleh PERUSAHAAN.</li>
          <li>
            Peraturan Perusahaan menjadi suatu yang tidak terpisahkan dari Perjanjian ini karena dalam Peraturan Perusahaan mengatur tata tertib dan hak &amp; kewajiban PERUSAHAAN dan PEKERJA, di antaranya adalah: Hari &amp; Jam Kerja, Cuti, Ijin &amp; Hari Libur, Pengupahan, Produktifitas, Kesehatan &amp; Keselamatan Kerja, Peraturan &amp; Tata Tertib, Sikap Bawahan Terhadap Atasan &amp; Sebaliknya, dan lain-lain.
          </li>
          <li>
            Kebijakan PERUSAHAAN memberi Izin di luar tanggungan dengan persetujuan atasan hingga Project Manager maksimal 4 (empat) hari per satu tahun kalender. Jika melebihi 4 hari, maka akan dipotong dari hak cuti (jika tersedia) atau berlaku prinsip &ldquo;no work no pay&rdquo;.
          </li>
          <li>
            Apabila PEKERJA melakukan pelanggaran terhadap ketentuan tata tertib maka PEKERJA akan dikenai sanksi sesuai dengan ketentuan Peraturan Perusahaan dan/atau peraturan lain yang berlaku, mulai dari teguran lisan, teguran tertulis, skorsing, hingga saksi Pemutusan Hubungan Kerja.
          </li>
          <li>
            Apabila PEKERJA terbukti melakukan tindakan melanggar hukum dan/atau undang-undang yang berlaku dan/atau melakukan pelanggaran Peraturan Perusahaan yang berakibat PHK (seperti pelanggaran yang berakibat merugikan perusahaan, pencurian, mengancam/mengintimidasi, memberi keterangan palsu, melakukan perbuatan asusila, mabuk, madat, memakai obat bius, narkotika, atau obat psikotropika serta obat-obatan terlarang lainnya di tempat kerja dan lain sebagainya), PEKERJA bersedia menerima sanksi diberhentikan secara sepihak dan seketika oleh PERUSAHAAN tanpa kompensasi apapun walau masa PKWT belum berakhir.
          </li>
          <li>
            PEKERJA wajib menjaga dan memenuhi ketentuan angka Body Mass Index (BMI) &lt;30 yang sudah ditetapkan, sebagai syarat mutlak dari customer untuk bekerja di areanya. Jika angka melebihi ketentuan angka BMI tersebut maka PERUSAHAAN berhak untuk mereview kembali kontrak dengan PEKERJA.
          </li>
        </ol>

        {/* PASAL 6 */}
        <div className="text-center font-bold mt-3 mb-1" style={{ pageBreakAfter: 'avoid', breakAfter: 'avoid' }}>PASAL 6<br />BERAKHIRNYA PERJANJIAN KERJA</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-2">
          <li>Menyimpang dari ketentuan dalam Pasal 1 di atas, baik PEKERJA maupun PERUSAHAAN dapat mengakhiri Perjanjian Kerja ini setiap saat dengan memberitahu &amp; memberikan tenggang waktu 30 (tiga puluh) hari.</li>
          <li>
            Dalam hal PEKERJA mengakhiri Perjanjian Kerja ini sebelum waktunya, PERUSAHAAN tidak berkewajiban untuk memberikan kompensasi apapun kepada PEKERJA, kecuali sisa upah yang belum dibayarkan. Jika pengunduran diri yang dilakukan saat cuti periodik, tanpa pemberitahuan seperti dalam pasal (6.1), sisa upah hanya dibayarkan sampai hari terakhir bekerja sebelum cuti, berdasarkan prinsip &ldquo;no work no pay&rdquo;.
          </li>
          <li>
            PARA PIHAK sepakat dan setuju untuk menyimpang dari ketentuan dalam ayat (6.1) di atas, dimana Perjanjian Kerja ini dapat diakhiri seketika oleh PERUSAHAAN apabila Perjanjian ini dan/atau ketentuan dalam Pasal 5 Perjanjian ini tidak ditaati oleh PEKERJA.
          </li>
          <li>
            Dalam hal terjadi pengakhiran Perjanjian Kerja ini, maka PEKERJA wajib mengembalikan dan menyerahterimakan barang-barang milik PERUSAHAAN, termasuk APD, data-data pekerjaan dan serah terima tugas tanggung jawabnya kepada atasannya atau personel yang ditunjuk. Jika PEKERJA belum melaksanakannya, PERUSAHAAN berhak menahan sisa upah dan surat keterangan kerja yang menjadi hak PEKERJA.
          </li>
        </ol>

          </>
        )}

        {renderA4Page(
          4,
          totalPages,
          <>
        {/* PASAL 7 */}
        <div className="text-center font-bold mb-2">PASAL 7<br />KERAHASIAAN</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-2">
          <li>
            PARA PIHAK sepakat bahwa seluruh informasi dan data dalam bentuk apapun terkait Perjanjian ini adalah bersifat rahasia dan tidak untuk diketahui, diberitahukan dan/atau diberikan baik sebagian ataupun sepenuhnya kepada pihak ketiga manapun. Pelanggaran yang terjadi akan diproses sesuai ketentuan hukum yang berlaku.
          </li>
          <li>Seluruh atau sebagian data/informasi rahasia dalam Perjanjian ini dilarang dimanfaatkan untuk keperluan selain yang berkaitan dengan pelaksanaan perjanjian ini.</li>
          <li>Ketentuan-ketentuan dalam pasal ini tetap berlaku walaupun Perjanjian telah berakhir.</li>
        </ol>

        {/* PASAL 8 */}
        <div className="text-center font-bold mt-3 mb-1" style={{ pageBreakAfter: 'avoid', breakAfter: 'avoid' }}>PASAL 8<br />PENUTUP</div>
        <ol className="list-decimal pl-5 space-y-1 text-justify mb-4">
          <li>PEKERJA menyatakan bahwa ia telah membaca, memahami dan menerima serta akan menjalankan dan mentaati isi Perjanjian Kerja dan Peraturan Perusahaan dan atau ketentuan lain yang diterbitkan oleh PERUSAHAAN.</li>
          <li>Perjanjian Kerja ini dibuat dalam rangkap 2 (dua) dan ditandatangani oleh keduabelah pihak yang masing–masing mempunyai kekuatan hukum yang sama.</li>
          <li>Hal – hal yang belum tercakup atau tercantum dalam perjanjian kerja ini, Peraturan Perusahaan dan ketentuan lain yg diterbitkan PERUSAHAAN, ditentukan dan dilaksanakan sesuai ketentuan perundang – undangan yang berlaku dan dituliskan dalam (Addendum) tertulis dan/atau ketentuan tertulis sendiri yang dibuat berdasarkan kesepakatan para pihak.</li>
        </ol>

        {/* Tanda Tangan */}
        <div className="grid grid-cols-2 gap-8 mt-6 pt-2 text-center" style={{ pageBreakInside: 'avoid' }}>
          <div>
            <div className="font-bold">PEKERJA,</div>
            <div style={{ height: '64px' }} />
            <div className="font-bold underline">{fields.employeeName}</div>
            <div>Karyawan</div>
          </div>
          <div>
            <div className="font-bold">PERUSAHAAN,</div>
            <div style={{ height: '64px' }} />
            <div className="font-bold underline">{fields.pjoName}</div>
            <div>{fields.pjoTitle}</div>
          </div>
        </div>
          </>,
          true
        )}
      </>
    );
  }, [fields, templateType]);

  if (!open || !contract) return null;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={`Cetak Dokumen PKWT ${fields.pkwtRoman} — ${fields.employeeName}`}
        size="xl"
      >
        {/* Toolbar */}
        <div className="mb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-line pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={cn(
                'flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors',
                viewMode === 'preview' ? 'bg-ink text-surface font-semibold' : 'bg-muted text-ink-2 hover:text-ink'
              )}
            >
              <Eye size={13} /> Pratinjau Dokumen
            </button>
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={cn(
                'flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors',
                viewMode === 'edit' ? 'bg-ink text-surface font-semibold' : 'bg-muted text-ink-2 hover:text-ink'
              )}
            >
              <Pencil size={13} /> Lengkapi / Ubah Data
            </button>

            <div className="ml-0 sm:ml-2 flex items-center rounded-[6px] border border-line bg-muted p-0.5 text-xs">
              <button
                type="button"
                onClick={() => applyTemplatePreset('SITE')}
                className={cn(
                  'rounded-[4px] px-2.5 py-1 font-medium transition-colors',
                  templateType === 'SITE' ? 'bg-surface text-ink shadow-sm font-semibold' : 'text-ink-2 hover:text-ink'
                )}
              >
                Template Site
              </button>
              <button
                type="button"
                onClick={() => applyTemplatePreset('HO')}
                className={cn(
                  'rounded-[4px] px-2.5 py-1 font-medium transition-colors',
                  templateType === 'HO' ? 'bg-surface text-ink shadow-sm font-semibold' : 'text-ink-2 hover:text-ink'
                )}
              >
                Template HO
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === 'preview' && (
              <div className="flex items-center rounded-[6px] border border-line bg-muted p-0.5 text-[11px]">
                {(['fit', '100%', '115%'] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setModalZoom(z)}
                    className={cn(
                      'px-2 py-1 rounded-[4px] font-medium transition-colors cursor-pointer',
                      modalZoom === z ? 'bg-white text-ink shadow-xs font-bold' : 'text-ink-2 hover:text-ink'
                    )}
                  >
                    {z === 'fit' ? 'Fit' : z}
                  </button>
                ))}
              </div>
            )}

            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer size={14} /> Cetak / Unduh PDF
            </Button>
          </div>
        </div>

        {viewMode === 'edit' ? (
          <div className="max-h-[65vh] overflow-y-auto space-y-4 pr-1 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Tahap PKWT (Romawi)</label>
                <Input value={fields.pkwtRoman} onChange={(e) => setFields({ ...fields, pkwtRoman: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-ink-2">Nomor Surat PKWT</label>
                <Input value={fields.contractNumber} onChange={(e) => setFields({ ...fields, contractNumber: e.target.value })} className="mt-1 h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Hari</label>
                <Input value={fields.hari} onChange={(e) => setFields({ ...fields, hari: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Tanggal Mulai</label>
                <Input value={fields.startDateText} onChange={(e) => setFields({ ...fields, startDateText: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Tanggal Berakhir</label>
                <Input value={fields.endDateText} onChange={(e) => setFields({ ...fields, endDateText: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Jangka Waktu (Bulan)</label>
                <Input value={fields.durationText} onChange={(e) => setFields({ ...fields, durationText: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Tanggal Masuk (DOH)</label>
                <Input value={fields.hireDateText} onChange={(e) => setFields({ ...fields, hireDateText: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Jenis Kelamin</label>
                <Select value={fields.gender} onChange={(e) => setFields({ ...fields, gender: e.target.value })} className="mt-1 h-8 text-xs">
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </Select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Tempat Lahir</label>
                <Input placeholder="Contoh: Tanjung Harapan" value={fields.birthPlace} onChange={(e) => setFields({ ...fields, birthPlace: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Tanggal Lahir</label>
                <Input placeholder="Contoh: 05 Mei 2006" value={fields.birthDateText} onChange={(e) => setFields({ ...fields, birthDateText: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">POH (Lokasi Penerimaan)</label>
                <Input value={fields.poh} onChange={(e) => setFields({ ...fields, poh: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[11px] font-semibold text-ink-2">Alamat Lengkap Pekerja</label>
                <Input placeholder="Jl. / RT / RW / Kel / Kec / Kab / Prov" value={fields.address} onChange={(e) => setFields({ ...fields, address: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Jabatan</label>
                <Input value={fields.position} onChange={(e) => setFields({ ...fields, position: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Departemen</label>
                <Input value={fields.department} onChange={(e) => setFields({ ...fields, department: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Penempatan</label>
                <Input value={fields.placement} onChange={(e) => setFields({ ...fields, placement: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[11px] font-semibold text-ink-2">Ketentuan Roster</label>
                <Input value={fields.roster} onChange={(e) => setFields({ ...fields, roster: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Nama Perwakilan Perusahaan</label>
                <Input value={fields.pjoName} onChange={(e) => setFields({ ...fields, pjoName: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Jabatan Perwakilan</label>
                <Input value={fields.pjoTitle} onChange={(e) => setFields({ ...fields, pjoTitle: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-2">Site Perwakilan (Opsional untuk HO)</label>
                <Input value={fields.pjoSite} onChange={(e) => setFields({ ...fields, pjoSite: e.target.value })} className="mt-1 h-8 text-xs" />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="button" variant="primary" size="sm" onClick={() => setViewMode('preview')}>
                <FileText size={13} /> Lihat Pratinjau Dokumen
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-h-[66vh] overflow-y-auto overflow-x-auto bg-stone-300/60 p-2 sm:p-5 rounded-[8px] flex justify-start sm:justify-center shadow-inner">
            <div
              style={{
                transform: modalZoom === 'fit' ? 'scale(0.82)' : modalZoom === '115%' ? 'scale(1.15)' : 'scale(1)',
                transformOrigin: 'top center',
                transition: 'transform 0.15s ease-in-out',
              }}
            >
              {PkwtPages}
            </div>
          </div>
        )}
      </Modal>

      {/* Portal cetak khusus printer / Save as PDF dengan 4 halaman A4 terpisah */}
      {mounted && open && createPortal(
        <div id="batara-pkwt-print-portal-root" className="hidden print:block">
          {PkwtPages}
        </div>,
        document.body
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            @page {
              size: A4 portrait;
              margin: 0;
            }
            html, body {
              background: #ffffff !important;
              color: #000000 !important;
              margin: 0 !important;
              padding: 0 !important;
              width: 100% !important;
              height: auto !important;
              overflow: visible !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body > * {
              display: none !important;
            }
            #batara-pkwt-print-portal-root {
              display: block !important;
              visibility: visible !important;
              position: static !important;
              width: 210mm !important;
              margin: 0 !important;
              padding: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `,
      }} />
    </>
  );
}
