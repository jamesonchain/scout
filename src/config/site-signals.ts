/**
 * Patterns the scan uses to recognise third-party tools on a prospect's site.
 * Each entry is matched against script sources, iframe sources, link targets
 * and class names, case-insensitively.
 */

/** Online booking and scheduling tools. */
export const BOOKING_PROVIDERS: Record<string, RegExp> = {
  Calendly: /calendly\.com/i,
  Acuity: /acuityscheduling\.com|as\.me\//i,
  "Square Appointments": /squareup\.com\/appointments|square\.site\/book/i,
  Booksy: /booksy\.com/i,
  Vagaro: /vagaro\.com/i,
  Setmore: /setmore\.com/i,
  SimplyBook: /simplybook\.(me|it)/i,
  Fresha: /fresha\.com/i,
  Mindbody: /mindbodyonline\.com|healcode/i,
  Zocdoc: /zocdoc\.com/i,
  OpenTable: /opentable\.(com|co\.uk)/i,
  Resy: /resy\.com/i,
  "Housecall Pro": /housecallpro\.com/i,
  Jobber: /getjobber\.com|clienthub\.getjobber/i,
  ServiceTitan: /servicetitan\.com/i,
  "Google Booking": /calendar\.app\.google|calendar\.google\.com\/calendar\/appointments/i,
  Booking: /bookingkoala|bookeo\.com|10to8\.com|youcanbook\.me|schedulicity\.com/i,
};

/** Review and testimonial widgets. */
export const REVIEW_WIDGETS: Record<string, RegExp> = {
  Trustpilot: /trustpilot\.com|trustpilot-widget/i,
  Birdeye: /birdeye\.com/i,
  Podium: /podium\.com/i,
  Elfsight: /elfsight/i,
  Trustindex: /trustindex/i,
  "Google Reviews": /google[-_ ]?reviews|grw-|wp-google-places-review/i,
  Yotpo: /yotpo/i,
  "Reviews.io": /reviews\.io/i,
  NiceJob: /nicejob/i,
  Yelp: /yelp\.com\/embed|yelp-review-embed/i,
  Houzz: /houzz\.com\/.*review/i,
};

/** Social profiles, keyed by the type stored on the brand kit. */
export const SOCIAL_HOSTS: Record<string, RegExp> = {
  facebook: /(^|\.)facebook\.com$|(^|\.)fb\.com$/i,
  instagram: /(^|\.)instagram\.com$/i,
  x: /(^|\.)(twitter|x)\.com$/i,
  linkedin: /(^|\.)linkedin\.com$/i,
  youtube: /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i,
  tiktok: /(^|\.)tiktok\.com$/i,
  pinterest: /(^|\.)pinterest\.[a-z.]+$/i,
  yelp: /(^|\.)yelp\.[a-z.]+$/i,
  nextdoor: /(^|\.)nextdoor\.com$/i,
  houzz: /(^|\.)houzz\.[a-z.]+$/i,
};

/** Contact form builders, matched against form markup. */
export const FORM_BUILDERS =
  /wpcf7|gform|wpforms|ninja-forms|formidable|elementor-form|hs-form|hbspt|jotform|typeform|formstack|wufoo|cognitoforms|fluentform|forminator|squarespace-form|wixforms|duda-form/i;

/** Wording on links and buttons that starts a booking. */
export const BOOKING_WORDS =
  /\b(book (now|online|today)|book (an? |your |my )?(appointment|table|consultation|visit|service|exam|cleaning|session)s?|schedule (now|online|today)|schedule (an? |your |my )?(appointment|service|visit|consultation|exam|cleaning)s?|request (an? |your )?appointment|make an? (appointment|reservation)|reserve (now|a table)|online booking)\b/i;

/**
 * Link addresses that lead to booking: a booking or scheduler path
 * (/book, /booking, /schedule, /scheduler, /appointments, /request-appointment,
 * /reservations) or a booking subdomain (book., booking., scheduler.).
 */
export const BOOKING_URL =
  /(^https?:\/\/(book|booking|schedule|scheduler|appointments?)\.)|\/(book|booking|schedule|scheduler|scheduling|appointments?|request-appointment|reservations?)(\/|\.html?|\?|#|$)/i;

/** Wording that asks for a quote or estimate. */
export const QUOTE_WORDS =
  /\b(free (quote|estimate|consultation|inspection)|get an? (quote|estimate)|request an? (quote|estimate)|quote request)\b/i;

/** Wording that shows customer testimonials on the page. */
export const TESTIMONIAL_WORDS =
  /\b(testimonials?|what our (customers|clients|patients) (say|are saying)|customer reviews|client reviews|our reviews|reviews from|happy (customers|clients))\b|★{5}/i;

/** Wording on links and buttons that starts an online order. */
export const ORDER_WORDS =
  /\b(order (now|online|here|today|ahead|for (pick ?up|delivery))|online order(ing)?|place an? order|start (an? |your )?order|order (pick ?up|delivery)|pre-?order|request catering)\b/i;

/** Link addresses that lead to online ordering: an order path or a known ordering service. */
export const ORDER_URL =
  /\/(order|order-online|online-ordering|s\/order|shop|store|catering-request)(\/|\.html?|\?|#|$)|(^https?:\/\/[^/]*(toasttab\.com|chownow\.com|order\.online|ubereats\.com|doordash\.com|grubhub\.com|square\.site|clover\.com\/online-ordering|slicelife\.com|menufy\.com|order\.)[^/]*)/i;

/**
 * Forms that site builders draw with their own scripts, read from the page
 * data they embed: Square Online's contact, catering and request blocks.
 */
export const EMBEDDED_FORMS = /"purpose":"(contact-form|catering-request|contact-us|request-form|form)(@[^"]*)?"/;

/** Square Online's ordering block, from the same page data. */
export const EMBEDDED_ORDERING = /"purpose":"order-online(@[^"]*)?"/;

/**
 * The pages a homepage links to where a form, booking, ordering or a phone
 * number usually lives, matched on the link's path or its words. Scout
 * checks these before it says the site has none.
 */
export const KEY_PAGES = [
  { kind: "contact", path: /\/(contact|contact-us|get-in-touch|enquir(e|y)|inquir(e|y)|reach-us)(\/|\.html?|\?|#|$)/i, words: /^\s*(contact( us)?|get in touch|enquir(e|ies|y)|inquir(e|ies|y))\s*$/i },
  { kind: "order", path: /\/(order|order-online|online-ordering|s\/order|catering)(\/|\.html?|\?|#|$)/i, words: /^\s*(order( now| online)?|catering|order ahead)\s*$/i },
  { kind: "book", path: /\/(book|booking|bookings|appointments?|schedule|reservations?|reserve)(\/|\.html?|\?|#|$)/i, words: /^\s*(book( now| online)?|appointments?|reservations?|reserve)\s*$/i },
  { kind: "quote", path: /\/(quote|get-a-quote|request-a-quote|estimate|free-estimate)(\/|\.html?|\?|#|$)/i, words: /^\s*((get|request) an? (quote|estimate)|quotes?|estimates?)\s*$/i },
  { kind: "menu", path: /\/(menu|menus|our-menu|catering-menu)(\/|\.html?|\?|#|$)/i, words: /^\s*(menu|our menu|menus)\s*$/i },
  { kind: "services", path: /\/(services|our-services|treatments|pricing)(\/|\.html?|\?|#|$)/i, words: /^\s*(services|our services|treatments)\s*$/i },
] as const;
export type KeyPageKind = (typeof KEY_PAGES)[number]["kind"];
