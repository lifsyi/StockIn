export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { teks, hariIni } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
  }

  const prompt = `
Hari ini adalah tanggal: ${hariIni}.
Ekstrak informasi dari kalimat suara berikut menjadi JSON murni (tanpa markdown, tanpa \`\`\`json) untuk form inventaris warung.

Kalimat: "${teks}"

Aturan field JSON:
- "mode": "MASUK" atau "KELUAR" (default "MASUK" jika tidak jelas)
- "nama_barang": string atau null (kapital awal tiap kata)
- "jumlah": angka integer atau null
- "satuan": salah satu dari ["Pcs","Botol","Sachet","Bungkus","Kg","Liter","Dus","Pak","Karung"] atau null ("renteng" ubah jadi "Pak")
- "distributor": string atau null (nama agen/distributor/toko asal barang)
- "no_wa_distributor": string angka saja atau null (hilangkan spasi/strip)
- "id_pelanggan": string atau null (untuk barang keluar)
- "tanggal_expired": format "YYYY-MM-DD" atau null (hitung jika disebut "besok", "10 hari lagi", "15 januari 2027", dsb.)
- "tanggal": format "YYYY-MM-DD" atau null (tanggal masuk atau tanggal keluar yang disebutkan; jika disebut "hari ini" gunakan ${hariIni})
- "penanggung_jawab": string atau null (nama admin/petugas)

Keluarkan HANYA objek JSON valid.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    return res.status(200).json(JSON.parse(rawText));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
