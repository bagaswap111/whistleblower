import CryptoJS from 'crypto-js';

const KEY = process.env.ENCRYPTION_KEY || '32charsencryptionkey12345678901';

export const encrypt = (text: string): string => CryptoJS.AES.encrypt(text, KEY).toString();

export const decrypt = (ciphertext: string): string => {
  const bytes = CryptoJS.AES.decrypt(ciphertext, KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
};

export const maskContact = (contact: string): string => {
  if (contact.includes('@')) {
    const parts = contact.split('@');
    return parts[0].slice(0, 2) + '****@' + parts[1];
  }
  return contact.slice(0, 3) + '****' + contact.slice(-4);
};

export const generateDisplayId = (): string => {
  const year = new Date().getFullYear();
  const rand = Math.floor(Math.random() * 900000 + 100000);
  return 'WB-' + year + '-' + rand;
};
