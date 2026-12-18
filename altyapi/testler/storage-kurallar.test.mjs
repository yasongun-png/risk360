// Faz 0 Storage kurallarının emülatör testleri (Firestore'daki yetkiler ve
// acik_formlar belgelerine bakan kurallar dahil).
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import {
  assertFails, assertSucceeds, initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { getBytes, ref, uploadBytes } from 'firebase/storage';

let ortam;
const gorsel = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

before(async () => {
  ortam = await initializeTestEnvironment({
    projectId: 'demo-risk360', // Storage kuralları Firestore'a emülatörün kendi projesinden bakar
    firestore: { rules: readFileSync(new URL('../kurallar/firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8085 },
    storage: { rules: readFileSync(new URL('../kurallar/storage.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9199 },
  });
  await ortam.clearFirestore();
  await ortam.clearStorage();
  await ortam.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'yetkiler/personel'), { aktif: true, rol: 'duzenleyici', firmalar: ['firma-a'] });
    await setDoc(doc(ctx.firestore(), 'yetkiler/pasif'), { aktif: false, rol: 'admin', firmalar: ['firma-a'] });
    await setDoc(doc(ctx.firestore(), 'acik_formlar/firma-a'), { ad: 'Firma A', formlar: ['ramak_kala'] });
    await uploadBytes(ref(ctx.storage(), 'risk/r1/foto.jpg'), gorsel, { contentType: 'image/jpeg' });
  });
});
after(async () => { await ortam?.cleanup(); });

const personel = uid => ortam.authenticatedContext(uid, { firebase: { sign_in_provider: 'password' } }).storage();
const anonim = () => ortam.authenticatedContext('anon', { firebase: { sign_in_provider: 'anonymous' } }).storage();

test('personel dosya okur ve yükler', async () => {
  const s = personel('personel');
  await assertSucceeds(getBytes(ref(s, 'risk/r1/foto.jpg')));
  await assertSucceeds(uploadBytes(ref(s, 'uygunsuzluk/u1/rapor.docx'), gorsel, { contentType: 'application/octet-stream' }));
});

test('pasif veya yetkisiz kullanıcı erişemez', async () => {
  await assertFails(getBytes(ref(personel('pasif'), 'risk/r1/foto.jpg')));
  await assertFails(getBytes(ref(personel('kimse'), 'risk/r1/foto.jpg')));
});

test('anonim kullanıcı dosya okuyamaz, genel alana yükleyemez', async () => {
  await assertFails(getBytes(ref(anonim(), 'risk/r1/foto.jpg')));
  await assertFails(uploadBytes(ref(anonim(), 'risk/r2/foto.jpg'), gorsel, { contentType: 'image/jpeg' }));
});

test('anonim kullanıcı yalnız açık firmanın gelen/ alanına görsel yükler', async () => {
  await assertSucceeds(uploadBytes(ref(anonim(), 'gelen/firma-a/1.jpg'), gorsel, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(anonim(), 'gelen/firma-b/1.jpg'), gorsel, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(anonim(), 'gelen/firma-a/2.pdf'), gorsel, { contentType: 'application/pdf' }));
  await assertFails(getBytes(ref(anonim(), 'gelen/firma-a/1.jpg')));
});
