import type { NextApiRequest, NextApiResponse } from 'next';

type RevalidateRequestBody = {
  slug?: string | string[];
  slugs?: string[];
  secret?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const body = (req.body || {}) as RevalidateRequestBody;

  // Support secret via header, query, or body
  const providedSecret =
    (req.headers['x-revalidate-token'] as string | undefined) ||
    (req.query.secret as string | undefined) ||
    body.secret;

  if (!process.env.REVALIDATE_TOKEN) {
    return res.status(500).json({ message: 'Missing REVALIDATE_TOKEN on server' });
  }

  if (!providedSecret || providedSecret !== process.env.REVALIDATE_TOKEN) {
    return res.status(401).json({ message: 'Invalid token' });
  }

  // Accept slug(s) in body or query
  const inputSlugs: string[] = [];
  const addSlug = (val: unknown) => {
    if (!val) return;
    if (Array.isArray(val)) {
      for (const v of val) {
        if (typeof v === 'string' && v.trim()) inputSlugs.push(v.trim());
      }
    } else if (typeof val === 'string' && val.trim()) {
      inputSlugs.push(val.trim());
    }
  };

  addSlug(body.slug);
  addSlug(body.slugs);
  addSlug(req.query.slug);

  const uniqueSlugs = Array.from(new Set(inputSlugs));

  if (uniqueSlugs.length === 0) {
    return res.status(400).json({ message: 'Missing slug' });
  }

  try {
    const paths = uniqueSlugs.map((slug) => `/product/${slug}`);

    await Promise.all(paths.map((p) => res.revalidate(p)));

    return res.status(200).json({ revalidated: true, paths });
  } catch (err: any) {
    return res.status(500).json({ message: 'Error revalidating', error: err?.message || String(err) });
  }
}

export const config = {
  api: {
    bodyParser: true,
  },
};

