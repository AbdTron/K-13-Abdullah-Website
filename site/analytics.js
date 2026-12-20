// The Google tag is initialized in each page head. Only pass structured
// interaction labels here, never enquiry text or WhatsApp destinations.
window.trackPlaza = function (eventName, parameters = {}) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, parameters);
  }
};
