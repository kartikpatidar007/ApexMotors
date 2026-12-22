import type { Core } from '@strapi/strapi';

export interface UpsertCustomerInput {
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  source?: string;
}

export async function upsertCustomerRecord(strapi: Core.Strapi, input: UpsertCustomerInput) {
  const normalizedEmail = String(input.email || '').trim().toLowerCase();
  if (!normalizedEmail) return null;

  const existing = await strapi.documents('api::customer.customer').findFirst({
    filters: { email: normalizedEmail },
  });

  if (existing) {
    // Only backfill missing contact fields from unauthenticated submissions; do not overwrite existing PII
    return strapi.documents('api::customer.customer').update({
      documentId: existing.documentId,
      data: {
        fullName: existing.fullName || String(input.fullName).trim(),
        phone: existing.phone || (input.phone ? String(input.phone).trim() : undefined),
        address: existing.address || (input.address ? String(input.address).trim() : undefined),
      },
    });
  }

  return strapi.documents('api::customer.customer').create({
    data: {
      fullName: String(input.fullName || normalizedEmail).trim(),
      email: normalizedEmail,
      phone: input.phone ? String(input.phone).trim() : undefined,
      address: input.address ? String(input.address).trim() : undefined,
      source: input.source || 'website',
    },
  });
}
