window.APP_CONFIG = Object.freeze({
  API_URL: 'https://script.google.com/macros/s/AKfycbxP0OlkVPfN8bFUqTkPKqh8RV0eS_UpA9UDmj1_PZSYBpYG3w2pES7KdKApWGwtQFIo5Q/exec',
  APP_NAME: 'Energy Assessment Portal',
  LOGO_URL: 'assets/logo.png',
  LOGO_FALLBACK_URL: 'https://pas.org.in/image/company_logo?img_id=17511&t=1791000247227',
  LOGO_ALT: 'PAS logo',
  PARTNER_LOGOS: [                               // shown before the main logo in the header (wide screens); cls sets the height,
    { src: 'assets/logo-gom.png', alt: 'Government of Maharashtra', cls: 'h-11', bigCls: 'h-20' },   // round emblem: tallest
    { src: 'assets/logo-avpn.png', alt: 'AVPN', cls: 'h-6', bigCls: 'h-10' }                         // wide wordmark: short
  ],                                             // bigCls the height on the sign-in page
  SUPPORT_ORG: 'Center for Water and Sanitation (CWAS)',          // password resets and help
  SUPPORT_EMAILS: ['cwas@cept.ac.in'],
  RESOURCES_URL: 'https://cwas.org.in/',
  POWERED_BY: 'CWAS IT Team',
  BLOCK_FRAMING: true                            // refuse to run inside another site's frame (clickjacking)
});
