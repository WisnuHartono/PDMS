// Mengenali agama dari nama mata pelajaran, data siswa, dan soal.
const POLA: [string, string, RegExp][] = [
  ['pai', 'Islam', /islam|\bpai\b|a[kq]idah|fikih|fiqih|qur'?an|hadi[st]s?\b/i], ['kato', 'Katolik', /katoli[kc]/i], ['kris', 'Kristen', /kristen|protestan/i],
  ['hin', 'Hindu', /hindu/i], ['bud', 'Buddha', /buddha|budha/i], ['kho', 'Khonghucu', /k(h)?ong\s?hucu/i],
]
/** Kunci bank soal beserta nama agamanya. */
export const AGAMA_SOAL: Record<string, string> = Object.fromEntries(POLA.map(([k, n]) => [k, n]))
export const agamaDari = (teks?: string) => POLA.find((p) => p[2].test(teks ?? ''))?.[1]
/** Mapel yang dipakai bersama semua agama, misalnya "Pendidikan Agama dan Budi Pekerti". */
export const mapelAgamaUmum = (nama: string) => /agama/i.test(nama) && !agamaDari(nama)
/** Mapel khusus satu agama hanya untuk siswa seagama. Siswa yang agamanya belum diisi tetap ikut. */
export const cocokAgama = (mapel: string, agamaSiswa?: string) => { const a = /agama/i.test(mapel) ? agamaDari(mapel) : undefined; return !a || !agamaSiswa || agamaDari(agamaSiswa) === a }
export const agamaSoal = (q: { materi: string; tp: string }) => agamaDari([q.materi, q.tp].map((x) => /^Agama \S+:/.exec(x)?.[0] ?? '').join(' '))
/** Kunci agama cocok dengan mapel khusus agamanya atau mapel agama yang dipakai bersama. */
export const cocokKunciAgama = (kunci: string, mapel: string) => { const khusus = agamaDari(mapel); return khusus ? khusus === AGAMA_SOAL[kunci] : /agama/i.test(mapel) }
