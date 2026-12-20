const trimTrailingSlash = (value) => value?.replace(/\/$/, '');

export const appConfig = {
  name: 'POPIPLUG AI',
  appUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_APP_URL) || 'https://ai.popiplug.com',
  siteUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL) || 'https://popiplug.com',
  apiUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_API_URL) || 'https://api.popiplug.com',
  authUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_AUTH_URL) || 'https://auth.popiplug.com',
  accountUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_ACCOUNT_URL) || 'https://account.popiplug.com',
  studioUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_STUDIO_URL) || 'https://studio.popiplug.com',
  imageUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_IMAGE_URL) || 'https://image.popiplug.com',
  videoUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_VIDEO_URL) || 'https://video.popiplug.com',
  galleryUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_GALLERY_URL) || 'https://gallery.popiplug.com',
  marketplaceUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_MARKETPLACE_URL) || 'https://marketplace.popiplug.com',
  developersUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_DEVELOPERS_URL) || 'https://developers.popiplug.com',
  docsUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_DOCS_URL) || 'https://docs.popiplug.com',
  supportUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_SUPPORT_URL) || 'https://support.popiplug.com',
  cdnUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_CDN_URL) || 'https://cdn.popiplug.com',
  storageUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_STORAGE_URL) || 'https://storage.popiplug.com'
};
