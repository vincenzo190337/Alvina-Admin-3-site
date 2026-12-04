document.addEventListener('DOMContentLoaded', () => {
  const toggleButtons = document.querySelectorAll('[data-sidebar-toggle]');
  const sidebar = document.getElementById('alvina-admin-sidebar');
  if (sidebar && toggleButtons.length > 0) {
    toggleButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        sidebar.classList.toggle('hidden');
      });
    });
  }
});
