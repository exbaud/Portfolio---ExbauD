import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVCard } from './vcard';
import { portfolioData } from '../data/portfolio';

test('generateVCard includes required UTF-8 vCard 3.0 fields and omits phone number', () => {
  const vcf = generateVCard(portfolioData.identity);

  assert.match(vcf, /^BEGIN:VCARD\r\nVERSION:3\.0\r\n/);
  assert.match(vcf, /END:VCARD$/);
  assert.ok(vcf.includes('FN;CHARSET=UTF-8:GBAGUIDI Exaucé'));
  assert.ok(vcf.includes('NICKNAME;CHARSET=UTF-8:Ex Baud'));
  assert.ok(
    vcf.includes(
      'TITLE;CHARSET=UTF-8:Cybersecurity Student at IFRI (UAC\\, Benin) & Mobile-First VibeCoder'
    )
  );
  assert.ok(vcf.includes('EMAIL;TYPE=INTERNET:exaucegbaguidi@gmail.com'));
  assert.ok(vcf.includes('URL;TYPE=Portfolio:https://exbaud.github.io/'));
  assert.ok(vcf.includes('URL;TYPE=GitHub:https://github.com/exbaud'));
  assert.ok(
    vcf.includes('URL;TYPE=LinkedIn:https://bj.linkedin.com/in/exauc%C3%A9-gbaguidi-a2053a446')
  );
  assert.equal(/\bTEL\b/i.test(vcf), false, 'vCard must not include any phone number field');
});
