import type { Product } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

type OfferFields = Pick<Product, 'em_oferta' | 'validade_oferta'>;

/** Data local de hoje no formato YYYY-MM-DD */
export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Oferta ATIVA: produto marcado como oferta e ainda dentro da data final
 * (vale até o FIM do dia da `validade_oferta`). Sem data = sem fim.
 * Depois da data, deixa de ser oferta automaticamente — nada precisa ser editado.
 */
export function isOfferActive(p: OfferFields, now: Date = new Date()): boolean {
  if (!p.em_oferta) return false;
  if (!p.validade_oferta) return true;
  return todayISO(now) <= p.validade_oferta;
}

/** Estava em oferta, mas a data final já passou (o produto voltou ao normal). */
export function isOfferEnded(p: OfferFields, now: Date = new Date()): boolean {
  return !!p.em_oferta && !!p.validade_oferta && todayISO(now) > p.validade_oferta;
}

/** true se hoje é o último dia da oferta */
export function isOfferLastDay(p: OfferFields, now: Date = new Date()): boolean {
  return isOfferActive(p, now) && !!p.validade_oferta && todayISO(now) === p.validade_oferta;
}

/** '2026-11-30' → '30/11' (inclui o ano se não for o ano atual) */
export function formatOfferDate(iso: string, now: Date = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const base = `${m[3]}/${m[2]}`;
  return Number(m[1]) === now.getFullYear() ? base : `${base}/${m[1]}`;
}

/**
 * Converte valores vindos do Excel em YYYY-MM-DD.
 * Aceita: número serial do Excel, "DD/MM/AAAA" ou "AAAA-MM-DD". Retorna '' se não entender.
 */
export function parseLooseDate(v: unknown): string {
  if (typeof v === 'number' && isFinite(v) && v > 20000) {
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  const s = String(v ?? '').trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${pad(Number(m[2]))}-${pad(Number(m[1]))}`;
  return '';
}

/** "12,50" · "R$ 12,50" · "1.234,50" · "12.5" · 12.5 → número (ou null se inválido) */
export function parseMoney(v: unknown): number | null {
  if (typeof v === 'number') return isFinite(v) && v >= 0 ? v : null;
  let s = String(v ?? '').replace(/R\$/gi, '').replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');   // vírgula = decimal; ponto = milhar
  const n = Number(s);
  return isFinite(n) && n >= 0 ? n : null;
}

/** 12.5 → "R$ 12,50" */
export function formatBRL(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** "sim" · "s" · "1" · "true" · "x" → true */
export function parseBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v === 1;
  return ['sim', 's', '1', 'true', 'x', 'yes', 'y'].includes(String(v ?? '').trim().toLowerCase());
}
