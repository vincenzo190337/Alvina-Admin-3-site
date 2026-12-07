document.addEventListener('DOMContentLoaded', () => {
  // Sidebar live search filter across all 18 menus, groups, and submenus
  const searchInput = document.getElementById('alvina-sidebar-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      const hubs = document.querySelectorAll('[data-sidebar-hub]');
      hubs.forEach((hub) => {
        if (!q) {
          hub.classList.remove('hidden');
          hub.querySelectorAll('[data-sidebar-link]').forEach((lnk) => lnk.classList.remove('hidden'));
          hub.querySelectorAll('[data-sidebar-group]').forEach((grp) => grp.classList.remove('hidden'));
          return;
        }
        const hubText = (hub.getAttribute('data-sidebar-label') || '').toLowerCase();
        const links = hub.querySelectorAll('[data-sidebar-link]');
        let anyLinkMatch = false;
        links.forEach((lnk) => {
          const txt = (lnk.textContent || '').toLowerCase();
          if (txt.includes(q) || hubText.includes(q)) {
            lnk.classList.remove('hidden');
            anyLinkMatch = true;
          } else {
            lnk.classList.add('hidden');
          }
        });
        const details = hub.querySelector('details');
        if (anyLinkMatch || hubText.includes(q)) {
          hub.classList.remove('hidden');
          if (details) details.open = true;
          hub.querySelectorAll('details[data-sidebar-group]').forEach((d) => {
            const hasVisible = d.querySelector('[data-sidebar-link]:not(.hidden)');
            if (hasVisible) {
              d.classList.remove('hidden');
              d.open = true;
            } else {
              d.classList.add('hidden');
            }
          });
        } else {
          hub.classList.add('hidden');
        }
      });
    });
  }

  // Select-all checkboxes helper for bulk actions
  document.querySelectorAll('[data-select-all]').forEach((master) => {
    master.addEventListener('change', () => {
      const targetSelector = master.getAttribute('data-select-all');
      if (!targetSelector) return;
      document.querySelectorAll(targetSelector).forEach((cb) => {
        cb.checked = master.checked;
      });
    });
  });
});
