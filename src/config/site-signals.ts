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
