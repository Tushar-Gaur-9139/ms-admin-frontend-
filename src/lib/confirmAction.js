import Swal from 'sweetalert2'

export function confirmAction({ title, text, confirmButtonText = 'Continue', destructive = false, showCancelButton = true }) {
  return Swal.fire({
    theme: document.documentElement.dataset.adminTheme === 'dark' ? 'dark' : 'light',
    icon: 'warning',
    title,
    text,
    showCancelButton,
    confirmButtonText,
    cancelButtonText: 'Cancel',
    buttonsStyling: false,
    customClass: {
      popup: 'admin-confirm-dialog',
      actions: 'admin-toolbar',
      confirmButton: `admin-button ${destructive ? 'admin-button-danger' : 'admin-button-primary'}`,
      cancelButton: 'admin-button',
    },
    reverseButtons: true,
    focusCancel: showCancelButton,
  })
}
