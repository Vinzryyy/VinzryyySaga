#!/usr/bin/env python3
"""Rekam suara warga Armeniaca dari docs/naskah-suara-warga.md (ElevenLabs).

    python3 scripts/suara-warga.py --env <berkas .env> --mentah <folder> [--maks N]

Setiap kalimat dikirim SEKALI: hasil mentah disimpan di --mentah dan tidak
diminta lagi. Kunci berkas sama dengan kunciSuara() di walk/suaraWarga.js.
Hasil: public/suara-warga/<kunci>.mp3 dan src/data/suaraWarga.json.
Semua suara generik dari Voice Library; wajib kredit "voice: elevenlabs.io".
"""
import argparse, json, os, re, subprocess, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# id: (voice_id, nada). nada > 1 = anak-anak, diolah di sini tanpa biaya.
SUARA = {
    'kota-sapu': ('BuADjOwHFFwnh4L3PDNv', 1), 'kota-siram': ('c5mb0scuvhK70PrOxcI4', 1),
    'kota-buah': ('EmWzygjpSfsuwlUodV1v', 1), 'kota-sumur': ('7VAl75blhtcpYyFkVPFm', 1),
    'kota-bangku': ('nEu1CRXDjHpQT7G4E6sZ', 1), 'kota-belanja': ('2woH9YgwQsL5efY2paur', 1),
    'kota-kelopak': ('8CFtK6TCeRgCm69b2TyG', 1.13), 'kota-putar': ('Sob9CdJFvsUFHlw0VXQC', 1.12),
    'batagor': ('La9OM6XUwkImmiDoC5Fk', 1), 'jajan-a': ('pY0ikxF7ETiAhlsq3X9b', 1),
    'jajan-b': ('pi8zxCKjY8vOSi7umXnz', 1), 'sopir': ('AGXF8tUBdNdTGYlJJF6D', 1),
    'ngopi-a': ('FL4swkpmqEDckTPKFxHV', 1), 'ngopi-b': ('v0BDBRzkDfMWBTyRzQZr', 1),
    'ngopi-c': ('Hgp1y9OP0coNLoFtDBgE', 1), 'petugas': ('aAhWWwGxdDh1mLDDqRCj', 1),
    'penumpang': ('aS7PQH5hnzuv82vlLrSB', 1), 'angklung': ('LrENmTjLXWTLzLvq1yqB', 1),
    'teh-a': ('InpHt2kERcdbUKXrIMSN', 1), 'teh-b': ('2x7LdXOmOZknKlBTgXXY', 1),
    'menari': ('7VonTOJJIji4pYUhH8r1', 1.1), 'layangan': ('zHi6yHEvpTDr2wpMhxSb', 1.12),
    'balon': ('GlOoQtdCP1rrKf0dlqan', 1), 'kakek': ('igbPDrDECUgQHdjybk9E', 1),
    'belanja': ('d5TlWupoVK05FJhq147Z', 1), 'pelajar': ('idOgUZamr8CDAk9jzUOr', 1.05),
    'titian': ('3b2bDyQBVMK7Dfv7OpzM', 1),
    # Bandung sehabis hujan (26 Desember 2026), sebagian berlogat Sunda
    'pengamen': ('HSjYoCxkBzkZsaPnGRtg', 1), 'pelukis': ('jah8Mq50tKPijsJeqFa7', 1),
    'teduh-a': ('WOu9w95UCPOC5uFz9hCE', 1), 'teduh-b': ('fSSu4SLNwD20BsNuC3FP', 1),
    'surabi': ('37ZTcFBU288KqDf2Y681', 1), 'warung-puncak': ('po3EWqr6IHNRYEGVsyEd', 1),
    'puncak-tamu': ('yCEByYZA1xMG0WhnxxuU', 1), 'cuanki': ('CyXBiYk8X4TMftKxvqvW', 1),
}


def kunci(id, kalimat):
    h = 5381
    for c in f'{id}|{kalimat}':
        h = ((h * 33) & 0xFFFFFFFF) ^ ord(c)
    d, o = '0123456789abcdefghijklmnopqrstuvwxyz', ''
    while h:
        h, r = divmod(h, 36)
        o = d[r] + o
    return f'{id}-{o}'


