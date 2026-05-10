const AUTH_API = '/api/auth/login';

document.addEventListener('DOMContentLoaded', () => {
  if (sessionStorage.getItem('storageAdmin') === 'true') {
    window.location.replace('/');
    return;
  }

  const form = document.getElementById('loginForm');
  const username = document.getElementById('loginUsername');
  const password = document.getElementById('loginPassword');
  const message = document.getElementById('loginMessage');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';

    try {
      const response = await fetch(AUTH_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.value.trim(),
          password: password.value
        })
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body.message || body.error || 'Login failed');
      }

      sessionStorage.setItem('storageAdmin', 'true');
      window.location.href = '/';
    } catch (error) {
      message.textContent = error.message;
    }
  });
});
