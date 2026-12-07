#!/usr/bin/env python3
# Signs an (unsigned, zip-aligned) APK with APK Signature Scheme v2, like apksigner does for
# minSdk >= 24. Usage: sign_apk.py in.apk out.apk keystore.p12 password
import hashlib, struct, sys
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import pkcs12

SIG_RSA_PKCS1_SHA256 = 0x0103
V2_ID = 0x7109871A
PAD_ID = 0x42726577
MAGIC = b'APK Sig Block 42'
CHUNK = 1 << 20

def u32(n): return struct.pack('<I', n)
def u64(n): return struct.pack('<Q', n)
def lp(b): return u32(len(b)) + b                     # length-prefixed

def find_eocd(data):
    for i in range(len(data) - 22, max(-1, len(data) - 22 - 65536), -1):
        if data[i:i + 4] == b'PK\x05\x06' and i + 22 + struct.unpack('<H', data[i + 20:i + 22])[0] == len(data):
            return i
    raise SystemExit('no end of central directory')

def digest(sections):
    chunks = []
    for sec in sections:
        for i in range(0, len(sec), CHUNK):
            c = sec[i:i + CHUNK]
            chunks.append(hashlib.sha256(b'\xa5' + u32(len(c)) + c).digest())
    return hashlib.sha256(b'\x5a' + u32(len(chunks)) + b''.join(chunks)).digest()

def main(src, dst, ks, pw):
    data = open(src, 'rb').read()
    eocd = find_eocd(data)
    cd_off, = struct.unpack('<I', data[eocd + 16:eocd + 20])
    if data[cd_off - 16:cd_off] == MAGIC:
        raise SystemExit('already has a signing block')
    entries, cd, eocd_b = data[:cd_off], data[cd_off:eocd], bytearray(data[eocd:])
    key, cert, _ = pkcs12.load_key_and_certificates(open(ks, 'rb').read(), pw.encode())
    cert_der = cert.public_bytes(serialization.Encoding.DER)
    pub_der = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)

    # The EOCD is digested with the central-directory offset pointing at the signing block,
    # i.e. its offset in the unsigned file.
    dg = digest([entries, cd, bytes(eocd_b)])
    signed_data = lp(lp(u32(SIG_RSA_PKCS1_SHA256) + lp(dg))) + lp(lp(cert_der)) + lp(b'')
    sig = key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    signer = lp(signed_data) + lp(lp(u32(SIG_RSA_PKCS1_SHA256) + lp(sig))) + lp(pub_der)
    v2 = lp(lp(signer))

    def block(pairs):
        body = b''.join(u64(len(v) + 4) + u32(i) + v for i, v in pairs)
        size = len(body) + 8 + 16
        return u64(size) + body + u64(size) + MAGIC
    blk = block([(V2_ID, v2)])
    # Pad the block to a multiple of 4096 bytes, as apksigner does.
    if len(blk) % 4096:
        need = 4096 - (len(blk) % 4096) - 12
        if need < 0: need += 4096
        blk = block([(V2_ID, v2), (PAD_ID, b'\0' * need)])
    assert len(blk) % 4096 == 0, len(blk)
    struct.pack_into('<I', eocd_b, 16, cd_off + len(blk))
    open(dst, 'wb').write(entries + blk + cd + bytes(eocd_b))
    print('signed', dst, len(entries + blk + cd + eocd_b), 'bytes')

if __name__ == '__main__':
    main(*sys.argv[1:5])