def naskah():
    id, out = None, []
    for l in open(f'{AKAR}/docs/naskah-suara-warga.md', encoding='utf-8'):
        if m := re.match(r'## .*\(`([\w-]+)`\)', l):
            id = m[1]
        elif m := re.match(r'- \[\w+\] (.+)', l):
            out.append((id, m[1].rstrip('\n')))
    return out


def rekam(kirim, kalimat):
    body = json.dumps({'text': kalimat, 'model_id': 'eleven_v4', 'language_code': 'id', 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.75}}).encode()
    for coba in range(4):
        req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{kirim[0]}?output_format=mp3_44100_128', data=body, headers={'xi-api-key': kirim[1], 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.read(), int(r.headers.get('character-cost') or 0)
        except urllib.error.HTTPError as e:
            # Hanya penolakan (tidak ditagih) yang dicoba lagi.
            if e.code not in (409, 429, 503) or coba == 3:
                raise SystemExit(f'{e.code}: {e.read()[:300]}')
            time.sleep(3 * (coba + 1))


def olah(mentah, hasil, nada):
    f = 'silenceremove=start_periods=1:start_silence=0.03:start_threshold=-46dB,areverse,silenceremove=start_periods=1:start_silence=0.12:start_threshold=-46dB,areverse'
    if nada != 1:
        f += f',asetrate={round(44100 * nada)},aresample=44100,atempo={1 / nada * 1.03:.4f}'
    f += ',loudnorm=I=-18:TP=-2:LRA=7,aresample=44100'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mentah, '-af', f, '-ac', '1', '-b:a', '64k', hasil], check=True)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--env', required=True)
    a.add_argument('--mentah', required=True)
    a.add_argument('--maks', type=int, default=0)
    a.add_argument('--batas', type=int, required=True, help='karakter paling banyak yang sudah disetujui')
    a = a.parse_args()
    key = next(l.split('=', 1)[1].strip().strip('"\'') for l in open(a.env) if l.startswith('ELEVENLABS_API_KEY='))
    os.makedirs(a.mentah, exist_ok=True)
    tujuan = f'{AKAR}/public/suara-warga'
    os.makedirs(tujuan, exist_ok=True)
    N = naskah()
    perlu = [(i, t) for i, t in N if not os.path.exists(f'{a.mentah}/{kunci(i, t)}.mp3') and not os.path.exists(f'{tujuan}/{kunci(i, t)}.mp3')]
    if a.maks:
        perlu = perlu[: a.maks]
    print(len(N), 'kalimat; direkam sekarang', len(perlu), '=', sum(len(t) for _, t in perlu), 'karakter')
    if sum(len(t) for _, t in perlu) > a.batas:
        raise SystemExit('lebih dari yang disetujui, tidak ada yang dikirim')

    def satu(q):
        data, biaya = rekam((SUARA[q[0]][0], key), q[1])
        with open(f'{a.mentah}/{kunci(*q)}.mp3', 'wb') as f:
            f.write(data)
        return biaya

    with ThreadPoolExecutor(3) as ex:
        # Satu suara tidak boleh diminta dua kali bersamaan (409).
        per = {}
        for q in perlu:
            per.setdefault(q[0], []).append(q)
        print('biaya tercatat', sum(ex.map(lambda qs: sum(satu(q) for q in qs), per.values())))
    ada = []
    for i, t in N:
        k = kunci(i, t)
        if os.path.exists(f'{tujuan}/{k}.mp3'):
            ada.append(k)
        elif os.path.exists(f'{a.mentah}/{k}.mp3'):
            olah(f'{a.mentah}/{k}.mp3', f'{tujuan}/{k}.mp3', SUARA[i][1])
            ada.append(k)
    with open(f'{AKAR}/src/data/suaraWarga.json', 'w') as f:
        json.dump(ada, f, indent=0)
        f.write('\n')
    print('siap', len(ada))


main()
