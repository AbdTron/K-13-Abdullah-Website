(() => {
  // Support double-click previews from the local release folder.
  if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('a[href^="/"]')) {
      link.href = '../index.html' + link.hash;
    }
  }
  const directory = window.plazaDirectory;
  const levels = directory.levels;
  const basement = document.body.dataset.level === 'B';
  const slug = basement ? 'basement' : 'ground-mezzanine';
  const available = basement
    ? levels.B.status === 'available'
    : directory.combined && levels.G.status === 'available' && levels.M.status === 'available';
  window.trackPlaza('listing_view', {space_slug: slug});

  const enquiry = document.querySelector('#enquire');
  if (!available) {
    enquiry.textContent = 'Check other spaces';
    enquiry.href = location.protocol === 'file:' ? '../index.html#available' : '/#available';
    return;
  }

  const phone = (directory.whatsapp || '').replace(/\D/g, '');
  if (!phone) return;
  const space = basement ? 'basement (1,817 sq ft)' : 'ground floor and mezzanine (3,072 sq ft, one lease)';
  const message = 'Hello, I’m interested in the ' + space + ' at Abdullah Plaza K13, Central Square, DHA Multan. Could you share the rent and lease terms and arrange a visit?';
  enquiry.href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message);
  enquiry.target = '_blank';
  enquiry.rel = 'noopener noreferrer';
  enquiry.textContent = 'Contact on WhatsApp for rent and terms';
  enquiry.addEventListener('click', () => {
    window.trackPlaza('whatsapp_click', {page_context: 'listing', space_interest: slug});
  });
})();
